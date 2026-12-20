import test from "node:test";
import assert from "node:assert/strict";
import {
  validateDsiSdkMetadata,
  validateDsiSdkChunk,
  snapshotDsiSdkChunk,
  dsiSdkSourceDevice,
  snapshotDsiSdkText,
} from "../dist/local/dsi-sdk.js";
import { createHealthApi } from "../dist/api/index.js";
import { metadata, chunk, source, connection } from "./fixtures/dsi-sdk.mjs";
test("idle metadata preserves unknown native rate and empty montage without permitting signal publication", () => {
  for (const sampleRateHz of [0, -1, NaN, Infinity]) {
    const m = metadata();
    m.sampleRateHz = sampleRateHz;
    assert.ok(Object.is(validateDsiSdkMetadata(m).sampleRateHz, sampleRateHz));
    assert.throws(() => validateDsiSdkChunk(chunk(), m));
  }
  const m = metadata();
  m.channels = [];
  assert.equal(validateDsiSdkMetadata(m).channels.length, 0);
  assert.throws(() => validateDsiSdkChunk(chunk(), m));
});
test("shared native text snapshot owns bytes and preserves NULL, empty and invalid UTF8", () => {
  assert.deepEqual(snapshotDsiSdkText({ bytes: null, utf8: null }), {
    bytes: null,
    utf8: null,
  });
  assert.equal(
    snapshotDsiSdkText({ bytes: new Uint8Array(), utf8: "" }).utf8,
    "",
  );
  const text = { bytes: new Uint8Array([255]), utf8: null };
  const owned = snapshotDsiSdkText(text);
  text.bytes[0] = 0;
  assert.equal(owned.bytes[0], 255);
  assert.throws(() =>
    snapshotDsiSdkText({ bytes: new Uint8Array([255]), utf8: "forged" }),
  );
});
test("complete metadata owns raw text,strict nullable UTF8,native gains/offsets and immutable row layout", () => {
  const input = metadata(),
    m = validateDsiSdkMetadata(input);
  input.channels[0].name.bytes.fill(0);
  assert.equal(m.channels[0].name.utf8, "C3");
  assert.equal(m.sources[0].name.bytes[0], 255);
  assert.equal(m.sources[0].name.utf8, null);
  assert.equal(m.sources[0].gain, Infinity);
  assert.ok(Object.is(m.sources[0].dcOffset, -0));
  assert.ok(Object.isFrozen(m.channels));
  assert.equal(validateDsiSdkMetadata(m), m);
  assert.equal(validateDsiSdkMetadata(structuredClone(m)).channels.length, 3);
});
test("raw batch snapshot retains every original double and regression while common rows share owned output", () => {
  const c = chunk(),
    m = metadata(),
    v = validateDsiSdkChunk(c, m),
    r = snapshotDsiSdkChunk(c, m);
  assert.equal(v.samples, c.samples);
  c.samples.fill(0);
  assert.equal(r.channelRows[1][0], 16777217);
  assert.ok(Object.is(r.channelRows[0][0], -0));
  assert.ok(Number.isNaN(r.channelRows[0][1]));
  assert.deepEqual([...r.packetTimes], [3, 2]);
  assert.equal(r.sourceRows[0][0], 4294967295);
});
test("metadata rejects shifted/duplicate indexes,forged decoded text and unknown fields", () => {
  for (const mutate of [
    (m) => (m.channels[1].channelIndex = 0),
    (m) => (m.sources[0].sourceIndex = 1),
    (m) => (m.channels[0].name.utf8 = "forged"),
    (m) => (m.serialNumber = -1),
    (m) => (m.sampleRateHz = "0"),
    (m) => (m.clock = "utc"),
    (m) => (m.extra = 1),
  ]) {
    const m = metadata();
    mutate(m);
    assert.throws(() => validateDsiSdkMetadata(m));
  }
});
test("native strings preserve NULL versus empty and reject hidden getters before evaluation", () => {
  const m = metadata();
  m.reference = { bytes: null, utf8: null };
  m.factoryReference = { bytes: new Uint8Array(), utf8: "" };
  const r = validateDsiSdkMetadata(m);
  assert.equal(r.reference.bytes, null);
  assert.equal(r.factoryReference.bytes.length, 0);
  let called = false;
  const bad = metadata();
  Object.defineProperty(bad, "serialNumber", {
    enumerable: true,
    get() {
      called = true;
      return 7;
    },
  });
  assert.throws(() => validateDsiSdkMetadata(bad));
  assert.equal(called, false);
});
test("shape,sequence,queue,source and callback clock mismatches fail before publication", () => {
  for (const mutate of [
    (c) => (c.samples = new Float32Array(c.samples)),
    (c) => (c.samples = new Float64Array(1)),
    (c) => (c.sequence = -1),
    (c) => (c.queue.highWaterSamples = 1),
    (c) => (c.queue.overflowed = true),
    (c) => (c.queue.observedCallbacks = 0n),
    (c) => (c.samples[4] = NaN),
    (c) => (c.source = { ...source, targetUserId: "other" }),
  ]) {
    const c = chunk();
    mutate(c);
    assert.throws(() => snapshotDsiSdkChunk(c, metadata()));
  }
  assert.throws(() => snapshotDsiSdkChunk(chunk(), metadata(), {}, 0));
});
test("per-pull budgets charge complete backing allocations and owned interleaved plus row copies", () => {
  const c = chunk();
  c.samples = new Float64Array(new ArrayBuffer(2048), 0, 10);
  assert.throws(() =>
    snapshotDsiSdkChunk(c, metadata(), { maxRetainedBytes: 1024 }),
  );
  assert.throws(() =>
    snapshotDsiSdkChunk(chunk(), metadata(), { maxValues: 9 }),
  );
  const shared = chunk();
  shared.samples = new Float64Array(new SharedArrayBuffer(80));
  assert.throws(() => snapshotDsiSdkChunk(shared, metadata()));
});
test("literal selection/inert registration and native tools use one original cursor", async () => {
  let opened = 0;
  const native = connection();
  const d = dsiSdkSourceDevice(
    { eeg: [0], emg: [1] },
    {
      source,
      connect: () => {
        opened++;
        return native;
      },
    },
  );
  assert.equal(opened, 0);
  assert.equal(d.getEcg, undefined);
  const b = createHealthApi({ b: d }).device("b");
  try {
    await b.start({});
    const r = await b.getEeg();
    assert.equal(r.data.eeg.channels[0].values, r.raw.channelRows[0]);
    assert.equal(r.data.eeg.packetTimes, r.raw.packetTimes);
    assert.equal((await b.getEmg()).raw.sequence, 1);
    assert.equal((await b.api.connection().nativeStatus()).code, 7);
  } finally {
    await b.disconnect();
  }
  assert.equal(native.closed, true);
});
test("trigger rows cannot silently become physiological getters and ownership failures close only owned sources", async () => {
  const native = connection();
  const b = createHealthApi({
    b: dsiSdkSourceDevice({ eeg: [2] }, { source, connect: () => native }),
  }).device("b");
  await assert.rejects(b.start({}));
  assert.equal(native.closed, true);
  assert.throws(() =>
    dsiSdkSourceDevice(
      { eeg: [0], emg: [0] },
      { source, connect: () => connection() },
    ),
  );
});
test("a source connection cannot be borrowed or reopened by another definition", async () => {
  const native = connection();
  const first = createHealthApi({
    b: dsiSdkSourceDevice({ eeg: [0] }, { source, connect: () => native }),
  }).device("b");
  const second = createHealthApi({
    b: dsiSdkSourceDevice({ eeg: [0] }, { source, connect: () => native }),
  }).device("b");
  await first.start({});
  await assert.rejects(second.start({}));
  assert.equal(native.closed, false);
  await first.disconnect();
  await assert.rejects(second.start({}));
});
test("active-read abort closes the owned callback host without adding a background drain", async () => {
  const native = connection({ read: () => new Promise(() => {}) }),
    b = createHealthApi({
      b: dsiSdkSourceDevice({ eeg: [0] }, { source, connect: () => native }),
    }).device("b");
  await b.start({});
  const c = new AbortController(),
    pending = b.getEeg({ signal: c.signal });
  await new Promise((r) => setTimeout(r, 5));
  c.abort();
  await pending;
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(native.closed, true);
  await b.disconnect();
});
