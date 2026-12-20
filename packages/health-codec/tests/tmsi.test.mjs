import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  tmsiLslDevice,
  readTmsiMetadata,
  validateTmsiConfig,
  TmsiError,
} from "../dist/local/tmsi.js";
import { dsiLslDevice } from "../dist/local/dsi.js";
import { config as dsiConfig, DsiTestConnection } from "./fixtures/dsi.mjs";
import {
  descriptor,
  batch,
  config,
  TmsiTestConnection,
} from "./fixtures/tmsi.mjs";
const make = (
  d = descriptor(),
  batches = [batch(d)],
  cfg = config(d.id),
  options = {},
) => {
  const connection = new TmsiTestConnection(d, batches),
    definition = tmsiLslDevice(cfg, { connect: () => connection, ...options }),
    board = createHealthApi({ board: definition }).device("board");
  return { connection, definition, board };
};
const context = {
  source: { id: "test", handleId: "test", transport: "lsl" },
  signal: new AbortController().signal,
};
test("source profile pins UID/source, exact native row indices/units, synchronization claim and full immutable XML", async () => {
  const d = descriptor(),
    m = await readTmsiMetadata(d, config());
  assert.equal(m.profile, "tmsi-python-5.3");
  assert.equal(m.clock, "publisher-chunk-end-local-clock");
  assert.equal(m.acquisition, "live-or-replay-not-advertised");
  assert.deepEqual(m.synchronization, {
    offsetMeanSeconds: 0.0335,
    offsetStdSeconds: 0.0008,
  });
  assert.equal(m.channels[3].type, "STATUS");
  assert.equal(m.channels[4].index, 4);
  assert.equal(m.descriptor.metadata.xml, d.metadata.xml);
  d.channels[0].label = "other";
  assert.equal(m.channels[0].label, "C3");
  assert.throws(() => {
    m.channels[0].unit = "V";
  }, TypeError);
});
test("typed EEG/EMG getters retain owned full raw rows, native clocks and float32 precision; no implicit correction", async () => {
  const d = descriptor(),
    original = batch(d),
    { board, connection } = make(d, [original, batch(d, 1)]);
  await board.start({});
  assert.equal(connection.pulls, 0);
  const eeg = await board.getEeg();
  assert.equal(eeg.status, "ok");
  assert.equal(eeg.data.eeg.metric, "eeg");
  assert.equal(eeg.raw.batch.channels.length, 6);
  assert.deepEqual([...eeg.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
  assert.deepEqual([...eeg.data.eeg.timestamps], [12.5, 12.499, 12.499]);
  assert.strictEqual(
    eeg.data.eeg.channels[0].values,
    eeg.raw.batch.channels[0].values,
  );
  assert.deepEqual(
    [...eeg.raw.batch.channels[4].values],
    [16777216, 16777216, 16777218],
  );
  original.channels[0].values.fill(99);
  original.timestamps.fill(99);
  assert.equal(eeg.data.eeg.channels[0].values[0], 1.25);
  assert.equal(eeg.data.eeg.timestamps[0], 12.5);
  const emg = await board.getEmg();
  assert.equal(emg.status, "ok");
  assert.equal(emg.data.emg.channels[0].type, "-");
  assert.equal(emg.data.emg.channels[0].unit, "uV");
  assert.deepEqual([...emg.data.emg.channels[0].values], [2, -4, Infinity]);
  assert.equal(emg.raw.batch.sequence, 1);
  assert.equal(
    (await board.api.connection().clockCorrection()).offsetSeconds,
    0.1,
  );
  await board.disconnect();
  assert.equal(connection.closeCalls, 1);
});
test("only explicit physiological mappings become getters; CREF/native electrical type is never reinterpreted implicitly", async () => {
  const d = descriptor(),
    cfg = {
      ...config(),
      ecg: [{ key: "channel:5", label: "AUX", unit: "mV" }],
      eog: [{ key: "channel:2", label: "CREF", unit: "uV" }],
    },
    { board } = make(d, [batch(d), batch(d, 1)], cfg);
  assert.deepEqual(board.capabilities().read.slice().sort(), [
    "ecg",
    "eeg",
    "emg",
    "eog",
  ]);
  await board.start({});
  assert.equal((await board.getEcg()).data.ecg.channels[0].unit, "mV");
  assert.equal((await board.getEog()).data.eog.channels[0].label, "CREF");
  await board.disconnect();
});
test("config is snapshotted; missing source pins, empty/sparse maps, duplicate cross-metric rows and unknown units fail", () => {
  const c = config(),
    pinned = validateTmsiConfig(c);
  c.eeg[0].label = "changed";
  assert.equal(pinned.eeg[0].label, "C3");
  for (const cfg of [
    { uid: "x", sourceId: "tmsi-1" },
    { ...config(), sourceId: "tmsi-guess" },
    { ...config(), eeg: [] },
    { ...config(), eeg: Array(1) },
    { ...config(), eeg: [{ key: "x", label: "C3" }] },
    { ...config(), emg: config().eeg },
  ])
    assert.throws(() => validateTmsiConfig(cfg), TmsiError);
});
test("wrong source/schema/unit/channel/manufacturer fails setup, closes the owned source and performs no pull", async () => {
  for (const change of [
    (d) => (d.metadata.sourceId = "tmsi-9"),
    (d) => (d.metadata.uid = "other"),
    (d) => (d.kind = "brainflow"),
    (d) => (d.metadata.type = "EMG"),
    (d) => (d.metadata.format = "double64"),
    (d) => delete d.metadata.xml,
    (d) => (d.channels[0].unit = "V"),
    (d) => (d.channels[0].key = "row:0"),
    (d) => (d.metadata.libraryVersion = NaN),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<manufacturer>TMSi",
        "<manufacturer>other",
      )),
  ]) {
    const d = descriptor();
    change(d);
    const { board, connection } = make(d, [], config());
    await assert.rejects(board.start({}), (e) => e.name === "HealthStartError");
    assert(connection.closed);
    assert.equal(connection.pulls, 0);
  }
});
test("bounded XML rejects DTD/entities, namespace/duplicate/shifted/missing row fields, malformed offsets and count mismatches", async () => {
  for (const change of [
    (x) => '<!DOCTYPE info [<!ENTITY x SYSTEM "http://invalid/">]>' + x,
    (x) => x.replace("TMSi</manufacturer>", "&unknown;</manufacturer>"),
    (x) => x.replace("<info>", '<info xmlns="urn:other">'),
    (x) =>
      x.replace(
        "</manufacturer>",
        "</manufacturer><manufacturer>TMSi</manufacturer>",
      ),
    (x) => x.replace("<index>0</index>", "<index>1</index>"),
    (x) => x.replace("<label>C3</label>", "<label>C3</label><label>C3</label>"),
    (x) => x.replace("<unit>uV</unit>", ""),
    (x) => x.replace("<offset_std>0.0008", "<offset_std>0.001"),
    (x) => x.replace("<offset_mean>0.0335", "<offset_mean>NaN"),
    (x) => x.replace("<channel_count>6", "<channel_count>5"),
    (x) => x.replace("<label>C3</label>", "<label>C<extra>3</extra></label>"),
    (x) => x.slice(0, -7),
    (x) => x + " ".repeat(32769),
  ]) {
    const d = descriptor();
    d.metadata.xml = change(d.metadata.xml);
    await assert.rejects(readTmsiMetadata(d, config()), TmsiError);
  }
});
test("STATUS/COUNTER cannot silently become physiological channels or canonical events", async () => {
  for (const [key, label] of [
    ["channel:3", "STATUS"],
    ["channel:4", "COUNTER"],
  ]) {
    const cfg = {
      uid: "tmsi-fixture",
      sourceId: "tmsi-123456",
      eeg: [{ key, label, unit: "-" }],
    };
    await assert.rejects(readTmsiMetadata(descriptor(), cfg), TmsiError);
  }
  const { board } = make();
  assert(!board.capabilities().read.includes("events"));
});
test("metadata is checked once; later native descriptor mutation cannot change source units or mappings", async () => {
  const d = descriptor(),
    original = batch(d),
    { board, connection } = make(d, [original]);
  await board.start({});
  connection.descriptor.metadata.xml = "changed";
  connection.descriptor.channels[0].label = "changed";
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.tmsi.channels[0].label, "C3");
  assert(r.raw.tmsi.descriptor.metadata.xml.startsWith("<?xml"));
  await board.disconnect();
});
test("source, format, receiver-DSP, row and native clock drift are rejected before publication", async () => {
  for (const change of [
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.source.connectionId = "other"),
    (b) => (b.streamId = "other"),
    (b) => (b.clockId = "utc"),
    (b) => (b.sampleRateHz = 250),
    (b) => (b.processing = {}),
    (b) => b.channels.pop(),
    (b) => (b.channels[0].values = Float64Array.of(1, 2, 3)),
    (b) => (b.channels[0].unit = "V"),
    (b) => (b.timestamps[0] = NaN),
    (b) => (b.native.droppedSamples = 0),
    (b) => (b.sequence = -1),
  ]) {
    const d = descriptor(),
      b = batch(d);
    change(b);
    const { board, connection } = make(d, [b]);
    await board.start({});
    const r = await board.getEeg();
    assert.equal(r.status, "source-error");
    assert(connection.closed);
  }
});
test("sample/value/retained-backing-buffer budgets fail visibly, including tiny views into oversized buffers", async () => {
  for (const options of [
    { maxSamples: 2 },
    { maxValues: 17 },
    { maxRetainedBytes: 1024 },
  ]) {
    const d = descriptor(),
      b = batch(d);
    if (options.maxRetainedBytes)
      b.channels[0].values = new Float32Array(new ArrayBuffer(4096), 0, 3);
    const { board } = make(d, [b], config(), options);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
});
test("one increasing sequence across getters; timestamp regressions, held statuses and pre-pull queue flags are retained", async () => {
  for (const next of [0, -1]) {
    const d = descriptor(),
      { board } = make(d, [batch(d), batch(d, next)]);
    await board.start({});
    assert.equal((await board.getEeg()).status, "ok");
    assert.equal((await board.getEmg()).status, "source-error");
    await board.disconnect();
  }
  const { board } = make();
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.raw.batch.native.atCapacity, true);
  assert.equal(r.raw.batch.native.bufferedSamples, 0);
  assert.deepEqual([...r.raw.batch.channels[3].values], [65535, 65535, 0]);
  await board.disconnect();
});
test("DSI and TMSi share one canonical claim registry across built public entries; borrowing does not close the owner", async () => {
  const c = new DsiTestConnection(),
    dsi = dsiLslDevice(dsiConfig(c.descriptor.id), { connect: () => c }),
    tmsi = tmsiLslDevice(config(c.descriptor.id), { connect: () => c });
  const ready = await dsi.setup({}, context);
  await assert.rejects(tmsi.setup({}, context), (e) => e.code === "ownership");
  assert.equal(c.closeCalls, 0);
  await dsi.disconnect({ ...context, session: ready.session });
  assert.equal(c.closeCalls, 1);
});
test("exclusive reader cursor, consumer abort and single-use cleanup use the existing common lifecycle", async () => {
  const { definition, connection } = make(descriptor(), []),
    ctl = new AbortController(),
    ready = await definition.setup({}, context),
    ctx = { ...context, session: ready.session, signal: ctl.signal },
    first = definition.getEeg(undefined, ctx);
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(
    definition.getEmg(undefined, ctx),
    (e) => e.code === "busy",
  );
  ctl.abort();
  await assert.rejects(first);
  assert(connection.closed);
  await assert.rejects(
    definition.setup({}, context),
    (e) => e.code === "ownership",
  );
});
test("pre-aborted setup never opens an inlet; failed readiness cleans only its owned connection", async () => {
  let opens = 0;
  const ctl = new AbortController();
  ctl.abort();
  const d = tmsiLslDevice(config(), {
    connect: () => {
      opens++;
      return new TmsiTestConnection();
    },
  });
  await assert.rejects(d.setup({}, { ...context, signal: ctl.signal }));
  assert.equal(opens, 0);
  const c = new TmsiTestConnection();
  c.ready = Promise.reject(Error("source startup"));
  void c.ready.catch(() => {});
  const failed = tmsiLslDevice(config(), { connect: () => c });
  await assert.rejects(failed.setup({}, context));
  assert.equal(c.closeCalls, 1);
});
