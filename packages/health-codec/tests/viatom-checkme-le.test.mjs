import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  openViatomCheckmeLeLog,
  openViatomCheckmeLeRecording,
  viatomCheckmeLeLogDevice,
  viatomCheckmeLeRecordingDevice,
} from "../dist/local/viatom.js";
import {
  logKinds,
  logOptions,
  recordOptions,
  checkmeLog,
  checkmeRecording,
} from "./fixtures/viatom-checkme-le.mjs";
import { source } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e.code === c;
for (const kind of logKinds) {
  test(`Checkme LE ${kind}:complete rows,native extremes,reserved bits and invalid civil dates`, () => {
    const bytes = checkmeLog(kind),
      r = openViatomCheckmeLeLog(bytes, logOptions(kind)),
      m = r.metadata();
    assert.equal(m.records, 3);
    assert.equal(m.integrity, "unverified");
    assert.equal(m.clockBasis, "record-index");
    const first = r.readBlock(1),
      last = r.readBlock(4096);
    assert.equal(first.count, 1);
    assert.equal(first.records[0].kind, kind);
    assert.equal(first.records[0].calendar.valid, true);
    assert.equal(first.records[0].calendar.year, 2024);
    assert.equal(last.start, 1);
    assert.equal(last.count, 2);
    assert.equal(last.done, true);
    assert.equal(last.records[0].calendar.valid, false);
    assert.equal("timestamp" in first.records[0], false);
    assert.deepEqual(first.raw, bytes.slice(0, m.stride));
    if (kind === "ecg") {
      assert.equal(first.records[0].measureMode, 254);
      assert.equal(first.records[0].raw[9], 173);
      assert.equal(last.records[0].normalCode, 255);
    }
    if (kind === "oximetry") {
      assert.equal(first.records[0].heartRate, 0);
      assert.equal(last.records[0].heartRate, 255);
      assert.equal(last.records[0].perfusionIndexPercent, 25.5);
      assert.equal(last.records[0].normal, false);
    }
    if (kind === "daily-check") {
      assert.equal(last.records[0].heartRate, 65535);
      assert.equal(first.records[0].raw[16], 184);
      assert.equal(first.records[0].oxyNormalCode, 253);
    }
    if (kind === "temperature") {
      assert.equal(last.records[0].temperatureRawBits, 0x7fa12345);
      assert.ok(Number.isNaN(last.records[0].temperatureCelsius));
      assert.equal(last.records[1].temperatureCelsius, -Infinity);
    }
    assert.equal(r.readBlock().count, 0);
    r.close();
    assert.throws(() => r.metadata(), code("closed"));
  });
  test(`Checkme LE ${kind}:typed finite getters/events with source ownership`, async () => {
    const metric =
      kind === "temperature"
        ? "temperature"
        : kind === "ecg"
          ? "events"
          : "heartRate";
    const definition = viatomCheckmeLeLogDevice(
      { [metric]: true, profile: true },
      {
        ...logOptions(kind),
        source,
        open: () => checkmeLog(kind),
        batchRecords: 2,
      },
    );
    const d = createHealthApi({ d: definition }).device("d");
    await d.start({ source: { targetUserId: "other" }, kind: "other" });
    const m = (await d.getProfile()).data.profile;
    assert.equal(m.kind, kind);
    const rows = [];
    for await (const r of d.stream(metric)) rows.push(r);
    assert.equal(rows.length, 2);
    assert.equal(rows.at(-1).raw.block.done, true);
    const raw = rows[0].raw;
    assert.equal(raw.source.targetUserId, source.targetUserId);
    if (metric === "events") {
      assert.equal(
        rows[0].data.events.data.events[0].clock.unit,
        "record-index",
      );
      assert.equal(rows[0].data.events.data.events[0].code.value, 0);
    } else {
      const v = rows[0].data[metric];
      assert.ok(
        v.values instanceof
          (kind === "temperature"
            ? Float32Array
            : kind === "oximetry"
              ? Uint8Array
              : Uint16Array),
      );
      assert.deepEqual(v.recordIndices, Uint32Array.of(0, 1));
      assert.equal(v.invalid?.[0] ?? null, kind === "oximetry" ? 1 : null);
      assert.equal(v.calendars[1].valid, false);
    }
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  });
  test(`Checkme LE ${kind}:truncation,limits,snapshots and empty EOF`, () => {
    const b = checkmeLog(kind);
    assert.throws(
      () => openViatomCheckmeLeLog(b.slice(0, -1), logOptions(kind)),
      code("format"),
    );
    assert.throws(
      () => openViatomCheckmeLeLog(b, { ...logOptions(kind), maxRecords: 2 }),
      code("capacity"),
    );
    assert.throws(
      () =>
        openViatomCheckmeLeLog(b, {
          ...logOptions(kind),
          maxBytes: b.length - 1,
        }),
      code("capacity"),
    );
    const r = openViatomCheckmeLeLog(b, logOptions(kind));
    b.fill(0);
    const original = r.bytes();
    original.fill(0);
    const block = r.readBlock(1);
    block.raw.fill(0);
    assert.equal(r.bytes()[0], 232);
    for (const n of [0, -1, 4097, NaN, 1.5])
      assert.throws(() => r.readBlock(n), code("input"));
    r.close();
    r.close();
    const empty = openViatomCheckmeLeLog(new Uint8Array(), logOptions(kind));
    assert.deepEqual(empty.readBlock().records, []);
    assert.equal(empty.readBlock().done, true);
    empty.close();
  });
}
test("Checkme LE explicit profiles/checksum/kind and selected metrics reject guessing", () => {
  for (const patch of [
    { profile: "auto" },
    { kind: "pod" },
    { checksum: "require" },
    { checksum: undefined },
  ])
    assert.throws(() =>
      openViatomCheckmeLeLog(checkmeLog("ecg"), {
        ...logOptions("ecg"),
        ...patch,
      }),
    );
  for (const [kind, mapping] of [
    ["ecg", { ecg: true }],
    ["ecg", { heartRate: true }],
    ["temperature", { oxygenSaturation: true }],
    ["oximetry", { temperature: true }],
  ])
    assert.throws(() =>
      viatomCheckmeLeLogDevice(mapping, {
        ...logOptions(kind),
        source,
        open: () => new Uint8Array(),
      }),
    );
  assert.throws(() =>
    viatomCheckmeLeRecordingDevice(
      { ppg: true },
      { ...recordOptions, source, open: () => checkmeRecording() },
    ),
  );
});
test("Checkme LE oximetry getter retains native saturation and only documented zero invalid flag", async () => {
  const d = createHealthApi({
    d: viatomCheckmeLeLogDevice(
      { oxygenSaturation: true },
      { ...logOptions("oximetry"), source, open: () => checkmeLog("oximetry") },
    ),
  }).device("d");
  await d.start({});
  const r = await d.getOxygenSaturation();
  assert.deepEqual(r.data.oxygenSaturation.values, Uint8Array.of(0, 255, 255));
  assert.deepEqual(r.data.oxygenSaturation.invalid, Uint8Array.of(1, 0, 0));
  await d.disconnect();
});
test("Checkme LE ECG21 strict lengths,signed extremes,independent HR cursor and summary", () => {
  const b = checkmeRecording(),
    r = openViatomCheckmeLeRecording(b, recordOptions),
    m = r.metadata();
  assert.equal(m.samples, 7);
  assert.equal(m.heartRateSamples, 3);
  assert.equal(m.recordingSeconds, 3);
  assert.equal(m.integrity, "unverified");
  assert.equal(m.summary.stRaw, -32768);
  assert.equal(m.summary.stMillivolts, -327.68);
  assert.equal(m.summary.heartRate, 65535);
  assert.equal(m.summary.qtMilliseconds, 65531);
  const w = r.readBlock(3),
    h = r.readHeartRateBlock(1);
  assert.deepEqual(w.data.values, Int16Array.of(-32768, -1, 0));
  assert.equal(w.data.millivolts, null);
  assert.equal(h.start, 0);
  assert.equal(h.data.values[0], 0);
  assert.equal(h.data.invalid[0], 1);
  assert.equal(h.data.sampleRateHz, 1);
  assert.equal(w.data.sampleRateHz, 500);
  assert.equal(r.readBlock().count, 4);
  assert.deepEqual(
    r.readHeartRateBlock().data.values,
    Uint16Array.of(65535, 65),
  );
  assert.equal(r.readBlock().done, true);
  r.close();
});
test("Checkme LE ECG calibration is explicit and no signed value is replaced", () => {
  const r = openViatomCheckmeLeRecording(checkmeRecording(), {
      ...recordOptions,
      calibration: "documented-4033/3145632",
    }),
    w = r.readBlock().data;
  w.values.forEach((n, i) =>
    assert.equal(w.millivolts[i], (n * 4033) / (32767 * 12 * 8)),
  );
  assert.ok(Number.isFinite(w.millivolts[0]));
  r.close();
});
test("Checkme LE result FF overrides flags;unknown bit7 and all native codes survive", () => {
  for (const result of [0, 255, 127, 128, 254]) {
    const r = openViatomCheckmeLeRecording(
        checkmeRecording({ result }),
        recordOptions,
      ),
      d = r.metadata().summary.diagnosis;
    assert.equal(
      d.status,
      result === 0 ? "regular" : result === 255 ? "poor-signal" : "flags",
    );
    assert.equal(d.raw, result);
    assert.equal(d.unknownBits, result === 255 ? 0 : result & 128);
    assert.equal(d.highHeartRate, result !== 255 && !!(result & 1));
    r.close();
  }
});
test("Checkme LE ECG rejects odd/inconsistent/missing lengths and caps without truncation", () => {
  const b = checkmeRecording();
  for (const p of [0, 2]) {
    const x = b.slice();
    x[p] |= 1;
    assert.throws(
      () => openViatomCheckmeLeRecording(x, recordOptions),
      code("format"),
    );
  }
  for (const x of [
    b.slice(0, -1),
    Uint8Array.from([...b, 0]),
    new Uint8Array(20),
  ])
    assert.throws(() => openViatomCheckmeLeRecording(x, recordOptions));
  for (const patch of [
    { checksum: "require" },
    { profile: "auto" },
    { calibration: "auto" },
    { maxSamples: 6 },
    { maxBytes: b.length - 1 },
  ])
    assert.throws(() =>
      openViatomCheckmeLeRecording(b, { ...recordOptions, ...patch }),
    );
  const r = openViatomCheckmeLeRecording(b, recordOptions);
  for (const n of [0, 4097, NaN]) {
    assert.throws(() => r.readBlock(n));
    assert.throws(() => r.readHeartRateBlock(n));
  }
  r.close();
});
test("Checkme LE ECG snapshots,empty recordings and closed tools retain no private file", () => {
  const b = checkmeRecording(),
    r = openViatomCheckmeLeRecording(b, recordOptions);
  b.fill(0);
  r.metadata().header.fill(0);
  r.bytes().fill(0);
  r.readBlock(1).data.raw.fill(0);
  assert.equal(r.bytes()[0], 6);
  assert.equal(r.metadata().header[0], 6);
  r.close();
  r.close();
  assert.throws(() => r.bytes(), code("closed"));
  assert.throws(() => r.readHeartRateBlock(), code("closed"));
  const e = openViatomCheckmeLeRecording(
    checkmeRecording({ samples: [], hrs: [] }),
    recordOptions,
  );
  assert.equal(e.readBlock().done, true);
  assert.equal(e.readHeartRateBlock().count, 0);
  e.close();
});
test("Checkme LE finite common ECG and HR streams can run independently", async () => {
  const d = createHealthApi({
    d: viatomCheckmeLeRecordingDevice(
      { ecg: true, heartRate: true, profile: true },
      {
        ...recordOptions,
        source,
        open: () => checkmeRecording(),
        batchSamples: 2,
      },
    ),
  }).device("d");
  await d.start({});
  await assert.rejects(d.api.connection().read("unknown"), code("input"));
  const collect = async (metric) => {
    const rows = [];
    for await (const r of d.stream(metric)) rows.push(r);
    return rows;
  };
  const [ecg, hr] = await Promise.all([collect("ecg"), collect("heartRate")]);
  assert.equal(ecg.length, 4);
  assert.equal(hr.length, 2);
  assert.equal(ecg.at(-1).raw.block.done, true);
  assert.equal(hr.at(-1).raw.block.done, true);
  assert.equal(ecg[0].data.ecg.values[0], -32768);
  assert.equal(hr[0].data.heartRate.values[1], 65535);
  assert.equal(ecg[0].raw.source.targetUserId, source.targetUserId);
  assert.equal((await d.getProfile()).data.profile.samples, 7);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});
test("Checkme LE late source resolution after cancellation never starts either reader", async () => {
  for (const file of [false, true]) {
    let finish, opened;
    const waiting = new Promise((r) => (finish = r)),
      ready = new Promise((r) => (opened = r));
    const d = createHealthApi({
      d: file
        ? viatomCheckmeLeRecordingDevice(
            { ecg: true },
            {
              ...recordOptions,
              source,
              open: () => {
                opened();
                return waiting;
              },
            },
          )
        : viatomCheckmeLeLogDevice(
            { events: true },
            {
              ...logOptions("ecg"),
              source,
              open: () => {
                opened();
                return waiting;
              },
            },
          ),
    }).device("d");
    const p = d.start({});
    void p.catch(() => {});
    await ready;
    const closing = d.disconnect();
    finish(file ? checkmeRecording() : checkmeLog("ecg"));
    await closing;
    await assert.rejects(p);
  }
});
