import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  smartingLslSourceDevice,
  validateSmartingLslConfig,
  readSmartingLslMetadata,
} from "../dist/local/smarting.js";
import { neuroelectricsLslSourceDevice } from "../dist/local/neuroelectrics-lsl.js";
import { fixture, batch, Connection } from "./fixtures/smarting.mjs";
import { fixture as nicFixture } from "./fixtures/neuroelectrics-lsl.mjs";
function board(config, c, options = {}) {
  return createHealthApi({
    board: smartingLslSourceDevice(config, { connect: () => c, ...options }),
  }).device("board");
}
test("native name-only channel metadata is verified and explicit label takes precedence", async () => {
  const { config, descriptor } = fixture();
  const names = descriptor.metadata.xml
    .replaceAll("<label>", "<name>")
    .replaceAll("</label>", "</name>");
  const metadata = await readSmartingLslMetadata(
    { ...descriptor, metadata: { ...descriptor.metadata, xml: names } },
    config,
  );
  assert.equal(metadata.descriptor.channels[0].label, "Native0");
  assert.ok(metadata.descriptor.metadata.xml.includes("<name>Native0</name>"));
  for (const xml of [
    names.replace("<name>Native0</name>", "<name>Other</name>"),
    names.replace(
      "<name>Native0</name>",
      "<name>Native0</name><name>Native0</name>",
    ),
  ]) {
    const d = { ...descriptor, metadata: { ...descriptor.metadata, xml } },
      c = new Connection(d),
      b = board(config, c);
    await assert.rejects(b.start({}));
    assert.equal(c.closeCalls, 1);
    assert.equal(c.pulls, 0);
  }
  const both = descriptor.metadata.xml.replace(
    "<label>Native0</label>",
    "<label>Native0</label><name>Other</name>",
  );
  assert.equal(
    (
      await readSmartingLslMetadata(
        { ...descriptor, metadata: { ...descriptor.metadata, xml: both } },
        config,
      )
    ).descriptor.channels[0].label,
    "Native0",
  );
});
for (const format of ["float32", "double64"])
  test(`mixed ${format} preserves all original rows,timestamps and mapped EEG order without rescaling`, async () => {
    const { config, descriptor } = fixture(format),
      input = batch(descriptor),
      c = new Connection(descriptor, [input]),
      b = board(config, c);
    await b.start({});
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.channels[0].values, r.raw.batch.channels[1].values);
    assert.equal(r.raw.batch.channels.length, 12);
    assert.equal(r.data.eeg.channels[0].key, "channel:1");
    assert.equal(r.data.eeg.unit, "uV");
    assert.equal(r.raw.batch.channels[11].unit, "unknown");
    const expected = format === "double64" ? 16777217 : 16777216;
    assert.equal(r.raw.batch.channels[0].values[0], expected);
    assert.ok(
      r.raw.batch.channels[0].values instanceof
        (format === "double64" ? Float64Array : Float32Array),
    );
    input.channels[0].values.fill(0);
    input.timestamps.fill(0);
    assert.deepEqual(
      [...r.raw.batch.channels[0].values],
      [expected, NaN, -Infinity],
    );
    assert.deepEqual([...r.data.eeg.timestamps], [15.5, 15.25, 15.25]);
    assert.ok(
      r.raw.smarting.descriptor.metadata.xml.includes("preserve-original"),
    );
    assert.equal(
      r.raw.smarting.processing,
      "publisher-processing-unknown-not-reversed",
    );
    assert.equal(
      (await b.api.connection().clockCorrection()).offsetSeconds,
      0.25,
    );
    await b.disconnect();
    assert.equal(c.closeCalls, 1);
  });
