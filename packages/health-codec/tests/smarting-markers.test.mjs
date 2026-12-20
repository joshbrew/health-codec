import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  smartingLslMarkerSourceDevice,
  validateSmartingLslMarkerConfig,
  readSmartingLslMarkerMetadata,
  smartingLslEvents,
  smartingLslSourceDevice,
} from "../dist/local/smarting.js";
import {
  markerFixture,
  markerBatch,
  markerStrings,
  markerIntegers,
  fixture,
  Connection,
} from "./fixtures/smarting.mjs";
function device(config, c, options = {}) {
  return createHealthApi({
    board: smartingLslMarkerSourceDevice(config, {
      connect: () => c,
      ...options,
    }),
  }).device("board");
}
test("marker name-only channel metadata cannot contradict the pinned native row", async () => {
  const { config, descriptor } = markerFixture();
  const names = descriptor.metadata.xml.replace(
    "<label>Code</label>",
    "<name>Code</name>",
  );
  assert.equal(
    (
      await readSmartingLslMarkerMetadata(
        { ...descriptor, metadata: { ...descriptor.metadata, xml: names } },
        config,
      )
    ).descriptor.channels[0].label,
    "Code",
  );
  for (const xml of [
    names.replace("<name>Code</name>", "<name>Other</name>"),
    names.replace("<name>Code</name>", "<name>Code</name><name>Code</name>"),
  ]) {
    const d = { ...descriptor, metadata: { ...descriptor.metadata, xml } },
      c = new Connection(d),
      b = device(config, c);
    await assert.rejects(b.start({}));
    assert.equal(c.closeCalls, 1);
    assert.equal(c.pulls, 0);
  }
  const both = descriptor.metadata.xml.replace(
    "<label>Code</label>",
    "<label>Code</label><name>Other</name>",
  );
  assert.ok(
    (
      await readSmartingLslMarkerMetadata(
        { ...descriptor, metadata: { ...descriptor.metadata, xml: both } },
        config,
      )
    ).descriptor.metadata.xml.includes("<name>Other</name>"),
  );
});
for (const format of ["string", "int32"])
  test(`opaque ${format} markers retain every code,held value and regressing source timestamp`, async () => {
    const { config, descriptor } = markerFixture(format),
      input = markerBatch(descriptor),
      c = new Connection(descriptor, [input]),
      board = device(config, c);
    await board.start({});
    const r = await board.getEvents();
    assert.equal(r.status, "ok");
    const expected = format === "string" ? markerStrings : markerIntegers;
    assert.deepEqual(
      r.data.events.map((e) => e.code.value),
      expected,
    );
    assert.deepEqual(
      r.data.events.map((e) => e.clock.value),
      [15.5, 15.25, 15.25, 14, 14, 14],
    );
    assert.deepEqual(
      r.data.events.map((e) => e.clock.clockId),
      Array(6).fill(descriptor.clockId),
    );
    assert.deepEqual(smartingLslEvents(r.raw), r.data.events);
    assert.equal(
      r.raw.smarting.origin,
      "selected-publisher-not-assumed-headset-events",
    );
    assert.ok(
      r.raw.smarting.descriptor.metadata.xml.includes("opaque-marker-text"),
    );
    input.channels[0].values[0] = format === "string" ? "mutated" : 42;
    input.timestamps.fill(0);
    assert.deepEqual(Array.from(r.raw.batch.channels[0].values), expected);
    assert.equal((await board.getEeg()).status, "unsupported");
    assert.equal(
      (await board.api.connection().clockCorrection()).offsetSeconds,
      0.25,
    );
    await board.disconnect();
    assert.equal(c.closeCalls, 1);
  });
