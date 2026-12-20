import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/bbsm-bs1.js";
import * as all from "../dist/local/viatom.js";
import * as vent from "../dist/local/viatom/ventilator.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  bs1Frame,
  bs1Realtime,
  bs1Config,
  bs1Bodies,
  bs1Peer,
} from "./fixtures/viatom-bs1.mjs";
import { ventilatorInfo } from "./fixtures/viatom-ventilator-metadata.mjs";
const frame = (b) => v.createViatomBs1Decoder().push(b)[0],
  parse = (c, b, t = 1) => v.decodeViatomBs1Data(frame(bs1Frame(c, b, t))),
  tick = () => new Promise((r) => setTimeout(r, 0));

test("shared ownership excludes cross-entry contenders; forced close quarantines selected links and close is idempotent", async () => {
  const p = bs1Peer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  const other = all.createViatomBs1(p.options);
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  const { profile, ...rest } = p.options,
    wrong = vent.createViatomVentilator({
      ...rest,
      profile: "ventilator-sdk139-plaintext-readonly",
      model: "R20",
    });
  await assert.rejects(wrong.ready, (e) => e.code === "ownership");
  await wrong.close();
  p.link.close = async () => ({ forced: true });
  const closing = c.close();
  assert.strictEqual(closing, c.close());
  assert.equal((await closing).forced, true);
  const again = v.createViatomBs1(p.options);
  await assert.rejects(again.ready, (e) => e.code === "ownership");
  await again.close();
});
test("partial passive frame close reports pending bytes and unacknowledged closure never claims acquisition stopped", async () => {
  const p = bs1Peer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  p.emitRaw(bs1Frame(2, bs1Realtime()).slice(0, 9));
  const r = await c.close();
  assert.equal(r.partialBytes, 9);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(r.linkClosed, true);
  const q = bs1Peer({ closeHang: true }),
    d = v.createViatomBs1({ ...q.options, closeTimeoutMs: 10 });
  await d.ready;
  const forced = await d.close();
  assert.equal(forced.forced, true);
  assert.equal(forced.linkClosed, false);
  assert.equal(forced.nativeAcquisitionStopped, false);
});
test("retained-array/text admission uses exact boundary, one byte under faults before publication", async () => {
  for (const [command, body] of Object.entries(bs1Bodies())) {
    const p = bs1Peer(),
      c = v.createViatomBs1(p.options);
    await c.ready;
    p.emitRaw(bs1Frame(+command, body));
    const charge = c.stats().queuedBytes;
    assert.ok(charge > 0);
    await c.close();
    const q = bs1Peer(),
      d = v.createViatomBs1({ ...q.options, maxBufferedBytes: charge });
    await d.ready;
    q.emitRaw(bs1Frame(+command, body));
    assert.equal(d.stats().queuedBytes, charge);
    assert.equal((await d.read()).data.kind, parse(+command, body).kind);
    assert.equal(d.stats().queuedBytes, 0);
    await d.close();
    const z = bs1Peer(),
      e = v.createViatomBs1({ ...z.options, maxBufferedBytes: charge - 1 });
    await e.ready;
    z.emitRaw(bs1Frame(+command, body));
    await assert.rejects(e.read(), (x) => x.code === "capacity");
    await e.close();
  }
});

