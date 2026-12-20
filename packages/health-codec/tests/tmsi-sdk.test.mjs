import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  tmsiSdkChannelTypes,
  tmsiSdkSourceDevice,
  validateTmsiSdkMetadata,
  snapshotTmsiSdkSampleData,
} from "../dist/local/tmsi-sdk.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  source,
  metadata,
  channel,
  chunk,
  connection,
} from "./fixtures/tmsi-sdk.mjs";
const code = (c) => (e) => e.code === c;
const board = (selection, c, extra = {}) =>
  createHealthApi({
    b: tmsiSdkSourceDevice(selection, { source, connect: () => c, ...extra }),
  }).device("b");
const snapshot = (m = metadata(), r = chunk(m), limits = {}, previous) =>
  snapshotTmsiSdkSampleData(r, m, limits, previous);

test("SDK enum/data layouts match pinned source facts without importing a vendor module", async () => {
  const audit = JSON.parse(
    await readFile(
      new URL("../evidence/audits/tmsi-sdk-source-audit.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(audit.commit, "a681b36e4ba7eb8c64a78453f740fad654dc1627");
  assert.equal(audit.vendorImported, false);
  assert.deepEqual(
    Object.values(tmsiSdkChannelTypes),
    Object.values(audit.enums.ChannelType),
  );
  assert.deepEqual(audit.sampleDataFields, [
    "num_sample_sets",
    "num_samples_per_sample_set",
    "samples",
  ]);
});
test("metadata is an immutable complete active-order snapshot with exact native identity/rates/unknown types", () => {
  const m = metadata(),
    v = validateTmsiSdkMetadata(m, source);
  m.channels[0].name = "changed";
  m.source.targetUserId = "changed";
  assert.equal(v.channels[0].name, "same-label");
  assert.equal(v.source.targetUserId, "owner");
  assert.equal(v.serialNumber, 4294967295);
  assert.equal(v.channels[1].sampleRateHz, 1000);
  assert.equal(v.channels[4].channelType, 65535);
  assert.ok(Object.isFrozen(v.channels[0]));
});
test("interleaved SampleData and every row are owned with exact doubles,uint32 counters,nonfinite/signed-zero values", () => {
  const r = chunk(),
    v = snapshot(metadata(), r),
    original = v.sampleData.samples.slice();
  r.sampleData.samples.fill(99);
  assert.deepEqual(v.sampleData.samples, original);
  assert.equal(v.rows.length, 5);
  assert.equal(v.rows[3][0], 4294967295);
  assert.equal(v.rows[3][3], 16777217);
  assert.ok(Object.is(v.rows[0][0], -0));
  assert.ok(Number.isNaN(v.rows[0][1]));
  assert.equal(v.rows[0][2], Infinity);
  assert.equal(v.rows[0][3], Number.MIN_VALUE);
  assert.equal(v.impedance, null);
});
test("SAGA impedance is explicitly native scalar data,not silently relabeled volts/ohms", () => {
  const m = metadata({ mode: "impedance", sampleSetRateHz: null });
  const v = snapshot(m);
  assert.equal(v.impedance.model, "saga");
  assert.equal(v.impedance.unit, "device-native");
  assert.equal(v.impedance.channels[1].values, v.rows[1]);
  assert.equal(v.metadata.channels[0].unit, "µV");
});
test("APEX impedance retains ordered real/imaginary pairs,independent units,and signed source values", () => {
  const m = metadata({
      model: "apex",
      mode: "impedance",
      channels: [
        {
          channelIndex: 8,
          name: "C3",
          realUnit: "kOhm",
          imaginaryUnit: "source-im",
        },
        {
          channelIndex: 3,
          name: "C4",
          realUnit: "source-re",
          imaginaryUnit: "kOhm",
        },
      ],
    }),
    r = chunk(m);
  r.sampleData.samples.set([-32768, 32767, -2, 3]);
  const v = snapshot(m, r);
  assert.equal(v.impedance.model, "apex");
  assert.equal(v.impedance.channels[0].real, v.rows[0]);
  assert.equal(v.impedance.channels[0].imaginary, v.rows[1]);
  assert.equal(v.rows[0][0], -32768);
  assert.equal(v.rows[1][0], 32767);
  assert.equal(v.impedance.channels[0].channel.imaginaryUnit, "source-im");
});
test("bad model/mode/source,missing metadata,duplicate native indices and complex row widths fail", () => {
  for (const patch of [
    { model: "guessed" },
    { mode: "EEG" },
    { acquisition: "assumed-live" },
    { sampleSetRateHz: 0 },
    { serialNumber: 4294967296 },
    { channels: [channel(0), channel(0)] },
  ])
    assert.throws(() => snapshot(metadata(patch)));
  const m = metadata();
  delete m.channels[0].reference;
  assert.throws(() => snapshot(m));
  assert.throws(
    () =>
      snapshot(
        metadata(),
        chunk(metadata(), { source: { ...source, deviceId: "other" } }),
      ),
    code("ownership"),
  );
  const r = chunk();
  r.sampleData.num_samples_per_sample_set = 4;
  assert.throws(() => snapshot(metadata(), r), code("format"));
});
test("shape,dtype,sample/value/backing/output budgets are checked before allocating rows", () => {
  assert.throws(
    () => snapshot(metadata(), chunk(), { maxSamples: 3 }),
    code("capacity"),
  );
  assert.throws(
    () => snapshot(metadata(), chunk(), { maxValues: 19 }),
    code("capacity"),
  );
  const r = chunk();
  r.sampleData.samples = new Float64Array(new ArrayBuffer(2048), 0, 20);
  assert.throws(
    () => snapshot(metadata(), r, { maxRetainedBytes: 1024 }),
    code("capacity"),
  );
  const wide = metadata({
    channels: Array.from({ length: 20 }, (_, i) => channel(i)),
  });
  assert.throws(
    () => snapshot(wide, chunk(wide), { maxRetainedBytes: 1024 }),
    code("capacity"),
  );
  const wrong = chunk();
  wrong.sampleData.samples = new Float32Array(20);
  assert.throws(() => snapshot(metadata(), wrong), code("format"));
  const shared = chunk();
  shared.sampleData.samples = new Float64Array(new SharedArrayBuffer(160));
  assert.throws(() => snapshot(metadata(), shared), code("format"));
});
test("accessors/sparse arrays fail without execution;typed-array overrides are ignored through intrinsics", () => {
  let invoked = 0;
  const m = metadata();
  Object.defineProperty(m, "serialNumber", {
    enumerable: true,
    get() {
      invoked++;
      return 1;
    },
  });
  assert.throws(() => snapshot(m));
  assert.equal(invoked, 0);
  const sparse = metadata();
  delete sparse.channels[1];
  assert.throws(() => snapshot(sparse));
  const r = chunk();
  Object.defineProperty(r.sampleData.samples, "buffer", {
    get() {
      invoked++;
      throw Error("do not call");
    },
  });
  Object.defineProperty(r.sampleData.samples, Symbol.iterator, {
    value() {
      invoked++;
      throw Error();
    },
  });
  assert.equal(snapshot(metadata(), r).rows[3][0], 4294967295);
  assert.equal(invoked, 0);
});
test("host sequence is strictly increasing;native counters/repeats/regressions and receipt time are untouched", () => {
  const r = chunk();
  assert.throws(() => snapshot(metadata(), r, {}, 0), code("sequence"));
  assert.throws(
    () => snapshot(metadata(), { ...r, receivedTimeNs: 1 }),
    code("format"),
  );
  const v = snapshot(metadata(), { ...r, sequence: 9 }, {}, 7);
  assert.deepEqual([...v.rows[3]], [4294967295, 0, 0, 16777217]);
  assert.equal(v.receivedTimeNs, r.receivedTimeNs);
});
test("registration is inert and literal selection determines available familiar getters", async () => {
  let starts = 0;
  const c = connection(),
    b = board({ eeg: [0], emg: [1] }, c, {
      connect: () => {
        starts++;
        return c;
      },
    });
  assert.equal(starts, 0);
  assert.equal(typeof b.getEeg, "function");
  assert.equal(typeof b.getEmg, "function");
  await b.start({});
  assert.equal(starts, 1);
  assert.equal((await b.getProfile()).data.profile.channels.length, 5);
  assert.equal(c.reads, 0);
  await b.disconnect();
});
test("common projection shares owned rows,keeps per-channel units/rates and concrete native tools", async () => {
  const c = connection(),
    b = board({ eeg: [1, 0] }, c);
  await b.start({});
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.metric, "eeg");
  assert.equal(r.data.eeg.channels[0].values, r.raw.rows[1]);
  assert.equal(r.data.eeg.channels[0].sampleRateHz, 1000);
  assert.equal(r.data.eeg.channels[0].unit, "mV");
  assert.equal(r.data.eeg.stateRows[1].values, r.raw.rows[3]);
  assert.equal(b.api.connection().diagnostics().native, "retained");
  await b.disconnect();
});
test("every metric consumes the single source cursor and counter precision remains above float32", async () => {
  const m = metadata(),
    c = connection(m, [chunk(m), chunk(m, { sequence: 1 })]),
    b = board({ eeg: [0], emg: [1] }, c);
  await b.start({});
  assert.equal((await b.getEeg()).raw.sequence, 0);
  assert.equal((await b.getEmg()).raw.sequence, 1);
  assert.equal(c.reads, 2);
  await b.disconnect();
});
test("impedance/status/counter/unknown rows cannot silently become voltage physiological getters", async () => {
  for (const [selection, m] of [
    [{ eeg: [0] }, metadata({ mode: "impedance" })],
    [{ eeg: [12] }, metadata()],
    [{ emg: [15] }, metadata()],
    [{ ecg: [100] }, metadata()],
    [{ eeg: [0] }, metadata({model:"apex",channels:[channel(0,1,{channelDivider:-1,sampleRateHz:2000})]})],
  ]) {
    const c = connection(m),
      b = board(selection, c);
    await assert.rejects(b.start({}));
    assert.equal(c.reads, 0);
    assert.equal(c.closes, 1);
  }
  const c = connection(metadata({ mode: "impedance" })),
    b = board({}, c);
  await b.start({});
  assert.equal((await b.getProfile()).data.profile.mode, "impedance");
  await b.disconnect();
});
test("selection duplicates,competing metrics and setup runtime overrides reject before opening", async () => {
  assert.throws(
    () => board({ eeg: [0], emg: [0] }, connection()),
    code("input"),
  );
  assert.throws(() => board({ eeg: [0, 0] }, connection()), code("input"));
  let starts = 0;
  const b = board({ eeg: [0] }, connection(), {
    connect: () => {
      starts++;
      return connection();
    },
  });
  await assert.rejects(b.start({ serialNumber: 1 }));
  assert.equal(starts, 0);
});
test("one connection cannot be borrowed or reopened,and failed reads close only the owning source", async () => {
  const c = connection(),
    first = board({ eeg: [0] }, c),
    second = board({ eeg: [0] }, c);
  await first.start({});
  await assert.rejects(second.start({}));
  assert.equal(c.closes, 0);
  assert.equal((await first.getEeg()).status, "ok");
  await first.disconnect();
  const broken = connection(metadata(), [Error("source failed")]),
    b = board({ eeg: [0] }, broken);
  await b.start({});
  const result = await b.getEeg();
  assert.equal(result.status, "source-error");
  await b.disconnect();
  assert.equal(broken.closes, 1);
});
test("idle reads remain exclusive and abort closes the owned source with no added polling service", async () => {
  const c = connection(metadata(), []),
    b = board({ eeg: [0] }, c, { emptyPollMs: 5, maxEmptyPollMs: 10 });
  await b.start({});
  const controller = new AbortController();
  const waiting = b.getEeg({ signal: controller.signal });
  await new Promise((r) => setTimeout(r, 2));
  try {
    const busy = await b.getEeg();
    assert.equal(busy.status, "source-error");
  } finally {
    controller.abort();
    await waiting;
    await b.disconnect();
  }
  assert.equal(c.closes, 1);
});
test("canonical wire preserves converted Float64 rows,original interleaving and exceptional values", () => {
  const r = snapshot(),
    copy = decodeHealthWire(encodeHealthWire(r));
  assert.ok(copy.sampleData.samples instanceof Float64Array);
  assert.equal(copy.rows[3][3], 16777217);
  assert.equal(copy.metadata.serialNumber, 4294967295);
  assert.ok(Object.is(copy.rows[0][0], -0));
  assert.ok(Number.isNaN(copy.rows[0][1]));
});
