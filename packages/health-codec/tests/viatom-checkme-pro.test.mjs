import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import { openViatomCheckmeProLog, viatomCheckmeProLogName, viatomCheckmeProLogDevice } from "../dist/local/viatom.js";
import { proKinds, proOptions, proSelection, proLog, proStrides } from "./fixtures/viatom-checkme-pro.mjs";
import { source } from "./fixtures/viatom.mjs";
const code = (value) => (error) => error.code === value;
const getter = { users: "events", ecg: "events", oximetry: "heartRate", temperature: "temperature", sleep: "sleep", "blood-pressure": "bloodPressure", "daily-check": "oxygenSaturation", pedometer: "steps", glucose: "glucose" };
for (const kind of proKinds) {
  test(`Checkme Pro ${kind}: exact layout,finite cursor,raw snapshot and civil clocks`, () => {
    const bytes = proLog(kind), before = bytes.slice(), options = proOptions(kind), r = openViatomCheckmeProLog(bytes, options);
    bytes.fill(0); options.selection.kind = "other";
    const metadata = r.metadata();
    assert.equal(metadata.stride, proStrides[kind]); assert.equal(metadata.records, 3);
    assert.equal(metadata.integrity, "unverified"); assert.equal(metadata.ownership, "caller-selection-not-verified");
    assert.equal(metadata.selection.kind, kind); metadata.selection.kind = "other";
    assert.equal(r.metadata().selection.kind, kind);
    const first = r.readBlock(1), last = r.readBlock(4096), row = first.records[0];
    assert.equal(first.start, 0); assert.equal(first.count, 1); assert.equal(first.done, false);
    assert.equal(last.start, 1); assert.equal(last.count, 2); assert.equal(last.done, true);
    assert.equal(row.kind, kind); assert.deepEqual(first.raw, before.slice(0, metadata.stride));
    const calendar = kind === "users" ? "birthDate" : "calendar";
    assert.equal(row[calendar].valid, true); assert.equal(last.records[0][calendar].valid, false);
    assert.equal("timestamp" in row, false); assert.equal("recordName" in row, false);
    first.raw.fill(0); assert.deepEqual(r.bytes(), before);
    assert.equal(r.readBlock().count, 0); assert.equal(r.readBlock().done, true);
    r.close(); r.close(); assert.equal(r.closed, true);
    for (const operation of [() => r.metadata(), () => r.bytes(), () => r.readBlock()]) assert.throws(operation, code("closed"));
  });
  test(`Checkme Pro ${kind}: common getters preserve native rows and host ownership`, async () => {
    const metric = getter[kind], options = proOptions(kind), owned = { ...source }, bytes = proLog(kind); let opened = 0;
    const definition = viatomCheckmeProLogDevice({ [metric]: true, profile: true }, { ...options, source: owned, open: (signal) => { assert.equal(signal.aborted, false); opened++; return bytes; }, batchRecords: 2 });
    options.selection.deviceUserId = 250; owned.targetUserId = "mutated";
    const d = createHealthApi({ d: definition }).device("d");
    await d.start({ source: { targetUserId: "remote-other" }, selection: { kind: "glucose", deviceUserId: 99 } });
    const profile = await d.getProfile(); assert.equal(profile.data.profile.selection.kind, kind);
    if (["blood-pressure", "daily-check", "pedometer", "glucose"].includes(kind)) assert.equal(profile.data.profile.selection.deviceUserId, 7);
    const batches = []; for await (const reading of d.stream(metric)) batches.push(reading);
    assert.equal(opened, 1); assert.equal(batches.length, 2); assert.equal(batches[0].raw.block.start, 0); assert.equal(batches[1].raw.block.done, true);
    assert.equal(batches[0].raw.source.targetUserId, source.targetUserId);
    if (metric === "events") { assert.equal(batches[0].data.events.data.events[0].clock.unit, "record-index"); assert.equal(batches[0].data.events.raw[0].block.records[0].kind, kind); }
    else { const value = batches[0].data[metric]; assert.equal(value.metric, metric); assert.equal(value.records[0].kind, kind); assert.equal(value.validity, "not-specified"); assert.deepEqual(value.recordIndices, Uint32Array.of(0, 1)); }
    const c = d.api.connection(); assert.equal(c.closed, false); await d.disconnect(); assert.equal(c.closed, true);
  });
}
test("Checkme Pro names require explicit device IDs only for scoped kinds", () => {
  const names = { users: "usr.dat", ecg: "ecg.dat", oximetry: "oxi.dat", temperature: "tmp.dat", sleep: "slm.dat", "blood-pressure": "7nibp.dat", "daily-check": "7dlc.dat", pedometer: "7ped.dat", glucose: "7glu.dat" };
  for (const kind of proKinds) assert.equal(viatomCheckmeProLogName(proSelection(kind)), names[kind]);
  assert.equal(viatomCheckmeProLogName({ kind: "glucose", deviceUserId: 0 }), "0glu.dat");
  assert.equal(viatomCheckmeProLogName({ kind: "glucose", deviceUserId: 255 }), "255glu.dat");
  for (const selection of [{ kind: "glucose" }, { kind: "users", deviceUserId: 1 }, { kind: "bpcal", deviceUserId: 1 }, { kind: "__proto__" }, ...[-1, 256, 1.5, "7", NaN].map(deviceUserId => ({ kind: "glucose", deviceUserId }))]) assert.throws(() => viatomCheckmeProLogName(selection), code("input"));
});
test("Checkme Pro numeric widths,scales,SDK BPI projections and unparsed tails stay exact", () => {
  const rows = Object.fromEntries(proKinds.map(kind => [kind, openViatomCheckmeProLog(proLog(kind), proOptions(kind)).readBlock().records]));
  assert.equal(rows.users[0].deviceUserId, 0); assert.equal(rows.users[1].deviceUserId, 255);
  assert.equal(rows.users[0].name, "José"); assert.equal(rows.users[1].name, " A"); assert.equal(rows.users[1].nameRaw[3], 116);
  assert.equal(rows.users[1].weightRaw, 65535); assert.equal(rows.users[1].weightKg, 6553.5); assert.equal(rows.users[1].heightCm, 65535);
  assert.equal(rows.ecg[1].voice, true); assert.equal(rows.ecg[2].voice, false); assert.equal(rows.ecg[2].voiceCode, 2);
  assert.equal(rows.oximetry[0].pulseRate, 0); assert.equal(rows.oximetry[1].pulseRate, 255); assert.equal(rows.oximetry[0].perfusionIndexPercent, 25.5);
  assert.equal(rows.temperature[1].temperatureRaw, 65535); assert.equal(rows.temperature[1].temperatureCelsius, 6553.5);
  assert.equal(rows.sleep[0].durationRaw, 4294967295); assert.equal(rows.sleep[0].durationNativeInt, -1); assert.equal(rows.sleep[1].durationNativeInt, -2147483648); assert.equal(rows.sleep[2].durationNativeInt, 2147483647);
  assert.equal(rows.sleep[0].lowOxygenSeconds, 65535); assert.equal(rows.sleep[0].lowOxygenCount, 65534);
  assert.equal(rows["blood-pressure"][0].systolicRaw, 65535); assert.equal(rows["blood-pressure"][0].diastolicRaw, 255);
  assert.equal(rows["daily-check"][0].heartRate, 65535);
  assert.deepEqual(rows["daily-check"].map(row => row.sdkBloodPressure), [{ bpi: 100, diastolic: 255, systolic: 255 }, { bpi: 255, diastolic: 255, systolic: 255 }, { bpi: 255, diastolic: 70, systolic: 120 }]);
  assert.deepEqual(rows["daily-check"][0].bloodPressureRaw, Uint8Array.of(0, 120));
  assert.equal(rows.pedometer[0].steps, 4294967295); assert.equal(rows.pedometer[0].distanceKm, 42949672.95); assert.equal(rows.pedometer[0].averageSpeedKmPerSecond, 429496729.5); assert.equal(rows.pedometer[0].energyKcal, 42949672.95); assert.equal(rows.pedometer[0].fatGrams, 655.35); assert.equal(rows.pedometer[0].durationSeconds, 65534); assert.deepEqual(rows.pedometer[0].reserved, Uint8Array.of(0xae, 0xbf));
  assert.equal(rows.glucose[0].glucoseMgDl, 65535); assert.deepEqual(rows.glucose[0].reserved, new Uint8Array(23).fill(0xfd));
});
test("Checkme Pro rejects wrong profiles,policy,partial rows and capacity before decoding", () => {
  for (const kind of proKinds) {
    const options = proOptions(kind), bytes = proLog(kind);
    assert.throws(() => openViatomCheckmeProLog(bytes.subarray(1), options), code("format"));
    for (const extra of [{ profile: "checkme-le-fixed-records-v1" }, { checksum: "crc" }, { maxRecords: 2 }, { maxBytes: bytes.length - 1 }]) assert.throws(() => openViatomCheckmeProLog(bytes, { ...options, ...extra }));
    const reader = openViatomCheckmeProLog(bytes, options); for (const count of [0, -1, 4097, 1.5, NaN]) assert.throws(() => reader.readBlock(count), code("input"));
    assert.equal(reader.readBlock(1).start, 0);
    const empty = openViatomCheckmeProLog(new Uint8Array(), { ...options, maxRecords: 0, maxBytes: 0 }); assert.equal(empty.readBlock().done, true);
  }
});
test("Checkme Pro user UTF8 display policy preserves full bytes and unknown codes", () => {
  const b = proLog("users", 1); b.fill(0x20, 1, 17); b.set([0xef, 0xbb, 0xbf, 0xff], 1);
  const row = openViatomCheckmeProLog(b, proOptions("users")).readBlock().records[0];
  assert.equal(row.name, "\ufeff\ufffd" + " ".repeat(12)); assert.deepEqual(row.nameRaw, b.slice(1, 17)); assert.equal(row.sexCode, 254);
});
test("Checkme Pro common selection/getter/bounds checks happen before host acquisition", () => {
  let calls = 0; const input = { ...proOptions("temperature"), source, open: () => { calls++; return proLog("temperature"); } };
  for (const mapping of [{ ecg: true }, { heartRate: true }, {}, { temperature: false }]) assert.throws(() => viatomCheckmeProLogDevice(mapping, input), code("input"));
  for (const extra of [{ maxBytes: 67108865 }, { maxRecords: -1 }, { batchRecords: 4097 }, { open: null }, { checksum: "crc" }, { selection: { kind: "glucose" } }]) assert.throws(() => viatomCheckmeProLogDevice({ temperature: true }, { ...input, ...extra }), code("input"));
  assert.equal(calls, 0);
});
test("Checkme Pro common abort rejects a late loader without opening a reader", async () => {
  let complete, signal;
  const d = createHealthApi({ d: viatomCheckmeProLogDevice({ glucose: true }, { ...proOptions("glucose"), source, open: s => { signal = s; return new Promise(resolve => complete = resolve); } }) }).device("d");
  const start = d.start(); await new Promise(resolve => setImmediate(resolve));
  const close = d.disconnect(); assert.equal(signal.aborted, true); complete(proLog("glucose"));
  await Promise.allSettled([start, close]); assert.throws(() => d.api.connection());
});
