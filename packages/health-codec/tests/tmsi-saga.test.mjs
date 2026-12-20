import test from "node:test";
import assert from "node:assert/strict";
import {
  snapshotTmsiSagaStructure,
  snapshotTmsiSagaChunk,
  snapshotTmsiSagaNativeChunk,
  tmsiSagaSourceDevice,
} from "../dist/local/tmsi-saga.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  metadata,
  chunk,
  structure,
  connection,
} from "./fixtures/tmsi-saga.mjs";
const code = (c) => (e) => e.code === c;
const board = (s, c) =>
  createHealthApi({
    b: tmsiSagaSourceDevice(s, { source, connect: () => c }),
  }).device("b");
test("packed DTO snapshots check signed/unsigned widths,fixed capacities,unknown keys and accessors", () => {
  const c = structure("TMSiDevBatReport");
  c.BatAverageCurrent = -32768;
  assert.equal(
    snapshotTmsiSagaStructure(c, "TMSiDevBatReport").BatAverageCurrent,
    -32768,
  );
  assert.throws(() =>
    snapshotTmsiSagaStructure({ ...c, BatVoltage: 32768 }, "TMSiDevBatReport"),
  );
  const ch = structure("TMSiDevChDesc");
  ch.UnitName = new Uint8Array(9);
  assert.throws(() => snapshotTmsiSagaStructure(ch, "TMSiDevChDesc"));
  let invoked = 0;
  Object.defineProperty(c, "BatID", {
    enumerable: true,
    get() {
      invoked++;
      return 0;
    },
  });
  assert.throws(() => snapshotTmsiSagaStructure(c, "TMSiDevBatReport"));
  assert.equal(invoked, 0);
});
test("raw-word deinterleaving preserves exact NaN payloads,statuses,counters,negative zero and subnormals", () => {
  const input = chunk(),
    r = snapshotTmsiSagaChunk(input, metadata());
  input.samples.fill(9);
  assert.deepEqual([...r.words[3]], [0xffffffff, 0x1000001]);
  assert.equal(r.words[1][0], 0x7fc12345);
  assert.ok(Number.isNaN(r.rows[1][0]));
  assert.ok(Object.is(r.rows[0][0], -0));
  assert.equal(r.words[1].buffer, r.rows[1].buffer);
  assert.equal(r.words[1][1], 1);
});
test("metadata mode/order/count/source/type and sequence drift fail before raw data escapes", () => {
  const m = metadata();
  m.activeChannelIndices = [1, 0, 2, 3];
  assert.throws(() => snapshotTmsiSagaChunk(chunk(), m));
  assert.throws(
    () => snapshotTmsiSagaChunk(chunk({ dataType: 3 }), metadata()),
    code("format"),
  );
  assert.throws(() =>
    snapshotTmsiSagaNativeChunk(chunk(), { ...metadata(), mode: "wrong" }),
  );
  assert.throws(
    () =>
      snapshotTmsiSagaChunk(
        chunk({ source: { ...source, deviceId: "other" } }),
        metadata(),
      ),
    code("ownership"),
  );
  assert.throws(
    () => snapshotTmsiSagaChunk(chunk(), metadata(), {}, 0),
    code("sequence"),
  );
});
test("input backing and combined output-array budgets exclude shared/detached/wrong-width buffers", () => {
  assert.throws(
    () =>
      snapshotTmsiSagaChunk(
        chunk({ samples: new Float64Array(8) }),
        metadata(),
      ),
    code("format"),
  );
  assert.throws(
    () =>
      snapshotTmsiSagaChunk(
        chunk({ samples: new Float32Array(new SharedArrayBuffer(32)) }),
        metadata(),
      ),
    code("format"),
  );
  assert.throws(
    () =>
      snapshotTmsiSagaChunk(
        chunk({ samples: new Float32Array(new ArrayBuffer(2048), 0, 8) }),
        metadata(),
        { maxRetainedBytes: 1024 },
      ),
    code("capacity"),
  );
  assert.throws(
    () => snapshotTmsiSagaChunk(chunk(), metadata(), { maxValues: 7 }),
    code("capacity"),
  );
});
test("common getters share raw owned rows and label native data without silently redoing Python scaling", async () => {
  const c = connection(),
    b = board({ eeg: [0], emg: [1] }, c);
  await b.start({});
  const profile = await b.getProfile();
  profile.data.profile.descriptor.channels[0].UnitName.fill(88);
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0].values, r.raw.rows[0]);
  assert.equal(r.data.eeg.channels[0].words, r.raw.words[0]);
  assert.equal(r.data.eeg.unit, "device-native");
  assert.equal(r.data.eeg.channels[0].declaredUnit, "V");
  assert.equal(r.data.eeg.channels[0].sampleRateHz, 4000);
  await b.disconnect();
});
test("impedance/raw AUX remain available but are not mislabeled as ExG waveforms", async () => {
  const m = metadata();
  m.mode = "impedance";
  m.activeChannelIndices = [0, 2, 3];
  const c = connection(m, []),
    b = board({ eeg: [0] }, c);
  await assert.rejects(b.start({}));
  assert.equal(c.closes, 1);
  const c2 = connection(),
    b2 = board({ emg: [4] }, c2);
  await assert.rejects(b2.start({}));
  assert.equal(c2.closes, 1);
});
test("owned descriptor byte snapshots cannot mutate subsequent reading maps or native attribution", () => {
  const m = metadata(),
    a = snapshotTmsiSagaChunk(chunk(), m);
  a.metadata.descriptor.channels[0].UnitName.fill(77);
  a.metadata.activeChannelIndices.reverse();
  const b = snapshotTmsiSagaChunk(chunk({ sequence: 1 }), m);
  assert.equal(b.metadata.descriptor.channels[0].UnitName[0], 86);
  assert.deepEqual(b.metadata.activeChannelIndices, [0, 1, 2, 3]);
});
test("two handles cannot borrow the same C source or steal each other's cleanup", async () => {
  const c = connection(),
    a = board({ eeg: [0] }, c),
    b = board({ eeg: [0] }, c);
  await a.start({});
  await assert.rejects(b.start({}));
  assert.equal(c.closes, 0);
  await a.disconnect();
  assert.equal(c.closes, 1);
});