test("all explicitly selected motion getters share one cursor and retain the observed500Hz without reconstructing100Hz", async () => {
  const { config, descriptor } = fixture("double64"),
    c = new Connection(
      descriptor,
      [0, 1, 2, 3].map((n) => batch(descriptor, n)),
    ),
    b = board(config, c);
  await b.start({});
  for (const [k, getter, row] of [
    ["gyroscope", "getGyroscope", 4],
    ["accelerometer", "getAccelerometer", 5],
    ["magnetometer", "getMagnetometer", 8],
  ]) {
    const r = await b[getter]();
    assert.equal(r.status, "ok");
    assert.equal(r.data[k].x, r.raw.batch.channels[row].values);
    assert.equal(r.data[k].sampleRateHz, 500);
    assert.equal(c.pulls, r.raw.batch.sequence + 1);
  }
  const r = await b.getProfile();
  assert.equal(r.data.profile.channels, r.raw.batch.channels);
  assert.equal(r.data.profile.channels.length, 12);
  await b.disconnect();
});
test("profile-only capabilities do not invent EEG,motion,event,impedance or SDK controls", async () => {
  const { config, descriptor } = fixture();
  delete config.eeg;
  delete config.gyroscope;
  delete config.accelerometer;
  delete config.magnetometer;
  const c = new Connection(descriptor),
    b = board(config, c);
  await b.start({});
  for (const name of ["getEeg", "getGyroscope", "getEvents"])
    assert.equal((await b[name]()).status, "unsupported");
  assert.equal(typeof b.api.connection().startStimulation, "undefined");
  assert.equal(c.pulls, 0);
  assert.equal((await b.getProfile()).status, "ok");
  await b.disconnect();
});
test("every native identity/name/type/rate/format/count and original XML pin is checked before publication", async () => {
  for (const change of [
    (d) => (d.id += "x"),
    (d) => (d.name += "x"),
    (d) => (d.sampleRateHz = 250),
    (d) => (d.metadata.sourceId += "x"),
    (d) => (d.metadata.type = "other"),
    (d) => (d.metadata.format = "double64"),
    (d) => d.channels.pop(),
    (d) => (d.channels[0].unit = "mV"),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<unit>uV</unit>",
        "<unit>mV</unit>",
      )),
    (d) =>
      (d.metadata.xml = '<!DOCTYPE info [<!ENTITY x "bad">]>' + d.metadata.xml),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "</desc>",
        "<channels/></desc>",
      )),
  ]) {
    const { config, descriptor } = fixture();
    change(descriptor);
    const c = new Connection(descriptor),
      b = board(config, c);
    await assert.rejects(b.start({}));
    assert.equal(c.closeCalls, 1);
    assert.equal(c.pulls, 0);
  }
});
test("absent publisher channel XML can be pinned explicitly without inventing labels or units", async () => {
  const { config, descriptor } = fixture("double64", false);
  for (const c of descriptor.channels) c.unit = "unknown";
  for (const c of config.channels) c.unit = "unknown";
  const metadata = await readSmartingLslMetadata(descriptor, config);
  assert.equal(metadata.descriptor.channels[0].unit, "unknown");
  assert.equal(
    metadata.unitProvenance,
    "host-selected-row-map-native-units-retained",
  );
});
test("layout/unit/axis/configuration ambiguity and unexpected executable properties reject before IO", () => {
  for (const change of [
    (c) => (c.eeg.rows = ["channel:0", "channel:0"]),
    (c) => (c.eeg.rows = ["channel:99"]),
    (c) => (c.gyroscope.y = c.gyroscope.x),
    (c) => {
      for (const row of c.channels) row.unit = "unknown";
      c.gyroscope.x = "channel:0";
    },
    (c) => (c.eeg.unit = "mV"),
    (c) => (c.format = "string"),
    (c) => (c.sampleRateHz = 0),
    (c) => (c.channels[0].key = "row:0"),
    (c) => (c.processing = {}),
    (c) =>
      Object.defineProperty(c, "uid", {
        get() {
          throw Error("executed");
        },
        enumerable: true,
      }),
  ]) {
    const { config } = fixture();
    change(config);
    assert.throws(
      () => validateSmartingLslConfig(config),
      (e) => e.code === "input",
    );
  }
});
test("configuration and mutable readiness objects are snapshotted before asynchronous XML parsing", async () => {
  const { config, descriptor } = fixture(),
    checked = validateSmartingLslConfig(config);
  config.eeg.rows[0] = "channel:11";
  config.channels[0].label = "changed";
  const pending = readSmartingLslMetadata(descriptor, checked);
  descriptor.channels[0].label = "late-change";
  const metadata = await pending;
  assert.equal(checked.eeg.rows[0], "channel:1");
  assert.equal(metadata.descriptor.channels[0].label, "Native0");
});
test("source/layout/clock/type/DSP/native queue drift and invalid source timestamps reject a live reading", async () => {
  for (const change of [
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.channels[0].values = new Float32Array(b.channels[0].values)),
    (b) => (b.channels[0].label = "changed"),
    (b) => (b.clockId += "other"),
    (b) => (b.processing = {}),
    (b) => (b.native.droppedSamples = 2),
    (b) => (b.timestamps[0] = NaN),
  ]) {
    const { config, descriptor } = fixture("double64"),
      input = batch(descriptor);
    change(input);
    const c = new Connection(descriptor, [input]),
      b = board(config, c);
    await b.start({});
    assert.equal((await b.getEeg()).status, "source-error");
    assert.equal(c.closed, true);
  }
});
test("whole retained backing allocations and sample/value budgets are enforced before copying", async () => {
  for (const [options, change] of [
    [{ maxSamples: 2 }, () => {}],
    [{ maxValues: 35 }, () => {}],
    [
      { maxRetainedBytes: 1024 },
      (b) =>
        (b.channels[0].values = new Float64Array(new ArrayBuffer(8192), 0, 3)),
    ],
  ]) {
    const { config, descriptor } = fixture("double64"),
      input = batch(descriptor);
    change(input);
    const c = new Connection(descriptor, [input]),
      b = board(config, c, options);
    await b.start({});
    assert.equal((await b.getProfile()).status, "source-error");
    assert.equal(c.closed, true);
  }
});
test("safe sequence gaps preserve samples;repeated sequence fails without another history queue", async () => {
  const { config, descriptor } = fixture(),
    c = new Connection(descriptor, [
      batch(descriptor, 1),
      batch(descriptor, 4),
      batch(descriptor, 4),
    ]),
    b = board(config, c);
  await b.start({});
  assert.equal((await b.getEeg()).status, "ok");
  assert.equal((await b.getGyroscope()).status, "ok");
  assert.equal((await b.getProfile()).status, "source-error");
  assert.equal(c.closed, true);
});
test("one inlet cannot cross shared profile owners or be reopened after disconnect", async () => {
  const { config, descriptor } = fixture(),
    c = new Connection(descriptor),
    b = board(config, c);
  await b.start({});
  const other = createHealthApi({
    board: neuroelectricsLslSourceDevice(nicFixture().config, {
      connect: () => c,
    }),
  }).device("board");
  await assert.rejects(other.start({}));
  assert.equal(c.closeCalls, 0);
  await b.disconnect();
  await assert.rejects(b.start({}));
  assert.equal(c.closeCalls, 1);
});
test("active cancellation closes the idle owned inlet once with no background drain", async () => {
  const { config, descriptor } = fixture(),
    c = new Connection(descriptor, []),
    b = board(config, c, { emptyPollMs: 1 });
  await b.start({});
  const controller = new AbortController();
  const pending = b.getEeg({ signal: controller.signal });
  setTimeout(() => controller.abort(), 5);
  assert.equal((await pending).status, "aborted");
  await b.disconnect();
  assert.equal(c.closeCalls, 1);
  const pulls = c.pulls;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(c.pulls, pulls);
});
