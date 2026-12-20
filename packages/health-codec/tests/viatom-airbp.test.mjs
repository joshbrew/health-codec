import test from "node:test";
import assert from "node:assert/strict";
import * as air from "../dist/local/viatom/airbp.js";
import * as all from "../dist/local/viatom.js";
import * as bp from "../dist/local/viatom/bp2w.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture, crc } from "./fixtures/viatom.mjs";
import {
  airBpInfo,
  airBpConfig,
  airBpResult,
  airBpPressure,
  airBpFrame,
  airBpPeer,
} from "./fixtures/viatom-airbp.mjs";
const commands = (p) => p.requests.map((r) => r.command),
  handle = (d) => createHealthApi({ d }).device("d"),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("isolated AirBP shares aggregate factory,error,GATT and no vendor backend", () => {
  assert.strictEqual(air.createViatomAirBp, all.createViatomAirBp);
  assert.strictEqual(air.ViatomError, all.ViatomError);
  assert.strictEqual(air.viatomAirBpGatt, bp.viatomBp2wGatt);
});
test("read-only encoder permits only00/E1/E4 and never encodes measurement,test,stop,clock/reset/file writes", () => {
  for (let command = 0; command < 256; command++) {
    if ([0, 225, 228].includes(command)) {
      const b = air.encodeViatomAirBpRequest(command);
      assert.deepEqual([...b.slice(0, 8)], [165, 0, 0, command, 0, 0, 0, 0]);
      assert.equal(b[8], crc(b.slice(0, -1)));
    } else assert.throws(() => air.encodeViatomAirBpRequest(command));
  }
});
test("all byte split positions and coalesced frames retain distinct AirBP32-bit envelope,ACK and payload bytes", () => {
  const packets = [
      airBpFrame(7, airBpResult()),
      airBpFrame(4, airBpPressure()),
      airBpFrame(228, Uint8Array.of(3, 255, 0x34, 0x12), {
        status: 1,
        ack: 17,
      }),
    ],
    bytes = Uint8Array.from(packets.flatMap((b) => [...b]));
  for (let at = 0; at <= bytes.length; at++) {
    const d = air.createViatomAirBpDecoder(),
      out = [...d.push(bytes.slice(0, at)), ...d.push(bytes.slice(at))];
    assert.equal(out.length, 3);
    assert.equal(out[0].command, 7);
    assert.equal(out[2].status, 1);
    assert.equal(out[2].ackRaw, 17);
    assert.deepEqual(
      out.map((f) => f.raw),
      packets,
    );
    assert.equal(d.bufferedBytes, 0);
  }
});
test("decoder caps native31-bit lengths before allocating,truncated state remains bounded and CRC/header corruption is terminal", () => {
  for (const len of [8193, 0x7fffffff]) {
    const b = new Uint8Array(8);
    b.set([165, 0, 0, 7]);
    new DataView(b.buffer).setUint32(4, len, true);
    assert.throws(() => air.createViatomAirBpDecoder().push(b));
  }
  for (const mutate of [
    (b) => (b[0] = 85),
    (b) => (b[1] = 1),
    (b) => (b[b.length - 1] ^= 1),
  ]) {
    const d = air.createViatomAirBpDecoder(),
      b = airBpFrame(7, airBpResult());
    mutate(b);
    assert.throws(() => d.push(b));
    assert.throws(() => d.push(airBpFrame(7, airBpResult())));
  }
  const d = air.createViatomAirBpDecoder();
  assert.deepEqual(d.push(airBpFrame(7, airBpResult()).slice(0, -1)), []);
  assert.equal(d.bufferedBytes, 28);
  assert.throws(() =>
    air
      .createViatomAirBpDecoder()
      .push(new Uint8Array(new SharedArrayBuffer(9))),
  );
});
test("empty payload,error-bit and burst limits are separate from declared body length", () => {
  const d = air.createViatomAirBpDecoder(),
    r = d.push(airBpFrame(0, new Uint8Array(), { status: 1 }))[0];
  assert.equal(r.status, 1);
  assert.equal(r.payload.length, 0);
  const burst = Uint8Array.from(
    Array.from({ length: 257 }, () => [
      ...airBpFrame(6, Uint8Array.of(2)),
    ]).flat(),
  );
  assert.throws(() => air.createViatomAirBpDecoder().push(burst));
});
test("AirBP INFO uses full43-byte native prefix,fixed11-byte serial and its own branch/date/firmware offsets", () => {
  const b = airBpInfo(),
    r = air.decodeViatomAirBpInfo(b);
  assert.equal(r.serial, "SYNTHETIC");
  assert.deepEqual(r.firmware, [1, 2, 3, 4]);
  assert.deepEqual(r.bootloader, [5, 6, 7, 8]);
  assert.equal(r.deviceType, 0x1234);
  assert.deepEqual(r.protocolVersion, [1, 2]);
  assert.equal(r.calendar.valid, true);
  assert.equal(r.calendar.day, 29);
  assert.equal(r.communicateMaxLengthRaw, 20);
  assert.equal(r.protocolMaxLengthRaw, 4096);
  assert.equal(new TextDecoder().decode(r.branchBytes), "SYNTH001");
  assert.equal(r.raw.length, 47);
  b.fill(0);
  assert.equal(r.raw[43], 1);
  for (const n of [0, 19, 20, 35, 42])
    assert.throws(() => air.decodeViatomAirBpInfo(new Uint8Array(n)));
});
test("battery/config preserve complete raw fields,unsigned words,unknown percent and exact inverted beep semantics", () => {
  const b = air.decodeViatomAirBpBattery(Uint8Array.of(255, 255, 0xff, 0xff));
  assert.equal(b.state, null);
  assert.equal(b.percentRaw, 255);
  assert.equal(b.millivoltsRaw, 65535);
  assert.equal(b.volts, 65.535);
  for (let n = 0; n < 256; n++) {
    const raw = airBpConfig();
    raw[29] = n;
    const c = air.decodeViatomAirBpConfig(raw);
    assert.equal(c.beepOn, n === 0);
    assert.equal(c.beepCodeRaw, n);
    assert.equal(c.previousCalibrationZeroRaw, 0xffffffff);
    assert.equal(c.lastCalibrationZeroRaw, 0x80000000);
    assert.equal(c.sleepTicksRaw, 0x89abcdef);
    assert.equal(c.slopePressureRaw, 321);
    assert.equal(c.raw[30], 0xa5);
  }
  for (const n of [0, 1, 2, 3])
    assert.throws(() => air.decodeViatomAirBpBattery(new Uint8Array(n)));
  for (const n of [0, 20, 28, 29])
    assert.throws(() => air.decodeViatomAirBpConfig(new Uint8Array(n)));
});
test("all65536 pressure source words retain hundredths and separate SDK integer view without invented second-channel units", () => {
  const b = airBpPressure();
  for (let n = 0; n < 65536; n++) {
    new DataView(b.buffer).setUint16(0, n, true);
    const r = air.decodeViatomAirBpLive(4, b);
    assert.equal(r.pressureRaw, n);
    assert.equal(r.valueMmHg, n / 100);
    assert.equal(r.sdkPressureMmHg, Math.trunc(n / 100));
    assert.equal(r.secondWordRaw, 65432);
    assert.equal(r.secondWordSdkScaled, 654);
    assert.equal(r.raw[4], 0xa5);
  }
  assert.equal(air.decodeViatomAirBpLive(8, b).kind, "pressure");
  for (const n of [0, 1, 2, 3])
    assert.throws(() => air.decodeViatomAirBpLive(4, new Uint8Array(n)));
});
test("all documented/unknown state codes and signed full-width state values remain explicit", () => {
  for (let n = 0; n < 256; n++) {
    const r = air.decodeViatomAirBpLive(6, Uint8Array.of(n));
    assert.equal(r.codeRaw, n);
    assert.equal(r.state === null, n > 17);
  }
  assert.equal(
    air.decodeViatomAirBpLive(6, Uint8Array.of(255, 255, 255, 255))
      .sdkSignedCode,
    -1,
  );
  assert.equal(
    air.decodeViatomAirBpLive(6, Uint8Array.of(255, 255, 255, 255)).codeRaw,
    0xffffffff,
  );
  for (const n of [0, 5])
    assert.throws(() => air.decodeViatomAirBpLive(6, new Uint8Array(n)));
});
test("result preserves native BP/pulse/civil clock/status and extensions without inferring clinical validity", () => {
  const b = airBpResult(),
    r = air.decodeViatomAirBpLive(7, b);
  assert.equal(r.calendar.valid, true);
  assert.equal(r.clockBasis, "device-civil");
  assert.equal(r.state, "result-irregular-heartbeat");
  assert.deepEqual(
    [r.systolicRaw, r.diastolicRaw, r.meanRaw, r.pulseRate],
    [65535, 255, 512, 300],
  );
  assert.equal(r.pressureUnit, "native");
  assert.equal(r.validity, "not-specified");
  assert.equal(r.raw[16], 0xa5);
  assert.equal(
    air.decodeViatomAirBpLive(7, airBpResult({ year: 2023, state: 255 }))
      .calendar.valid,
    false,
  );
  for (let n = 0; n < 16; n++)
    assert.throws(() => air.decodeViatomAirBpLive(7, new Uint8Array(n)));
  assert.throws(() => air.decodeViatomAirBpLive(225, b));
});
test("native initialization sends only E1;passive empty reads send no requests;config/battery are explicit", async () => {
  const p = airBpPeer(),
    c = air.createViatomAirBp(p.options);
  await c.ready;
  assert.deepEqual(commands(p), [225]);
  assert.equal(await c.read(), null);
  assert.equal(c.metadata().automaticClockSync, false);
  assert.equal(c.metadata().mode, "readonly-push");
  assert.equal((await c.getConfig()).data.beepOn, true);
  assert.equal((await c.getBattery()).data.percentRaw, 255);
  await c.getInfo();
  assert.deepEqual(commands(p), [225, 0, 228, 225]);
  const close = await c.close();
  assert.equal(close.linkClosed, true);
  assert.equal(close.nativeAcquisitionStopped, false);
});
test("native passive pressure/state/result retain source,receipt times,wire frames and FIFO indices", async () => {
  const p = airBpPeer(),
    c = air.createViatomAirBp(p.options);
  await c.ready;
  p.emit(4, airBpPressure());
  p.emit(6, Uint8Array.of(2));
  p.emit(7, airBpResult());
  const rows = [await c.read(), await c.read(), await c.read()];
  assert.deepEqual(
    rows.map((r) => r.data.kind),
    ["pressure", "state", "result"],
  );
  assert.deepEqual(
    rows.map((r) => r.index),
    [0, 1, 2],
  );
  assert.equal(rows[2].source.targetUserId, "fixture-owner");
  assert.equal(rows[0].frame.ackRaw, 255);
  assert.equal(rows[0].clock.timeMs, rows[0].frame.receivedTimeMs);
  assert.equal(rows[2].data.calendar.valid, true);
  assert.equal(await c.read(), null);
  assert.deepEqual(commands(p), [225]);
  await c.close();
});
test("push before/interleaved with INFO or config replies remains queued but invisible before successful pinning", async () => {
  const p = airBpPeer({ hold: true }),
    c = air.createViatomAirBp(p.options);
  await tick();
  p.emit(6, Uint8Array.of(0));
  p.state.held();
  await c.ready;
  assert.equal((await c.read()).data.codeRaw, 0);
  const query = c.getConfig();
  await tick();
  p.emit(7, airBpResult());
  p.state.held();
  await query;
  assert.equal((await c.read()).data.kind, "result");
  await c.close();
});
test("identity pins are snapshotted and every serial/branch/firmware/type mismatch rejects readiness and cleans up", async () => {
  for (const field of ["serial", "branch", "firmware", "deviceType"]) {
    const p = airBpPeer(),
      pins = {
        ...p.options.expectedInfo,
        [field]:
          field === "serial"
            ? "OTHER"
            : field === "branch"
              ? "OTHER001"
              : field === "firmware"
                ? [0, 0, 0, 0]
                : 0,
      },
      c = air.createViatomAirBp({ ...p.options, expectedInfo: pins });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    await c.close();
    assert.equal(p.state.closeCalls, 1);
  }
  const p = airBpPeer({ hold: true }),
    c = air.createViatomAirBp(p.options);
  p.options.expectedInfo.serial = "CHANGED";
  await tick();
  p.state.held();
  await c.ready;
  assert.equal(c.metadata().info.serial, "SYNTHETIC");
  await c.close();
});
test("bounded passive overflow,malformed data,unexpected command and native error flag fail without silent drops", async () => {
  for (const kind of ["overflow", "malformed", "unexpected", "status"]) {
    const p = airBpPeer(),
      c = air.createViatomAirBp({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (kind === "overflow") {
      p.emit(6, Uint8Array.of(2));
      p.emit(7, airBpResult());
    }
    if (kind === "malformed") p.emit(7, new Uint8Array(15));
    if (kind === "unexpected") p.emit(225, airBpInfo());
    if (kind === "status") p.emit(7, airBpResult(), { status: 1 });
    await assert.rejects(c.read());
    const close = await c.close();
    assert.equal(close.linkClosed, true);
    assert.equal(p.state.closeCalls, 1);
  }
});
test("fragmented idle push is accepted and close reports pending bytes/discarded queue", async () => {
  const p = airBpPeer(),
    c = air.createViatomAirBp(p.options);
  await c.ready;
  p.emit(6, Uint8Array.of(2));
  p.state.receive(airBpFrame(7, airBpResult()).slice(0, 12));
  assert.equal(c.stats().pendingBytes, 12);
  const close = await c.close();
  assert.equal(close.partialBytes, 12);
  assert.equal(close.discardedFrames, 1);
  assert.equal(c.stats().queuedFrames, 0);
});
test("query error and deadline close the owned link;overlapping native queries reject busy without interleaving", async () => {
  for (const kind of ["error", "timeout"]) {
    const p = airBpPeer({
        respond: (r) =>
          r.command === 228
            ? kind === "error"
              ? { payload: new Uint8Array(), status: 1 }
              : { noReply: true }
            : undefined,
      }),
      c = air.createViatomAirBp({ ...p.options, timeoutMs: 15 });
    await c.ready;
    await assert.rejects(
      c.getBattery(),
      (e) => e.code === (kind === "error" ? "device" : "deadline"),
    );
    await c.close();
    assert.equal(p.state.closeCalls, 1);
  }
  const p = airBpPeer({ hold: true }),
    c = air.createViatomAirBp(p.options);
  await tick();
  p.state.held();
  await c.ready;
  const query = c.getConfig();
  await tick();
  await assert.rejects(c.getBattery(), (e) => e.code === "busy");
  p.state.held();
  await query;
  assert.deepEqual(commands(p), [225, 0]);
  await c.close();
});
test("shared native-link lease prevents AirBP/BP2W isolated entries stealing or closing each other", async () => {
  const p = airBpPeer(),
    a = air.createViatomAirBp(p.options);
  await a.ready;
  const b = bp.createViatomBp2w({
    ...p.options,
    profile: "bp2w-sdk139-rt",
    responseCounter: "echo-request",
    responseStatus: 1,
  });
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  assert.equal(p.state.closeCalls, 0);
  assert.equal(a.closed, false);
  await a.close();
});
test("selected browser/Capacitor-style GATT path subscribes and closes without scanning", async () => {
  const p = airBpPeer(),
    g = gattFixture("airbp", air.viatomAirBpGatt, { peer: p }),
    c = air.createViatomAirBp({
      ...p.options,
      openLink: undefined,
      device: g.device,
    });
  await c.ready;
  p.emit(7, airBpResult());
  assert.equal((await c.read()).data.kind, "result");
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(g.device.gatt.connected, false);
});
test("common pressure/BP/events/pulse/profile expose native tools and consume one live cursor without replay", async () => {
  const p = airBpPeer(),
    d = handle(
      air.viatomAirBpDevice(
        {
          pressure: true,
          bloodPressure: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    );
  await d.start({});
  const native = d.api.connection();
  p.emit(4, airBpPressure());
  const pressure = await d.getPressure();
  assert.equal(pressure.data.pressure.valueMmHg, 125.75);
  assert.equal(pressure.raw.frame.command, 4);
  p.emit(7, airBpResult());
  assert.equal((await d.getBloodPressure()).data.bloodPressure.pulseRate, 300);
  p.emit(7, airBpResult({ pulse: 87 }));
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 87);
  p.emit(6, Uint8Array.of(12));
  const event = await d.getEvents();
  assert.equal(event.data.events.data.events[0].code.value, 6);
  assert.equal(event.raw.data.state, "pressure-over-300-stop-pumping");
  assert.equal((await d.getProfile()).data.profile.info.serial, "SYNTHETIC");
  assert.equal(await native.read(), null);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("BP getter can pass more than64 pressure updates before a result while remaining bounded", async () => {
  const p = airBpPeer(),
    d = handle(
      air.viatomAirBpDevice(
        { bloodPressure: true },
        { ...p.options, maxBufferedFrames: 256 },
      ),
    );
  await d.start({});
  for (let i = 0; i < 100; i++) p.emit(4, airBpPressure(i));
  p.emit(7, airBpResult());
  const r = await d.getBloodPressure();
  assert.equal(r.status, "ok");
  assert.equal(d.api.stats().ignored, 100);
  assert.deepEqual(commands(p), [225]);
  await d.disconnect();
});
test("aborted setup/late open cleans up,forced close keeps link quarantined and invalid definitions never connect", async () => {
  const p = airBpPeer(),
    abort = new AbortController();
  abort.abort();
  assert.throws(() =>
    air.createViatomAirBp({ ...p.options, signal: abort.signal }),
  );
  const delayed = airBpPeer();
  let release;
  const c = air.createViatomAirBp({
    ...delayed.options,
    timeoutMs: 10,
    openLink: () => new Promise((r) => (release = r)),
  });
  await assert.rejects(c.ready);
  release(delayed.link);
  await c.close();
  await tick();
  assert.equal(delayed.state.closeCalls, 1);
  const q = airBpPeer();
  q.link.close = async () => ({ forced: true });
  const a = air.createViatomAirBp(q.options);
  await a.ready;
  assert.equal((await a.close()).forced, true);
  const b = air.createViatomAirBp(q.options);
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  for (const bad of [
    { profile: "bp2w-sdk139-rt" },
    { maxBufferedFrames: 0 },
    { expectedInfo: { ...p.options.expectedInfo, serial: "SERIAL-TOO-LONG" } },
    { expectedInfo: { ...p.options.expectedInfo, firmware: new Array(4) } },
  ])
    assert.throws(() =>
      air.viatomAirBpDevice({ bloodPressure: true }, { ...p.options, ...bad }),
    );
  assert.throws(() => air.viatomAirBpDevice({ ecg: true }, p.options));
  assert.deepEqual(commands(p), []);
});
