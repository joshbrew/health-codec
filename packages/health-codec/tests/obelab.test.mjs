import test from "node:test";
import assert from "node:assert/strict";
import {
  nirsitConfig,
  nirsitLiteChannel,
  nirsitDevice,
  encodeNirsitByteMarker,
} from "../dist/local/obelab.js";
import { createHealthApi } from "../dist/api/index.js";

test("EYE PC Byte mode rejects truncation,ASCII coercion and undocumented zero markers", () => {
  for (const value of [
    0,
    -1,
    256,
    1.1,
    NaN,
    Infinity,
    "1",
    null,
    undefined,
    1n,
  ])
    assert.throws(() => encodeNirsitByteMarker(value), RangeError);
  assert.deepEqual([...encodeNirsitByteMarker(255)], [255]);
  assert.notEqual(encodeNirsitByteMarker(1), encodeNirsitByteMarker(1));
});
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  config,
  connection,
  descriptor,
  batch,
  uid,
} from "./fixtures/obelab.mjs";
function board(options = {}) {
  const f = connection(options);
  const definition = nirsitDevice(options.config ?? config(), {
    connect: () => f.c,
    ...options.bounds,
  });
  return { ...f, d: createHealthApi({ head: definition }).device("head") };
}
test("all21 manufacturer reference pairings are explicit;model-specific long and short spacing stay distinct", () => {
  const pairs = [
    [1, 1],
    [1, 2],
    [2, 2],
    [1, 5],
    [2, 5],
    [2, 7],
    [3, 5],
    [3, 7],
    [4, 7],
    [3, 9],
    [4, 9],
    [4, 12],
    [5, 9],
    [5, 12],
    [5, 13],
    [1, 3],
    [1, 4],
    [1, 6],
    [5, 11],
    [5, 10],
    [5, 8],
  ];
  for (let i = 0; i < 21; i++)
    for (const model of ["nirsit-lite-adult", "nirsit-lite-kids"]) {
      const r = nirsitLiteChannel(model, i + 1);
      assert.deepEqual([r.sourceIndex, r.detectorIndex], pairs[i]);
      assert.ok(Object.isFrozen(r));
      assert.equal(r.model, model);
      if (i < 15)
        assert.equal(r.separationMm, model.endsWith("adult") ? 30 : 25);
    }
  for (const id of [16, 19])
    assert.equal(nirsitLiteChannel("nirsit-lite-kids", id).separationMm, 8);
});
test("conflicting Kids auxiliary distances and unsupported reference channels remain explicit", () => {
  for (const id of [17, 18, 20, 21]) {
    const r = nirsitLiteChannel("nirsit-lite-kids", id);
    assert.equal(r.separationMm, null);
    assert.equal(r.distanceEvidence, "kids-auxiliary-conflict");
  }
  for (const id of [18, 21])
    assert.equal(
      nirsitLiteChannel("nirsit-lite-adult", id).availability,
      "not-supported-in-reference",
    );
  assert.equal(nirsitLiteChannel("nirsit-lite-adult", 17).separationMm, 20);
  assert.equal(nirsitLiteChannel("nirsit-lite-adult", 18).separationMm, 35);
});
test("reference selector rejects invalid model/channel without device I/O", () => {
  for (const id of [0, 22, -1, 1.5, NaN, "1"])
    assert.throws(() => nirsitLiteChannel("nirsit-lite-adult", id));
  for (const model of ["nirsit", "unknown", "__proto__"])
    assert.throws(() => nirsitLiteChannel(model, 1));
});
test("observed config maps only explicitly selected physical channels and snapshots all declarations", () => {
  const input = config(),
    c = nirsitConfig(input);
  input.channels[0].unit = "changed";
  input.uid = "changed";
  assert.equal(c.uid, uid);
  assert.equal(c.vendor, "OBELAB");
  assert.equal(c.channels[0].unit, "mM");
  assert.equal(c.channels[0].sourceId, "S1");
  assert.equal(c.channels[0].detectorId, "D1");
  assert.equal(c.channels[0].nirsit.separationMm, 30);
  assert.ok(Object.isFrozen(c.channels[0].nirsit));
  const native = nirsitConfig({
    uid,
    model: "nirsit",
    channels: [{ key: "native", quantity: "unknown", unit: "" }],
  });
  assert.equal(native.channels[0].nirsit, undefined);
  assert.equal(native.channels[0].wavelengthNm, undefined);
  assert.equal(native.probe, undefined);
});
test("unsupported or conflicting auto reference mappings reject before opening a source", () => {
  for (const extra of [
    { physicalChannel: 18 },
    { physicalChannel: 21 },
    { sourceId: "other" },
    { detectorId: "other" },
    { nirsit: { fake: true } },
  ]) {
    const c = config();
    Object.assign(c.channels[0], extra);
    assert.throws(() => nirsitConfig(c));
  }
  const c = config();
  c.model = "nirsit";
  assert.throws(() => nirsitConfig(c));
  c.model = "unknown";
  assert.throws(() => nirsitConfig(c));
});
test("declared physical positions must actually exist in a host-supplied probe", () => {
  assert.throws(() =>
    nirsitConfig({
      ...config(),
      probe: { lengthUnit: "mm", sources: [], detectors: [] },
    }),
  );
});
test("construction is inert and common/native data preserve precision,units,all channels,clocks and raw identity", async () => {
  const b = board();
  assert.equal(b.reads(), 0);
  await b.d.start({});
  assert.equal(b.reads(), 0);
  const r = await b.d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.raw, b.raw);
  assert.equal(r.data.nirs.channels[0].values, b.raw.channels[0].values);
  assert.deepEqual([...r.data.nirs.channels[0].values], [0, -1.25]);
  assert.ok(Number.isNaN(r.data.nirs.channels[1].values[0]));
  assert.equal(r.raw.channels.length, 3);
  assert.equal(r.data.nirs.channels.length, 2);
  assert.equal(r.data.nirs.clockId, b.raw.clockId);
  assert.equal(r.data.nirs.timestamps, b.raw.timestamps);
  assert.equal(r.data.nirs.nirs.descriptor.metadata.xml, b.desc.metadata.xml);
  assert.equal(r.raw.native.droppedSamples, null);
  assert.equal(r.data.nirs.nirs.config.channels[1].nirsit.separationMm, 8);
  assert.deepEqual(await b.d.api.connection().clockCorrection(), {
    offsetSeconds: 0.125,
  });
  await b.d.disconnect();
  assert.equal(b.closes(), 1);
});
test("unknown units and all host-declared quantities remain literal;no physiological transform is applied", async () => {
  const c = config(),
    desc = descriptor(),
    raw = batch();
  c.channels[0].quantity = "unknown";
  c.channels[0].unit = "";
  desc.channels[0].unit = "";
  raw.channels[0].unit = "";
  const b = board({ config: c, descriptor: desc, raw });
  await b.d.start({});
  const r = await b.d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels[0].unit, "");
  assert.equal(r.data.nirs.channels[0].nirs.quantity, "unknown");
  assert.deepEqual([...r.raw.channels[0].values], [0, -1.25]);
  await b.d.disconnect();
});
test("UID and actual native units must match;wrong-source readiness cleans up its owner", async () => {
  const desc = descriptor();
  desc.id = "wrong";
  desc.metadata.uid = "wrong";
  const b = board({ descriptor: desc });
  await assert.rejects(b.d.start({}));
  assert.equal(b.closes(), 1);
  const d = descriptor();
  d.channels[0].unit = "different";
  const other = board({ descriptor: d });
  await assert.rejects(other.d.start({}));
  assert.equal(other.closes(), 1);
});
test("wrong sample representation or configured block bounds cannot publish a partial common result", async () => {
  for (const setup of [
    {
      raw: {
        ...batch(),
        channels: [
          { ...batch().channels[0], values: new Float32Array([1, 2]) },
          ...batch().channels.slice(1),
        ],
      },
    },
    { bounds: { maxSamples: 1 } },
  ]) {
    const b = board(setup);
    await b.d.start({});
    assert.equal((await b.d.getNirs()).status, "source-error");
    await b.d.disconnect();
    assert.equal(b.closes(), 1);
  }
});
test("native wire roundtrip retains raw arrays,Unicode,unknown fields and checked reference metadata", async () => {
  const b = board();
  await b.d.start({});
  const r = await b.d.getNirs(),
    copy = decodeHealthWire(encodeHealthWire(r));
  assert.equal(copy.raw.channels.length, 3);
  assert.ok(copy.raw.channels[0].values instanceof Float64Array);
  assert.equal(
    copy.data.nirs.nirs.descriptor.metadata.xml,
    b.desc.metadata.xml,
  );
  assert.equal(copy.data.nirs.nirs.config.channels[0].nirsit.channel, 1);
  await b.d.disconnect();
});
