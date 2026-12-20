import test from "node:test";
import assert from "node:assert/strict";
import * as pc from "../dist/local/viatom/pc66.js";
import * as p60 from "../dist/local/viatom/pc60.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcParameters, pcCrc } from "./fixtures/viatom-pc60.mjs";
import { pc66Peer, pc66Info, pc66Serial } from "./fixtures/viatom-pc66.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  decode = (type, id, bytes) =>
    pc.createViatomPc66Decoder().push(pcFrame(type, id, bytes))[0],
  handle = (mapping, options) =>
    createHealthApi({ d: pc.viatomPc66Device(mapping, options) }).device("d");

test("PC66 isolated/aggregate factories and shared error agree;both selected models bind FFF0 plus F0/serial", () => {
  assert.strictEqual(pc.createViatomPc66, all.createViatomPc66);
  assert.strictEqual(pc.ViatomError, p60.ViatomError);
  assert.deepEqual(Object.keys(pc.viatomPc66Profiles), ["PC-66B", "PC66B-VE"]);
  for (const p of Object.values(pc.viatomPc66Profiles)) {
    assert.equal(p.gatt.service, "0000fff0-0000-1000-8000-00805f9b34fb");
    assert.equal(p.info, "f0");
    assert.equal(p.serial, true);
    assert.ok(Object.isFrozen(p));
  }
  assert.equal("PC-66B" in p60.viatomPc60Profiles, false);
});
test("PC66 independent wire vectors,every split and family rejection preserve one shared payload format", () => {
  for (const [op, v, type, id, body] of [
    ["serial", undefined, 240, 130, []],
    ["info-f0", undefined, 240, 129, []],
    ["branch", undefined, 240, 193, []],
    ["parameters", true, 15, 132, [1]],
    ["wave", false, 15, 133, [0]],
    ["heartbeat", 5, 15, 128, [5]],
  ]) {
    const prefix = [170, 85, type, body.length + 2, id, ...body];
    assert.deepEqual(
      [...pc.encodeViatomPc66Request(op, v)],
      [...prefix, pcCrc(prefix)],
    );
  }
  const packets = [
      pcFrame(240, 1, pc66Info()),
      pcFrame(15, 1, pcParameters(65535)),
      pcFrame(15, 2, Uint8Array.of(0, 128, 255, 127, 3, 165)),
    ],
    bytes = Uint8Array.from(packets.flatMap((b) => [...b]));
  for (let split = 0; split <= bytes.length; split++) {
    const d = pc.createViatomPc66Decoder(),
      rows = [...d.push(bytes.slice(0, split)), ...d.push(bytes.slice(split))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "pc66"));
    assert.equal(d.finish().frames, 3);
  }
  const p60Frame = p60.createViatomPc60Decoder().push(packets[0])[0];
  assert.throws(() => pc.decodeViatomPc66Data(p60Frame));
  assert.throws(() => p60.decodeViatomPc60Data(decode(240, 1, pc66Info())));
  assert.equal(pc.decodeViatomPc66Info(pc66Info()).format, "f0");
});
test("native pulse/status/wave fields cover every source word without low-bit truncation or high-bit loss", () => {
  for (let pulse = 0; pulse < 65536; pulse++) {
    const r = pc.decodeViatomPc66Data(decode(15, 1, pcParameters(pulse)));
    assert.equal(r.pulseRate, pulse);
    assert.equal(r.pulseOutsideDocumentedRange, pulse > 511);
  }
  for (let n = 0; n < 256; n++) {
    const b = pcParameters(n, n, n);
    b[0] = n;
    b[3] = n;
    const r = pc.decodeViatomPc66Data(decode(15, 1, b)),
      w = pc.decodeViatomPc66Data(
        decode(15, 2, Uint8Array.of(n, n, n, n, n, 165)),
      );
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.highBits[0], n >>> 7);
  }
});
test("both PC66 policies pin native serial then full F0 INFO and never silently select a PC60 profile", async () => {
  for (const model of Object.keys(pc.viatomPc66Profiles)) {
    const p = pc66Peer({ model }),
      c = pc.createViatomPc66(p.options);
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
    assert.equal(c.metadata().profile, "pc66-sdk139");
    assert.equal(c.metadata().model, model);
    assert.equal(c.metadata().identity, "selected-link-info-and-serial");
    assert.deepEqual(c.metadata().serialResponse.payload, pc66Serial());
    p.emit(15, 1, pcParameters());
    const r = await c.read();
    assert.equal(r.kind, "pc66-data");
    assert.equal(r.frame.family, "pc66");
    await c.close();
  }
  const p = pc66Peer();
  assert.throws(() =>
    pc.createViatomPc66({ ...p.options, profile: "pc60-sdk139" }),
  );
  assert.throws(() => pc.createViatomPc66({ ...p.options, model: "PC-60FW" }));
  assert.throws(() => p60.createViatomPc60(p.options));
});
test("wrong serial/INFO/link pins fail before optional stream configuration", async () => {
  for (const part of ["serial", "info", "link"]) {
    const p = pc66Peer();
    if (part === "serial")
      p.options.expectedSerialPayload = Uint8Array.of(1, 2);
    if (part === "info") p.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (part === "link") p.link.id = "other";
    const c = pc.createViatomPc66({
      ...p.options,
      streams: { parameters: true, wave: true },
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(p.requests.every((r) => r[2] === 240));
    assert.equal((await c.close()).forced, false);
  }
});
test("PC66 structural browser/Capacitor GATT binds correct service/characteristics and host writes obey chunk limits", async () => {
  for (const model of Object.keys(pc.viatomPc66Profiles)) {
    const p = pc66Peer({ model }),
      proto = pc.viatomPc66Profiles[model].gatt,
      g = gattFixture("oxy2", proto, { peer: p }),
      c = pc.createViatomPc66(g.options);
    await c.ready;
    assert.deepEqual(g.requested, [
      proto.service,
      proto.command,
      proto.response,
    ]);
    await c.close();
    assert.equal(g.device.gatt.connected, false);
  }
  const p = pc66Peer();
  p.link.maxWriteBytes = 1;
  const c = pc.createViatomPc66(p.options);
  await c.ready;
  await c.heartbeat(7);
  assert.ok(p.writes.every((b) => b.length === 1));
  await c.close();
});
test("compact common getters carry full correlated data plus PC66 family/model/native hints", async () => {
  const p = pc66Peer({ model: "PC66B-VE" }),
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
  assert.equal((await d.getProfile()).data.profile.model, "PC66B-VE");
  p.emit(15, 1, pcParameters(65535));
  const s = await d.getOxygenSaturation();
  assert.equal(s.raw.frame.family, "pc66");
  assert.equal(s.data.oxygenSaturation.parameters.pulseRate, 65535);
  p.emit(15, 1, pcParameters(77));
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [77]);
  p.emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
  assert.deepEqual([...w.data.ppg.samples], [127, 0, 127, 0, 3]);
  p.emit(15, 33, Uint8Array.of(3, 4, 5, 6, 165));
  const e = await d.getEvents();
  assert.equal(e.data.events.data.events[0].code.system, "viatom/pc66-message");
  assert.equal(e.raw.data.parameter2Raw, 6);
  assert.equal(e.raw.kind, "pc66-data");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("native queries,ACKs and asymmetric optical frequency words preserve original fields", async () => {
  const p = pc66Peer(),
    c = pc.createViatomPc66({
      ...p.options,
      streams: { parameters: true, wave: false },
    });
  await c.ready;
  assert.deepEqual(
    p.requests.slice(-2).map((r) => [r[4], r[5]]),
    [
      [132, 1],
      [133, 0],
    ],
  );
  assert.equal((await c.getInfo()).data.format, "f0");
  assert.deepEqual((await c.getSerial()).data.raw, pc66Serial());
  assert.equal((await c.getBranch()).data.kind, "branch");
  assert.equal((await c.setStreaming("wave", true)).data.stream, "wave");
  assert.equal((await c.heartbeat(9)).data.kind, "heartbeat");
  assert.equal(p.requests.at(-1)[5], 9);
  p.emit(15, 32, Uint8Array.of(0x34, 0x12, 0xcd, 0xab));
  const a = await c.read();
  assert.equal(a.data.redRaw, 0x1234);
  assert.equal(a.data.infraredRaw, 0xabcd);
  p.emit(
    15,
    32,
    Uint8Array.of(255, 255, 255, 255, 0x78, 0x56, 0x34, 0x12, 165),
  );
  const b = await c.read();
  assert.equal(b.data.redRaw, 0x12345678);
  assert.equal(b.data.infraredRaw, 4294967295);
  assert.equal(b.data.sdkInfraredSigned, -1);
  await c.close();
});
test("O(1) ring wraps with full native raw records and monotonically retained sample indexes", async () => {
  const p = pc66Peer(),
    c = pc.createViatomPc66({ ...p.options, maxBufferedFrames: 2 });
  await c.ready;
  for (let i = 0; i < 13; i++) {
    p.emit(15, 2, Uint8Array.of(i, 128, 255, 1, 2));
    p.emit(15, 1, pcParameters(i));
    assert.equal((await c.read()).waveStartIndex, i * 5);
    assert.equal((await c.read()).data.pulseRate, i);
    assert.equal(await c.read(), null);
  }
  assert.equal(c.stats().retainedWaveSamples, 65);
  assert.equal(c.stats().queuedFrames, 0);
  await c.close();
});
test("capacity,CRC,short payload,encrypted handshake and unsolicited identity failures cannot produce partial success", async () => {
  for (const fault of ["capacity", "crc", "short", "cipher", "identity"]) {
    const p = pc66Peer(),
      c = pc.createViatomPc66({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "capacity") {
      p.emit(15, 1, pcParameters());
      p.emit(15, 1, pcParameters());
    }
    if (fault === "crc") {
      const b = pcFrame(15, 1, pcParameters());
      b[b.length - 1] ^= 1;
      p.emitRaw(b);
    }
    if (fault === "short") p.emit(15, 2, new Uint8Array(4));
    if (fault === "cipher") p.emit(240, 255, new Uint8Array(4));
    if (fault === "identity") p.emit(240, 1, pc66Info());
    await tick();
    await assert.rejects(c.read());
    assert.equal((await c.close()).forced, false);
  }
});
test("exclusive query deadline and in-flight cancellation settle before native close", async () => {
  const p = pc66Peer({
      respond: ({ id }) => (id === 65 ? { noReply: true } : undefined),
    }),
    c = pc.createViatomPc66({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const pending = c.getBranch();
  await tick();
  await assert.rejects(c.getSerial(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  assert.equal((await c.close()).forced, false);
  const a = new AbortController(),
    q = pc66Peer({ respond: () => ({ noReply: true }) }),
    d = pc.createViatomPc66({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  assert.equal((await d.close()).forced, false);
});
test("shared cross-family link ownership cannot steal PC60 or clear a forced-close quarantine", async () => {
  const p = pc66Peer(),
    a = pc.createViatomPc66(p.options);
  await a.ready;
  const b = p60.createViatomPc60({
    ...p.options,
    profile: "pc60-sdk139",
    model: "PC-60FW",
  });
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  assert.equal(p.state.closeCalls, 0);
  p.link.close = async () => ({ forced: true });
  assert.equal((await a.close()).forced, true);
  const c = pc.createViatomPc66(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
});
test("opt-in PC66 heartbeat is owned,quiet when disabled and stops on parent cancellation", async () => {
  const p = pc66Peer(),
    a = new AbortController(),
    c = pc.createViatomPc66({
      ...p.options,
      signal: a.signal,
      heartbeatIntervalMs: 1000,
    });
  await c.ready;
  await new Promise((r) => setTimeout(r, 1080));
  assert.equal(c.stats().automaticHeartbeats, 1);
  a.abort();
  await tick();
  const n = p.requests.length;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(p.requests.length, n);
  assert.equal((await c.close()).forced, false);
});
test("model/serial/INFO/mapping/budget/stream options fail before native I/O", () => {
  const p = pc66Peer();
  for (const extra of [
    { model: "PC66B" },
    { model: "PC-68B" },
    { expectedSerialPayload: undefined },
    { expectedSerialPayload: new Uint8Array(1) },
    { expectedInfoPayload: new Uint8Array(2) },
    { streams: {} },
    { streams: { wave: 1 } },
    { maxBufferedFrames: 4097 },
    { heartbeatIntervalMs: 999 },
    { heartbeatIntervalMs: 60001 },
  ])
    assert.throws(() => pc.createViatomPc66({ ...p.options, ...extra }));
  for (const m of [{}, { ppg: false }, { sleep: true }])
    assert.throws(() => handle(m, p.options));
});
