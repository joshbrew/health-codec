import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../dist/local/viatom/poctor.js";
import * as all from "../dist/local/viatom.js";
import * as old from "../dist/local/viatom/bioland.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { poctorPeer, poctorRecord } from "./fixtures/viatom-poctor.mjs";
const bytes = (s) => new TextEncoder().encode(s),
  parse = (b) =>
    p.decodeViatomPoctorData(p.createViatomPoctorDecoder().push(b)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("Poctor model79 exact GATT route and canonical aggregate/isolated identities", () => {
  assert.strictEqual(p.createViatomPoctor, all.createViatomPoctor);
  assert.strictEqual(p.ViatomError, old.ViatomError);
  assert.ok(Object.isFrozen(p.viatomPoctorGatt));
  assert.equal(
    p.viatomPoctorGatt.service,
    "00010203-0405-0607-0809-0a0b0c0d1910",
  );
  assert.equal(
    p.viatomPoctorGatt.command,
    "00010203-0405-0607-0809-0a0b0c0d2b11",
  );
  assert.equal(
    p.viatomPoctorGatt.response,
    "00010203-0405-0607-0809-0a0b0c0d2b10",
  );
});
test("strict CRLF framing handles every split,multiple records and UTF8 fragmentation without manufacturing checksum/counters", () => {
  const packets = [
      poctorRecord(),
      poctorRecord(1, 456),
      poctorRecord(3, 234),
      bytes("0,0,\r\n"),
    ],
    raw = Uint8Array.from(packets.flatMap((x) => [...x]));
  for (let i = 0; i <= raw.length; i++) {
    const d = p.createViatomPoctorDecoder(),
      rows = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.deepEqual(
      rows.map((r) => r.payload),
      packets.map((r) => r.slice(0, -2)),
    );
    assert.ok(rows.every((r) => r.integrity === "crlf-only-no-checksum"));
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
  const unicode = bytes("0,2026,10,30,11,35,123,μmol/L,終\r\n");
  for (let i = 0; i < unicode.length; i++) {
    const d = p.createViatomPoctorDecoder(),
      rows = [...d.push(unicode.slice(0, i)), ...d.push(unicode.slice(i))];
    assert.equal(p.decodeViatomPoctorData(rows[0]).fields[8], "終");
  }
});
test("record/input/frame caps and malformed CRLF fail closed,finish/reset erase partial state", () => {
  const d = p.createViatomPoctorDecoder(6);
  assert.equal(d.push(bytes("0,0,\r\n")).length, 1);
  d.push(bytes("0,"));
  assert.equal(d.bufferedBytes, 2);
  assert.throws(() => d.finish());
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  for (const input of [
    bytes("0,0\n"),
    bytes("0,0\rx"),
    bytes("1234567"),
    new Uint8Array(65537),
  ])
    assert.throws(() => p.createViatomPoctorDecoder(6).push(input));
  assert.throws(() =>
    p.createViatomPoctorDecoder().push(bytes("\r\n".repeat(257))),
  );
  const bad = p.createViatomPoctorDecoder();
  assert.throws(() => bad.push(bytes("x\n")));
  assert.throws(() => bad.push(poctorRecord()));
  bad.reset();
  assert.equal(bad.push(poctorRecord()).length, 1);
  bad.finish();
  assert.throws(() => bad.push(new Uint8Array()));
  for (const max of [1, 65537, NaN, 1.5])
    assert.throws(() => p.createViatomPoctorDecoder(max));
});
test("all65536 result values preserve glucose/ketone tenths and unscaled uric acid with raw fields and independent SDK integers", () => {
  for (let n = 0; n < 65536; n++)
    for (const [type, analyte, unit, divisor] of [
      [0, "glucose", "mmol/L", 10],
      [1, "uric-acid", "µmol/L", 1],
      [3, "ketone", "mmol/L", 10],
    ]) {
      const b = poctorRecord(type, n),
        d = parse(b);
      assert.equal(d.analyte, analyte);
      assert.equal(d.unit, unit);
      assert.equal(d.value, n / divisor);
      assert.equal(d.resultRaw, n);
      assert.equal(d.sdk.result, n);
      assert.equal(d.sdk.normal, true);
      assert.equal(d.layout, "nine-field");
      assert.deepEqual(d.raw, b);
    }
});
test("compact Lo/Hi lines normalize only framing;SDK trailing-CRLF fallback stays a separate diagnostic", () => {
  for (const type of [0, 1, 3])
    for (const limit of [0, 1, 2])
      for (const suffix of ["", ",", ",reserved"]) {
        const d = parse(bytes(`${type},${limit}${suffix}\r\n`));
        assert.equal(d.layout, "limit-record");
        assert.equal(
          d.limit,
          limit === 0 ? "low" : limit === 1 ? "high" : null,
        );
        assert.equal(d.value, null);
        assert.equal(d.clock, null);
        assert.equal(d.resultRaw, limit);
        assert.equal(d.sdk.normal, false);
        assert.equal(d.sdk.result, suffix ? limit : 1);
        assert.deepEqual(d.sdk.fallbackFields, suffix ? [] : ["result"]);
      }
});
test("invalid numeric tokens never become canonical SDK defaults or wrong-analyte measurements", () => {
  for (const token of [
    "",
    " ",
    "+1",
    "-1",
    "1.0",
    "1e2",
    "１２",
    "0x10",
    "1 ",
    "1\u2028",
    "1\u2029",
  ]) {
    const d = parse(bytes(`${token},2026,10,30,11,35,${token},x,y\r\n`));
    assert.equal(d.typeRaw, null);
    assert.equal(d.analyte, null);
    assert.equal(d.unit, null);
    assert.equal(d.value, null);
    assert.equal(d.resultRaw, null);
    assert.equal(d.sdk.state, "produced");
    assert.equal(d.sdk.type, 1);
    assert.equal(d.sdk.result, 1);
    assert.deepEqual(d.sdk.fallbackFields, ["type", "result"]);
  }
  const d = parse(bytes("0,x,10,30,11,35,123,x,y\r\n"));
  assert.equal(d.clock.year, null);
  assert.equal(d.clock.valid, false);
  assert.equal(d.value, 12.3);
  assert.equal(d.sdk.year, 0);
  assert.deepEqual(d.invalidFields, ["year"]);
});
test("signed32 numeric boundary,leading zeroes and source overflow exceptions stay explicit without JS precision truncation", () => {
  const max = parse(poctorRecord(0, 2147483647));
  assert.equal(max.resultRaw, 2147483647);
  assert.equal(max.value, 214748364.7);
  assert.equal(max.sdk.state, "produced");
  for (const token of ["2147483648", "999999999999999999999999"]) {
    const d = parse(poctorRecord(0, token));
    assert.equal(d.resultRaw, null);
    assert.equal(d.value, null);
    assert.equal(d.sdk.state, "would-throw");
    assert.deepEqual(d.sdk.fields, ["result"]);
  }
  const z = parse(bytes("000,02026,010,030,011,035,00123,x,y\r\n"));
  assert.equal(z.value, 12.3);
  assert.equal(z.sdk.type, 0);
  assert.equal(z.clock.year, 2026);
});
test("all native analyte codes and field-count layouts preserve unsupported types and opaque records", () => {
  for (let type = 0; type < 256; type++) {
    const d = parse(poctorRecord(type, 123));
    assert.equal(d.typeRaw, type);
    if (![0, 1, 3].includes(type)) {
      assert.equal(d.analyte, null);
      assert.equal(d.unit, null);
      assert.equal(d.value, null);
    }
  }
  for (const line of ["\r\n", "status\r\n"]) {
    const d = parse(bytes(line));
    assert.equal(d.kind, "opaque-record");
    assert.equal(d.reason, "too-few-fields");
  }
  const invalid = parse(Uint8Array.of(255, 44, 48, 13, 10));
  assert.equal(invalid.kind, "opaque-record");
  assert.equal(invalid.reason, "invalid-utf8");
  assert.equal(invalid.text, null);
  assert.equal(
    parse(bytes(Array(65).fill("0").join(",") + "\r\n")).reason,
    "too-many-fields",
  );
  assert.equal(
    parse(bytes(Array(64).fill("0").join(",") + "\r\n")).kind,
    "measurement",
  );
  for (const n of [2, 3, 8, 9, 10])
    assert.equal(
      parse(bytes(Array(n).fill("0").join(",") + "\r\n")).layout,
      n === 9 ? "nine-field" : "limit-record",
    );
});
test("native civil fields remain full year/minute resolution,invalid calendars retained and no century/UTC/seconds guessed", () => {
  for (const [date, valid] of [
    [[2024, 2, 29, 23, 59], true],
    [[2023, 2, 29, 0, 0], false],
    [[2000, 2, 29, 0, 0], true],
    [[2100, 2, 29, 0, 0], false],
    [[2026, 13, 1, 0, 0], false],
    [[2026, 1, 1, 24, 0], false],
    [[2026, 1, 1, 0, 60], false],
    [[25, 1, 1, 0, 0], true],
  ]) {
    const d = parse(poctorRecord(0, 123, date));
    assert.equal(d.clock.year, date[0]);
    assert.equal(d.clock.valid, valid);
    assert.equal(d.clock.basis, "device-civil-minute");
    assert.equal(d.clock.second, undefined);
    assert.equal(d.clock.utcMs, undefined);
  }
});
test("passive GATT setup snapshots host ownership/source without writes or invented native identity/queries", async () => {
  const x = poctorPeer(),
    g = gattFixture("oxy2", p.viatomPoctorGatt, { peer: x }),
    c = p.createViatomPoctor(g.options);
  await c.ready;
  assert.equal(x.state.writes, 0);
  assert.deepEqual(g.requested, Object.values(p.viatomPoctorGatt).slice(0, 3));
  const m = c.metadata();
  assert.equal(m.sdkModelId, 79);
  assert.equal(m.identity, "selected-link-no-native-identity");
  assert.equal(m.mode, "passive-zero-write");
  assert.equal(m.serial, undefined);
  x.emit(0, 123);
  const r = await c.read();
  assert.equal(r.data.value, 12.3);
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(r.source.targetUserId, x.options.source.targetUserId);
  assert.equal(x.state.writes, 0);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("familiar passive glucose/events/profile and native cursor expose all analytes without fallback poisoning or replay", async () => {
  const x = poctorPeer(),
    d = createHealthApi({
      meter: p.viatomPoctorDevice(
        { glucose: true, events: true, profile: true },
        x.options,
      ),
    }).device("meter");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 79);
  x.emitRaw(bytes("x,2026,10,30,11,35,123,x,y\r\n"));
  const invalid = await d.getEvents();
  assert.equal(invalid.raw.data.analyte, null);
  assert.equal(invalid.raw.data.sdk.type, 1);
  x.emit(0, 123);
  const g = await d.getGlucose();
  assert.equal(g.data.glucose.unit, "mmol/L");
  assert.equal(g.data.glucose.value, 12.3);
  assert.ok(g.raw.frame.raw instanceof Uint8Array);
  x.emitRaw(bytes("0,0\r\n"));
  const low = (await d.getGlucose()).data.glucose;
  assert.equal(low.value, null);
  assert.equal(low.limit, "low");
  assert.equal(low.sdk.result, 1);
  x.emit(1, 456);
  assert.equal((await d.getEvents()).raw.data.unit, "µmol/L");
  x.emit(3, 234);
  assert.equal((await d.api.connection().read()).data.analyte, "ketone");
  assert.equal(await d.api.connection().read(), null);
  assert.equal("specific" in d, false);
  assert.equal(x.state.writes, 0);
  await d.disconnect();
});
test("queue charges all raw arrays and retained UTF16 text/fields with exact boundaries,wrap and erase on fault/close", async () => {
  const raw = poctorRecord(),
    text = new TextDecoder().decode(raw),
    fields = text.slice(0, -2).split(","),
    charge =
      raw.length * 3 -
      2 +
      2 * text.length +
      2 * fields.reduce((n, s) => n + s.length, 0),
    x = poctorPeer(),
    c = p.createViatomPoctor({
      ...x.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: charge,
    });
  await c.ready;
  for (let i = 0; i < 9; i++) {
    x.emitRaw(raw);
    assert.equal(c.stats().queuedBytes, charge);
    assert.equal((await c.read()).index, i);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(await c.read(), null);
  }
  x.emitRaw(raw);
  x.emitRaw(bytes("0,"));
  const a = c.close();
  assert.strictEqual(a, c.close());
  const result = await a;
  assert.equal(result.discardedRecords, 1);
  assert.equal(result.partialBytes, 2);
  assert.equal(result.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedBytes, 0);
  for (const extra of [
    { maxBufferedFrames: 1 },
    { maxBufferedBytes: charge - 1 },
  ]) {
    const x = poctorPeer(),
      c = p.createViatomPoctor({ ...x.options, ...extra });
    await c.ready;
    x.emitRaw(raw);
    if (extra.maxBufferedFrames) x.emitRaw(raw);
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
  }
});
test("record-cap/delimiter faults and wrong selected links fail visibly without any native command", async () => {
  for (const raw of [bytes("x\n"), bytes("x\rx"), bytes("x".repeat(17))]) {
    const x = poctorPeer(),
      c = p.createViatomPoctor({ ...x.options, maxRecordBytes: 16 });
    await c.ready;
    x.emitRaw(raw);
    await tick();
    await assert.rejects(c.read());
    assert.equal(x.state.writes, 0);
    await c.close();
  }
  const x = poctorPeer();
  x.link.id = "other";
  const c = p.createViatomPoctor(x.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
});
test("profile/record/queue/input options and unsupported metric/identity claims reject before opening", () => {
  const x = poctorPeer();
  for (const extra of [
    { profile: "poctor" },
    { expectedDeviceId: "" },
    { maxRecordBytes: 1 },
    { maxRecordBytes: 65537 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { maxBufferedBytes: 67108865 },
    { expectedSerial: "fiction" },
    { startup: "info" },
    { setTime: true },
  ])
    assert.throws(() => p.createViatomPoctor({ ...x.options, ...extra }));
  for (const m of [{}, { glucose: false }, { temperature: true }])
    assert.throws(() => p.viatomPoctorDevice(m, x.options));
  assert.equal(x.state.writes, 0);
});
test("shared connection deadlines,abort,duplicate ownership and forced-close quarantine settle without inventing reads", async () => {
  const x = poctorPeer();
  x.link.ready = new Promise(() => {});
  const c = p.createViatomPoctor({ ...x.options, timeoutMs: 20 });
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = poctorPeer(),
    d = p.createViatomPoctor({ ...q.options, signal: a.signal });
  await d.ready;
  q.emit();
  a.abort();
  await tick();
  await assert.rejects(d.read());
  assert.equal(d.stats().queuedBytes, 0);
  await d.close();
  const z = poctorPeer(),
    first = p.createViatomPoctor(z.options);
  await first.ready;
  const second = all.createViatomPoctor(z.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = p.createViatomPoctor(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
