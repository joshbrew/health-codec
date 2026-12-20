import test from "node:test";
import assert from "node:assert/strict";
import * as sp from "../dist/local/viatom/sp20.js";
import * as ox from "../dist/local/viatom/oxysmart.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  sp20Peer,
  sp20Info,
  sp20Serial,
  sp20Parameters,
} from "./fixtures/viatom-sp20.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  decode = (type, id, b) =>
    sp.createViatomSp20Decoder().push(pcFrame(type, id, b))[0];
test("all three exact model IDs share reviewed FFF GATT and concrete aggregate/isolated identity", () => {
  assert.strictEqual(sp.createViatomSp20, all.createViatomSp20);
  assert.strictEqual(sp.ViatomError, ox.ViatomError);
  assert.deepEqual(Object.keys(sp.viatomSp20Profiles), [
    "SP-20",
    "SP-20-BLE",
    "SP-20-WPS",
  ]);
  assert.ok(Object.isFrozen(sp.viatomSp20Profiles));
  for (const [model, id] of [
    ["SP-20", 51],
    ["SP-20-BLE", 93],
    ["SP-20-WPS", 99],
  ]) {
    const p = sp.viatomSp20Profiles[model];
    assert.equal(p.sdkModelId, id);
    assert.equal(p.gatt.service, "0000fff0-0000-1000-8000-00805f9b34fb");
    assert.equal(p.gatt.command, "0000fff2-0000-1000-8000-00805f9b34fb");
    assert.equal(p.gatt.response, "0000fff1-0000-1000-8000-00805f9b34fb");
    assert.ok(Object.isFrozen(p));
  }
});
test("finite query/feed requests follow independent CRC vectors and reject control/clock/heartbeat invention", () => {
  for (const [op, v, type, id, body] of [
    ["info", undefined, 240, 129, []],
    ["serial", undefined, 240, 130, []],
    ["battery", undefined, 240, 131, []],
    ["config", 2, 15, 145, [2]],
    ["config", 3, 15, 145, [3]],
    ["config", 4, 15, 145, [4]],
    ["parameters", true, 15, 132, [1]],
    ["wave", false, 15, 133, [0]],
  ]) {
    const b = [170, 85, type, body.length + 2, id, ...body];
    assert.deepEqual([...sp.encodeViatomSp20Request(op, v)], [...b, pcCrc(b)]);
  }
  for (const [op, v] of [
    ["config", 1],
    ["config", 255],
    ["parameters", 1],
    ["wave", undefined],
    ["info", 1],
    ["time", undefined],
    ["set-config", 2],
    ["heartbeat", 5],
  ])
    assert.throws(() => sp.encodeViatomSp20Request(op, v));
});
test("every split/coalesced sensor frame retains source bytes and SP20 family without cross-family decoding", () => {
  const packets = [
      pcFrame(240, 1, sp20Info()),
      pcFrame(15, 1, sp20Parameters()),
      pcFrame(15, 2, Uint8Array.of(255, 128, 0, 127, 1, 165)),
      pcFrame(60, 1, Uint8Array.of(1, 0x12, 0x34, 165)),
    ],
    b = Uint8Array.from(packets.flatMap((p) => [...p]));
  for (let n = 0; n <= b.length; n++) {
    const d = sp.createViatomSp20Decoder(),
      rows = [...d.push(b.slice(0, n)), ...d.push(b.slice(n))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "sp20"));
    assert.equal(d.finish().frames, 4);
  }
  assert.throws(() =>
    ox.decodeViatomOxySmartData(decode(15, 1, sp20Parameters())),
  );
  assert.throws(() =>
    sp.decodeViatomSp20Data(
      ox.createViatomOxySmartDecoder().push(packets[1])[0],
    ),
  );
});
test("all256 INFO version/name bytes use exact hexadecimal nibbles and signed Java name view without host substitution", () => {
  const h = (n) =>
    `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;
  for (let n = 0; n < 256; n++) {
    const bytes = Uint8Array.of(n, n, n, n),
      d = sp.decodeViatomSp20Info(bytes);
    assert.equal(d.softwareVersion, `${h(n)}.${h(n)}`);
    assert.equal(d.hardwareVersion, h(n));
    assert.equal(d.sdkDeviceName, String.fromCharCode(n < 128 ? n : n + 65280));
    assert.deepEqual([...d.nameBytes], [n]);
  }
  const d = sp.decodeViatomSp20Info(sp20Info());
  assert.equal(d.versionEncoding, "hex-nibble-text");
  assert.equal(d.softwareVersion, "A.B.C.D");
  assert.equal(d.hardwareVersion, "E.F");
  assert.equal(d.deviceName, null);
});
test("all65536 pulse words and256 flag/status/battery/PI bytes preserve the complete SP20 payload", () => {
  for (let n = 0; n < 65536; n++) {
    const r = sp.decodeViatomSp20Data(decode(15, 1, sp20Parameters(n)));
    assert.equal(r.pulseRate, n);
    assert.equal(r.pulseOutsideDocumentedRange, n > 511);
  }
  for (let n = 0; n < 256; n++) {
    const b = sp20Parameters(n, n, n);
    b[0] = n;
    b[3] = n;
    const r = sp.decodeViatomSp20Data(decode(15, 1, b));
    assert.equal(r.spo2, n);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.checkProbe, !!(n & 8));
    assert.equal(r.statusQuarterRaw, n >>> 6);
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.deepEqual(r.raw, b);
  }
  const separated = sp.decodeViatomSp20Data(
    decode(15, 1, sp20Parameters(1, 0xc0, 0x40)),
  );
  assert.equal(separated.statusQuarterRaw, 3);
  assert.equal(separated.batteryQuarter, 1);
});
test("waveforms retain full source/high bits,SDK low7 and alternate inversion across every source byte", () => {
  for (let n = 0; n < 256; n++) {
    const w = sp.decodeViatomSp20Data(
      decode(15, 2, Uint8Array.of(n, n, n, n, n, 165)),
    );
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.highBits[0], n >>> 7);
    assert.equal(w.sdkInvertedSamples[0], 127 - (n & 127));
    assert.deepEqual([...w.extensions], [165]);
    assert.equal(w.documentedNominalRateHz, 50);
  }
});
test("temperature BE16 words and every result/unit flag preserve hundredths and native status without conversion", () => {
  for (let n = 0; n < 65536; n++) {
    const r = sp.decodeViatomSp20Data(
      decode(60, 1, Uint8Array.of(0, n >>> 8, n & 255)),
    );
    assert.equal(r.valueRaw, n);
    assert.equal(r.value, n / 100);
  }
  for (let flags = 0; flags < 256; flags++) {
    const r = sp.decodeViatomSp20Data(
      decode(60, 1, Uint8Array.of(flags, 0x12, 0x34, 165)),
    );
    assert.equal(r.flagsRaw, flags);
    assert.equal(r.unitRaw, flags & 1);
    assert.equal(r.unit, flags & 1 ? "°F" : "°C");
    assert.equal(r.resultRaw, (flags & 6) >>> 1);
    assert.equal(r.result, ["normal", "low", "high", null][(flags & 6) >>> 1]);
    assert.deepEqual([...r.extensions], [165]);
    assert.equal(r.value, 46.6);
  }
});
test("battery native full-word folding and config unknown/range values remain available without clipping", () => {
  for (const b of [
    Uint8Array.of(3),
    Uint8Array.of(3, 0),
    Uint8Array.of(0, 1),
    Uint8Array.of(255, 255, 255, 255),
    Uint8Array.of(0, 0, 0, 0, 2),
  ]) {
    const r = sp.decodeViatomSp20Data(decode(240, 3, b));
    let unsigned = 0n;
    for (let i = 0; i < b.length; i++)
      unsigned |= BigInt(b[i]) << BigInt((i % 4) * 8);
    assert.equal(r.valueRaw, Number(unsigned));
    assert.equal(r.sdkValueSigned, Number(BigInt.asIntN(32, unsigned)));
    assert.deepEqual(r.raw, b);
  }
  for (let n = 0; n < 256; n++)
    for (const type of [2, 3, 4, 255]) {
      const r = sp.decodeViatomSp20Data(
        decode(15, 17, Uint8Array.of(type, n, 165)),
      );
      assert.equal(r.valueRaw, n);
      assert.equal(r.typeRaw, type);
      if (type === 255) {
        assert.equal(r.setting, null);
        assert.equal(r.outsideDocumentedRange, null);
      } else {
        const [low, high] =
          type === 2 ? [85, 99] : type === 3 ? [30, 99] : [100, 250];
        assert.equal(r.outsideDocumentedRange, n < low || n > high);
      }
      assert.deepEqual([...r.extensions], [165]);
    }
});
test("all three selections pin serial/INFO,select structural browser/Capacitor GATT and never synchronize the clock", async () => {
  for (const model of Object.keys(sp.viatomSp20Profiles)) {
    const p = sp20Peer({ model }),
      g = gattFixture("oxy2", sp.viatomSp20Profiles[model].gatt, { peer: p }),
      c = sp.createViatomSp20(g.options);
    p.options.expectedInfoPayload.fill(0);
    p.options.expectedSerialPayload.fill(0);
    await c.ready;
    assert.deepEqual(
      p.requests.map((r) => [r[2], r[4]]),
      [
        [240, 130],
        [240, 129],
      ],
    );
    assert.equal(c.metadata().model, model);
    assert.equal(c.metadata().automaticClockSync, false);
    assert.equal(c.metadata().info.softwareVersion, "A.B.C.D");
    assert.deepEqual(c.metadata().serialResponse.payload, sp20Serial());
    assert.deepEqual(
      g.requested,
      Object.values(sp.viatomSp20Profiles[model].gatt).slice(0, 3),
    );
    await c.close();
    assert.equal(g.device.gatt.connected, false);
  }
  const p = sp20Peer();
  p.link.maxWriteBytes = 1;
  const c = sp.createViatomSp20({
    ...p.options,
    streams: { parameters: true, wave: false },
  });
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => r[4]),
    [130, 129, 132, 133],
  );
  assert.ok(p.writes.every((w) => w.length === 1));
  await c.close();
});
test("native battery/config/feed/identity queries preserve typed replies and reject an incorrect threshold echo", async () => {
  const p = sp20Peer(),
    c = sp.createViatomSp20(p.options);
  await c.ready;
  assert.equal((await c.getBattery()).data.valueRaw, 2);
  for (const type of [2, 3, 4]) {
    const r = await c.getConfig(type);
    assert.equal(r.data.typeRaw, type);
    assert.equal(r.frame.family, "sp20");
  }
  assert.equal((await c.setStreaming("wave", true)).data.stream, "wave");
  assert.equal((await c.getInfo()).data.format, "f0");
  assert.deepEqual((await c.getSerial()).data.raw, sp20Serial());
  await c.close();
  const bad = sp20Peer({
      respond: ({ type, id }) =>
        type === 15 && id === 17 ? Uint8Array.of(3, 55) : undefined,
    }),
    d = sp.createViatomSp20(bad.options);
  await d.ready;
  await assert.rejects(d.getConfig(2), (e) => e.code === "ownership");
  await d.close();
});
test("common getters expose full correlated SpO2/HR/PPG/temperature/native events with source clocks and model hints", async () => {
  const p = sp20Peer(),
    d = createHealthApi({
      ox: sp.viatomSp20Device(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          temperature: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ox");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.profile, "sp20-sdk139");
  p.emit(15, 1, sp20Parameters());
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
  assert.equal(o.data.oxygenSaturation.parameters.checkProbe, true);
  assert.equal(o.raw.source.targetUserId, p.options.source.targetUserId);
  p.emit(15, 1, sp20Parameters(79));
  const h = await d.getHeartRate();
  assert.ok(h.data.heartRate.values instanceof Uint16Array);
  assert.deepEqual([...h.data.heartRate.values], [79]);
  p.emit(15, 2, Uint8Array.of(255, 128, 0, 1, 127));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 0, 1, 127]);
  assert.equal(w.data.ppg.continuity, "not-established");
  p.emit(60, 1, Uint8Array.of(5, 0x12, 0x34, 165));
  const t = await d.getTemperature();
  assert.equal(t.data.temperature.value, 46.6);
  assert.equal(t.data.temperature.unit, "°F");
  assert.equal(t.data.temperature.result, "high");
  assert.equal(t.raw.clockBasis, "host-receipt");
  p.emit(15, 77, Uint8Array.of(0, 255));
  const e = await d.getEvents();
  assert.equal(e.raw.data.kind, "opaque");
  assert.equal(e.raw.frame.family, "sp20");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("bounded ring wraps without replay and short/CRC/overflow/auth/unsolicited replies fail visibly", async () => {
  const p = sp20Peer(),
    c = sp.createViatomSp20({ ...p.options, maxBufferedFrames: 1 });
  await c.ready;
  for (let i = 0; i < 9; i++) {
    p.emit(15, 2, new Uint8Array(5));
    assert.equal((await c.read()).waveStartIndex, i * 5);
    assert.equal(await c.read(), null);
  }
  await c.close();
  for (const fault of [
    "temperature",
    "parameters",
    "crc",
    "overflow",
    "auth",
    "identity",
    "config-ack",
  ]) {
    const p = sp20Peer(),
      c = sp.createViatomSp20({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "temperature") p.emit(60, 1, new Uint8Array(2));
    if (fault === "parameters") p.emit(15, 1, new Uint8Array(5));
    if (fault === "crc") {
      const b = pcFrame(15, 1, sp20Parameters());
      b[b.length - 1] ^= 1;
      p.emitRaw(b);
    }
    if (fault === "overflow") {
      p.emit(15, 1, sp20Parameters());
      p.emit(15, 1, sp20Parameters());
    }
    if (fault === "auth") p.emit(255, 1, new Uint8Array(4));
    if (fault === "identity") p.emit(240, 1, sp20Info());
    if (fault === "config-ack") p.emit(15, 18, Uint8Array.of(2, 1));
    await tick();
    await assert.rejects(c.read());
    assert.equal((await c.close()).forced, false);
  }
});
test("identity mismatches fail before feeds;model/pin/budget/config choices reject without writing", async () => {
  for (const field of ["serial", "info", "link"]) {
    const p = sp20Peer();
    if (field === "serial") p.options.expectedSerialPayload = Uint8Array.of(0);
    if (field === "info")
      p.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (field === "link") p.link.id = "other";
    const c = sp.createViatomSp20({ ...p.options, streams: { wave: true } });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(p.requests.every((r) => r[2] === 240));
    await c.close();
  }
  const p = sp20Peer();
  for (const extra of [
    { model: "SP20" },
    { model: "SP-20-SN" },
    { model: "OxySmart" },
    { model: "__proto__" },
    { profile: "oxysmart-sdk139" },
    { expectedSerialPayload: undefined },
    { expectedInfoPayload: new Uint8Array(2) },
    { streams: { wave: 1 } },
    { maxBufferedFrames: 4097 },
  ])
    assert.throws(() => sp.createViatomSp20({ ...p.options, ...extra }));
  assert.equal(p.requests.length, 0);
  const c = sp.createViatomSp20(p.options);
  await c.ready;
  const count = p.requests.length;
  await assert.rejects(c.getConfig(1), (e) => e.code === "input");
  assert.equal(p.requests.length, count);
  await c.close();
});
test("exclusive deadlines,cancellation and shared forced-close ownership settle without stealing other devices", async () => {
  const p = sp20Peer({
      respond: ({ type, id }) =>
        type === 15 && id === 17 ? { noReply: true } : undefined,
    }),
    c = sp.createViatomSp20({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const pending = c.getConfig(2);
  await tick();
  await assert.rejects(c.getBattery(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = sp20Peer({ respond: () => ({ noReply: true }) }),
    d = sp.createViatomSp20({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  assert.equal((await d.close()).forced, false);
  const r = sp20Peer(),
    first = sp.createViatomSp20(r.options);
  await first.ready;
  const other = ox.createViatomOxySmart({
    ...r.options,
    profile: "oxysmart-sdk139",
    model: "OxySmart",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(r.state.closeCalls, 0);
  r.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const retry = all.createViatomSp20(r.options);
  await assert.rejects(retry.ready, (e) => e.code === "ownership");
  await retry.close();
});
