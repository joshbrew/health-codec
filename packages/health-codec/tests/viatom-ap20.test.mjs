import test from "node:test";
import assert from "node:assert/strict";
import * as ap from "../dist/local/viatom/ap20.js";
import * as all from "../dist/local/viatom.js";
import * as sp from "../dist/local/viatom/sp20.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  ap20Peer,
  ap20Info,
  ap20Serial,
  ap20Parameters,
} from "./fixtures/viatom-ap20.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  frame = (type, id, b) =>
    ap.createViatomAp20Decoder().push(pcFrame(type, id, b))[0],
  decode = (type, id, b) => ap.decodeViatomAp20Data(frame(type, id, b));
test("AP20 model41/100 share reviewed FFB duplex GATT,isolated aggregate identity and canonical errors", () => {
  assert.strictEqual(ap.createViatomAp20, all.createViatomAp20);
  assert.strictEqual(ap.ViatomError, sp.ViatomError);
  assert.deepEqual(Object.keys(ap.viatomAp20Profiles), ["AP-20", "AP-20-WPS"]);
  for (const [model, id] of [
    ["AP-20", 41],
    ["AP-20-WPS", 100],
  ]) {
    const p = ap.viatomAp20Profiles[model];
    assert.equal(p.sdkModelId, id);
    assert.strictEqual(p.gatt, ap.viatomAp20Gatt);
    assert.ok(Object.isFrozen(p));
  }
  assert.equal(
    ap.viatomAp20Gatt.service,
    "0000ffb0-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    ap.viatomAp20Gatt.command,
    "0000ffb2-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(ap.viatomAp20Gatt.response, ap.viatomAp20Gatt.command);
});
test("finite request vectors include special backlight query and all four explicit feeds,with independent CRC", () => {
  const vectors = [
    ["info", undefined, 240, 129, []],
    ["serial", undefined, 240, 130, []],
    ["battery", undefined, 240, 131, []],
    ["config", 0, 240, 132, []],
    ...[1, 2, 3, 4].map((v) => ["config", v, 15, 145, [v]]),
    ...[true, false].flatMap((v) => [
      ["oxygenParameters", v, 15, 132, [+v]],
      ["oxygenWave", v, 15, 133, [+v]],
      ["breathParameters", v, 45, 131, [+v]],
      ["breathWave", v, 45, 132, [+v]],
    ]),
  ];
  for (const [op, v, t, id, b] of vectors) {
    const head = [170, 85, t, b.length + 2, id, ...b];
    assert.deepEqual(
      [...ap.encodeViatomAp20Request(op, v)],
      [...head, pcCrc(head)],
    );
  }
  for (const [op, v] of [
    ["config", -1],
    ["config", 5],
    ["config", NaN],
    ["config", 1.5],
    ["config", true],
    ["oxygenParameters", 1],
    ["breathWave", undefined],
    ["info", false],
    ["set-config", 2],
    ["clock", 0],
    ["heartbeat", 5],
    ["__proto__", 0],
  ])
    assert.throws(() => ap.encodeViatomAp20Request(op, v));
});
test("all split/coalesced feeds use strict bounded framing with CRC failure,finish and canonical reset", () => {
  const packets = [
      pcFrame(240, 1, ap20Info()),
      pcFrame(15, 1, ap20Parameters()),
      pcFrame(15, 2, Uint8Array.of(255, 128, 0, 127, 1, 165)),
      pcFrame(45, 1, Uint8Array.of(255, 255, 0, 128, 165)),
      pcFrame(45, 2, Uint8Array.of(60, 255, 165)),
    ],
    b = Uint8Array.from(packets.flatMap((p) => [...p]));
  for (let n = 0; n <= b.length; n++) {
    const d = ap.createViatomAp20Decoder(),
      rows = [...d.push(b.slice(0, n)), ...d.push(b.slice(n))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "ap20"));
    assert.equal(d.finish().frames, 5);
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
  const d = ap.createViatomAp20Decoder();
  d.push(b.slice(0, 3));
  assert.equal(d.bufferedBytes, 3);
  assert.throws(() => d.finish());
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  const bad = packets[0].slice();
  bad[bad.length - 1] ^= 1;
  assert.throws(() => d.push(bad));
  assert.throws(() => d.push(packets[0]));
  d.reset();
  assert.equal(d.push(packets[0]).length, 1);
  for (const b of [
    Uint8Array.of(0),
    Uint8Array.of(170, 0),
    Uint8Array.of(170, 85, 15, 1),
    new Uint8Array(1048577),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...pcFrame(1, 1)]).flat(),
    ),
  ])
    assert.throws(() => ap.createViatomAp20Decoder().push(b));
  assert.throws(() =>
    ap.decodeViatomAp20Data(sp.createViatomSp20Decoder().push(packets[1])[0]),
  );
  assert.throws(() =>
    ap.decodeViatomAp20Data({ ...frame(45, 1, new Uint8Array(4)), command: 0 }),
  );
});
test("every native pulse/flow/snore word survives without undocumented bit masking", () => {
  for (let n = 0; n < 65536; n++) {
    const o = decode(15, 1, ap20Parameters(n)),
      w = decode(
        45,
        1,
        Uint8Array.of(
          n & 255,
          n >>> 8,
          (65535 - n) & 255,
          (65535 - n) >>> 8,
          165,
        ),
      );
    assert.equal(o.pulseRate, n);
    assert.equal(o.pulseOutsideDocumentedRange, n > 511);
    assert.equal(w.flowRaw, n);
    assert.equal(w.snoreRaw, 65535 - n);
    assert.equal(w.flowOutsideDocumentedRange, n > 4095);
    assert.equal(w.snoreOutsideDocumentedRange, 65535 - n > 4095);
    assert.deepEqual([...w.extensions], [165]);
  }
});
test("all oxygen/nasal flags,rate and PPG source bytes preserve native fields,invalid markers and alternate display view", () => {
  for (let n = 0; n < 256; n++) {
    const b = ap20Parameters(n, n, n);
    b[0] = n;
    b[3] = n;
    const o = decode(15, 1, b),
      p = decode(15, 2, Uint8Array.of(n, n, n, n, n, 165)),
      r = decode(45, 2, Uint8Array.of(n, n, 165));
    assert.equal(o.spo2, n);
    assert.equal(o.perfusionIndexPercent, n / 10);
    assert.equal(o.flagsRaw, n);
    assert.equal(o.probeOff, !!(n & 2));
    assert.equal(o.pulseSearching, !!(n & 4));
    assert.equal(o.batteryQuarter, n >>> 6);
    assert.deepEqual(o.raw, b);
    assert.equal(p.sourceSamples[0], n);
    assert.equal(p.samples[0], n & 127);
    assert.equal(p.highBits[0], n >>> 7);
    assert.equal(p.sdkInvertedSamples[0], 127 - (n & 127));
    assert.deepEqual([...p.extensions], [165]);
    assert.equal(r.flagsRaw, n);
    assert.equal(r.respirationRate, n);
    assert.equal(r.respirationInvalid, n === 0);
    assert.equal(r.signRaw, n & 1);
    assert.equal(r.noBreathing, !!(n & 1));
    assert.equal(r.respirationOutsideDocumentedRange, n < 6 || n > 60);
    assert.deepEqual([...r.extensions], [165]);
  }
});
test("version/serial signed Java text,unknown configs and full folded battery words retain all source bytes", () => {
  const h = (n) =>
    `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;
  for (let n = 0; n < 256; n++) {
    const info = ap.decodeViatomAp20Info(Uint8Array.of(n, n, n, n));
    assert.equal(info.softwareVersion, `${h(n)}.${h(n)}`);
    assert.equal(
      info.sdkDeviceName,
      String.fromCharCode(n < 128 ? n : n + 65280),
    );
    assert.equal(decode(240, 2, Uint8Array.of(n)).sdkText, info.sdkDeviceName);
    for (const selector of [0, 1, 2, 3, 4, 255]) {
      const r = decode(15, 17, Uint8Array.of(selector, n, 165)),
        range = [
          [0, 5],
          [0, 1],
          [85, 99],
          [30, 99],
          [100, 250],
        ][selector];
      assert.equal(r.valueRaw, n);
      assert.equal(r.typeRaw, selector);
      assert.equal(
        r.outsideDocumentedRange,
        range ? n < range[0] || n > range[1] : null,
      );
      assert.deepEqual([...r.extensions], [165]);
    }
    const r = decode(240, 4, Uint8Array.of(n, 165));
    assert.equal(r.typeRaw, 0);
    assert.equal(r.setting, "backlight");
    assert.deepEqual([...r.extensions], [165]);
  }
  for (const b of [
    Uint8Array.of(3),
    Uint8Array.of(3, 0),
    Uint8Array.of(0, 1),
    Uint8Array.of(255, 255, 255, 255),
    Uint8Array.of(0, 0, 0, 0, 2),
  ]) {
    let word = 0n;
    for (let i = 0; i < b.length; i++)
      word |= BigInt(b[i]) << BigInt((i % 4) * 8);
    const d = decode(240, 3, b);
    assert.equal(d.valueRaw, Number(word));
    assert.equal(d.sdkValueSigned, Number(BigInt.asIntN(32, word)));
    assert.deepEqual(d.raw, b);
  }
});
test("short known prefixes reject;unknown messages and acknowledgement bytes stay unedited", () => {
  for (const [type, id, n] of [
    [240, 1, 3],
    [240, 3, 1],
    [240, 4, 1],
    [15, 1, 6],
    [15, 2, 5],
    [15, 17, 2],
    [45, 1, 4],
    [45, 2, 2],
  ])
    for (let i = 0; i < n; i++)
      assert.throws(() => decode(type, id, new Uint8Array(i)));
  for (const [type, id, stream] of [
    [15, 4, "oxygenParameters"],
    [15, 5, "oxygenWave"],
    [45, 3, "breathWave"],
    [45, 4, "breathParameters"],
  ]) {
    const d = decode(type, id, Uint8Array.of(255, 165));
    assert.equal(d.stream, stream);
    assert.deepEqual([...d.raw], [255, 165]);
    assert.equal(d.enabled, undefined);
  }
  assert.equal(decode(45, 99, Uint8Array.of(255)).kind, "opaque");
});
test("both AP model selections pin native identity on structural browser/Capacitor GATT with no automatic clock or feed controls", async () => {
  for (const model of Object.keys(ap.viatomAp20Profiles)) {
    const p = ap20Peer({ model }),
      g = gattFixture("oxy2", ap.viatomAp20Gatt, { peer: p }),
      c = ap.createViatomAp20(g.options);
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
    assert.deepEqual(g.requested, Object.values(ap.viatomAp20Gatt).slice(0, 3));
    assert.equal(c.metadata().sdkModelId, model === "AP-20" ? 41 : 100);
    assert.equal(c.metadata().automaticClockSync, false);
    assert.equal(c.metadata().automaticPolling, false);
    assert.deepEqual(c.metadata().serialResponse.payload, ap20Serial());
    const m = c.metadata();
    m.info.raw.fill(0);
    assert.deepEqual(c.metadata().info.raw, ap20Info());
    await c.close();
    assert.equal(g.device.gatt.connected, false);
  }
});
test("snapshotted four-feed startup uses swapped nasal ACKs and native config0 special route;all native replies are typed", async () => {
  const p = ap20Peer(),
    streams = {
      oxygenParameters: true,
      oxygenWave: false,
      breathParameters: true,
      breathWave: false,
    };
  p.link.maxWriteBytes = 1;
  const c = ap.createViatomAp20({ ...p.options, streams });
  streams.breathWave = true;
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => [r[2], r[4], ...[...r.slice(5, -1)]]),
    [
      [240, 130],
      [240, 129],
      [15, 132, 1],
      [15, 133, 0],
      [45, 131, 1],
      [45, 132, 0],
    ],
  );
  assert.ok(p.writes.every((w) => w.length === 1));
  for (const selector of [0, 1, 2, 3, 4]) {
    const r = await c.getConfig(selector);
    assert.equal(r.data.typeRaw, selector);
    assert.equal(
      r.data.setting,
      ["backlight", "alarm-switch", "spo2-low", "pulse-low", "pulse-high"][
        selector
      ],
    );
    assert.equal(r.frame.command, selector === 0 ? 0xf004 : 0x0f11);
  }
  for (const stream of Object.keys(streams)) {
    const r = await c.setStreaming(stream, false);
    assert.equal(r.data.stream, stream);
    assert.equal(r.data.enabled, undefined);
  }
  assert.equal((await c.getBattery()).data.valueRaw, 2);
  assert.equal((await c.getInfo()).data.versionEncoding, "hex-nibble-text");
  assert.deepEqual((await c.getSerial()).data.raw, ap20Serial());
  const count = p.requests.length;
  await assert.rejects(c.getConfig(5), (e) => e.code === "input");
  await assert.rejects(c.setStreaming("wave", true), (e) => e.code === "input");
  assert.equal(p.requests.length, count);
  await c.close();
});
test("one common native cursor exposes correlated HR/SpO2,PPG and discriminated nasal rate/wave with independent host indices", async () => {
  const p = ap20Peer(),
    d = createHealthApi({
      ap: ap.viatomAp20Device(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          respiration: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ap");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.model, "AP-20");
  assert.equal(d.api.connection().metadata().profile, "ap20-sdk139");
  assert.equal("specific" in d, false);
  p.emit(15, 1, ap20Parameters());
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
  assert.equal(o.raw.clockBasis, "host-receipt");
  assert.equal(o.raw.source.targetUserId, p.options.source.targetUserId);
  p.emit(15, 1, ap20Parameters(79));
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [79]);
  p.emit(45, 2, Uint8Array.of(19, 255, 165));
  const r = (await d.getRespiration()).data.respiration;
  assert.equal(r.kind, "breath-parameters");
  assert.equal(r.respirationRate, 19);
  assert.equal(r.noBreathing, true);
  for (let i = 0; i < 3; i++) {
    p.emit(15, 2, Uint8Array.of(255, 128, 0, 127, 1));
    const w = (await d.getPpg()).data.ppg;
    assert.equal(w.startIndex, i * 5);
    assert.deepEqual([...w.samples], [127, 0, 0, 127, 1]);
    p.emit(45, 1, Uint8Array.of(255, 255, 0, 128));
    const w2 = (await d.getRespiration()).data.respiration;
    assert.equal(w2.startIndex, i);
    assert.equal(w2.flowRaw, 65535);
    assert.equal(w2.snoreRaw, 32768);
    assert.equal(w2.continuity, "not-established");
  }
  p.emit(45, 99, Uint8Array.of(0, 255));
  const e = await d.getEvents();
  assert.equal(e.raw.data.kind, "opaque");
  assert.equal(e.data.events.data.events[0].code.value, 0x2d63);
  assert.equal(e.raw.frame.family, "ap20");
  await d.disconnect();
});
test("ring count and total backing-byte budgets admit exact boundaries,wrap without replay and erase on close/fault", async () => {
  const p = ap20Peer(),
    c = ap.createViatomAp20({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 41,
    });
  await c.ready;
  for (let i = 0; i < 12; i++) {
    p.emit(15, 2, new Uint8Array(5));
    assert.equal(c.stats().queuedBytes, 41);
    assert.equal((await c.read()).waveStartIndex, i * 5);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(await c.read(), null);
  }
  p.emit(45, 1, new Uint8Array(4));
  assert.equal(c.stats().queuedBytes, 22);
  p.emitRaw(Uint8Array.of(170, 85));
  assert.equal(c.stats().pendingBytes, 2);
  const a = c.close(),
    b = c.close();
  assert.strictEqual(a, b);
  const closed = await a;
  assert.equal(closed.discardedFrames, 1);
  assert.equal(closed.partialBytes, 2);
  assert.equal(closed.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedBytes, 0);
  for (const extra of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 40 }]) {
    const p = ap20Peer(),
      c = ap.createViatomAp20({ ...p.options, ...extra });
    await c.ready;
    p.emit(15, 2, new Uint8Array(5));
    if (extra.maxBufferedFrames) p.emit(45, 1, new Uint8Array(4));
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(c.stats().queuedFrames, 0);
    await c.close();
  }
});
test("native identity/config mismatches and unsolicited query/control ACKs fail closed before any next operation", async () => {
  for (const fault of ["serial", "info", "link"]) {
    const p = ap20Peer();
    if (fault === "serial") p.options.expectedSerialPayload = Uint8Array.of(0);
    if (fault === "info")
      p.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (fault === "link") p.link.id = "other";
    const c = ap.createViatomAp20({
      ...p.options,
      streams: { breathWave: true },
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(p.requests.every((r) => r[2] === 240));
    await c.close();
  }
  const wrong = ap20Peer({
      respond: (q) =>
        q.type === 15 && q.id === 17 ? Uint8Array.of(3, 55) : undefined,
    }),
    c = ap.createViatomAp20(wrong.options);
  await c.ready;
  await assert.rejects(c.getConfig(2), (e) => e.code === "ownership");
  assert.equal(c.closed, true);
  await c.close();
  for (const [type, id, b] of [
    [15, 1, new Uint8Array(5)],
    [45, 1, new Uint8Array(3)],
    [45, 2, new Uint8Array(1)],
    [240, 1, ap20Info()],
    [45, 3, new Uint8Array()],
    [255, 1, new Uint8Array()],
  ]) {
    const p = ap20Peer(),
      c = ap.createViatomAp20(p.options);
    await c.ready;
    p.emit(type, id, b);
    await tick();
    await assert.rejects(c.read());
    await c.close();
  }
});
test("invalid model/pins/stream/budget/common mapping reject before opening a link", () => {
  const p = ap20Peer();
  for (const extra of [
    { model: "AP20" },
    { model: "__proto__" },
    { model: "SP-20" },
    { profile: "sp20-sdk139" },
    { expectedInfoPayload: new Uint8Array(2) },
    { expectedSerialPayload: undefined },
    { streams: {} },
    { streams: { breathWave: 1 } },
    { streams: { wave: true } },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 67108865 },
    { maxBufferedBytes: 0 },
  ])
    assert.throws(() => ap.createViatomAp20({ ...p.options, ...extra }));
  for (const mapping of [{}, { temperature: true }, { respiration: false }])
    assert.throws(() => ap.viatomAp20Device(mapping, p.options));
  assert.equal(p.requests.length, 0);
});
test("shared command lifetimes enforce busy/deadline,cancel,duplicate ownership and forced-close quarantine", async () => {
  const p = ap20Peer({
      respond: (q) =>
        q.type === 15 && q.id === 17 ? { noReply: true } : undefined,
    }),
    c = ap.createViatomAp20({ ...p.options, timeoutMs: 40 });
  await c.ready;
  const pending = c.getConfig(1);
  await tick();
  await assert.rejects(c.getBattery(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = ap20Peer({ respond: () => ({ noReply: true }) }),
    d = ap.createViatomAp20({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  await d.close();
  const x = ap20Peer(),
    first = ap.createViatomAp20(x.options);
  await first.ready;
  const second = ap.createViatomAp20(x.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(x.state.closeCalls, 0);
  x.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = all.createViatomAp20(x.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
