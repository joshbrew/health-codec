import test from "node:test";
import assert from "node:assert/strict";
import {
  snapshotTmsiApexStructure,
  snapshotTmsiApexChunk,
  validateTmsiApexDescriptor,
  tmsiApexSourceDevice,
} from "../dist/local/tmsi-apex.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  structure,
  metadata,
  chunk,
  impedance,
  connection,
} from "./fixtures/tmsi-apex.mjs";
const code = (c) => (e) => e.code === c;
test("packed DTO widths fixed bytes and exact float32 coefficients reject coercion", () => {
  const c = structure("TMSiChannelMetadata");
  c.Unitconva = 1.25;
  c.Unitconvb = -0;
  const s = snapshotTmsiApexStructure(c, "TMSiChannelMetadata");
  assert.equal(s.Unitconva, 1.25);
  assert.ok(Object.is(s.Unitconvb, -0));
  for (const bad of [
    { ...c, Unitconva: 1.1 },
    { ...c, ChanIdx: 65536 },
    { ...c, UnitName: new Uint8Array(1) },
  ])
    assert.throws(() => snapshotTmsiApexStructure(bad, "TMSiChannelMetadata"));
  let invoked = 0;
  Object.defineProperty(c, "ChanIdx", {
    enumerable: true,
    get() {
      invoked++;
      return 0;
    },
  });
  assert.throws(() => snapshotTmsiApexStructure(c, "TMSiChannelMetadata"));
  assert.equal(invoked, 0);
});
test("signal deinterleaving retains disabled rows NaN payloads counters and negative zero", () => {
  const input = chunk(),
    r = snapshotTmsiApexChunk(input, metadata());
  input.samples.fill(9);
  assert.equal(r.rows.length, 4);
  assert.equal(r.metadata.descriptor.channels[1].ChanDivider, -1);
  assert.equal(r.words[1][0], 0x7fc12345);
  assert.deepEqual([...r.words[3]], [0xffffffff, 0x1000001]);
  assert.ok(Object.is(r.rows[0][0], -0));
  assert.equal(r.words[0].buffer, r.rows[0].buffer);
});
test("complex impedance keeps per-record IDs signs ordering duplicates and unknown metadata", () => {
  const input = impedance(),
    r = snapshotTmsiApexChunk(input, metadata("impedance"));
  input.packedRecords.fill(0);
  assert.deepEqual([...r.records.channelIndices], [3, 8, 65535, 3]);
  assert.deepEqual([...r.records.real], [-32768, -2, 7, 1]);
  assert.deepEqual([...r.records.imaginary], [32767, 3, -9, -1]);
  assert.deepEqual([...r.records.knownMetadata], [1, 1, 0, 1]);
  assert.equal(r.packedRecords[0], 3);
});
test("source mode native tag sequence and metadata counts are enforced", () => {
  assert.throws(
    () =>
      snapshotTmsiApexChunk(
        chunk({ source: { ...source, deviceId: "other" } }),
        metadata(),
      ),
    code("ownership"),
  );
  assert.throws(
    () => snapshotTmsiApexChunk(chunk({ dataType: 3 }), metadata()),
    code("format"),
  );
  assert.throws(
    () => snapshotTmsiApexChunk(chunk(), metadata(), {}, 0),
    code("sequence"),
  );
  assert.throws(() =>
    snapshotTmsiApexChunk(
      impedance({ recordsPerSet: 4 }),
      metadata("impedance"),
    ),
  );
  const m = metadata();
  m.descriptor.channels[1].ChanIdx = 8;
  assert.throws(() => validateTmsiApexDescriptor(m.descriptor));
});
test("shared detached oversized backing and wrong-width arrays fail before allocation", () => {
  for (const samples of [
    new Float64Array(8),
    new Float32Array(new SharedArrayBuffer(32)),
  ])
    assert.throws(
      () => snapshotTmsiApexChunk(chunk({ samples }), metadata()),
      code("format"),
    );
  const samples = new Float32Array(new ArrayBuffer(2048), 0, 8);
  assert.throws(
    () =>
      snapshotTmsiApexChunk(chunk({ samples }), metadata(), {
        maxRetainedBytes: 1024,
      }),
    code("capacity"),
  );
  assert.throws(
    () => snapshotTmsiApexChunk(chunk(), metadata(), { maxValues: 7 }),
    code("capacity"),
  );
  const b = new ArrayBuffer(32),
    f = new Float32Array(b);
  structuredClone(b, { transfer: [b] });
  assert.throws(() => snapshotTmsiApexChunk(chunk({ samples: f }), metadata()));
});
test("impedance decoded arrays count in total storage bound", () => {
  const packedRecords = new Uint8Array(1200);
  assert.throws(
    () =>
      snapshotTmsiApexChunk(
        impedance({ sampleCount: 100, packedRecords }),
        metadata("impedance"),
        { maxRetainedBytes: 2400 },
      ),
    code("capacity"),
  );
});
test("common typed projection uses native IDs and private metadata snapshot", async () => {
  const c = connection(),
    b = createHealthApi({
      b: tmsiApexSourceDevice({ eeg: [8] }, { source, connect: () => c }),
    }).device("b");
  await b.start({});
  try {
    const p = await b.getProfile();
    p.data.profile.descriptor.channels[0].UnitName.fill(99);
    const r = await b.getEeg();
    assert.equal(r.data.eeg.channels[0].declaredUnit, "V");
    assert.equal(r.data.eeg.channels[0].channelIndex, 8);
    assert.equal(r.data.eeg.channels[0].sampleRateHz, 1000);
    assert.equal(r.data.eeg.channels[0].values, r.raw.rows[0]);
    assert.equal(r.data.eeg.unit, "device-native");
  } finally {
    await b.disconnect();
  }
  assert.equal(c.closed, true);
});
test("disabled positional status and impedance rows cannot be claimed as generic EEG", async () => {
  for (const [ids, m] of [
    [[3], metadata()],
    [[1], metadata()],
    [[12], metadata()],
    [[8], metadata("impedance")],
  ]) {
    const c = connection(m),
      b = createHealthApi({
        b: tmsiApexSourceDevice({ eeg: ids }, { source, connect: () => c }),
      }).device("b");
    await assert.rejects(b.start({}));
    assert.equal(c.closed, true);
  }
  const c = connection(),
    d = tmsiApexSourceDevice({ eeg: [8] }, { source, connect: () => c }),
    api = createHealthApi({ a: d, b: d });
  await api.device("a").start({});
  await assert.rejects(api.device("b").start({}));
  await api.device("a").disconnect();
});
