import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  brainAccessLslDevice,
  readBrainAccessMetadata,
  validateBrainAccessConfig,
  BrainAccessError,
} from "../dist/local/brainaccess.js";
import { dsiLslDevice } from "../dist/local/dsi.js";
import { config as dsiConfig, DsiTestConnection } from "./fixtures/dsi.mjs";
import {
  config,
  descriptor,
  batch,
  BrainAccessTestConnection,
} from "./fixtures/brainaccess.mjs";
const make = (
  cfg = config(),
  d = descriptor(cfg),
  packets = [batch(d)],
  options = {},
) => {
  const connection = new BrainAccessTestConnection(d, packets),
    definition = brainAccessLslDevice(cfg, {
      connect: () => connection,
      ...options,
    }),
    board = createHealthApi({ board: definition }).device("board");
  return { connection, definition, board };
};
test("documented profile preserves native ordering, contact pairing, units, raw XML and missing gap-fill provenance", async () => {
  const c = config(),
    d = descriptor(c),
    m = await readBrainAccessMetadata(d, c);
  assert.equal(m.profile, "brainaccess-mobile-1.0-kotlin-2.2");
  assert.equal(m.manufacturer, "Neurotechnology");
  assert.equal(m.outputMode, "normal");
  assert.equal(m.contactStart, 8);
  assert.equal(m.eegCount, 2);
  assert.equal(m.channels[8].label, "contact_C3");
  assert.equal(m.gapFill, "not-advertised");
  assert.equal(m.contactSemantics, "chunk-state-repeated-per-sample");
  assert.equal(m.descriptor.metadata.xml, d.metadata.xml);
  assert.throws(() => {
    m.channels[0].label = "other";
  }, TypeError);
});
test("owned float32 EEG and contact arrays are paired, shared with raw, and unaffected by source reuse", async () => {
  const c = config(),
    d = descriptor(c),
    b = batch(d),
    { board } = make(c, d, [b]);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
  assert.deepEqual([...r.data.eeg.channels[0].contact], [1, 1, 0]);
  assert.equal(r.raw.batch.channels.length, 10);
  assert.strictEqual(
    r.data.eeg.channels[0].values,
    r.raw.batch.channels[0].values,
  );
  assert.strictEqual(
    r.data.eeg.channels[0].contact,
    r.raw.batch.channels[8].values,
  );
  b.channels[0].values.fill(99);
  b.channels[8].values.fill(1);
  b.timestamps.fill(0);
  assert.equal(r.data.eeg.channels[0].values[0], 1.25);
  assert.equal(r.data.eeg.channels[0].contact[2], 0);
  assert.deepEqual([...r.data.eeg.timestamps], [12.5, 12.499, 12.499]);
  await board.disconnect();
});
test("all four explicit motion layouts and both documented rates retain correct axes and exact getter capabilities", async () => {
  for (const accelerometer of [false, true])
    for (const gyroscope of [false, true])
      for (const sampleRateHz of [250, 500]) {
        const c = config(undefined, { accelerometer, gyroscope, sampleRateHz }),
          d = descriptor(c),
          { board } = make(c, d, [batch(d), batch(d, 1)]);
        await board.start({});
        const caps = board.capabilities().read;
        assert.equal(caps.includes("accelerometer"), accelerometer);
        assert.equal(caps.includes("gyroscope"), gyroscope);
        assert(!caps.includes("events"));
        if (accelerometer) {
          const r = await board.getAccelerometer();
          assert.equal(r.status, "ok");
          assert.equal(r.data.accelerometer.unit, "m/s^2");
          assert.equal(r.data.accelerometer.x[0], 3.25);
          assert.equal(r.data.accelerometer.sampleRateHz, sampleRateHz);
        }
        if (gyroscope) {
          const r = await board.getGyroscope();
          assert.equal(r.status, "ok");
          assert.equal(r.data.gyroscope.unit, "deg/s");
          assert.equal(r.data.gyroscope.x[0], accelerometer ? 6.25 : 3.25);
        }
        await board.disconnect();
      }
});
test("diagnostic output is rejected by default;explicit test-signal selection remains tagged in every reading", async () => {
  const diagnostic = config(undefined, { outputMode: "test_signal" }),
    d = descriptor(diagnostic),
    wrong = make(config(), d, []);
  await assert.rejects(wrong.board.start({}));
  assert(wrong.connection.closed);
  const { board } = make(diagnostic);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.outputMode, "test_signal");
  assert.equal(r.raw.brainaccess.outputMode, "test_signal");
  await board.disconnect();
});
test("repeated EEG labels remain positional;contact companions cannot shift or be inferred by dictionary name", async () => {
  const c = config(undefined, {
      eeg: ["Fp1", "Fp1"],
      accelerometer: false,
      gyroscope: false,
    }),
    { board } = make(c);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.deepEqual([...r.data.eeg.channels[0].contact], [1, 1, 0]);
  assert.deepEqual([...r.data.eeg.channels[1].contact], [0, 0, 1]);
  await board.disconnect();
});
test("config snapshots labels and rejects empty/sparse layouts, invented flags, modes and unsupported rates", () => {
  const c = config(),
    pinned = validateBrainAccessConfig(c);
  c.eeg[0] = "changed";
  assert.equal(pinned.eeg[0], "C3");
  for (const c of [
    { ...config(), eeg: [] },
    { ...config(), eeg: Array(1) },
    { ...config(), sourceId: "" },
    { ...config(), accelerometer: 1 },
    { ...config(), outputMode: "impedance" },
    { ...config(), sampleRateHz: 1000 },
  ])
    assert.throws(() => validateBrainAccessConfig(c), BrainAccessError);
});
test("UID/source/rate/schema/manufacturer/unit/type/motion/contact metadata mismatches fail setup without pulling", async () => {
  for (const change of [
    (d) => (d.metadata.sourceId = "other"),
    (d) => (d.metadata.uid = "other"),
    (d) => (d.metadata.format = "double64"),
    (d) => (d.metadata.type = "EMG"),
    (d) => (d.sampleRateHz = 1000),
    (d) => delete d.metadata.xml,
    (d) => (d.channels[0].unit = "ohm"),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace("Neurotechnology", "other")),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<type>contact</type>",
        "<type>EEG</type>",
      )),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace("contact_C3", "contact_C4")),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<type>Accel</type>",
        "<type>Accelerometer</type>",
      )),
  ]) {
    const c = config(),
      d = descriptor(c);
    change(d);
    const { board, connection } = make(c, d, []);
    await assert.rejects(board.start({}));
    assert(connection.closed);
    assert.equal(connection.pulls, 0);
  }
});
test("bounded shared XML rejects duplicate/nested/scalar/namespace/DTD framing and row-field shifts", async () => {
  for (const change of [
    (x) => '<!DOCTYPE info [<!ENTITY e SYSTEM "http://invalid/">]>' + x,
    (x) => x.replace("Neurotechnology", "&bad;"),
    (x) => x.replace("<info>", '<info xmlns="urn:other">'),
    (x) =>
      x.replace(
        "</output_mode>",
        "</output_mode><output_mode>normal</output_mode>",
      ),
    (x) => x.replace("<label>C3</label>", "<label>C3</label><label>C3</label>"),
    (x) => x.replace("<label>C3</label>", "<label>C<extra>3</extra></label>"),
    (x) => x.replace("<unit>microvolt</unit>", ""),
    (x) => x.slice(0, -7),
    (x) => x.replace("<nominal_srate>250", "<nominal_srate>0xfa"),
  ]) {
    const c = config(),
      d = descriptor(c);
    d.metadata.xml = change(d.metadata.xml);
    await assert.rejects(readBrainAccessMetadata(d, c), BrainAccessError);
  }
});
test("shared envelope snapshots readiness before awaiting XML and normalizes parser capacity errors to the profile class", async () => {
  const c = config(),
    d = descriptor(c),
    pending = readBrainAccessMetadata(d, c);
  d.metadata.sourceId = "other";
  d.channels[0].label = "changed";
  const m = await pending;
  assert.equal(m.descriptor.metadata.sourceId, c.sourceId);
  assert.equal(m.channels[0].label, "C3");
  const large = descriptor(c);
  large.metadata.xml = large.metadata.xml.replace("opaque", "€".repeat(22000));
  await assert.rejects(
    readBrainAccessMetadata(large, c),
    (e) => e instanceof BrainAccessError && e.code === "capacity",
  );
});
test("contact rows must remain binary on every metric pull; waveform NaN/Inf are never mistaken for missing samples", async () => {
  for (const invalid of [NaN, Infinity, -1, 0.5, 2]) {
    const c = config(),
      d = descriptor(c),
      b = batch(d);
    b.channels[8].values[0] = invalid;
    const { board, connection } = make(c, d, [b]);
    await board.start({});
    assert.equal((await board.getAccelerometer()).status, "source-error");
    assert(connection.closed);
  }
});
test("source ownership, full row layout, dtype, clock, DSP and sequence are checked before delivering a batch", async () => {
  for (const change of [
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.streamId = "other"),
    (b) => (b.clockId = "UTC"),
    (b) => (b.sampleRateHz = 500),
    (b) => (b.processing = {}),
    (b) => b.channels.pop(),
    (b) => (b.channels[0].values = new Float64Array(3)),
    (b) => (b.timestamps[0] = NaN),
    (b) => (b.native.droppedSamples = 0),
    (b) => (b.sequence = -1),
  ]) {
    const c = config(),
      d = descriptor(c),
      b = batch(d);
    change(b);
    const { board } = make(c, d, [b]);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
});
test("sample/value/backing-buffer budgets reject oversize sources;there is no hidden contact/event queue", async () => {
  for (const options of [
    { maxSamples: 2 },
    { maxValues: 29 },
    { maxRetainedBytes: 1024 },
  ]) {
    const c = config(),
      d = descriptor(c),
      b = batch(d);
    if (options.maxRetainedBytes)
      b.channels[0].values = new Float32Array(new ArrayBuffer(4096), 0, 3);
    const { board } = make(c, d, [b], options);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
    await board.disconnect();
  }
});
test("native clocks/queue flags survive while one increasing host sequence spans EEG and motion getters", async () => {
  const c = config(),
    d = descriptor(c),
    { board } = make(c, d, [batch(d), batch(d, 1), batch(d, 1)]);
  await board.start({});
  const eeg = await board.getEeg();
  assert.equal(eeg.raw.batch.native.atCapacity, true);
  assert.equal(eeg.raw.batch.native.bufferedSamples, 0);
  const gyro = await board.getGyroscope();
  assert.equal(gyro.status, "ok");
  assert.deepEqual([...gyro.data.gyroscope.timestamps], [12.5, 12.499, 12.499]);
  assert.equal((await board.getEeg()).status, "source-error");
  await board.disconnect();
});
test("a source owned by DSI cannot be borrowed or closed by BrainAccess across compiled public entries", async () => {
  const c = new DsiTestConnection(),
    ctx = {
      source: { id: "x", handleId: "x", transport: "lsl" },
      signal: new AbortController().signal,
    },
    dsi = dsiLslDevice(dsiConfig(c.descriptor.id), { connect: () => c }),
    brain = brainAccessLslDevice(config(), { connect: () => c });
  const ready = await dsi.setup({}, ctx);
  await assert.rejects(brain.setup({}, ctx), (e) => e.code === "ownership");
  assert.equal(c.closeCalls, 0);
  await dsi.disconnect({ ...ctx, session: ready.session });
  assert.equal(c.closeCalls, 1);
});
test("idle reads use the existing exclusive consumer lease;abort closes only the owned inlet", async () => {
  const c = config(),
    d = descriptor(c),
    { definition, connection } = make(c, d, []),
    ctl = new AbortController(),
    context = {
      source: { id: "x", handleId: "x", transport: "lsl" },
      signal: ctl.signal,
    },
    ready = await definition.setup({}, context),
    ctx = { ...context, session: ready.session },
    first = definition.getEeg(undefined, ctx);
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(
    definition.getGyroscope(undefined, ctx),
    (e) => e.code === "busy",
  );
  ctl.abort();
  await assert.rejects(first);
  assert(connection.closed);
});