test("one canonical BS1 native/error identity and reviewed E8FB GATT, distinct from S1/ventilator", () => {
  assert.strictEqual(all.createViatomBs1, v.createViatomBs1);
  assert.strictEqual(all.ViatomBs1QueryError, v.ViatomBs1QueryError);
  assert.strictEqual(vent.ViatomError, v.ViatomError);
  assert.deepEqual(v.viatomBs1Gatt, {
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248",
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248",
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248",
    maxWriteBytes: 20,
    maxNotifyBytes: 65536,
  });
  assert.ok(Object.isFrozen(v.viatomBs1Gatt));
});
test("all four exact empty queries and all256 counters; no authentication/control/arbitrary body escape", () => {
  for (const [q, c] of [
    ["info", 225],
    ["battery", 228],
    ["config", 0],
    ["realtime", 2],
  ])
    for (let n = 0; n < 256; n++)
      assert.deepEqual(
        v.encodeViatomBs1Query(q, n),
        bs1Frame(c, new Uint8Array(), 0, n),
      );
  for (const q of [
    "__proto__",
    "constructor",
    "set-config",
    "clock",
    "reset",
    "encrypt",
    "start",
    "files",
    2,
  ])
    assert.throws(
      () => v.encodeViatomBs1Query(q),
      (e) => e.code === "input",
    );
});
test("all split/coalesced boundaries retain header bytes and exact complete A5 bodies", () => {
  const rows = Object.entries(bs1Bodies()).map(([c, b]) => bs1Frame(+c, b)),
    bytes = Uint8Array.from(rows.flatMap((r) => [...r]));
  for (let i = 0; i <= bytes.length; i++) {
    const d = v.createViatomBs1Decoder(),
      out = [...d.push(bytes.slice(0, i)), ...d.push(bytes.slice(i))];
    assert.deepEqual(
      out.map((f) => f.raw),
      rows,
    );
    assert.equal(out[0].family, "bbsm-bs1");
    assert.equal(out[0].counterRaw, 77);
    assert.equal(d.finish().frames, 4);
    assert.throws(
      () => d.push(rows[0]),
      (e) => e.code === "closed",
    );
    d.reset();
    assert.equal(d.push(rows[0]).length, 1);
  }
});
test("framing rejects corrupt CRC/inverse, declared oversize and forged native headers; incomplete finish fails", () => {
  for (const n of [0, 2, 7, 8]) {
    const b = bs1Frame(228, Uint8Array.of(0, 1, 2, 3));
    b[n] ^= 1;
    const d = v.createViatomBs1Decoder();
    assert.throws(() => d.push(b));
    assert.throws(
      () => d.push(new Uint8Array()),
      (e) => e.code === "closed",
    );
  }
  assert.throws(
    () => v.createViatomBs1Decoder(3).push(bs1Frame(228, new Uint8Array(4))),
    (e) => e.code === "capacity",
  );
  const d = v.createViatomBs1Decoder();
  d.push(bs1Frame(2, bs1Realtime()).slice(0, 9));
  assert.throws(
    () => d.finish(),
    (e) => e.code === "format",
  );
  const f = frame(bs1Frame(2, bs1Realtime()));
  for (const override of [
    { command: 0 },
    { family: "ventilator" },
    { counterRaw: 0 },
    { packageTypeRaw: 0 },
  ])
    assert.throws(() => v.decodeViatomBs1Data({ ...f, ...override }));
  assert.equal(
    v.decodeViatomBs1Data({ ...f, payload: Uint8Array.of(1) }).kind,
    "realtime",
  );
});
test("source command-specific status policy: INFO/RT retain all headers; config/battery require exactly1", () => {
  for (let t = 0; t < 256; t++)
    for (const [c, b] of Object.entries(bs1Bodies())) {
      const r = parse(+c, b, t),
        expected =
          (+c === 0 || +c === 228) && t !== 1
            ? "response-error"
            : +c === 0
              ? "config"
              : +c === 228
                ? "battery"
                : +c === 225
                  ? "info"
                  : "realtime";
      assert.equal(r.kind, expected);
      if (expected === "response-error") assert.equal(r.packageTypeRaw, t);
      assert.deepEqual(r.raw, b);
    }
});
test("all65536 live signed temperatures, unsigned config words, battery LE16 values and f32 projections", () => {
  const rt = bs1Realtime(),
    cfg = bs1Config(),
    rv = new DataView(rt.buffer),
    cv = new DataView(cfg.buffer);
  for (let n = 0; n < 65536; n++) {
    rv.setUint16(9, n, true);
    rv.setUint16(14, n, true);
    cv.setUint16(3, n, true);
    cv.setUint16(5, 65535 - n, true);
    const a = parse(2, rt),
      b = parse(0, cfg),
      signed = n > 32767 ? n - 65536 : n;
    assert.equal(a.temperatureRaw, signed);
    assert.equal(a.temperatureCelsius, signed / 10);
    assert.equal(a.sdkTemperatureCelsius, Math.fround(signed / 10));
    assert.equal(a.battery.millivoltsRaw, n);
    assert.equal(a.battery.sdkVolts, Math.fround(n / 1000));
    assert.equal(a.battery.volts, n / 1000);
    assert.equal(b.tempLowRaw, n);
    assert.equal(b.tempLowCelsius, n / 10);
    assert.equal(b.sdkTempLowCelsius, Math.fround(n / 10));
    assert.equal(b.tempHighRaw, 65535 - n);
    assert.equal(b.sdkTempHighCelsius, Math.fround((65535 - n) / 10));
  }
});
test("all256 flags/categories/sentinels preserve raw unknown bits and exact SDK booleans", () => {
  for (let n = 0; n < 256; n++) {
    const b = bs1Realtime();
    b.fill(n, 4, 9);
    b[11] = n;
    b[12] = n;
    b[13] = n;
    const r = parse(2, b);
    assert.equal(r.deviceStatusRaw, n);
    assert.equal(r.attitudeRaw, n);
    assert.equal(r.attitudeAlarm, n === 3);
    assert.equal(r.leadOff, n === 1);
    assert.equal(r.leadOffRaw, n);
    assert.equal(r.respiratoryRateRaw, n);
    assert.equal(r.breathAlarmRaw, n);
    assert.equal(r.temperatureFlagsRaw, n);
    assert.equal(r.tempAlarmRaw, n & 3);
    assert.equal(r.sdkKickQuiltAlarm, !!(n & 4));
    assert.equal(r.temperatureBit2, !!(n & 4));
    assert.equal(r.unknownTemperatureBitsRaw, n & 248);
    assert.equal(r.battery.percentRaw, n);
    assert.equal(r.battery.stateRaw, n);
    assert.equal(
      r.battery.state,
      ["normal", "charging", "charged", "low-battery"][n] ?? null,
    );
    const c = bs1Config();
    c.fill(n, 0, 3);
    c.fill(n, 7, 12);
    const s = parse(0, c);
    for (const key of ["lampSwitch", "beepSwitch", "remindSwitch"])
      assert.deepEqual(s[key], {
        raw: n,
        kickQuiltOn: !!(n & 1),
        tempOn: !!(n & 2),
        rrOn: !!(n & 4),
        lieDownSleepOn: !!(n & 8),
        unknownBitsRaw: n & 240,
      });
    assert.equal(s.rrLowRaw, n);
    assert.equal(s.rrHighRaw, n);
    assert.equal(s.warningSensitiveRaw, n);
    assert.equal(s.dropTempCelsiusRaw, n);
    assert.deepEqual(s.lampWorkTime, {
      mode: n === 0 ? "always-on" : n === 255 ? "off" : "minutes",
      minutes: n === 0 || n === 255 ? null : n,
    });
  }
});
test("duration/startup preserve all32 source bits, SDK signed views, suffix and host-independent meanings", () => {
  for (const n of [0, 1, 0x7fffffff, 0x80000000, 0xffffffff]) {
    const b = bs1Realtime(),
      d = new DataView(b.buffer);
    d.setUint32(0, n, true);
    d.setUint32(16, n, true);
    const r = parse(2, b);
    assert.equal(r.durationSecondsRaw, n);
    assert.equal(r.sdkDuration, n | 0);
    assert.equal(r.startupRaw, n);
    assert.equal(r.sdkStartup, n | 0);
    assert.deepEqual(r.extensions, Uint8Array.of(165, 166));
    assert.equal(r.validity, "not-established");
    assert.deepEqual(r.battery.raw, b.slice(12, 16));
  }
});
test("every truncated known prefix stays opaque, including SDK guard defects17..19 and9..11", () => {
  for (const [c, n] of [
    [0, 12],
    [2, 20],
    [225, 38],
    [228, 4],
  ])
    for (let i = 0; i < n; i++) {
      const r = parse(c, new Uint8Array(i));
      assert.equal(r.kind, "opaque");
      assert.equal(r.reason, "short-known-prefix");
      assert.equal(r.raw.length, i);
    }
  assert.deepEqual(parse(1, Uint8Array.of(3)), {
    kind: "opaque",
    command: 1,
    raw: Uint8Array.of(3),
    reason: "unsupported-command",
  });
  assert.throws(
    () => parse(255, new Uint8Array()),
    (e) => e.code === "access-required",
  );
});
test("shared38 INFO parser retains complete fields, signed-byte text, reserved, civil time and serial edge cases", () => {
  const b = ventilatorInfo(),
    r = parse(225, b),
    a = vent.decodeViatomVentilatorData(
      vent.createViatomVentilatorDecoder().push(bs1Frame(225, b))[0],
    );
  assert.deepEqual(r, a);
  assert.equal(r.serial.value, "SN1");
  assert.equal(r.branchCode.value, " CPAP   ");
  assert.equal(r.calendar.valid, true);
  assert.equal(r.clockBasis, "device-local-civil-unspecified-zone");
  assert.equal(r.sdkProtocolVersion, "4294967295.4294967168");
  b[37] = 255;
  b[26] = 99;
  const q = parse(225, b);
  assert.equal(q.serialLengthCapped, true);
  assert.equal(q.serialTruncated, true);
  assert.equal(q.calendar.valid, false);
  b[9] = 255;
  assert.equal(parse(225, b).branchCode.value, null);
  assert.equal(parse(225, b).branchCode.replacementBasis, "web-textdecoder");
});
test("native selected GATT setup is passive, four explicit queries have no duplicate FIFO or extra clock/battery writes", async () => {
  const p = bs1Peer(),
    g = gattFixture("oxy2", v.viatomBs1Gatt, { peer: p }),
    c = v.createViatomBs1(g.options);
  try {
    await c.ready;
    assert.deepEqual(p.state.calls, []);
    assert.equal(c.metadata().sdkModelId, 185);
    assert.equal(c.metadata().model, "BBSM BS1");
    assert.equal(c.metadata().automaticPolling, false);
    assert.equal(c.metadata().automaticClockSync, false);
    for (const [method, kind, cmd] of [
      ["getInfo", "info", 225],
      ["getBattery", "battery", 228],
      ["getConfig", "config", 0],
      ["getRtData", "realtime", 2],
    ]) {
      const r = await c[method]();
      assert.equal(r.data.kind, kind);
      assert.equal(r.frame.command, cmd);
      assert.equal(r.frame.counterRaw, 77);
      assert.equal(r.clockBasis, "host-receipt");
      assert.equal(r.source.targetUserId, "fixture-owner");
      assert.deepEqual(r.data.raw, bs1Bodies()[cmd]);
    }
    assert.deepEqual(
      p.state.calls.map((b) => b[1]),
      [225, 228, 0, 2],
    );
    assert.deepEqual(await c.readBatch(), []);
    assert.equal(c.stats().deliveredRecords, 4);
    for (const name of [
      "setConfig",
      "syncTime",
      "reset",
      "startRt",
      "authenticate",
      "sendCommand",
    ])
      assert.equal(c[name], undefined);
  } finally {
    assert.equal((await c.close()).nativeAcquisitionStopped, false);
  }
});
test("explicit native failures retain original response; non1 INFO/RT are decoded as source specifies", async () => {
  for (const [method, cmd, min] of [
    ["getConfig", 0, 12],
    ["getRtData", 2, 20],
    ["getInfo", 225, 38],
    ["getBattery", 228, 4],
  ]) {
    const p = bs1Peer({ responses: { [cmd]: new Uint8Array(min - 1) } }),
      c = v.createViatomBs1(p.options);
    try {
      await assert.rejects(
        c[method](),
        (e) =>
          e instanceof v.ViatomBs1QueryError &&
          e.code === "format" &&
          e.response.data.raw.length === min - 1,
      );
      await assert.rejects(c.read(), (e) => e.code === "closed");
    } finally {
      await c.close();
    }
  }
  const p = bs1Peer({ packageType: 255 }),
    c = v.createViatomBs1(p.options);
  try {
    assert.equal((await c.getRtData()).frame.packageTypeRaw, 255);
    assert.equal((await c.getInfo()).data.kind, "info");
    await assert.rejects(
      c.getBattery(),
      (e) => e.code === "device" && e.response.data.packageTypeRaw === 255,
    );
  } finally {
    await c.close();
  }
});
test("one active operation, no counter echo requirement, deadline and cancellation close owned link", async () => {
  const p = bs1Peer({ hold: true }),
    c = v.createViatomBs1(p.options);
  await c.ready;
  const first = c.getRtData();
  await tick();
  await assert.rejects(c.getConfig(), (e) => e.code === "busy");
  p.state.held();
  assert.equal((await first).data.kind, "realtime");
  await c.close();
  const q = bs1Peer({ hold: true }),
    d = v.createViatomBs1({ ...q.options, timeoutMs: 10 });
  await assert.rejects(d.getRtData(), (e) => e.code === "deadline");
  await d.close();
  assert.equal(q.state.closeCalls, 1);
  const ac = new AbortController(),
    z = bs1Peer({ hold: true }),
    e = v.createViatomBs1({ ...z.options, signal: ac.signal });
  await e.ready;
  const waiting = e.getInfo();
  await tick();
  ac.abort();
  await assert.rejects(waiting, (x) => x.code === "aborted");
  await e.close();
  assert.equal(z.state.closeCalls, 1);
});
test("passive FIFO has one cursor, complete unknown/error records, exact byte release and hard frame/byte budgets", async () => {
  const p = bs1Peer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  for (const b of [
    bs1Frame(2, bs1Realtime()),
    bs1Frame(1, Uint8Array.of(99)),
    bs1Frame(228, Uint8Array.of(1), 0),
  ])
    p.emitRaw(b);
  assert.equal(c.stats().queuedFrames, 3);
  assert.ok(c.stats().queuedBytes > 0);
  assert.equal((await c.read()).data.kind, "realtime");
  assert.deepEqual(
    (await c.readBatch()).map((r) => r.data.kind),
    ["opaque", "response-error"],
  );
  assert.equal(c.stats().queuedBytes, 0);
  await c.close();
  for (const limit of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 1 }]) {
    const q = bs1Peer(),
      d = v.createViatomBs1({ ...q.options, ...limit });
    await d.ready;
    q.emitRaw(bs1Frame(2, bs1Realtime()));
    if (limit.maxBufferedFrames) q.emitRaw(bs1Frame(2, bs1Realtime()));
    await assert.rejects(d.read(), (e) => e.code === "capacity");
    assert.equal(d.stats().queuedBytes, 0);
    await d.close();
  }
});
test("FF access-control report fails closed, clears prior FIFO and does not trigger bootstrap", async () => {
  const p = bs1Peer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  p.emitRaw(bs1Frame(2, bs1Realtime()));
  p.emitRaw(bs1Frame(255, Uint8Array.of(1, 2, 3)));
  await assert.rejects(c.read(), (e) => e.code === "access-required");
  assert.equal(c.stats().queuedFrames, 0);
  assert.deepEqual(p.state.calls, []);
  await c.close();
});
test("common handles expose selected respiration/temperature/events/profile and complete canonical native tools", async () => {
  const p = bs1Peer(),
    d = createHealthApi({
      bs1: v.viatomBs1Device(
        { respiration: true, temperature: true, events: true, profile: true },
        p.options,
      ),
    }).device("bs1");
  try {
    await d.start({});
    assert.equal(d.specific, undefined);
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 185);
    assert.deepEqual(p.state.calls, []);
    const r = await d.getRespiration();
    assert.equal(r.status, "ok");
    assert.equal(r.data.respiration.temperatureRaw, -123);
    assert.equal(r.raw.data.kind, "realtime");
    const t = await d.getTemperature();
    assert.deepEqual(t.data.temperature.values, Float64Array.of(-12.3));
    assert.equal(t.data.temperature.unit, "Cel");
    assert.equal((await d.api.connection().getBattery()).data.percentRaw, 255);
    p.emitRaw(bs1Frame(1, Uint8Array.of(9)));
    const e = await d.getEvents();
    assert.equal(e.data.events.raw[0].data.kind, "opaque");
    assert.equal((await d.getAccelerometer()).status, "unsupported");
  } finally {
    await d.disconnect();
  }
});
test("options/mapping reject unsupported selectors and source objects are snapshotted", async () => {
  const p = bs1Peer();
  for (const extra of [
    { profile: "bbsm-s1" },
    { model: "BBSM S1" },
    { key: "secret" },
    { syncTime: true },
    { maxBufferedBytes: 0 },
    { maxPayloadBytes: 65536 },
  ])
    assert.throws(
      () => v.createViatomBs1({ ...p.options, ...extra }),
      (e) => e.code === "input",
    );
  for (const m of [
    {},
    { respiration: false },
    { accelerometer: true },
    { sleep: true },
  ])
    assert.throws(() => v.viatomBs1Device(m, p.options));
  const c = v.createViatomBs1(p.options);
  p.options.source.targetUserId = "mutated";
  await c.ready;
  assert.equal((await c.getInfo()).source.targetUserId, "fixture-owner");
  await c.close();
});
