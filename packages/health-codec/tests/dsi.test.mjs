import test from "node:test";
import assert from "node:assert/strict";
import {
  dsiLslDevice,
  readDsiMetadata,
  validateDsiConfig,
  dsiTriggerEvents,
  DsiError,
} from "../dist/local/dsi.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  descriptor,
  batch,
  source,
  config,
  DsiTestConnection,
} from "./fixtures/dsi.mjs";
const make = (
  d = descriptor(),
  batches = [batch(d)],
  opts = {},
  selection = config(d.id),
) => {
  const connection = new DsiTestConnection(d, batches),
    board = createHealthApi({
      board: dsiLslDevice(selection, { connect: () => connection, ...opts }),
    }).device("board");
  return { board, connection };
};
test("pinned public profile metadata preserves complete XML, source reference and clock limitations", async () => {
  const d = descriptor(),
    m = await readDsiMetadata(d, config(d.id));
  assert.equal(m.profile, "dsi2lsl-2020");
  assert.equal(m.manufacturer, "WearableSensing");
  assert.equal(m.reference, "A1/2+A2/2");
  assert.equal(m.descriptor.metadata.xml, d.metadata.xml);
  assert.equal(m.clock, "publisher-push-time-no-utc");
  d.channels[0].label = "changed";
  assert.equal(m.descriptor.channels[0].label, "C3");
  assert.throws(() => {
    m.descriptor.channels[0].unit = "V";
  }, TypeError);
});
test("lazy common EEG preserves owned float32/source times, every raw row, native queue evidence and native tools", async () => {
  const d = descriptor(),
    original = batch(d),
    { board, connection } = make(d, [original]);
  assert.equal(connection.pulls, 0);
  await board.start({});
  assert.equal(connection.pulls, 0);
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels.length, 2);
  assert.equal(r.raw.batch.channels.length, 4);
  assert(r.data.eeg.channels[0].values instanceof Float32Array);
  assert.equal(r.data.eeg.channels[0].values[0], 1.25);
  assert(Number.isNaN(r.data.eeg.channels[0].values[2]));
  assert.deepEqual([...r.data.eeg.timestamps], [12.5, 12.503, 12.506]);
  assert.equal(r.raw.batch.source.targetUserId, source.targetUserId);
  assert.equal(r.raw.batch.native.droppedSamples, null);
  assert.equal(r.data.eeg.channels[0].values, r.raw.batch.channels[0].values);
  original.channels[0].values.fill(8);
  original.timestamps.fill(0);
  assert.equal(r.data.eeg.channels[0].values[0], 1.25);
  assert.equal(r.raw.batch.timestamps[0], 12.5);
  assert.equal(
    (await board.api.connection().clockCorrection()).offsetSeconds,
    0.1,
  );
  await board.disconnect();
  assert.equal(connection.closed, true);
});
test("canonical trigger events preserve every nonzero sample, including held levels, and original timestamps", async () => {
  const { board } = make();
  await board.start({});
  const result = await board.getEvents();
  assert.equal(result.status, "ok");
  assert.deepEqual(
    result.data.events.map((e) => e.code.value),
    [7, 7],
  );
  assert.deepEqual(
    result.data.events.map((e) => e.clock.value),
    [12.503, 12.506],
  );
  assert.equal(result.data.events[0].clock.kind, "device");
  assert.equal(result.data.events[0].clock.unit, "s");
  assert.equal(result.data.events[0].channel, "channel:2");
  assert.equal(result.raw.batch.channels[2].unit, "microvolts");
  assert.equal(
    result.raw.dsi.processing,
    "publisher-montage-and-filtering-not-reversed",
  );
  await board.disconnect();
});
test("zero marker batches are skipped without background drains; each getter shares the same exclusive cursor", async () => {
  const d = descriptor(),
    { board, connection } = make(d, [batch(d, 0, [0, 0, 0]), batch(d, 1)]);
  await board.start({});
  const events = await board.getEvents();
  assert.equal(events.status, "ok");
  assert.equal(events.raw.batch.sequence, 1);
  assert.equal(connection.pulls, 2);
  assert.equal(board.api.stats().ignored, 1);
  await board.disconnect();
});
test("triggerless configuration registers only EEG and immutable source mappings", async () => {
  const d = descriptor(),
    cfg = { uid: d.id, eeg: [{ key: "channel:0", label: "C3" }] },
    copy = validateDsiConfig(cfg),
    { board } = make(d, [batch(d)], {}, cfg);
  cfg.eeg[0].label = "other";
  assert.equal(copy.eeg[0].label, "C3");
  assert.throws(() => {
    copy.eeg.push({ key: "x", label: "x" });
  }, TypeError);
  assert.equal(board.capabilities().read.includes("events"), false);
  await board.start({});
  assert.equal((await board.getEeg()).status, "ok");
  await board.disconnect();
});
test("invalid/overlapping mappings, inferred trigger width and empty event routes are rejected", () => {
  const base = config("dsi-fixture");
  for (const value of [
    { ...base, uid: "" },
    { ...base, eeg: [] },
    { ...base, triggers: [] },
    { ...base, eeg: [{ key: "x", label: "" }] },
    { ...base, triggers: [{ key: "channel:0", label: "TRG", bits: 8 }] },
    { ...base, triggers: [{ key: "channel:2", label: "other", bits: 8 }] },
    { ...base, triggers: [{ key: "channel:2", label: "TRG", bits: 16 }] },
  ])
    assert.throws(() => validateDsiConfig(value), DsiError);
});
test("wrong UID/source kind/type/format/units/row labels and missing XML fail setup and close source", async () => {
  const mutations = [
    (d) => (d.id = "other"),
    (d) => (d.metadata.uid = "other"),
    (d) => (d.kind = "brainflow"),
    (d) => (d.metadata.type = "Motion"),
    (d) => (d.metadata.format = "double64"),
    (d) => (d.channels[0].unit = "uV"),
    (d) => (d.channels[0].label = "F3"),
    (d) => delete d.metadata.xml,
    (d) => (d.metadata.libraryVersion = NaN),
  ];
  for (const change of mutations) {
    const d = descriptor();
    change(d);
    const { board, connection } = make(d, [], {}, config("dsi-fixture"));
    await assert.rejects(board.start({}), (e) => e.name === "HealthStartError");
    assert.equal(connection.closed, true);
    assert.equal(connection.pulls, 0);
  }
});
test("bounded XML parser rejects DTD/entities, ambiguous duplicated metadata, mismatched counts and namespace tricks", async () => {
  const changes = [
    (x) => '<!DOCTYPE info [<!ENTITY v SYSTEM "http://example.invalid/">]>' + x,
    (x) => x.replace("WearableSensing", "&v;"),
    (x) =>
      x.replace(
        "</manufacturer>",
        "</manufacturer><manufacturer>WearableSensing</manufacturer>",
      ),
    (x) => x.replace("<channel_count>4", "<channel_count>3"),
    (x) => x.replace("<uid>dsi-fixture", "<uid>other"),
    (x) => x.replace("<info>", '<info xmlns="urn:other">'),
    (x) => x.replace("<label>C3</label>", "<label>C3</label><label>C3</label>"),
    (x) => x.slice(0, -7),
    (x) => x + " ".repeat(32769),
  ];
  for (const change of changes) {
    const d = descriptor();
    d.metadata.xml = change(d.metadata.xml);
    await assert.rejects(readDsiMetadata(d, config(d.id)), DsiError);
  }
});
test("XML entities and source montage/reference text remain lexical metadata without applying a new reference", async () => {
  const d = descriptor();
  d.channels[0].label = "C3&F3";
  d.metadata.xml = d.metadata.xml.replace(
    "<label>C3</label>",
    "<label>C3&amp;F3</label>",
  );
  const cfg = config(d.id);
  cfg.eeg[0].label = "C3&F3";
  const { board } = make(d, [batch(d)], {}, cfg);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0].values[0], 1.25);
  assert.equal(r.data.eeg.dsi.reference, "A1/2+A2/2");
  await board.disconnect();
});
test("source owner/descriptor/array/processing drift fails visibly before common publication", async () => {
  const changes = [
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.streamId = "other"),
    (b) => (b.clockId = "other"),
    (b) => (b.sampleRateHz = 250),
    (b) => (b.channels[0].values = new Float64Array(3)),
    (b) => (b.timestamps = new Float32Array(3)),
    (b) => (b.channels[0].label = "other"),
    (b) => (b.processing = {}),
    (b) => b.channels.pop(),
    (b) => (b.native.droppedSamples = 1),
  ];
  for (const change of changes) {
    const d = descriptor(),
      b = batch(d);
    change(b);
    const { board, connection } = make(d, [b]);
    await board.start({});
    const r = await board.getEeg();
    assert.equal(r.status, "source-error");
    assert.equal(connection.closed, true);
  }
});
test("duplicate/regressing sequences fail; source timestamp regressions and native pre-pull capacity flags stay explicit", async () => {
  for (const n of [0, -1]) {
    const d = descriptor(),
      { board } = make(d, [batch(d, 0), batch(d, n)]);
    await board.start({});
    assert.equal((await board.getEeg()).status, "ok");
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
  const d = descriptor(),
    b = batch(d);
  b.timestamps = Float64Array.of(-1, 0, -2);
  b.native.atCapacity = true;
  const { board } = make(d, [b]);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.deepEqual([...r.raw.batch.timestamps], [-1, 0, -2]);
  assert.equal(r.raw.batch.native.atCapacity, true);
  await board.disconnect();
});
test("sample/value/retained-buffer and canonical event budgets bound allocations with visible failures", async () => {
  for (const options of [{ maxSamples: 2 }, { maxValues: 11 }]) {
    const { board } = make(undefined, undefined, options);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
  const d = descriptor(),
    b = batch(d);
  b.channels[0].values = new Float32Array(new ArrayBuffer(8192), 0, 3);
  const { board } = make(d, [b], { maxRetainedBytes: 1024 });
  await board.start({});
  assert.equal((await board.getEeg()).status, "source-error");
  await board.disconnect();
  const e = make(undefined, undefined, { maxEvents: 1 });
  await e.board.start({});
  assert.equal((await e.board.getEvents()).status, "source-error");
  await e.board.disconnect();
});
test("trigger width, noninteger/nonfinite code and timestamp failures cannot be mislabeled as EEG or events", async () => {
  for (const value of [256, -1, NaN, 1.5]) {
    const d = descriptor(),
      b = batch(d, 0, [0, value, 0]),
      { board } = make(d, [b]);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
  const d = descriptor(),
    cfg = config(d.id);
  cfg.triggers[0].bits = 4;
  const { board } = make(d, [batch(d, 0, [0, 16, 0])], {}, cfg);
  await board.start({});
  assert.equal((await board.getEvents()).status, "source-error");
  await board.disconnect();
});
test("canonical helper guards event count and source arrays; unknown native rows remain accessible", () => {
  const d = descriptor(),
    r = { batch: batch(d), dsi: {} };
  assert.equal(dsiTriggerEvents(r, config(d.id)).length, 2);
  assert.throws(
    () => dsiTriggerEvents(r, config(d.id), { maxEvents: 1 }),
    DsiError,
  );
  assert.throws(
    () =>
      dsiTriggerEvents(
        { ...r, batch: { ...r.batch, timestamps: new Float32Array(3) } },
        config(d.id),
      ),
    DsiError,
  );
});
test("a native inlet cannot be borrowed by another definition or reopened after cleanup", async () => {
  const d = descriptor(),
    connection = new DsiTestConnection(d),
    create = () =>
      createHealthApi({
        b: dsiLslDevice(config(d.id), { connect: () => connection }),
      }).device("b"),
    a = create(),
    b = create();
  await a.start({});
  await assert.rejects(b.start({}));
  assert.equal(connection.closeCalls, 0);
  await a.disconnect();
  connection.closed = false;
  await assert.rejects(create().start({}));
  assert.equal(connection.closeCalls, 1);
});
test("aborted idle reads close only the owned inlet; preabort never opens it", async () => {
  const d = descriptor(),
    { board, connection } = make(d, []);
  await board.start({});
  const a = new AbortController(),
    read = board.getEeg({ signal: a.signal });
  await new Promise((r) => setTimeout(r, 0));
  a.abort();
  assert.equal((await read).status, "aborted");
  assert.equal(connection.closed, true);
  let opens = 0;
  const b = createHealthApi({
      b: dsiLslDevice(config(d.id), {
        connect: () => {
          opens++;
          return new DsiTestConnection(d);
        },
      }),
    }).device("b"),
    aborted = new AbortController();
  aborted.abort();
  await assert.rejects(b.start({ signal: aborted.signal }));
  assert.equal(opens, 0);
});
