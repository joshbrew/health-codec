import test from "node:test";
import assert from "node:assert/strict";
import { artinisConfig, artinisDevice } from "../dist/local/artinis.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { config, descriptor, batch, fixture } from "./fixtures/artinis.mjs";
const board = (f, options = {}) =>
  createHealthApi({
    head: artinisDevice(options.config ?? config(), {
      connect: () => f.connection,
      ...options.limits,
    }),
  }).device("head");
test("observed publisher and selected semantics snapshot without label/quantity guesses", () => {
  const c = config(),
    s = artinisConfig(c);
  c.publisher.descriptor.channels[0].label = "changed";
  c.publisher.descriptor.metadata.xml = "changed";
  c.channels[0].quantity = "intensity";
  assert.equal(s.publisher.descriptor.channels[0].label, "custom O2 trace");
  assert.equal(s.channels[0].quantity, "oxyHemoglobin");
  assert.equal(s.vendor, "Artinis");
  assert.ok(Object.isFrozen(s.publisher.descriptor.channels));
  assert.equal(s.channels[0].wavelengthNm, undefined);
  assert.equal(s.probe, undefined);
});
test("native precision,zeros/nonfinites,XML,unselected raw channels and clocks stay intact", async () => {
  const f = fixture(),
    d = board(f);
  assert.equal(f.reads(), 0);
  await d.start({});
  assert.equal(f.reads(), 0);
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels.length, 1);
  assert.equal(r.raw, f.raw);
  assert.equal(r.raw.channels.length, 2);
  assert.equal(r.data.nirs.channels[0].values, r.raw.channels[0].values);
  assert.deepEqual([...r.data.nirs.channels[0].values], [0, -1.25]);
  assert.ok(Number.isNaN(r.raw.channels[1].values[0]));
  assert.equal(r.raw.channels[1].values[1], Infinity);
  assert.equal(
    r.data.nirs.nirs.descriptor.metadata.xml,
    descriptor().metadata.xml,
  );
  assert.equal(
    (await d.api.connection().clockCorrection()).offsetSeconds,
    0.125,
  );
  assert.equal(r.raw.timestamps, f.raw.timestamps);
  assert.equal(r.raw.clockId, "native-optical-clock");
  const w = decodeHealthWire(encodeHealthWire(r));
  assert.ok(w.raw.channels[0].values instanceof Float64Array);
  assert.equal(w.raw.channels[1].values[1], Infinity);
  await d.disconnect();
  assert.equal(f.closes(), 1);
});
test("every publisher identity/format/XML/channel/label mismatch fails before waveform reads", async () => {
  const mutations = [
    (d) => (d.id = "other"),
    (d) => (d.name = "other"),
    (d) => (d.clockId = "other"),
    (d) => (d.sampleRateHz = 25),
    (d) => (d.metadata.sourceId = "other"),
    (d) => (d.metadata.type = "other"),
    (d) => (d.metadata.format = "float32"),
    (d) => d.metadata.libraryVersion++,
    (d) => (d.metadata.xml += "<change/>"),
    (d) => (d.channels[0].label = "other"),
    (d) => (d.channels[1].label = "other"),
    (d) => (d.channels[1].unit = "other"),
    (d) => d.channels.reverse(),
  ];
  for (const change of mutations) {
    const desc = descriptor();
    change(desc);
    const f = fixture({ desc }),
      d = board(f);
    await assert.rejects(d.start({}));
    assert.equal(f.reads(), 0);
    assert.equal(f.closes(), 1);
  }
});
test("explicit UID route remains available without claiming publisher pins", async () => {
  const c = config();
  delete c.publisher;
  const f = fixture(),
    d = board(f, { config: c });
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.nirs.config.publisher, undefined);
  await d.disconnect();
});
test("present batch labels cannot silently change after setup", async () => {
  const raw = batch();
  raw.channels[0].label = "changed";
  const f = fixture({ raw }),
    d = board(f);
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "source-error");
  assert.equal(f.closes(), 1);
});
test("descriptor bounds/duplicates/format/source mismatch reject before connect", () => {
  const bad = [
    (c) => (c.publisher.descriptor.channels = Array(4097)),
    (c) => (c.publisher.descriptor.metadata.xml = "x".repeat(131073)),
    (c) => (c.publisher.descriptor.metadata.format = "uint16"),
    (c) => (c.publisher.descriptor.metadata.uid = "other"),
    (c) =>
      c.publisher.descriptor.channels.push(c.publisher.descriptor.channels[0]),
    (c) => (c.publisher.software = "guessed"),
    (c) => (c.publisher.version = ""),
    (c) => (c.publisher.descriptor.sampleRateHz = NaN),
    (c) => (c.channels[0].unit = "mM"),
  ];
  for (const mutate of bad) {
    const c = config();
    mutate(c);
    assert.throws(() => artinisConfig(c));
  }
  const c = config();
  c.publisher.descriptor.channels = Array.from({ length: 100 }, (_, i) => ({
    key: "extra" + i,
    unit: "",
    label: "x".repeat(2000),
  }));
  assert.throws(() => artinisConfig(c), /budget/);
});
test("raw BigInt64 optical values retain all precision with explicit units", async () => {
  const c = config(),
    desc = descriptor(),
    raw = batch();
  c.publisher.descriptor.metadata.format = desc.metadata.format = "int64";
  for (const row of raw.channels)
    row.values = new BigInt64Array([9007199254740993n, -9007199254740993n]);
  const f = fixture({ desc, raw }),
    d = board(f, { config: c });
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels[0].values[0], 9007199254740993n);
  await d.disconnect();
});
test("custom descriptor validator runs inside owned setup and sees frozen metadata", async () => {
  const f = fixture();
  let ran = 0;
  const d = board(f, {
    limits: {
      validateDescriptor: async (desc) => {
        ran++;
        assert.ok(Object.isFrozen(desc));
        assert.ok(Object.isFrozen(desc.metadata));
        throw Error("reject policy");
      },
    },
  });
  await assert.rejects(d.start({}));
  assert.equal(ran, 1);
  assert.equal(f.closes(), 1);
  assert.equal(f.reads(), 0);
});
test("a failed publisher pin cannot be bypassed by a custom validator", async () => {
  const desc = descriptor();
  desc.name = "changed";
  const f = fixture({ desc });
  let ran = false;
  const d = board(f, {
    limits: {
      validateDescriptor: () => {
        ran = true;
      },
    },
  });
  await assert.rejects(d.start({}));
  assert.equal(ran, false);
  assert.equal(f.closes(), 1);
});
test("non-function descriptor callbacks reject synchronously", () => {
  assert.throws(() =>
    artinisDevice(config(), {
      connect: () => fixture().connection,
      validateDescriptor: 42,
    }),
  );
});
