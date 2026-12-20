import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "../dist/api/index.js";
import {
  mentalabLslDevice,
  readMentalabMetadata,
  validateMentalabConfig,
  MentalabError,
} from "../dist/local/mentalab.js";
import {
  config,
  descriptor,
  batch,
  MentalabTestConnection,
} from "./fixtures/mentalab.mjs";
function make(
  c = config(),
  d = descriptor(c),
  packets = [batch(d)],
  options = {},
) {
  const connection = new MentalabTestConnection(d, packets),
    definition = mentalabLslDevice(c, {
      connect: () => connection,
      ...options,
    }),
    board = createHealthApi({ board: definition }).device("board");
  return { connection, definition, board };
}
test("36 pinned vendor publisher AST probes confirm active-mask ordering,custom/fallback names,both motion layouts and implicit push clocks", async () => {
  const reference = JSON.parse(
    await readFile(
      new URL("./fixtures/mentalab-publisher-reference.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(
    reference.sourceBlob,
    "ef3ed514bdfe2256b3e31f5475e7304b6c3c543b",
  );
  assert.equal(reference.cases.length, 36);
  for (const c of reference.cases) {
    const m = await readMentalabMetadata(c.descriptor, c.config);
    assert.equal(m.kind, c.config.kind);
    assert.equal(c.calls[0].args.length, 1);
    assert.deepEqual(c.calls[0].kwargs, {});
    if (c.config.kind === "exg")
      assert.equal(c.calls[0].args[0][0].length, c.config.channelNames.length);
    else if (c.config.kind === "orientation")
      assert.equal(c.calls[0].args[0].length, c.config.channelCount);
    else assert.deepEqual(c.calls[0].args[0], ["sw_7"]);
  }
});
test("all three exact publisher layouts and XML/name/source asymmetry are checked and immutable", async () => {
  for (const kind of ["exg", "orientation", "markers"]) {
    const c = config(kind),
      d = descriptor(c),
      m = await readMentalabMetadata(d, c);
    assert.equal(m.kind, kind);
    assert.equal(m.clock, "publisher-push-time-no-utc");
    assert.equal(m.manufacturer, kind === "markers" ? null : "Mentalab");
    assert.equal(
      m.channels.length,
      kind === "markers" ? 0 : kind === "exg" ? 2 : 13,
    );
    assert.equal(m.descriptor.metadata.xml, d.metadata.xml);
    assert.throws(() => {
      m.descriptor.channels[0].unit = "V";
    }, TypeError);
  }
});
test("explicit EEG,EMG,ECG,EOG rows use familiar getters and preserve every raw row without re-scaling", async () => {
  const c = config("exg", {
      channelNames: ["one", "two", "aux"],
      eeg: [1],
      emg: [0],
      ecg: [2],
      eog: [0, 2],
    }),
    d = descriptor(c),
    { board } = make(
      c,
      d,
      Array.from({ length: 4 }, (_, i) => batch(d, i)),
    );
  await board.start({});
  for (const [getter, metric, indices] of [
    ["getEeg", "eeg", [1]],
    ["getEmg", "emg", [0]],
    ["getEcg", "ecg", [2]],
    ["getEog", "eog", [0, 2]],
  ]) {
    const r = await board[getter]();
    assert.equal(r.status, "ok");
    assert.equal(r.data[metric].metric, metric);
    assert.equal(r.raw.batch.channels.length, 3);
    assert.equal(r.raw.mentalab.values, "publisher-scaled-rounded-uV");
    assert.deepEqual(
      r.data[metric].channels.map((ch) => ch.index),
      indices,
    );
    assert.equal(r.data[metric].channels[0].unit, "uV");
    assert.strictEqual(
      r.data[metric].channels[0].values,
      r.raw.batch.channels[indices[0]].values,
    );
  }
  assert(!board.capabilities().read.includes("heartRate"));
  await board.disconnect();
});
test("owned arrays retain NaN and backwards/equal source timestamps despite gateway buffer reuse", async () => {
  const c = config(),
    d = descriptor(c),
    b = batch(d),
    { board } = make(c, d, [b]);
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  b.timestamps.fill(0);
  b.channels[0].values.fill(99);
  d.metadata.xml = "changed";
  assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
  assert.deepEqual([...r.raw.batch.timestamps], [12.5, 12.499, 12.499]);
  assert(r.raw.mentalab.descriptor.metadata.xml.includes("<type>ExG</type>"));
  await board.disconnect();
});
test("nine-channel motion retains13 descriptions without fabricating quaternion samples", async () => {
  const c = config("orientation", { channelCount: 9 }),
    { board } = make(c);
  await board.start({});
  const r = await board.getAccelerometer();
  assert.equal(r.status, "ok");
  assert.equal(r.data.accelerometer.unit, "mg");
  assert.equal(r.data.accelerometer.quaternion, undefined);
  assert.equal(r.raw.batch.channels.length, 9);
  assert.equal(r.raw.mentalab.channels.length, 13);
  assert.deepEqual(
    r.raw.mentalab.channels.map((r) => r.transmitted),
    [...Array(9).fill(true), ...Array(4).fill(false)],
  );
  await board.disconnect();
});
test("13-row motion exposes all axes in native units and typed w,x,y,z quaternion views", async () => {
  const c = config("orientation"),
    d = descriptor(c),
    { board } = make(
      c,
      d,
      Array.from({ length: 3 }, (_, i) => batch(d, i)),
    );
  await board.start({});
  for (const [getter, metric, unit, index] of [
    ["getAccelerometer", "accelerometer", "mg", 0],
    ["getGyroscope", "gyroscope", "mdps", 3],
    ["getMagnetometer", "magnetometer", "mgauss", 6],
  ]) {
    const r = await board[getter]();
    assert.equal(r.status, "ok");
    assert.equal(r.data[metric].unit, unit);
    assert.equal(r.data[metric].x[0], index + 1.25);
    assert.equal(r.data[metric].sampleRateHz, 20);
    assert.strictEqual(
      r.data[metric].quaternion.w,
      r.raw.batch.channels[9].values,
    );
    assert.equal(r.data[metric].quaternion.z[0], 13.25);
    assert.equal(r.data[metric].quaternion.unit, "1");
  }
  await board.disconnect();
});
test("markers use canonical event batches, preserve Unicode,empty strings and duplicate codes without coercion", async () => {
  const c = config("markers"),
    d = descriptor(c),
    b = batch(d);
  b.channels[0].values = ["", "sw_7", "sw_7"];
  const { board } = make(c, d, [b, batch(d, 1)]);
  await board.start({});
  const r = await board.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.done, false);
  assert.deepEqual(
    r.data.events.data.events.map((e) => e.code.value),
    ["", "sw_7", "sw_7"],
  );
  assert.equal(r.data.events.data.events[0].clock.kind, "device");
  assert.equal(r.data.events.data.events[0].clock.value, 12.5);
  assert.equal(r.raw.batch.sampleRateHz, 0);
  assert.equal(r.raw.mentalab.manufacturer, null);
  b.channels[0].values.fill("changed");
  assert.deepEqual(r.raw.batch.channels[0].values, ["", "sw_7", "sw_7"]);
  const u = await board.getEvents();
  assert.equal(u.data.events.raw[2].value, "日本語🙂");
  await board.disconnect();
});
test("config snapshots arrays and rejects sparse,empty,duplicate and out-of-bounds assignments", () => {
  const c = config(),
    copy = validateMentalabConfig(c);
  c.eeg[0] = 1;
  c.channelNames[0] = "changed";
  assert.equal(copy.eeg[0], 0);
  assert.equal(copy.channelNames[0], "C3");
  for (const v of [
    null,
    config("other"),
    config("orientation", { channelCount: 12 }),
    config("exg", { eeg: undefined }),
    config("exg", { eeg: [] }),
    config("exg", { eeg: [0, 0] }),
    config("exg", { eeg: [2] }),
    config("exg", { eeg: Array(1) }),
    config("exg", { channelNames: Array(2) }),
    config("exg", { sampleRateHz: 0 }),
    config("exg", { sampleRateHz: NaN }),
    config("markers", { uid: "\0" }),
  ])
    assert.throws(() => validateMentalabConfig(v), MentalabError);
});
test("all exact identity,rate,manufacturer,format,type and channel field mismatches fail before acquisition", async () => {
  const c = config();
  for (const mutate of [
    (d) => (d.id = "other"),
    (d) => (d.name = "alias"),
    (d) => (d.metadata.sourceId = "wrong"),
    (d) => (d.sampleRateHz = 500),
    (d) => (d.metadata.format = "double64"),
    (d) => (d.metadata.type = "EEG"),
    (d) => (d.channels[0].label = "Fp1"),
    (d) => (d.channels[0].unit = "V"),
    (d) => (d.metadata.xml = d.metadata.xml.replace("Mentalab", "Other")),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<name>C3</name>",
        "<label>C3</label>",
      )),
    (d) => (d.metadata.xml = d.metadata.xml.replace("<unit>uV</unit>", "")),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<name>C3</name>",
        "<name>C3</name><name>C3</name>",
      )),
  ]) {
    const d = descriptor(c);
    mutate(d);
    await assert.rejects(readMentalabMetadata(d, c), MentalabError);
  }
});
test("marker singular name/plural source_id,irregular rate and missing channel descriptions are exact", async () => {
  const c = config("markers");
  for (const mutate of [
    (d) => (d.metadata.sourceId = "Explore_Test_Marker"),
    (d) => (d.name = "Explore_Test_Markers"),
    (d) => (d.sampleRateHz = 1),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<desc>",
        "<desc><channels><channel><name>x</name></channel></channels>",
      )),
    (d) => (d.channels[0].unit = "1"),
  ]) {
    const d = descriptor(c);
    mutate(d);
    await assert.rejects(readMentalabMetadata(d, c), MentalabError);
  }
});
test("motion descriptions cannot be truncated,reordered,mis-scaled or treated as transmitted quaternions", async () => {
  const c = config("orientation", { channelCount: 9 });
  for (const mutate of [
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<name>quat_z</name>",
        "<name>quat_y</name>",
      )),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        "<unit>mg</unit>",
        "<unit>m/s^2</unit>",
      )),
    (d) => d.channels.push({ key: "channel:9", label: "quat_w", unit: "1" }),
    (d) =>
      (d.metadata.xml = d.metadata.xml.replace(
        /<channel><name>quat_w[\s\S]*?<\/channels>/,
        "</channels>",
      )),
  ]) {
    const d = descriptor(c);
    mutate(d);
    await assert.rejects(readMentalabMetadata(d, c), MentalabError);
  }
});
test("bounded XML rejects DTDs,attributes,namespaces,duplicate containers and oversize metadata", async () => {
  const c = config();
  for (const alter of [
    (x) => '<!DOCTYPE info [<!ENTITY x SYSTEM "https://invalid.test">]>' + x,
    (x) => x.replace("<info>", '<info x="1">'),
    (x) => x.replace("<info>", '<info xmlns="urn:foreign">'),
    (x) => x.replace("</desc>", "</desc><desc/>"),
    (x) =>
      x.replace(
        "</info>",
        "<extension>" + "x".repeat(32768) + "</extension></info>",
      ),
  ]) {
    const d = descriptor(c);
    d.metadata.xml = alter(d.metadata.xml);
    await assert.rejects(readMentalabMetadata(d, c), MentalabError);
  }
});
test("readiness is snapshotted before async XML parsing,including descriptor rows", async () => {
  const c = config(),
    d = descriptor(c),
    promise = readMentalabMetadata(d, c);
  d.channels[0].label = "changed";
  d.metadata.type = "wrong";
  d.sampleRateHz = 500;
  const m = await promise;
  assert.equal(m.descriptor.channels[0].label, "C3");
  assert.equal(m.descriptor.sampleRateHz, 250);
});
test("wrong source,clock,row units,format,processed data and nonfinite timestamps fault and close the owned inlet", async () => {
  for (const mutate of [
    (b) => (b.source.targetUserId = "other"),
    (b) => (b.clockId = "wrong"),
    (b) => (b.streamId = "wrong"),
    (b) => (b.sampleRateHz = 20),
    (b) => (b.channels[0].unit = "V"),
    (b) => (b.channels[0].values = Float64Array.of(1, 2, 3)),
    (b) => (b.timestamps[0] = NaN),
    (b) => (b.processing = {}),
    (b) => (b.native.droppedSamples = 1),
  ]) {
    const c = config(),
      d = descriptor(c),
      b = batch(d);
    mutate(b);
    const { board, connection } = make(c, d, [b]);
    await board.start({});
    const r = await board.getEeg();
    assert.equal(r.status, "source-error");
    assert(connection.closed);
  }
});
test("string batches reject numeric,sparse and mismatched-length rows", async () => {
  for (const value of [
    [1, 2, 3],
    Array(3),
    ["one"],
    Float32Array.of(1, 2, 3),
  ]) {
    const c = config("markers"),
      d = descriptor(c),
      b = batch(d);
    b.channels[0].values = value;
    const { board, connection } = make(c, d, [b]);
    await board.start({});
    assert.equal((await board.getEvents()).status, "source-error");
    assert(connection.closed);
  }
});
test("sample,value,whole-backing-buffer and string-storage budgets are enforced before copying", async () => {
  for (const [c, mutate, options] of [
    [config(), () => {}, { maxSamples: 2 }],
    [config(), () => {}, { maxValues: 5 }],
    [
      config(),
      (b) =>
        (b.channels[0].values = new Float32Array(new ArrayBuffer(2048), 0, 3)),
      { maxRetainedBytes: 1024 },
    ],
    [
      config("markers"),
      (b) => (b.channels[0].values[0] = "x".repeat(600)),
      { maxRetainedBytes: 1024 },
    ],
  ]) {
    const d = descriptor(c),
      b = batch(d);
    mutate(b);
    const { board } = make(c, d, [b], options);
    await board.start({});
    assert.equal(
      (await board[c.kind === "markers" ? "getEvents" : "getEeg"]()).status,
      "source-error",
    );
  }
});
test("shared-memory,empty batches and duplicate/decreasing batch sequences are rejected;sequence gaps remain visible", async () => {
  for (const change of [
    (b) => (b.timestamps = new Float64Array(new SharedArrayBuffer(24))),
    (b) => (b.channels[0].values = new Float32Array(new SharedArrayBuffer(12))),
    (b) => (b.timestamps = new Float64Array(0)),
  ]) {
    const c = config(),
      d = descriptor(c),
      b = batch(d);
    change(b);
    const { board } = make(c, d, [b]);
    await board.start({});
    assert.equal((await board.getEeg()).status, "source-error");
  }
  const c = config(),
    d = descriptor(c),
    { board } = make(c, d, [batch(d, 3), batch(d, 9), batch(d, 9)]);
  await board.start({});
  assert.equal((await board.getEeg()).raw.batch.sequence, 3);
  assert.equal((await board.getEeg()).raw.batch.sequence, 9);
  assert.equal((await board.getEeg()).status, "source-error");
});
test("one owned inlet cannot be borrowed across handles;failed readiness closes exactly once", async () => {
  const c = config(),
    d = descriptor(c),
    connection = new MentalabTestConnection(d),
    a = make(c, d, [], { connect: () => connection }),
    b = make(c, d, [], { connect: () => connection });
  await a.board.start({});
  await assert.rejects(b.board.start({}));
  assert.equal(connection.closeCalls, 0);
  await a.board.disconnect();
  assert.equal(connection.closeCalls, 1);
  const invalid = descriptor(c);
  invalid.metadata.type = "EEG";
  const failed = make(c, invalid);
  await assert.rejects(failed.board.start({}));
  assert.equal(failed.connection.closeCalls, 1);
});
test("native tools stay typed/concrete,setup is inert and no poll occurs while idle or after a yielded frame", async () => {
  const { board, connection } = make();
  assert.equal(connection.pulls, 0);
  await board.start({});
  await delay(20);
  assert.equal(connection.pulls, 0);
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  await delay(20);
  assert.equal(connection.pulls, 1);
  assert.strictEqual(board.api.connection(), connection);
  assert.equal((await board.api.connection().nativeLog()).count, 1);
  await board.disconnect();
  assert.equal(board.api.lastCloseResult.forced, false);
});
