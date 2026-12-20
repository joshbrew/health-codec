import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  neuroelectricsLslSourceDevice,
  validateNeuroelectricsLslConfig,
  readNeuroelectricsLslMetadata,
} from "../dist/local/neuroelectrics-lsl.js";
import { fixture, batch, Connection } from "./fixtures/neuroelectrics-lsl.mjs";
function device(config, c, options = {}) {
  return createHealthApi({
    board: neuroelectricsLslSourceDevice(config, {
      connect: () => c,
      ...options,
    }),
  }).device("board");
}
test("EEG retains full source float32/native XML and original regressing timestamps; projection shares owned rows", async () => {
  const { config, descriptor } = fixture(),
    input = batch(descriptor),
    c = new Connection(descriptor, [input]),
    d = device(config, c);
  await d.start({});
  const r = await d.getEeg();
  assert.equal(r.status, "ok");
  assert.ok(r.data.eeg.channels[0].values instanceof Float32Array);
  assert.equal(r.data.eeg.channels[0].values, r.raw.batch.channels[0].values);
  input.channels[0].values.fill(0);
  input.timestamps.fill(0);
  assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, NaN, Infinity]);
  assert.deepEqual([...r.data.eeg.timestamps], [12.5, 12.4, 12.4]);
  assert.ok(
    r.raw.neuroelectrics.descriptor.metadata.xml.includes("preserve-extension"),
  );
  assert.equal(r.raw.neuroelectrics.clock, "original-lsl-seconds-not-utc");
  assert.equal(
    await d.api
      .connection()
      .clockCorrection()
      .then((x) => x.offsetSeconds),
    0.125,
  );
  await d.disconnect();
});
test("int32 irregular event samples retain all codes,including zero,signed minimum and float32-inexact words", async () => {
  const { config, descriptor } = fixture("events"),
    d = device(config, new Connection(descriptor));
  await d.start({});
  const r = await d.getEvents();
  assert.equal(r.status, "ok");
  assert.ok(r.raw.batch.channels[0].values instanceof Int32Array);
  assert.deepEqual(
    r.data.events.map((e) => e.code.value),
    [16777217, 0, -2147483648],
  );
  assert.deepEqual(
    r.data.events.map((e) => e.clock.value),
    [12.5, 12.4, 12.4],
  );
  assert.equal(r.raw.batch.sampleRateHz, 0);
  await d.disconnect();
});
test("accelerometer axes and unit are explicit while native unknown-unit rows and100Hz timestamps remain unchanged", async () => {
  const { config, descriptor } = fixture("accelerometer"),
    d = device(config, new Connection(descriptor));
  await d.start({});
  const r = await d.getAccelerometer();
  assert.equal(r.data.accelerometer.sampleRateHz, 100);
  assert.equal(r.data.accelerometer.unit, "mg");
  assert.equal(r.data.accelerometer.x[0], 3.25);
  assert.equal(r.data.accelerometer.x, r.raw.batch.channels[2].values);
  assert.equal(r.raw.batch.channels[0].unit, "unknown");
  await d.disconnect();
});
test("quality is a separate1Hz native profile with no inferred impedance/grade or other getters", async () => {
  const { config, descriptor } = fixture("quality"),
    d = device(config, new Connection(descriptor));
  await d.start({});
  const r = await d.getProfile();
  assert.equal(r.data.profile.unit, "device-native");
  assert.equal(r.data.profile.sampleRateHz, 1);
  assert.equal(r.raw.neuroelectrics.kind, "quality");
  await d.disconnect();
});
test("absent and label-only publisher channel XML are supported without inventing fields", async () => {
  for (const rows of ["absent", "labels"]) {
    const { config, descriptor } = fixture("eeg", rows);
    const metadata = await readNeuroelectricsLslMetadata(descriptor, config);
    assert.equal(metadata.descriptor.metadata.xml, descriptor.metadata.xml);
  }
});
test("exact UID/source/type/rate/format/count and XML contradictions reject setup and close the owned inlet", async () => {
  for (const mutate of [
    (d) => (d.id = "other"),
    (d) => (d.metadata.sourceId = "other"),
    (d) => (d.metadata.type = "Quality"),
    (d) => (d.sampleRateHz = 501),
    (d) => (d.metadata.format = "double64"),
    (d) => d.channels.pop(),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<label>Row1</label>",
        "<label>wrong</label>",
      )),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<unit>microvolts</unit>",
        "<unit>nV</unit>",
      )),
  ]) {
    const { config, descriptor } = fixture();
    mutate(descriptor);
    const c = new Connection(descriptor),
      d = device(config, c);
    await assert.rejects(d.start({}));
    assert.equal(c.closed, true);
  }
});
test("partial,duplicate or entity-bearing channel XML never shifts or supplies missing channel metadata", async () => {
  const { config, descriptor } = fixture();
  for (const xml of [
    descriptor.metadata.xml.replace(
      /<channel><label>Row8<\/label>.*?<\/channel>/,
      "",
    ),
    descriptor.metadata.xml.replace(
      "<label>Row1</label>",
      "<label>Row1</label><label>Row1</label>",
    ),
    '<!DOCTYPE info [<!ENTITY data "x">]>' + descriptor.metadata.xml,
  ])
    await assert.rejects(
      readNeuroelectricsLslMetadata(
        { ...descriptor, metadata: { ...descriptor.metadata, xml } },
        config,
      ),
    );
});
test("layout config and mutable readiness descriptors are snapshotted before asynchronous validation", async () => {
  const { config, descriptor } = fixture();
  const checked = validateNeuroelectricsLslConfig(config);
  config.channels[0].label = "changed";
  assert.equal(checked.channels[0].label, "Row1");
  const fresh = fixture().descriptor,
    pending = readNeuroelectricsLslMetadata(fresh, checked);
  fresh.channels[0].label = "changed-after-call";
  const m = await pending;
  assert.equal(m.descriptor.channels[0].label, "Row1");
});
test("unexpected float marker arrays,source identity,DSP and layout drift fail before publication", async () => {
  for (const mutate of [
    (b) => (b.channels[0].values = Float32Array.of(16777217, 0, -2147483648)),
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.processing = {}),
    (b) => (b.channels[0].label = "other"),
    (b) => (b.native.droppedSamples = 1),
  ]) {
    const { config, descriptor } = fixture("events"),
      b = batch(descriptor);
    mutate(b);
    const c = new Connection(descriptor, [b]),
      d = device(config, c);
    await d.start({});
    assert.equal((await d.getEvents()).status, "source-error");
    assert.equal(c.closed, true);
  }
});
test("all signed marker bits survive safe sequence gaps while duplicate sequences fail", async () => {
  const { config, descriptor } = fixture("events"),
    c = new Connection(descriptor, [
      batch(descriptor, 1),
      batch(descriptor, 4),
      batch(descriptor, 4),
    ]),
    d = device(config, c);
  await d.start({});
  assert.equal((await d.getEvents()).raw.batch.sequence, 1);
  assert.equal((await d.getEvents()).raw.batch.sequence, 4);
  assert.equal((await d.getEvents()).status, "source-error");
  assert.equal(c.closed, true);
});
test("retained backing allocations and sample/value budgets bound output before copying", async () => {
  for (const options of [
    { maxSamples: 2 },
    { maxValues: 2 },
    { maxRetainedBytes: 1024 },
  ]) {
    const { config, descriptor } = fixture("events"),
      b = batch(descriptor);
    if (options.maxRetainedBytes)
      b.channels[0].values = new Int32Array(new ArrayBuffer(2048), 0, 3);
    const d = device(config, new Connection(descriptor, [b]), options);
    await d.start({});
    assert.equal((await d.getEvents()).status, "source-error");
  }
});
test("outlet contracts reject inferred axes/units,guessed widths,hidden fields and conflicting receiver options", () => {
  const { config } = fixture("accelerometer");
  for (const invalid of [
    { ...config, unit: "" },
    { ...config, axes: { x: "channel:0", y: "channel:0", z: "channel:1" } },
    { ...config, sourceId: "" },
    { ...config, guessed: true },
  ])
    assert.throws(() => validateNeuroelectricsLslConfig(invalid));
  const eeg = fixture().config;
  assert.throws(() =>
    validateNeuroelectricsLslConfig({
      ...eeg,
      channels: eeg.channels.slice(0, 2),
    }),
  );
});
test("one inlet cannot be borrowed by another definition or reopened after disconnect", async () => {
  const { config, descriptor } = fixture(),
    c = new Connection(descriptor),
    a = device(config, c),
    b = device(config, c);
  await a.start({});
  await assert.rejects(b.start({}));
  assert.equal(c.closed, false);
  await a.disconnect();
  await assert.rejects(a.start({}));
});
test(
  "active abort closes only the owned idle inlet without a background drain",
  { timeout: 3000 },
  async () => {
    const { config, descriptor } = fixture(),
      c = new Connection(descriptor, []),
      d = device(config, c, { emptyPollMs: 1 });
    await d.start({});
    const abort = new AbortController(),
      pending = d.getEeg({ signal: abort.signal });
    setTimeout(() => abort.abort(), 5);
    assert.equal((await pending).status, "aborted");
    assert.equal(c.closed, true);
  },
);
