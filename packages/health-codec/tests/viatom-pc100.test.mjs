import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../dist/local/viatom/pc100.js";
import * as all from "../dist/local/viatom.js";
import * as ap from "../dist/local/viatom/ap20.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  pc100Peer,
  pc100Identity,
  pc100Id,
  pc100Info,
  pc100Oxygen,
  pc100Bp,
} from "./fixtures/viatom-pc100.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  frame = (c, s, b) => p.createViatomPc100Decoder().push(pcFrame(c, s, b))[0],
  decode = (c, s, b) => p.decodeViatomPc100Data(frame(c, s, b));
test("PC100 selected FFF route and canonical isolated/aggregate imports share public error identity", () => {
  assert.strictEqual(p.createViatomPc100, all.createViatomPc100);
  assert.strictEqual(p.ViatomError, ap.ViatomError);
  assert.equal(
    p.viatomPc100Gatt.service,
    "0000fff0-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    p.viatomPc100Gatt.command,
    "0000fff2-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    p.viatomPc100Gatt.response,
    "0000fff1-0000-1000-8000-00805f9b34fb",
  );
});
test("finite six SDK requests preserve command/parameter semantics and independently computed CRC without invented writers", () => {
  for (const [op, c, s] of [
    ["identity", 255, 1],
    ["native-id", 255, 16],
    ["info", 81, 1],
    ["bp-unit", 69, 2],
    ["bp-start", 64, 1],
    ["bp-stop", 64, 2],
  ]) {
    const b = [170, 85, c, 2, s];
    assert.deepEqual([...p.encodeViatomPc100Request(op)], [...b, pcCrc(b)]);
  }
  for (const op of [
    "clock",
    "calibration",
    "set-bp-unit",
    "history",
    "heartbeat",
    "__proto__",
  ])
    assert.throws(() => p.encodeViatomPc100Request(op));
});
test("canonical framer maps command/state exactly across every split/coalescence and resets partial/corrupt/ended state", () => {
  const packets = [
      pcFrame(255, 1, pc100Identity()),
      pcFrame(81, 1, pc100Info()),
      pcFrame(83, 0, pc100Oxygen()),
      pcFrame(67, 1, pc100Bp()),
      pcFrame(82, 0, Uint8Array.of(255, 128, 0, 1, 127, 254, 253)),
    ],
    raw = Uint8Array.from(packets.flatMap((x) => [...x]));
  for (let i = 0; i <= raw.length; i++) {
    const d = p.createViatomPc100Decoder(),
      rows = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      rows.map((x) => x.raw),
      packets,
    );
    assert.equal(rows[0].command, 255);
    assert.equal(rows[0].parameterRaw, 1);
    assert.equal(rows[3].declaredLength, 8);
    assert.equal(d.finish().frames, 5);
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
  const d = p.createViatomPc100Decoder();
  d.push(raw.slice(0, 2));
  assert.equal(d.bufferedBytes, 2);
  assert.throws(() => d.finish());
  d.reset();
  const corrupt = packets[0].slice();
  corrupt[corrupt.length - 1] ^= 1;
  assert.throws(() => d.push(corrupt));
  assert.throws(() => d.push(raw));
  d.reset();
  assert.equal(d.push(raw).length, 5);
  for (const raw of [
    Uint8Array.of(0),
    Uint8Array.of(170, 0),
    Uint8Array.of(170, 85, 81, 1),
    new Uint8Array(1048577),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...pcFrame(1, 1)]).flat(),
    ),
  ])
    assert.throws(() => p.createViatomPc100Decoder().push(raw));
  assert.throws(() =>
    p.decodeViatomPc100Data({ ...frame(82, 0), family: "sp20" }),
  );
});
test("all65536 source words preserve oxygen pulse,packed15bit systolic,12bit live pressure and auxiliary16/12bit module counts", () => {
  for (let n = 0; n < 65536; n++) {
    const o = decode(83, 0, pc100Oxygen(n)),
      b = decode(67, 1, pc100Bp(n)),
      c = decode(66, 0, Uint8Array.of(n >>> 8, n & 255, 165)),
      g = decode(226, 0, Uint8Array.of(255, n & 255, n >>> 8, 165)),
      t = decode(114, 0, Uint8Array.of(255, n >>> 8, n & 255, 165));
    assert.equal(o.pulseRate, n);
    assert.equal(o.pulseOutsideDocumentedRange, n > 511);
    assert.equal(b.systolicRaw, n & 32767);
    assert.equal(b.irregularPulseRaw, n >>> 15);
    assert.equal(c.pressureRaw, n & 4095);
    assert.equal(c.pulseSignal, (n >>> 12) & 1);
    assert.equal(g.valueRaw, n);
    assert.equal(g.sdkTypeRaw, 8);
    assert.equal(t.wordRaw, n);
    assert.equal(t.valueRaw, n & 4095);
    assert.equal(t.statusRaw, 3);
  }
});
test("all INFO/version/battery/oxygen/status bytes preserve raw fields,unknown levels and source-specific detecting/scanning flags", () => {
  const h = (n) =>
    `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;
  for (let n = 0; n < 256; n++) {
    const d = p.decodeViatomPc100Info(Uint8Array.of(n, n, n));
    assert.equal(d.softwareVersion, h(n));
    assert.equal(d.hardwareVersion, h(n));
    assert.equal(d.batteryLevelRaw, n & 7);
    assert.equal(d.chargingRaw, (n >>> 4) & 3);
    assert.equal(d.batteryPercentRange === null, (n & 7) > 3);
    const bytes = pc100Oxygen(n, n);
    bytes[0] = n;
    bytes[3] = n;
    const o = decode(83, 0, bytes);
    assert.equal(o.spo2, n);
    assert.equal(o.perfusionIndexPercent, n / 10);
    assert.equal(o.detecting, !!(n & 2));
    assert.equal(o.scanning, !!(n & 4));
    assert.equal(o.probeOff, undefined);
    assert.deepEqual([...o.extensions], [165]);
    for (const cmd of [65, 84, 113, 225]) {
      const s = decode(cmd, 0, Uint8Array.of(n, n, n, 165));
      assert.equal(s.statusRaw, n);
      assert.equal(s.softwareVersion, cmd === 65 ? null : h(n));
    }
  }
});
test("all0..253 waveform payload bytes are samples,not five-byte prefixes;all256 low7/high/inverted projections remain available", () => {
  for (let length = 0; length <= 253; length++) {
    const raw = Uint8Array.from({ length }, (_, i) => i + 128),
      d = decode(82, 0, raw);
    assert.equal(d.samples.length, length);
    assert.deepEqual(d.sourceSamples, raw);
    assert.equal(d.documentedNominalRateHz, 50);
    for (let i = 0; i < length; i++) {
      assert.equal(d.samples[i], raw[i] & 127);
      assert.equal(d.highBits[i], raw[i] >>> 7);
      assert.equal(d.sdkInvertedSamples[i], 127 - (raw[i] & 127));
    }
  }
  for (let n = 0; n < 256; n++) {
    const d = decode(82, 0, Uint8Array.of(n));
    assert.equal(d.sourceSamples[0], n);
    assert.equal(d.samples[0], n & 127);
  }
});
test("native identity signed Java characters/edge trim and full native-ID32bit folding retain source bytes without host names", () => {
  for (let n = 0; n < 256; n++) {
    const d = decode(255, 1, Uint8Array.of(32, n, 0));
    assert.equal(
      d.sdkText,
      ` ${String.fromCharCode(n < 128 ? n : n + 65280)}\0`,
    );
    assert.equal(
      d.serial,
      n <= 32 ? "" : String.fromCharCode(n < 128 ? n : n + 65280),
    );
  }
  for (const raw of [
    Uint8Array.of(17, 128),
    Uint8Array.of(255, 255, 255, 255),
    Uint8Array.of(0, 0, 0, 0, 2),
  ]) {
    let w = 0n;
    for (let i = 0; i < raw.length; i++)
      w |= BigInt(raw[i]) << BigInt((i % 4) * 8);
    const d = decode(255, 16, raw);
    assert.equal(d.valueRaw, Number(w));
    assert.equal(d.sdkValueSigned, Number(BigInt.asIntN(32, w)));
    assert.deepEqual(d.raw, raw);
  }
});
test("BP result/error/progress variants retain source masks,error labels,extensions and unestablished pressure units", () => {
  for (let n = 0; n < 256; n++) {
    const d = decode(67, 2, Uint8Array.of(n, 165));
    assert.equal(d.codeRaw, n & 15);
    assert.equal(d.errorTypeRaw, n >>> 7);
    assert.deepEqual([...d.extensions], [165]);
    assert.equal(
      d.interpretation,
      {
        1: "inflate-timeout",
        2: "overpressure",
        3: "pulse-not-detected",
        4: "motion",
        5: "measurement-failed",
        6: "leak",
        15: "low-battery",
      }[n & 15] ?? null,
    );
    const b = decode(67, 1, Uint8Array.of(255, 255, n, n, n, 165));
    assert.equal(b.meanRaw, n);
    assert.equal(b.diastolicRaw, n);
    assert.equal(b.pulseRate, n);
    assert.equal(b.pressureUnit, "unestablished");
  }
});
test("INFO nonthree-byte bodies retain source finger-out reports;unknown messages and module/unit reports stay native and uncalibrated", () => {
  for (const n of [0, 1, 2, 4, 253]) {
    assert.throws(() => p.decodeViatomPc100Info(new Uint8Array(n)));
    assert.equal(decode(81, 1, new Uint8Array(n)).kind, "finger-out-report");
  }
  for (const [cmd, module] of [
    [64, "blood-pressure"],
    [80, "oxygen"],
    [112, "temperature"],
    [224, "glucose"],
  ])
    for (const state of [0, 1, 2, 4, 255]) {
      const d = decode(cmd, state, Uint8Array.of(165));
      assert.equal(d.module, module);
      assert.equal(d.stateRaw, state);
      assert.deepEqual([...d.raw], [165]);
    }
  for (let n = 0; n < 256; n++) {
    const d = decode(69, 2, Uint8Array.of(n, 165));
    assert.equal(d.valueRaw, n);
    assert.equal(d.unitMapping, "unestablished");
  }
  assert.equal(decode(68, 0, Uint8Array.of(255, 165)).kind, "opaque");
  assert.equal(decode(69, 1, Uint8Array.of(255)).kind, "opaque");
  for (const [cmd, state, min] of [
    [255, 16, 2],
    [83, 0, 5],
    [67, 1, 5],
    [67, 2, 1],
    [66, 0, 2],
    [69, 2, 1],
    [65, 0, 1],
    [84, 0, 3],
    [113, 0, 3],
    [225, 0, 3],
    [226, 0, 3],
    [114, 0, 3],
  ])
    for (let n = 0; n < min; n++)
      assert.throws(() => decode(cmd, state, new Uint8Array(n)));
});
test("native SDK-order three-pin setup uses structural browser/Capacitor GATT and never starts a cuff or changes time/settings", async () => {
  const x = pc100Peer(),
    g = gattFixture("oxy2", p.viatomPc100Gatt, { peer: x }),
    c = p.createViatomPc100(g.options);
  x.options.expectedIdentityPayload.fill(0);
  x.options.expectedNativeIdPayload.fill(0);
  x.options.expectedInfoPayload.fill(0);
  await c.ready;
  assert.deepEqual(
    x.requests.map((r) => [r[2], r[4]]),
    [
      [255, 1],
      [255, 16],
      [81, 1],
    ],
  );
  assert.deepEqual(g.requested, Object.values(p.viatomPc100Gatt).slice(0, 3));
  const m = c.metadata();
  assert.equal(m.sdkModelId, 17);
  assert.equal(m.info.softwareVersion, "A.B");
  assert.equal(m.nativeId.valueRaw, 32785);
  assert.equal(m.automaticMeasurementStart, false);
  assert.equal(m.automaticClockSync, false);
  m.responses[0].raw.fill(0);
  assert.notEqual(c.metadata().responses[0].raw[0], 0);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("explicit native unit/start/stop controls preserve state receipts and full repeated identity/INFO reads", async () => {
  const x = pc100Peer(),
    c = p.createViatomPc100(x.options);
  x.link.maxWriteBytes = 1;
  await c.ready;
  assert.equal((await c.getBpUnit()).data.valueRaw, 255);
  assert.equal((await c.startBloodPressure()).data.state, "start-report");
  assert.equal((await c.stopBloodPressure()).data.state, "end-report");
  assert.equal((await c.getInfo()).nativeIdentity.kind, "identity");
  assert.deepEqual(
    x.requests.map((r) => [r[2], r[4]]),
    [
      [255, 1],
      [255, 16],
      [81, 1],
      [69, 2],
      [64, 1],
      [64, 2],
      [255, 1],
      [255, 16],
      [81, 1],
    ],
  );
  assert.ok(x.writes.every((w) => w.length === 1));
  await c.close();
});
test("common getters expose BP result/error/progress,oxygen/HR origins,variable PPG,profile and canonical native events", async () => {
  const x = pc100Peer(),
    d = createHealthApi({
      pc: p.viatomPc100Device(
        {
          bloodPressure: true,
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        x.options,
      ),
    }).device("pc");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.model, "PC-100");
  assert.equal(d.api.connection().metadata().profile, "pc100-sdk139");
  assert.equal("specific" in d, false);
  x.emit(67, 1, pc100Bp());
  const b = await d.getBloodPressure();
  assert.equal(b.data.bloodPressure.systolicRaw, 32767);
  assert.equal(b.data.bloodPressure.irregularPulseRaw, 1);
  assert.equal(b.raw.source.targetUserId, x.options.source.targetUserId);
  x.emit(67, 2, Uint8Array.of(15));
  assert.equal(
    (await d.getBloodPressure()).data.bloodPressure.kind,
    "blood-pressure-error",
  );
  x.emit(66, 0, Uint8Array.of(0x1f, 255));
  assert.equal(
    (await d.getBloodPressure()).data.bloodPressure.pressureRaw,
    4095,
  );
  x.emit(83, 0, pc100Oxygen());
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
  x.emit(83, 0, pc100Oxygen(70));
  assert.equal((await d.getHeartRate()).data.heartRate.origin, "oxygen");
  x.emit(67, 1, pc100Bp());
  assert.equal(
    (await d.getHeartRate()).data.heartRate.origin,
    "blood-pressure",
  );
  let offset = 0;
  for (const n of [7, 0, 2]) {
    x.emit(82, 0, new Uint8Array(n));
    const w = (await d.getPpg()).data.ppg;
    assert.equal(w.samples.length, n);
    assert.equal(w.startIndex, offset);
    assert.equal(w.continuity, "not-established");
    offset += n;
  }
  x.emit(226, 0, Uint8Array.of(255, 255, 255));
  const e = await d.getEvents();
  assert.equal(e.raw.data.module, "glucose");
  assert.equal(e.raw.data.valueRaw, 65535);
  assert.equal(e.raw.data.units, "unestablished");
  assert.equal(e.data.events.data.events[0].code.value, 226);
  assert.equal(e.raw.clockBasis, "host-receipt");
  await d.disconnect();
});
test("exact count/backing-byte budgets wrap without replay,release on delivery and erase parser/queue on close or fault", async () => {
  const x = pc100Peer(),
    c = p.createViatomPc100({
      ...x.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 55,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    x.emit(82, 0, new Uint8Array(7));
    assert.equal(c.stats().queuedBytes, 55);
    assert.equal((await c.read()).waveStartIndex, i * 7);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(await c.read(), null);
  }
  x.emit(80, 1);
  x.emitRaw(Uint8Array.of(170, 85));
  const a = c.close();
  assert.strictEqual(a, c.close());
  const r = await a;
  assert.equal(r.discardedFrames, 1);
  assert.equal(r.partialBytes, 2);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  for (const extra of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 54 }]) {
    const x = pc100Peer(),
      c = p.createViatomPc100({ ...x.options, ...extra });
    await c.ready;
    x.emit(82, 0, new Uint8Array(7));
    if (extra.maxBufferedFrames) x.emit(80, 1);
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(c.stats().queuedFrames, 0);
    await c.close();
  }
});
test("all three identity pin mismatches and wrong link fail before cuff controls;wrong query parameter cannot claim another reply", async () => {
  for (const fault of ["identity", "id", "info", "link"]) {
    const x = pc100Peer();
    if (fault === "identity")
      x.options.expectedIdentityPayload = Uint8Array.of(0);
    if (fault === "id") x.options.expectedNativeIdPayload = Uint8Array.of(0, 0);
    if (fault === "info")
      x.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (fault === "link") x.link.id = "other";
    const c = p.createViatomPc100(x.options);
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(x.requests.every((r) => r[2] !== 64));
    await c.close();
  }
  const x = pc100Peer({
      respond: (q) => {
        if (q.command === 64) {
          q.emit(64, 2);
          return { noReply: true };
        }
      },
    }),
    c = p.createViatomPc100(x.options);
  await c.ready;
  await assert.rejects(c.startBloodPressure(), (e) => e.code === "ownership");
  await c.close();
});
test("finger-out INFO query,unexpected identity/unit responses,short data and bad CRC fail closed visibly", async () => {
  const x = pc100Peer({
      respond: (q) => (q.command === 81 ? new Uint8Array() : undefined),
    }),
    c = p.createViatomPc100(x.options);
  await assert.rejects(c.ready, (e) => e.code === "device");
  await c.close();
  for (const fault of ["identity", "unit", "oxygen", "crc"]) {
    const x = pc100Peer(),
      c = p.createViatomPc100(x.options);
    await c.ready;
    if (fault === "identity") x.emit(255, 1, pc100Identity());
    if (fault === "unit") x.emit(69, 2, Uint8Array.of(0));
    if (fault === "oxygen") x.emit(83, 0, new Uint8Array(4));
    if (fault === "crc") {
      const b = pcFrame(82, 0);
      b[b.length - 1] ^= 1;
      x.emitRaw(b);
    }
    await tick();
    await assert.rejects(c.read());
    await c.close();
  }
});
test("invalid profile/pins/bounds/metric mappings reject before writes with no unsupported methods invented", () => {
  const x = pc100Peer();
  for (const extra of [
    { profile: "pc102" },
    { expectedIdentityPayload: undefined },
    { expectedNativeIdPayload: new Uint8Array(1) },
    { expectedInfoPayload: new Uint8Array(4) },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { maxBufferedBytes: 67108865 },
  ])
    assert.throws(() => p.createViatomPc100({ ...x.options, ...extra }));
  for (const m of [{}, { glucose: true }, { bloodPressure: false }])
    assert.throws(() => p.viatomPc100Device(m, x.options));
  assert.equal(x.requests.length, 0);
});
test("exclusive deadlines,abort and shared forced-close ownership quarantine settle without stealing another client", async () => {
  const x = pc100Peer({
      respond: (q) => (q.command === 69 ? { noReply: true } : undefined),
    }),
    c = p.createViatomPc100({ ...x.options, timeoutMs: 40 });
  await c.ready;
  const pending = c.getBpUnit();
  await tick();
  await assert.rejects(c.startBloodPressure(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = pc100Peer({ respond: () => ({ noReply: true }) }),
    d = p.createViatomPc100({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  await d.close();
  const z = pc100Peer(),
    first = p.createViatomPc100(z.options);
  await first.ready;
  const second = all.createViatomPc100(z.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = p.createViatomPc100(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
