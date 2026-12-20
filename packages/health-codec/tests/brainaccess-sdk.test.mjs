import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  brainAccessSdkChannels,
  brainAccessSdkSourceDevice,
  validateBrainAccessSdkMetadata,
  snapshotBrainAccessSdkChunk,
} from "../dist/local/brainaccess-sdk.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  metadata,
  chunk,
  connection,
  source,
} from "./fixtures/brainaccess-sdk.mjs";
const code = (c) => (e) => e.code === c;
const snap = (m = metadata()) => validateBrainAccessSdkMetadata(m, source);
const board = (selection, c, opts = {}) =>
  createHealthApi({
    board: brainAccessSdkSourceDevice(selection, {
      source,
      connect: () => c,
      ...opts,
    }),
  }).device("board");

test("SDK source facts and native IDs match pinned public source without an SDK import", async () => {
  const audit = JSON.parse(
    await readFile(
      new URL("../evidence/audits/brainaccess-sdk-source-audit.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(audit.version, "3.6.1");
  assert.equal(audit.vendorPackageImported, false);
  for (const [key, native] of Object.entries({
    sampleNumber: "SAMPLE_NUMBER",
    electrodeMeasurement: "ELECTRODE_MEASUREMENT",
    electrodeContactP: "ELECTRODE_CONTACT_P",
    electrodeContact: "ELECTRODE_CONTACT",
    electrodeContactN: "ELECTRODE_CONTACT_N",
    digitalInput: "DIGITAL_INPUT",
    gyroscope: "GYROSCOPE",
    accelerometer: "ACCELEROMETER",
    streaming: "STREAMING",
  }))
    assert.equal(brainAccessSdkChannels[key], audit.channelIds[native]);
  assert.deepEqual(audit.callbackTypeCodes, [
    "float32",
    "uint8",
    "size_t",
    "float64",
  ]);
  assert.equal(audit.sourceDefects.startCallbackLockMismatch, true);
  assert.equal(audit.sourceDefects.stopCallbackLockMismatch, true);
});
test("metadata snapshots exact uint64 serials,observed row IDs and immutable nested identity", () => {
  const m = metadata(),
    v = snap(m);
  m.deviceInfo.model = 1;
  m.channels[0].index = 10;
  assert.equal(v.deviceInfo.model, 2);
  assert.equal(v.channels[0].index, 0);
  assert.equal(v.deviceInfo.serialNumber, 18446744073709551615n);
  assert.ok(
    Object.isFrozen(v) &&
      Object.isFrozen(v.deviceInfo) &&
      Object.isFrozen(v.channels[0]),
  );
});
test("bad identity,versions,missing/duplicate/shifted rows and unsupported schemas fail visibly", () => {
  for (const patch of [
    { sdkVersion: "3.6.0" },
    { sizeTBits: 16 },
    { measurementMode: "impedance-kohm" },
    { sampleRateHz: 123 },
  ])
    assert.throws(() => snap(metadata(patch)));
  const wrong = metadata();
  wrong.source.targetUserId = "other";
  assert.throws(() => snap(wrong), code("ownership"));
  for (const mutate of [
    (m) => (m.channels[1].index = 0),
    (m) => (m.channels[1].channelId = 0),
    (m) => (m.deviceInfo.serialNumber = 9007199254740992),
    (m) => (m.coreVersion.patch = 256),
    (m) => (m.features.gyroscope = 1),
    (m) => (m.channels[0].dtype = "uint64"),
  ]) {
    const m = metadata();
    mutate(m);
    assert.throws(() => snap(m));
  }
});
test("all callback widths,counter wraps/nonfinite/subnormal signals,contact,digital and unknown rows survive once-owned snapshots", () => {
  const m = snap(),
    c = chunk(),
    r = snapshotBrainAccessSdkChunk(c, m);
  assert.equal(r.rows[0][0], 18446744073709551615n);
  assert.deepEqual([...r.rows[0]], [18446744073709551615n, 0n, 0n, 2n]);
  assert.ok(Object.is(r.rows[1][0], -0));
  assert.ok(Number.isNaN(r.rows[1][1]));
  assert.equal(r.rows[1][2], Infinity);
  assert.equal(r.rows[2][3], Number.MIN_VALUE);
  assert.equal(r.rows[6][2], 255);
  assert.equal(r.rows.length, 15);
  assert.ok(r.rows[14] instanceof Float64Array);
  c.rows[1].fill(42);
  assert.ok(Number.isNaN(r.rows[1][1]));
  assert.notEqual(r.rows[1].buffer, c.rows[1].buffer);
});
test("32-bit size_t remains Uint32Array instead of a lossy float or invented uint64 source", () => {
  const raw = metadata({ sizeTBits: 32 });
  raw.deviceInfo.serialNumber = 4294967295n;
  const m = snap(raw),
    r = snapshotBrainAccessSdkChunk(chunk(raw), m);
  assert.ok(r.rows[0] instanceof Uint32Array);
  assert.equal(r.rows[0][0], 4294967295);
  assert.throws(() => snapshotBrainAccessSdkChunk(chunk(), m), code("format"));
});
test("callback shape/dtypes,binary native states,sequence and source mismatches fail before delivery", () => {
  const m = snap();
  for (const mutate of [
    (c) => c.rows.pop(),
    (c) => (c.rows[1] = new Float64Array(4)),
    (c) => (c.rows[0] = new Float64Array(4)),
    (c) => (c.rows[3][2] = 2),
    (c) => (c.rows[13][2] = 255),
    (c) => (c.rows[2] = new Float64Array(3)),
    (c) => (c.receivedTimeNs = 12),
  ]) {
    const c = chunk();
    mutate(c);
    assert.throws(() => snapshotBrainAccessSdkChunk(c, m));
  }
  assert.throws(
    () => snapshotBrainAccessSdkChunk(chunk(), m, {}, 0),
    code("sequence"),
  );
  const c = chunk();
  c.source.deviceId = "other";
  assert.throws(() => snapshotBrainAccessSdkChunk(c, m), code("ownership"));
});
test("input backing memory,aggregate values,sample and output budgets are bounded before copying", () => {
  const m = snap(),
    c = chunk();
  c.rows[1] = new Float32Array(new ArrayBuffer(2 * 1024 * 1024), 0, 4);
  assert.throws(
    () => snapshotBrainAccessSdkChunk(c, m, { maxRetainedBytes: 1024 }),
    code("capacity"),
  );
  assert.throws(
    () => snapshotBrainAccessSdkChunk(chunk(), m, { maxValues: 59 }),
    code("capacity"),
  );
  assert.throws(
    () => snapshotBrainAccessSdkChunk(chunk(), m, { maxSamples: 3 }),
    code("capacity"),
  );
  assert.throws(
    () => snapshotBrainAccessSdkChunk(chunk(), m, { maxRetainedBytes: 0 }),
    code("capacity"),
  );
});
test("accessors,holes,shared buffers and typed-view overrides are rejected without executing getters", () => {
  let unsafeReads = 0;
  const unsafeMeta = metadata();
  Object.defineProperty(unsafeMeta, "source", {
    enumerable: true,
    get() {
      unsafeReads++;
      return source;
    },
  });
  assert.throws(() => snapshotBrainAccessSdkChunk(chunk(), unsafeMeta));
  const unsafeLimits = {
    get maxSamples() {
      unsafeReads++;
      return 4096;
    },
  };
  assert.throws(() =>
    snapshotBrainAccessSdkChunk(chunk(), snap(), unsafeLimits),
  );
  assert.equal(unsafeReads, 0);
  let calls = 0;
  const c = chunk();
  Object.defineProperty(c, "rows", {
    enumerable: true,
    get() {
      calls++;
      return [];
    },
  });
  assert.throws(() => snapshotBrainAccessSdkChunk(c, snap()));
  assert.equal(calls, 0);
  const a = chunk();
  delete a.rows[2];
  assert.throws(() => snapshotBrainAccessSdkChunk(a, snap()));
  const b = chunk();
  b.rows[1] = new Float32Array(new SharedArrayBuffer(16));
  assert.throws(() => snapshotBrainAccessSdkChunk(b, snap()));
  const d = chunk();
  Object.defineProperty(d.rows[1], "length", { value: 4 });
  assert.throws(() => snapshotBrainAccessSdkChunk(d, snap()));
});
test("registration is inert,common setup cannot change source,and literal selection determines getters", async () => {
  let opens = 0;
  const c = connection(),
    definition = brainAccessSdkSourceDevice(
      { eeg: [1] },
      {
        source,
        connect: () => {
          opens++;
          return c;
        },
      },
    );
  assert.equal(opens, 0);
  assert.equal(definition.getGyroscope, undefined);
  await assert.rejects(
    definition.setup(
      { deviceId: "other" },
      { signal: new AbortController().signal },
    ),
  );
  assert.equal(opens, 0);
  const b = createHealthApi({ b: definition }).device("b");
  await b.start({});
  assert.equal(opens, 1);
  await b.disconnect();
});
test("common waveform projection shares owned raw arrays,keeps native counters and concrete native methods", async () => {
  const c = connection(),
    b = board({ eeg: [2, 1], emg: [1] }, c);
  await b.start({});
  const p = await b.getProfile();
  assert.equal(c.reads, 0);
  assert.equal(p.data.profile.deviceInfo.serialNumber, 18446744073709551615n);
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0].values, r.raw.rows[2]);
  assert.equal(r.data.eeg.sampleNumbers, r.raw.rows[0]);
  assert.equal(r.data.eeg.streaming, r.raw.rows[13]);
  assert.deepEqual(
    r.data.eeg.channels.map((c) => c.channelId),
    [2, 1],
  );
  assert.equal(r.data.eeg.clock, "host-monotonic-receipt-no-utc");
  assert.deepEqual(b.api.connection().diagnostics(), { native: "preserved" });
  await b.disconnect();
  assert.equal(c.closes, 1);
});
test("successive metrics consume successive callback chunks and preserve mode/row ownership", async () => {
  const m = metadata({ measurementMode: "test-signal" }),
    c = connection(m, [chunk(m), chunk(m, { sequence: 1 })]),
    b = board({ eeg: [1], accelerometer: true, gyroscope: true }, c);
  await b.start({});
  assert.equal((await b.getEeg()).data.eeg.measurementMode, "test-signal");
  const r = await b.getGyroscope();
  assert.equal(r.data.gyroscope.sequence, 1);
  assert.equal(r.data.gyroscope.unit, "device-native");
  assert.equal(r.data.gyroscope.x, r.raw.rows[7]);
  await b.disconnect();
});
test("impedance excitation and unknown mode cannot masquerade as physiological waveform getters", async () => {
  for (const measurementMode of ["unknown", "impedance-excitation"]) {
    const c = connection(metadata({ measurementMode })),
      b = board({ eeg: [1] }, c);
    await assert.rejects(b.start({}));
    assert.equal(c.closed, true);
  }
  const c = connection(metadata({ measurementMode: "impedance-excitation" })),
    b = board({}, c);
  await b.start({});
  assert.equal(
    (await b.getProfile()).data.profile.measurementMode,
    "impedance-excitation",
  );
  assert.equal((await b.api.connection().read()).rows.length, 15);
  await b.disconnect();
});
test("missing native sensor capabilities or selected row maps fail readiness and close the owned connection", async () => {
  const limited = metadata();
  limited.features.electrodeCount = 1;
  const limitedSource = connection(limited);
  await assert.rejects(board({ eeg: [2] }, limitedSource).start({}));
  assert.equal(limitedSource.closed, true);
  const m = metadata();
  m.features.gyroscope = false;
  const c = connection(m),
    b = board({ gyroscope: true }, c);
  await assert.rejects(b.start({}));
  assert.equal(c.closed, true);
  const other = connection(),
    missing = board({ eeg: [12] }, other);
  await assert.rejects(missing.start({}));
  assert.equal(other.closed, true);
});
test("one exclusive common data cursor and one-use connection ownership reject borrowed sources without closing them", async () => {
  const c = connection(),
    b = board({ eeg: [1] }, c),
    borrowed = board({ eeg: [1] }, c);
  await b.start({});
  await assert.rejects(borrowed.start({}));
  assert.equal(c.closed, false);
  assert.equal(c.closes, 0);
  await b.disconnect();
  await assert.rejects(borrowed.start({}));
});
test("failed readiness,invalid chunks and regressing host delivery sequences close owned sources", async () => {
  const c = connection();
  c.ready = Promise.reject(Error("failed"));
  await assert.rejects(board({ eeg: [1] }, c).start({}));
  assert.equal(c.closed, true);
  const m = metadata(),
    other = connection(m, [
      chunk(m, { sequence: 2 }),
      chunk(m, { sequence: 1 }),
    ]),
    b = board({ eeg: [1] }, other);
  await b.start({});
  await b.getEeg();
  assert.equal((await b.getEeg()).status, "source-error");
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(other.closed, true);
});
test("empty callback pulls use existing backoff and explicit disconnect retains the original close report", async () => {
  const m = metadata(),
    c = connection(m, [null, chunk(m)]),
    d = brainAccessSdkSourceDevice(
      { eeg: [1] },
      { source, connect: () => c, emptyPollMs: 1, maxEmptyPollMs: 1 },
    ),
    b = createHealthApi({ b: d }).device("b");
  await b.start({});
  await b.getEeg();
  assert.equal(c.reads, 2);
  assert.equal(d.api.stats().emptyPulls, 1);
  await b.disconnect();
  assert.equal(d.api.lastCloseResult.nativeStopped, false);
});
test("canonical existing wire preserves all SDK row dtypes,bigint counters,NaN and profile provenance", () => {
  const raw = snapshotBrainAccessSdkChunk(chunk(), snap()),
    restored = decodeHealthWire(encodeHealthWire(raw));
  assert.equal(restored.rows[0][0], 18446744073709551615n);
  assert.ok(restored.rows[0] instanceof BigUint64Array);
  assert.ok(Number.isNaN(restored.rows[1][1]));
  assert.ok(Object.is(restored.rows[1][0], -0));
  assert.equal(
    restored.metadata.deviceInfo.serialNumber,
    raw.metadata.deviceInfo.serialNumber,
  );
  assert.equal(restored.receivedTimeNs, raw.receivedTimeNs);
});

test("copied-output budget counts aliasing input rows separately before allocating snapshots", () => {
  const m = metadata({
    channels: Array.from({ length: 15 }, (_, index) => ({
      index,
      channelId: index + 1,
      dtype: "float32",
      label: "electrode",
    })),
  });
  const shared = new Float32Array(128),
    c = chunk(m, { sampleCount: 128, rows: Array(15).fill(shared) });
  assert.throws(
    () => snapshotBrainAccessSdkChunk(c, snap(m), { maxRetainedBytes: 1024 }),
    code("capacity"),
  );
});

test("registration snapshots selection and source attribution before later application edits", async () => {
  const selected = { eeg: [1] },
    pinned = { ...source },
    c = connection(),
    d = brainAccessSdkSourceDevice(selected, {
      source: pinned,
      connect: () => c,
    });
  selected.eeg[0] = 2;
  pinned.deviceId = "changed";
  const b = createHealthApi({ b: d }).device("b");
  await b.start({});
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0].channelId, 1);
  assert.equal(r.raw.source.deviceId, source.deviceId);
  await b.disconnect();
});

test("concurrent getters share one cursor and abort wakes the original owned source", async () => {
  let rejectRead;
  const c = connection();
  c.read = () =>
    new Promise((_, reject) => {
      rejectRead = reject;
    });
  const close = c.close;
  c.close = async () => {
    rejectRead?.(Error("closed"));
    return close();
  };
  const d = brainAccessSdkSourceDevice(
      { eeg: [1], gyroscope: true },
      { source, connect: () => c },
    ),
    controller = new AbortController(),
    context = { signal: controller.signal };
  const ready = await d.setup({}, context),
    ctx = { ...context, session: ready.session },
    first = d.getEeg(undefined, ctx),
    failure = assert.rejects(first);
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(d.getGyroscope(undefined, ctx), code("busy"));
  controller.abort();
  await failure;
  assert.equal(c.closed, true);
});
