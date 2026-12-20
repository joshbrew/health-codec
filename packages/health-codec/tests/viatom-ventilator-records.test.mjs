import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/ventilator.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  ventilatorFrame,
  ventilatorEvent,
} from "./fixtures/viatom-ventilator.mjs";
import {
  ventilatorRecordList,
  ventilatorStatistics,
  ventilatorRecordPeer,
} from "./fixtures/viatom-ventilator-records.mjs";
const parse = (c, b, type = 1, rows = 4096) =>
    v.decodeViatomVentilatorData(
      v.createViatomVentilatorDecoder().push(ventilatorFrame(c, b, type))[0],
      4096,
      rows,
    ),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("source0x31 requests preserve10 bytes including rawLE32/start/type/reserved5 and CRC for every counter", () => {
  for (const start of [0, 1, 2147483648, 4294967295])
    for (const type of [1, 2])
      for (let n = 0; n < 256; n++) {
        const body = new Uint8Array(10);
        new DataView(body.buffer).setUint32(0, start, true);
        body[4] = type;
        assert.deepEqual(
          v.encodeViatomVentilatorFileListQuery(
            { startTimeRaw: start, recordType: type },
            n,
          ),
          ventilatorFrame(49, body, 0, n),
        );
      }
  for (const x of [
    {},
    null,
    { startTimeRaw: -1, recordType: 1 },
    { startTimeRaw: 4294967296, recordType: 1 },
    { startTimeRaw: 0, recordType: 3 },
  ])
    assert.throws(() => v.encodeViatomVentilatorFileListQuery(x));
});
test("complete12byte header/10byte rows preserve source seconds, reserved bytes, unknown type and suffix without host timezone or filename guessing", () => {
  const b = ventilatorRecordList(),
    r = parse(49, b);
  assert.equal(r.kind, "record-list");
  assert.equal(r.startTimeRaw, 4294967295);
  assert.equal(r.countRaw, 2);
  assert.deepEqual(
    r.records.map((x) => [x.measureTimeRaw, x.updateTimeRaw]),
    [
      [0, 4294967295],
      [2147483648, 1690000000],
    ],
  );
  assert.deepEqual(r.reservedRaw, new Uint8Array(5).fill(165));
  assert.deepEqual(r.records[0].reservedRaw, Uint8Array.of(165, 166));
  assert.equal(r.records[0].raw.length, 10);
  assert.deepEqual(r.extensions, Uint8Array.of(169));
  assert.equal(
    r.records[0].clockBasis,
    "device-seconds-unspecified-epoch-zone",
  );
  assert.equal("recordName" in r.records[0], false);
  b[4] = 255;
  assert.equal(parse(49, b).recordTypeRaw, 255);
  b.fill(0);
  assert.equal(r.startTimeRaw, 4294967295);
});
test("all short headers and incomplete rows remain opaque; declared rows and frame bounds are checked before allocation", () => {
  for (let n = 0; n < 12; n++)
    assert.equal(parse(49, new Uint8Array(n)).reason, "short-known-prefix");
  for (let n = 12; n < 32; n++)
    assert.equal(
      parse(49, ventilatorRecordList().slice(0, n)).reason,
      "incomplete-record-list",
    );
  assert.throws(
    () => parse(49, ventilatorRecordList(), 1, 1),
    (e) => e.code === "capacity",
  );
  const b = new Uint8Array(12);
  new DataView(b.buffer).setUint16(10, 65535, true);
  assert.throws(
    () => parse(49, b),
    (e) => e.code === "capacity",
  );
  b.fill(0);
  assert.deepEqual(parse(49, b).records, []);
});
test("fixed314 statistics expose every15 summary fields and12x5 metrics with unsigned, signed SDK and correct predivision float rounding", () => {
  const b = ventilatorStatistics(),
    r = v.decodeViatomVentilatorStatistics(b),
    d = new DataView(b.buffer);
  assert.equal(r.fileVersionRaw, 255);
  assert.equal(r.fileTypeRaw, 254);
  assert.equal(r.layout, "sdk139-fixed314");
  assert.equal(Object.keys(r.summary).length, 15);
  Object.values(r.summary).forEach((x, i) =>
    assert.equal(x, d.getUint32(10 + i * 4, true)),
  );
  Object.values(r.sdkSummary).forEach((x, i) =>
    assert.equal(x, d.getInt32(10 + i * 4, true)),
  );
  for (const [m, i, div, slot] of [
    ["pressure", 0, 10, 4],
    ["ipap", 1, 10, 4],
    ["epap", 2, 10, 4],
    ["vt", 3, 1, 3],
    ["mv", 4, 10, 3],
    ["leak", 5, 10, 4],
    ["rr", 6, 1, 3],
    ["ti", 7, 10, 3],
    ["ie", 8, 10000, 3],
    ["spo2", 9, 1, 0],
    ["pr", 10, 1, 2],
    ["hr", 11, 1, 2],
  ]) {
    const a = r.metrics[m];
    assert.ok(a.raw instanceof Uint32Array);
    assert.ok(a.values instanceof Float64Array);
    assert.equal(a.reportIndex, slot);
    assert.equal(a.divisor, div);
    assert.ok(
      div === 1
        ? a.sdkValues instanceof Int32Array
        : a.sdkValues instanceof Float32Array,
    );
    for (let j = 0; j < 5; j++) {
      const u = d.getUint32(74 + i * 20 + j * 4, true),
        s = d.getInt32(74 + i * 20 + j * 4, true);
      assert.equal(a.raw[j], u);
      assert.equal(a.values[j], u / div);
      assert.equal(
        a.sdkValues[j],
        div === 1 ? s : Math.fround(Math.fround(s) / div),
      );
    }
  }
  assert.notEqual(r.metrics.pressure.sdkValues[2], Math.fround(16777219 / 10));
  assert.deepEqual(
    r.reservedRaw,
    Uint8Array.from([
      ...new Uint8Array(8).fill(165),
      ...new Uint8Array(4).fill(166),
    ]),
  );
  assert.deepEqual(r.extensions, Uint8Array.of(167, 168, 169));
  assert.equal(r.pressureUnit, "device-setting-required");
  assert.equal(r.integrity, "not-established");
  b.fill(0);
  assert.equal(r.raw[0], 255);
});
test("every short statistics length rejects; exact314 accepts, suffix preserved, detached/shared/wrong inputs or invalid maximum reject", () => {
  for (let n = 0; n < 314; n++)
    assert.throws(() => v.decodeViatomVentilatorStatistics(new Uint8Array(n)));
  assert.equal(
    v.decodeViatomVentilatorStatistics(new Uint8Array(314)).metrics.hr.raw
      .length,
    5,
  );
  for (const max of [0, 313, 67108865, NaN])
    assert.throws(() =>
      v.decodeViatomVentilatorStatistics(ventilatorStatistics(), max),
    );
  assert.throws(() =>
    v.decodeViatomVentilatorStatistics(
      new Uint8Array(new SharedArrayBuffer(314)),
    ),
  );
});
test("all five models share explicit list and start/absolute offsets/end, complete data with source frames, bounded progress and no setup writes", async () => {
  for (const model of Object.keys(v.viatomVentilatorModels)) {
    const p = ventilatorRecordPeer(),
      c = v.createViatomVentilator({ ...p.options, model }),
      progress = [];
    await c.ready;
    try {
      assert.equal(c.metadata().fileReadClosed, null);
      assert.equal(p.state.calls.length, 0);
      const list = await c.getFileList({ startTimeRaw: 0, recordType: 1 });
      assert.equal(list.data.records.length, 2);
      const r = await c.readStatisticsFile("20261030_day.stat", {
        onChunk: async (x) => {
          await tick();
          progress.push([x.offset, x.total, x.done, x.raw.command]);
        },
      });
      assert.deepEqual(r.download.bytes, ventilatorStatistics());
      assert.equal(r.download.complete, true);
      assert.equal(r.download.start.command, 50);
      assert.equal(r.download.end.command, 52);
      assert.equal(r.download.start.counterRaw, 77);
      assert.equal(r.data.summary.usageDays, 4294967295);
      assert.deepEqual(
        progress.map((x) => x[0]),
        [0, 71, 142, 213, 284],
      );
      assert.equal(progress.at(-1)[2], true);
      assert.equal(r.download.source.targetUserId, "fixture-owner");
      assert.equal(c.metadata().fileReadClosed, true);
      const calls = p.state.calls;
      assert.deepEqual(
        calls.map((b) => b[1]),
        [49, 50, 51, 51, 51, 51, 51, 52],
      );
      const start = calls[1].slice(7, -1);
      assert.equal(start.length, 36);
      assert.equal(
        new TextDecoder().decode(start.slice(0, 17)),
        "20261030_day.stat",
      );
      assert.deepEqual(start.slice(17), new Uint8Array(19));
      assert.deepEqual(
        calls
          .filter((b) => b[1] === 51)
          .map((b) =>
            new DataView(b.buffer, b.byteOffset + 7, 4).getUint32(0, true),
          ),
        [0, 71, 142, 213, 284],
      );
      assert.deepEqual(await c.readBatch(), []);
    } finally {
      await c.close();
    }
  }
});
test("exact32byte UTF8 native names stay intact; invalid paths,overlong/unpaired text and options reject before I/O", async () => {
  const p = ventilatorRecordPeer(),
    c = v.createViatomVentilator(p.options);
  await c.ready;
  try {
    for (const name of [
      "",
      ".",
      "..",
      "a/b",
      "a\\b",
      "a\0b",
      "a".repeat(33),
      "\ud800",
      "😀".repeat(9),
    ])
      await assert.rejects(c.readFile(name));
    for (const o of [
      { maxBytes: 0 },
      { maxChunks: 0 },
      { timeoutMs: 0 },
      { onChunk: 1 },
    ])
      await assert.rejects(c.readFile("a.stat", o));
    assert.equal(p.state.calls.length, 0);
    await c.readFile("😀".repeat(8));
    assert.equal(p.state.calls[0].slice(7, -1).length, 36);
  } finally {
    await c.close();
  }
});
test("zero/oversize/short-start,empty/overshoot/chunk-cap and observer failures attempt END and never report complete", async () => {
  for (const [cfg, opts, code] of [
    [{ declaredSize: 0 }, {}, "format"],
    [{ declaredSize: 4294967295 }, {}, "capacity"],
    [{ shortStart: true }, {}, "format"],
    [{ empty: true }, {}, "format"],
    [{ overshoot: true }, {}, "format"],
    [{}, { maxChunks: 1 }, "capacity"],
    [
      {},
      {
        onChunk: () => {
          throw Error("observer");
        },
      },
      "transport",
    ],
  ]) {
    const p = ventilatorRecordPeer(cfg),
      c = v.createViatomVentilator(p.options);
    await c.ready;
    await assert.rejects(c.readFile("a.stat", opts), (e) => e.code === code);
    assert.equal(p.state.calls.at(-1)[1], 52);
    assert.equal(c.metadata().fileReadClosed, true);
    await c.close();
  }
});
test("all transfer failure stages preserve native raw status including failed END; partial/failed completion never claims closed", async () => {
  for (const command of [49, 50, 51, 52]) {
    const p = ventilatorRecordPeer({ errorCommand: command, errorType: 243 }),
      c = v.createViatomVentilator(p.options);
    await c.ready;
    try {
      await assert.rejects(
        command === 49
          ? c.getFileList({ startTimeRaw: 0, recordType: 1 })
          : c.readFile("a.stat"),
        (e) =>
          e instanceof v.ViatomVentilatorQueryError &&
          e.response.frame.command === command &&
          e.response.data.packageTypeRaw === 243,
      );
      assert.equal(
        c.metadata().fileReadClosed,
        command === 49 ? null : command !== 52,
      );
    } finally {
      await c.close();
    }
  }
});
test("interleaved passive metadata/events share FIFO while transfers keep exclusivity; abort,total deadline and close cancel withheld replies", async () => {
  const p = ventilatorRecordPeer({ holdCommand: 51 }),
    c = v.createViatomVentilator(p.options);
  await c.ready;
  const wait = c.readFile("a.stat");
  await tick();
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
  p.state.held();
  // Only first chunk is released; close must reject the remainder without a fake END receipt.
  await tick();
  await c.close();
  await assert.rejects(wait);
  assert.equal(c.metadata().fileReadClosed, false);
  for (const aborting of [false, true]) {
    const q = ventilatorRecordPeer({ holdCommand: 51 }),
      d = v.createViatomVentilator(q.options),
      abort = new AbortController();
    await d.ready;
    const pending = d.readFile("a.stat", {
      timeoutMs: 20,
      signal: abort.signal,
    });
    if (aborting) {
      await tick();
      abort.abort();
    }
    await assert.rejects(
      pending,
      (e) => e.code === (aborting ? "aborted" : "deadline"),
    );
    assert.equal(d.metadata().fileReadClosed, false);
    await d.close();
  }
});
test("passive file/list replies retain native formats in common events and exact array-byte accounting", async () => {
  const p = ventilatorRecordPeer(),
    d = createHealthApi({
      v: v.viatomVentilatorDevice({ events: true }, p.options),
    }).device("v");
  await d.start({});
  try {
    for (const command of [49, 50, 51, 52]) {
      const body =
        command === 49
          ? ventilatorRecordList()
          : Uint8Array.of(255, 255, 255, 255, 165);
      p.emitRaw(ventilatorFrame(command, body));
      const r = await d.getEvents();
      assert.equal(r.raw.frame.command, command);
      assert.deepEqual(r.raw.data.raw, body);
    }
    assert.equal(d.api.connection().stats().queuedBytes, 0);
  } finally {
    await d.disconnect();
  }
});
test("finite native statistics handle downloads once then cleanly closes, with selected aggregate lexicon and full native acquisition", async () => {
  const p = ventilatorRecordPeer(),
    d = createHealthApi({
      s: v.viatomVentilatorStatisticsDevice(
        {
          respiration: true,
          heartRate: true,
          oxygenSaturation: true,
          profile: true,
        },
        { native: { ...p.options, fileName: "20261030_day.stat" } },
      ),
    }).device("s");
  try {
    await d.start({});
    assert.equal(p.state.closeCalls, 1);
    assert.equal(d.api.connection().acquisition.close.linkClosed, true);
    assert.equal(d.api.connection().acquisition.metadata.fileReadClosed, true);
    const respiration = await d.getRespiration();
    assert.equal(
      respiration.data.respiration.metrics.pressure.raw[0],
      4294967295,
    );
    const h = await d.getHeartRate();
    assert.deepEqual(h.data.heartRate.values, Float64Array.of(16777219));
    assert.equal(h.data.heartRate.representation, "aggregate-report-slot");
    assert.equal(h.data.heartRate.clockBasis, "aggregate-no-timeline");
    const o = await d.getOxygenSaturation();
    assert.deepEqual(
      o.data.oxygenSaturation.values,
      Float64Array.of(4294967295),
    );
    assert.equal((await d.getProfile()).data.profile.kind, "statistics");
    assert.equal(p.state.calls.filter((b) => b[1] === 50).length, 1);
    assert.equal(p.state.calls.filter((b) => b[1] === 52).length, 1);
  } finally {
    await d.disconnect();
  }
});
test("saved summary bytes are snapshotted with source, same finite aggregate projections and no native acquisition", async () => {
  const b = ventilatorStatistics(),
    p = ventilatorRecordPeer(),
    factory = v.viatomVentilatorStatisticsDevice(
      { respiration: true, heartRate: true },
      { bytes: b, source: p.options.source },
    );
  b.fill(0);
  const d = createHealthApi({ s: factory }).device("s");
  try {
    await d.start({});
    assert.equal(d.api.connection().acquisition, null);
    assert.equal((await d.getRespiration()).data.respiration.raw[0], 255);
    assert.equal(
      (await d.getHeartRate()).raw.source.targetUserId,
      "fixture-owner",
    );
    assert.equal(p.state.calls.length, 0);
  } finally {
    await d.disconnect();
  }
});
test("finite native summary never exposes data after failed END,forced close or short statistics", async () => {
  for (const mode of ["end", "forced", "short"]) {
    const p = ventilatorRecordPeer(
      mode === "end"
        ? { errorCommand: 52 }
        : mode === "short"
          ? { bytes: new Uint8Array(313) }
          : {},
    );
    if (mode === "forced") p.link.close = async () => ({ forced: true });
    const d = createHealthApi({
      s: v.viatomVentilatorStatisticsDevice(
        { respiration: true },
        { native: { ...p.options, fileName: "a.stat" } },
      ),
    }).device("s");
    await assert.rejects(d.start({}), (e) => e.name === "HealthStartError");
    await d.disconnect();
  }
});
