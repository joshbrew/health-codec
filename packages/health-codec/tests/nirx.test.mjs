import test from "node:test";
import assert from "node:assert/strict";
import { nirxConfig, nirxDevice } from "../dist/local/nirx.js";
import { artinisConfig } from "../dist/local/artinis.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { config, descriptor, batch, fixture } from "./fixtures/nirx.mjs";
const board = (f, c = config(), options = {}) =>
  createHealthApi({
    head: nirxDevice(c, { connect: () => f.connection, ...options }),
  }).device("head");
test("NIRStar and Aurora remain explicit declarations with immutable observed metadata", () => {
  for (const software of ["Aurora", "NIRStar"]) {
    const c = config();
    c.publisher.software = software;
    const s = nirxConfig(c);
    c.publisher.descriptor.metadata.xml = "changed";
    c.publisher.descriptor.channels[0].unit = "changed";
    assert.equal(s.vendor, "NIRx");
    assert.equal(s.publisher.software, software);
    assert.match(s.publisher.descriptor.metadata.xml, /東京/);
    assert.equal(s.publisher.descriptor.channels[0].unit, "uM");
    assert.ok(Object.isFrozen(s.publisher.descriptor.metadata));
    assert.ok(Object.isFrozen(s.publisher.descriptor.channels[0]));
  }
});
test("full native raw channels,aux/status flags,zeros/nonfinites and clocks survive common projection", async () => {
  const f = fixture(),
    d = board(f);
  await d.start({});
  assert.equal(f.reads(), 0);
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels.length, 2);
  assert.equal(r.raw, f.raw);
  assert.equal(r.raw.channels.length, 4);
  assert.equal(r.data.nirs.channels[0].values, r.raw.channels[0].values);
  assert.deepEqual([...r.raw.channels[0].values], [0, -1.25]);
  assert.ok(Number.isNaN(r.raw.channels[1].values[0]));
  assert.equal(r.raw.channels[1].values[1], Infinity);
  assert.deepEqual([...r.raw.channels[3].values], [0, 255]);
  assert.equal(r.raw.native.atCapacity, true);
  assert.equal(r.raw.native.droppedSamples, null);
  assert.equal(r.raw.timestamps, f.raw.timestamps);
  assert.equal(
    (await d.api.connection().clockCorrection()).offsetSeconds,
    0.125,
  );
  await d.disconnect();
  assert.equal(f.closes(), 1);
});
test("all publisher pins fail owned readiness before waveform reads", async () => {
  const changes = [
    (d) => (d.name = "other"),
    (d) => (d.clockId = "other"),
    (d) => (d.metadata.type = "other"),
    (d) => (d.metadata.sourceId = "other"),
    (d) => (d.metadata.xml = "other"),
    (d) => (d.metadata.format = "float32"),
    (d) => d.metadata.libraryVersion++,
    (d) => (d.sampleRateHz = 25),
    (d) => (d.channels[3].label = "other"),
    (d) => d.channels.reverse(),
  ];
  for (const mutate of changes) {
    const desc = descriptor();
    mutate(desc);
    const f = fixture({ desc }),
      d = board(f);
    await assert.rejects(d.start({}));
    assert.equal(f.reads(), 0);
    assert.equal(f.closes(), 1);
  }
});
test("family software fences cannot accept another vendor declaration", () => {
  const c = config();
  c.publisher.software = "OxySoft";
  assert.throws(() => nirxConfig(c));
  c.publisher.software = "Aurora";
  assert.throws(() => artinisConfig(c));
  c.publisher.software = "automatic";
  assert.throws(() => nirxConfig(c));
});
test("full descriptor bounds and selected-channel unit mismatches reject before opening", () => {
  const changes = [
    (c) => (c.publisher.descriptor.channels = Array(4097)),
    (c) => (c.publisher.descriptor.metadata.xml = "x".repeat(131073)),
    (c) => (c.publisher.descriptor.metadata.uid = "other"),
    (c) =>
      c.publisher.descriptor.channels.push(c.publisher.descriptor.channels[0]),
    (c) => (c.publisher.version = ""),
    (c) => (c.channels[0].unit = "mM"),
  ];
  for (const change of changes) {
    const c = config();
    change(c);
    assert.throws(() => nirxConfig(c));
  }
  const c = config();
  c.publisher.descriptor.channels = Array.from({ length: 100 }, (_, i) => ({
    key: "x" + i,
    unit: "",
    label: "x".repeat(2000),
  }));
  assert.throws(() => nirxConfig(c), /budget/);
});
test("minimum explicit UID route remains usable without a publisher attestation claim", async () => {
  const c = config();
  delete c.publisher;
  const f = fixture(),
    d = board(f, c);
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.nirs.config.publisher, undefined);
  assert.equal(r.data.nirs.channels[0].nirs.sourceId, undefined);
  assert.equal(r.data.nirs.channels[1].nirs.wavelengthNm, undefined);
  assert.equal(r.data.nirs.nirs.config.probe, undefined);
  await d.disconnect();
});
test("native units are literal and no wavelength or voltage scaling is inferred", async () => {
  const c = config(),
    desc = descriptor(),
    raw = batch();
  c.channels[1].unit = desc.channels[1].unit = raw.channels[1].unit = "mV";
  c.publisher.descriptor = structuredClone(desc);
  raw.channels[1].values = new Float64Array([123.456, -7]);
  const f = fixture({ desc, raw }),
    d = board(f, c);
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels[1].unit, "mV");
  assert.deepEqual([...r.data.nirs.channels[1].values], [123.456, -7]);
  assert.equal(r.data.nirs.channels[1].nirs.wavelengthNm, undefined);
  await d.disconnect();
});
test("signed64 samples retain precision through canonical wire and common data", async () => {
  const c = config(),
    desc = descriptor(),
    raw = batch();
  desc.metadata.format = "int64";
  c.publisher.descriptor = structuredClone(desc);
  for (const row of raw.channels)
    row.values = new BigInt64Array([9007199254740993n, -9007199254740993n]);
  const f = fixture({ desc, raw }),
    d = board(f, c);
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  const wire = decodeHealthWire(encodeHealthWire(r));
  assert.equal(wire.raw.channels[0].values[0], 9007199254740993n);
  assert.ok(wire.raw.channels[1].values instanceof BigInt64Array);
  await d.disconnect();
});
test("irregular nominal rate and nonuniform native timestamps are not replaced", async () => {
  const c = config(),
    desc = descriptor(),
    raw = batch();
  desc.sampleRateHz = raw.sampleRateHz = 0;
  c.publisher.descriptor = structuredClone(desc);
  raw.timestamps = new Float64Array([1.25, 99.875]);
  const f = fixture({ desc, raw }),
    d = board(f, c);
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.sampleRateHz, 0);
  assert.deepEqual([...r.raw.timestamps], [1.25, 99.875]);
  await d.disconnect();
});
test("custom validation cannot bypass observed metadata or activate a rejected source", async () => {
  const desc = descriptor();
  desc.name = "changed";
  let ran = 0;
  const f = fixture({ desc }),
    d = board(f, config(), {
      validateDescriptor: () => {
        ran++;
      },
    });
  await assert.rejects(d.start({}));
  assert.equal(ran, 0);
  assert.equal(f.closes(), 1);
  const g = fixture(),
    e = board(g, config(), {
      validateDescriptor: async () => {
        throw Error("policy");
      },
    });
  await assert.rejects(e.start({}));
  assert.equal(g.reads(), 0);
  assert.equal(g.closes(), 1);
});