test("literal marker schema forbids numeric/multirow/regular/implicit stream reinterpretation", () => {
  for (const change of [
    (c) => (c.format = "float32"),
    (c) => (c.sampleRateHz = 1),
    (c) => (c.type = "EEG"),
    (c) => c.channels.push({ ...c.channels[0] }),
    (c) => (c.channels[0].key = "channel:1"),
    (c) => (c.name = ""),
    (c) => (c.eeg = { rows: ["channel:0"], unit: "uV" }),
    (c) =>
      Object.defineProperty(c, "uid", {
        enumerable: true,
        get() {
          throw Error("getter executed");
        },
      }),
  ]) {
    const { config } = markerFixture();
    change(config);
    assert.throws(
      () => validateSmartingLslMarkerConfig(config),
      (e) => e.code === "input",
    );
  }
});
test("observed metadata and strict XML contradictions reject and close the owned inlet before a pull", async () => {
  for (const change of [
    (d) => (d.sampleRateHz = 500),
    (d) => (d.name += "x"),
    (d) => (d.metadata.uid += "x"),
    (d) => (d.metadata.sourceId += "x"),
    (d) => (d.metadata.type = "string"),
    (d) => (d.metadata.format = "int32"),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<unit>unknown</unit>",
        "<unit>unknown</unit><unit>code</unit>",
      )),
    (d) =>
      (d.metadata.xml = '<!DOCTYPE info [<!ENTITY x "bad">]>' + d.metadata.xml),
  ]) {
    const { config, descriptor } = markerFixture();
    change(descriptor);
    const c = new Connection(descriptor, [markerBatch(descriptor)]),
      board = device(config, c);
    await assert.rejects(board.start({}));
    assert.equal(c.pulls, 0);
    assert.equal(c.closeCalls, 1);
  }
});
test("absent publisher row XML and configuration/readiness snapshots preserve explicit fallback pins", async () => {
  const { config, descriptor } = markerFixture("string", false),
    checked = validateSmartingLslMarkerConfig(config);
  config.channels[0].label = "later";
  const pending = readSmartingLslMarkerMetadata(descriptor, checked);
  descriptor.channels[0].label = "changed-after-call";
  const metadata = await pending;
  assert.equal(metadata.descriptor.channels[0].label, "Code");
  assert.equal(checked.channels[0].unit, "unknown");
});
test("one marker cursor preserves safe sequence gaps and rejects duplicates instead of dropping events", async () => {
  const { config, descriptor } = markerFixture("int32"),
    c = new Connection(descriptor, [
      markerBatch(descriptor, 1),
      markerBatch(descriptor, 4),
      markerBatch(descriptor, 4),
    ]),
    board = device(config, c);
  await board.start({});
  assert.equal((await board.getEvents()).data.events.length, 6);
  assert.equal((await board.getEvents()).data.events.length, 6);
  assert.equal((await board.getEvents()).status, "source-error");
  assert.equal(c.closed, true);
});
test("source,format,clock,row,DSP and native evidence drift fail publication", async () => {
  for (const change of [
    (b) => (b.source.deviceId = "other"),
    (b) => (b.channels[0].values = new Float64Array(6)),
    (b) => (b.channels[0].values[0] = 42),
    (b) => (b.clockId += "x"),
    (b) => (b.channels[0].label = "other"),
    (b) => (b.timestamps[0] = Infinity),
    (b) => (b.processing = {}),
    (b) => (b.native.droppedSamples = 1),
  ]) {
    const { config, descriptor } = markerFixture(),
      input = markerBatch(descriptor);
    change(input);
    const c = new Connection(descriptor, [input]),
      board = device(config, c);
    await board.start({});
    assert.equal((await board.getEvents()).status, "source-error");
    assert.equal(c.closed, true);
  }
});
test("event,string/backing/sample/value caps fail visibly without truncated output or replay", async () => {
  for (const [options, change] of [
    [{ maxEvents: 5 }, () => {}],
    [{ maxSamples: 5 }, () => {}],
    [{ maxValues: 5 }, () => {}],
    [
      { maxRetainedBytes: 1024 },
      (b) => (b.channels[0].values[0] = "x".repeat(1024)),
    ],
    [
      { maxRetainedBytes: 1024 },
      (b) => (b.timestamps = new Float64Array(new ArrayBuffer(8192), 0, 6)),
    ],
  ]) {
    const { config, descriptor } = markerFixture(),
      input = markerBatch(descriptor);
    change(input);
    const c = new Connection(descriptor, [input]),
      board = device(config, c, options);
    await board.start({});
    assert.equal((await board.getEvents()).status, "source-error");
    assert.equal(c.pulls, 1);
    assert.equal(c.closeCalls, 1);
  }
});
test("marker and numeric definitions share the canonical cross-profile ownership fence", async () => {
  const { config, descriptor } = markerFixture(),
    c = new Connection(descriptor, [markerBatch(descriptor)]),
    owner = device(config, c);
  await owner.start({});
  const borrower = createHealthApi({
    board: smartingLslSourceDevice(fixture().config, { connect: () => c }),
  }).device("board");
  await assert.rejects(borrower.start({}));
  assert.equal(c.closeCalls, 0);
  await owner.disconnect();
  await assert.rejects(owner.start({}));
  assert.equal(c.closeCalls, 1);
});
test("idle marker cancellation closes once and adds no background reads", async () => {
  const { config, descriptor } = markerFixture(),
    c = new Connection(descriptor, []),
    board = device(config, c, { emptyPollMs: 1 });
  await board.start({});
  const abort = new AbortController(),
    pending = board.getEvents({ signal: abort.signal });
  setTimeout(() => abort.abort(), 5);
  assert.equal((await pending).status, "aborted");
  await board.disconnect();
  assert.equal(c.closeCalls, 1);
  const pulls = c.pulls;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(c.pulls, pulls);
});
test("pure event projection rejects malformed shapes and caps while keeping opaque strings untouched", async () => {
  const { config, descriptor } = markerFixture(),
    metadata = await readSmartingLslMarkerMetadata(descriptor, config),
    raw = { batch: markerBatch(descriptor), smarting: metadata };
  assert.throws(
    () => smartingLslEvents(raw, 5),
    (e) => e.code === "capacity",
  );
  assert.deepEqual(
    smartingLslEvents(raw).map((e) => e.code.value),
    markerStrings,
  );
  assert.throws(
    () => smartingLslEvents({ ...raw, batch: { ...raw.batch, channels: [] } }),
    (e) => e.code === "format",
  );
});
