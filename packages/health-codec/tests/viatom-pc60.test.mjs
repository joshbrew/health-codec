import test from "node:test";
import assert from "node:assert/strict";
import * as pc from "../dist/local/viatom/pc60.js";
import * as all from "../dist/local/viatom.js";
import * as bpm from "../dist/local/viatom/bpm188.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  pcCrc,
  pcFrame,
  pcInfo,
  pcParameters,
  pcPeer,
} from "./fixtures/viatom-pc60.mjs";
const decode = (type, id, payload) =>
    pc.createViatomPc60Decoder().push(pcFrame(type, id, payload))[0],
  data = (type, id, payload) =>
    pc.decodeViatomPc60Data(decode(type, id, payload)),
  tick = () => new Promise((r) => setTimeout(r, 0)),
  handle = (mapping, options) =>
    createHealthApi({ d: pc.viatomPc60Device(mapping, options) }).device("d");

test("isolated PC60 entry shares factories/errors and six explicit model/service/dialect policies", () => {
  assert.strictEqual(pc.createViatomPc60, all.createViatomPc60);
  assert.strictEqual(pc.ViatomError, all.ViatomError);
  assert.equal(Object.keys(pc.viatomPc60Profiles).length, 6);
  assert.ok(Object.isFrozen(pc.viatomPc60Profiles["PC-60FW"].gatt));
  for (const [model, p] of Object.entries(pc.viatomPc60Profiles))
    assert.equal(
      p.gatt.service.startsWith("6e40"),
      ["PC-60FW", "PC-60NW-1"].includes(model),
    );
});
test("independent forward CRC and literal readonly/control vectors match reviewed requests", () => {
  const cases = [
    ["info-f0", undefined, [170, 85, 240, 2, 129]],
    ["serial", undefined, [170, 85, 240, 2, 130]],
    ["info-0f", undefined, [170, 85, 15, 2, 131]],
    ["branch", undefined, [170, 85, 240, 2, 193]],
    ["parameters", true, [170, 85, 15, 3, 132, 1]],
    ["wave", false, [170, 85, 15, 3, 133, 0]],
    ["heartbeat", 5, [170, 85, 15, 3, 128, 5]],
  ];
  for (const [op, v, prefix] of cases)
    assert.deepEqual(
      [...pc.encodeViatomPc60Request(op, v)],
      [...prefix, pcCrc(prefix)],
    );
  for (let i = 0; i < 256; i++) {
    const raw = pcFrame(15, 2, Uint8Array.of(i, 1, 2, 3, 4));
    assert.equal(pc.createViatomPc60Decoder().push(raw).length, 1);
  }
  for (const [op, v] of [
    ["reset"],
    ["clock"],
    ["serial", 1],
    ["parameters", 1],
    ["wave"],
    ["heartbeat", -1],
    ["heartbeat", 256],
    ["heartbeat", true],
  ])
    assert.throws(() => pc.encodeViatomPc60Request(op, v));
});
test("every split and coalesced frame preserves full wire/body and both INFO dialects", () => {
  const packets = [
      pcFrame(240, 1, pcInfo()),
      pcFrame(15, 1, pcParameters()),
      pcFrame(15, 2, Uint8Array.of(0, 127, 128, 255, 51)),
    ],
    raw = Uint8Array.from(packets.flatMap((p) => [...p]));
  for (let i = 0; i <= raw.length; i++) {
    const d = pc.createViatomPc60Decoder(),
      frames = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      frames.map((f) => f.raw),
      packets,
    );
    assert.equal(d.bufferedBytes, 0);
    assert.equal(d.finish().frames, 3);
  }
  assert.equal(data(15, 3, pcInfo("0f")).format, "0f");
});
test("strict header/CRC/length/fragment/burst limits fail without scanning or unbounded accumulation", () => {
  for (const at of [0, 1, 5, 8]) {
    const b = pcFrame(15, 1, pcParameters());
    b[at] ^= 1;
    const d = pc.createViatomPc60Decoder();
    assert.throws(() => d.push(b));
    assert.throws(() => d.push(new Uint8Array()));
  }
  for (const n of [0, 1])
    assert.throws(() =>
      pc.createViatomPc60Decoder().push(Uint8Array.of(170, 85, 15, n)),
    );
  const max = pcFrame(255, 255, new Uint8Array(253));
  assert.equal(pc.createViatomPc60Decoder().push(max)[0].raw.length, 259);
  const d = pc.createViatomPc60Decoder();
  d.push(max.slice(0, -1));
  assert.throws(() => d.finish());
  assert.throws(() =>
    pc.createViatomPc60Decoder().push(new Uint8Array(1048577)),
  );
  const empty = pcFrame(15, 0);
  assert.throws(() =>
    pc
      .createViatomPc60Decoder()
      .push(
        Uint8Array.from(Array.from({ length: 257 }, () => [...empty]).flat()),
      ),
  );
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(() =>
      pc
        .createViatomPc60Decoder()
        .push(new Uint8Array(new SharedArrayBuffer(8))),
    );
});
test("INFO retains exact native/nibble/Java name fields without claiming serial or replacing Bluetooth name", () => {
  const p = Uint8Array.of(0xab, 0xff, 0x21, 65, 0, 128, 255),
    r = pc.decodeViatomPc60Info(p, "f0");
  p.fill(0);
  assert.equal(r.softwareVersion, "10.11.15.15");
  assert.equal(r.hardwareVersion, "2.1");
  assert.deepEqual([...r.nameBytes], [65, 0, 128, 255]);
  assert.equal(r.deviceName, null);
  assert.equal(r.sdkDeviceName.charCodeAt(2), 65408);
  assert.equal("serial" in r, false);
  assert.throws(() => pc.decodeViatomPc60Info(Uint8Array.of(1), "0f"));
  assert.throws(() => pc.decodeViatomPc60Info(pcInfo(), "auto"));
});
test("all65536 native pulse words and all256 status/battery/PI bytes survive without documentation-driven truncation", () => {
  for (let pulse = 0; pulse < 65536; pulse++) {
    const r = data(15, 1, pcParameters(pulse));
    assert.equal(r.pulseRate, pulse);
    assert.equal(r.pulseInvalid, pulse === 0);
    assert.equal(r.pulseOutsideDocumentedRange, pulse > 511);
  }
  for (let n = 0; n < 256; n++) {
    const b = pcParameters(1, n, n);
    b[0] = n;
    b[3] = n;
    const r = data(15, 1, b);
    assert.equal(r.spo2, n);
    assert.equal(r.spo2OutsideDocumentedRange, n > 100);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.raw[6], 165);
  }
});
test("all waveform byte values preserve high bits,SDK7-bit samples and extensions", () => {
  for (let n = 0; n < 256; n++) {
    const r = data(15, 2, Uint8Array.of(n, n, n, n, n, 165));
    assert.equal(r.samples[0], n & 127);
    assert.equal(r.sourceSamples[0], n);
    assert.equal(r.highBits[0], n >>> 7);
    assert.deepEqual([...r.extensions], [165]);
    assert.equal(r.cadenceVerified, false);
  }
});
test("complete working status,quarter battery and asymmetric16/32-bit red/IR words retain unknown values", () => {
  assert.equal(data(15, 33, Uint8Array.of(3, 255, 254, 253, 165)).mode, "menu");
  assert.equal(data(15, 33, Uint8Array.of(255, 1, 2, 3)).mode, null);
  for (let n = 0; n < 256; n++) {
    const b = data(240, 3, Uint8Array.of(n, 165));
    assert.deepEqual(b.percentRange, n < 4 ? [25 * n, 25 * (n + 1)] : null);
  }
  const short = data(15, 32, Uint8Array.of(0x34, 0x12, 0xcd, 0xab, 165));
  assert.equal(short.redRaw, 0x1234);
  assert.equal(short.infraredRaw, 0xabcd);
  assert.deepEqual([...short.extensions], [165]);
  const long = data(
    15,
    32,
    Uint8Array.of(255, 255, 255, 255, 0x78, 0x56, 0x34, 0x12, 165),
  );
  assert.equal(long.redRaw, 0x12345678);
  assert.equal(long.infraredRaw, 4294967295);
  assert.equal(long.sdkInfraredSigned, -1);
  const opaque = data(170, 187, Uint8Array.of(1, 2, 3));
  assert.equal(opaque.kind, "opaque");
  assert.deepEqual([...opaque.raw], [1, 2, 3]);
  for (const [t, id, n] of [
    [15, 1, 5],
    [15, 2, 4],
    [15, 33, 3],
    [15, 32, 3],
    [240, 3, 0],
  ])
    assert.throws(() => data(t, id, new Uint8Array(n)));
  assert.throws(() =>
    pc.decodeViatomPc60Data({
      ...decode(15, 2, new Uint8Array(5)),
      command: 1,
    }),
  );
});
test("six native model selections use only selected INFO/serial requests and enforce snapshots", async () => {
  for (const model of Object.keys(pc.viatomPc60Profiles)) {
    const p = pcPeer({ model }),
      c = pc.createViatomPc60(p.options);
    p.options.expectedInfoPayload.fill(0);
    if (p.options.expectedSerialPayload)
      p.options.expectedSerialPayload.fill(0);
    await c.ready;
    assert.equal(c.metadata().model, model);
    assert.equal(c.metadata().automaticHeartbeat, false);
    assert.deepEqual(
      p.requests.map((b) => [b[2], b[4]]),
      pc.viatomPc60Profiles[model].serial
        ? [
            [240, 130],
            [240, 129],
          ]
        : [[15, 131]],
    );
    assert.equal(await c.read(), null);
    assert.equal((await c.close()).forced, false);
  }
});
test("wrong link,INFO and serial pins reject before explicit stream writes", async () => {
  for (const which of ["link", "info", "serial"]) {
    const p = pcPeer();
    if (which === "link") p.link.id = "other";
    else if (which === "info")
      p.options.expectedInfoPayload = Uint8Array.of(0, 0, 0);
    else p.options.expectedSerialPayload = Uint8Array.of(0, 0);
    const c = pc.createViatomPc60({
      ...p.options,
      streams: { parameters: true, wave: true },
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    await c.close();
    assert.ok(p.requests.every((b) => b[2] === 240));
  }
});
test("stream setup opt-in,queries,manual heartbeat and ACK payloads preserve native receipts", async () => {
  const p = pcPeer(),
    c = pc.createViatomPc60({
      ...p.options,
      streams: { parameters: true, wave: false },
    });
  await c.ready;
  assert.deepEqual(
    p.requests.slice(-2).map((b) => [b[4], b[5]]),
    [
      [132, 1],
      [133, 0],
    ],
  );
  assert.equal((await c.getInfo()).data.kind, "info");
  assert.equal((await c.getSerial()).data.kind, "serial");
  assert.equal((await c.getBranch()).data.printableAscii, null);
  assert.equal((await c.setStreaming("wave", true)).data.stream, "wave");
  assert.equal((await c.heartbeat()).data.kind, "heartbeat");
  assert.equal(p.requests.at(-1)[5], 5);
  const count = p.requests.length;
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(p.requests.length, count);
  await c.close();
  const q = pcPeer({ model: "PC-60NW" }),
    d = pc.createViatomPc60(q.options);
  await d.ready;
  await assert.rejects(d.getSerial(), (e) => e.code === "unsupported");
  assert.equal(q.requests.length, 1);
  await d.close();
});
test("bounded ring FIFO wraps without replay,keeps raw opaque/optical/status frames and indexes retained wave samples", async () => {
  const p = pcPeer(),
    c = pc.createViatomPc60({ ...p.options, maxBufferedFrames: 2 });
  await c.ready;
  for (let i = 0; i < 9; i++) {
    p.emit(15, 2, Uint8Array.of(i, 128, 255, 1, 2));
    p.emit(15, 1, pcParameters(i));
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.waveStartIndex, i * 5);
    assert.equal(b.data.pulseRate, i);
    assert.equal(await c.read(), null);
  }
  p.emit(15, 32, Uint8Array.of(1, 2, 3, 4));
  p.emit(99, 100, Uint8Array.of(165));
  assert.equal((await c.read()).data.kind, "optical-frequency");
  assert.equal((await c.read()).data.kind, "opaque");
  assert.equal(c.stats().retainedWaveSamples, 45);
  assert.equal((await c.close()).discardedFrames, 0);
});
test("overflow,malformed payload,CRC,encryption handshake and duplicate INFO faults close visibly", async () => {
  for (const fault of ["overflow", "short", "crc", "cipher", "duplicate"]) {
    const p = pcPeer(),
      c = pc.createViatomPc60({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "overflow") {
      p.emit(15, 1, pcParameters());
      p.emit(15, 1, pcParameters());
    }
    if (fault === "short") p.emit(15, 2, new Uint8Array(4));
    if (fault === "crc") {
      const b = pcFrame(15, 1, pcParameters());
      b[b.length - 1] ^= 1;
      p.emitRaw(b);
    }
    if (fault === "cipher") p.emit(240, 255, new Uint8Array(4));
    if (fault === "duplicate") p.emit(240, 1, pcInfo());
    await tick();
    await assert.rejects(c.read());
    const close = await c.close();
    assert.equal(close.forced, false);
    assert.equal(close.linkClosed, true);
  }
});
test("in-flight query is exclusive,cancelled setup and response deadlines settle cleanly", async () => {
  const p = pcPeer({
      respond: ({ id }) => (id === 65 ? { noReply: true } : undefined),
    }),
    c = pc.createViatomPc60({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const pending = c.getBranch();
  await tick();
  await assert.rejects(c.getInfo(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  assert.equal((await c.close()).forced, false);
  const a = new AbortController(),
    q = pcPeer({ respond: () => ({ noReply: true }) }),
    d = pc.createViatomPc60({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  assert.equal((await d.close()).forced, false);
});
test("late provider closes once,forced native close quarantines shared cross-entry link", async () => {
  const p = pcPeer();
  let resolve;
  const c = pc.createViatomPc60({
    ...p.options,
    timeoutMs: 10,
    openLink: () => new Promise((r) => (resolve = r)),
  });
  await assert.rejects(c.ready);
  resolve(p.link);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(p.state.closeCalls, 1);
  await c.close();
  const q = pcPeer(),
    d = pc.createViatomPc60(q.options);
  await d.ready;
  q.link.close = async () => ({ forced: true });
  assert.equal((await d.close()).forced, true);
  const other = bpm.createViatomBpm188({
    profile: "bpm188-sdk139",
    source: q.options.source,
    expectedDeviceId: "selected",
    expectedVersion: [1, 2],
    openLink: () => q.link,
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
});
test("shared native ownership rejects simultaneous aggregate/isolated connections without closing owner", async () => {
  const p = pcPeer(),
    a = pc.createViatomPc60(p.options);
  await a.ready;
  const b = all.createViatomPc60(p.options);
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  assert.equal(p.state.closeCalls, 0);
  await a.close();
});
test("both reviewed structural GATT services select exact characteristics;host writes respect small negotiated chunks", async () => {
  for (const model of ["PC-60FW", "PC-60NW_BLE"]) {
    const p = pcPeer({ model }),
      proto = pc.viatomPc60Profiles[model].gatt,
      g = gattFixture("oxy2", proto, { peer: p }),
      c = pc.createViatomPc60(g.options);
    await c.ready;
    assert.deepEqual(g.requested, [
      proto.service,
      proto.command,
      proto.response,
    ]);
    assert.equal(c.metadata().model, model);
    await c.close();
    assert.equal(g.device.gatt.connected, false);
    const q = pcPeer({ model });
    q.link.maxWriteBytes = 2;
    const d = pc.createViatomPc60(q.options);
    await d.ready;
    assert.ok(q.writes.every((b) => b.length <= 2));
    await d.close();
  }
});

test("common selected getters preserve full correlated native words,high bits and event/profile fields", async () => {
  const p = pcPeer(),
    d = handle(
      {
        oxygenSaturation: true,
        heartRate: true,
        ppg: true,
        events: true,
        profile: true,
      },
      p.options,
    );
  await d.start({});
  const m = await d.getProfile();
  assert.equal(m.data.profile.identity, "selected-link-info-and-serial");
  p.emit(15, 1, pcParameters(65535));
  const a = await d.getOxygenSaturation();
  assert.deepEqual([...a.data.oxygenSaturation.values], [98]);
  assert.equal(a.data.oxygenSaturation.parameters.pulseRate, 65535);
  assert.equal(a.raw.data.raw[6], 165);
  p.emit(15, 1, pcParameters(0));
  const b = await d.getHeartRate();
  assert.deepEqual([...b.data.heartRate.invalid], [1]);
  p.emit(15, 2, Uint8Array.of(0, 128, 255, 127, 3));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sourceSamples], [0, 128, 255, 127, 3]);
  assert.deepEqual([...w.data.ppg.samples], [0, 0, 127, 127, 3]);
  assert.equal(w.data.ppg.startIndex, 0);
  p.emit(15, 33, Uint8Array.of(3, 0, 1, 2));
  const e = await d.getEvents();
  assert.equal(e.raw.data.mode, "menu");
  assert.ok(e.raw.frame.raw instanceof Uint8Array);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("invalid model/pin/mapping/bounds/stream configuration is rejected before opening a link", () => {
  for (const patch of [
    { model: "auto" },
    { expectedInfoPayload: new Uint8Array() },
    { expectedSerialPayload: undefined },
    { streams: {} },
    { streams: { wave: 1 } },
    { maxBufferedFrames: 4097 },
    { maxBufferedFrames: 0 },
    { writePauseMs: 1001 },
    { openLink: undefined },
    { expectedDeviceId: "" },
  ]) {
    const p = pcPeer();
    assert.throws(() => pc.createViatomPc60({ ...p.options, ...patch }));
  }
  const p = pcPeer({ model: "PC-60NW" });
  assert.throws(() =>
    pc.createViatomPc60({
      ...p.options,
      expectedSerialPayload: Uint8Array.of(1, 2),
    }),
  );
  for (const mapping of [{}, { ppg: false }, { sleep: true }])
    assert.throws(() => handle(mapping, p.options));
});

test("opt-in heartbeat timer owns command replies,counts busy skips and clears on close", async () => {
  const p = pcPeer({
      respond: ({ id }) => (id === 65 ? { noReply: true } : undefined),
    }),
    c = pc.createViatomPc60({
      ...p.options,
      heartbeatIntervalMs: 1000,
      timeoutMs: 4000,
    });
  await c.ready;
  const pending = c.getBranch();
  await new Promise((r) => setTimeout(r, 1100));
  assert.equal(c.stats().skippedHeartbeatTicks, 1);
  assert.equal(c.stats().automaticHeartbeats, 0);
  p.emit(240, 65, Uint8Array.of(1));
  await pending;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(c.stats().automaticHeartbeats, 1);
  assert.equal(c.metadata().automaticHeartbeat, true);
  await c.close();
  const n = p.requests.length;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(p.requests.length, n);
});
