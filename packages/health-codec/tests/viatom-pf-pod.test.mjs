import test from "node:test";
import assert from "node:assert/strict";
import * as pf from "../dist/local/viatom/pf-pod.js";
import * as p60 from "../dist/local/viatom/pc60.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcParameters, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  pfPodPeer,
  pfPodInfo,
  pfPodSerial,
} from "./fixtures/viatom-pf-pod.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
const models = {
  "POD-2B": 35,
  "POD-1": 37,
  "PF-10": 57,
  "PF-20": 58,
  S5W: 70,
  S6W: 80,
  S7W: 81,
  S7BW: 83,
  S6W1: 84,
  "PF-10AW": 85,
  "PF-10AW1": 86,
  "PF-10BW": 87,
  "PF-10BW1": 88,
  "PF-20AW": 89,
  "PF-20B": 90,
  "POD-1W-WU": 140,
  "S5W-VU": 141,
};
const decode = (type, id, bytes) =>
  pf.createViatomPfPodDecoder().push(pcFrame(type, id, bytes))[0];

test("17 explicit manufacturer policies select classic NUS/F0/serial;modern PF and advertising names are excluded", () => {
  assert.strictEqual(pf.createViatomPfPod, all.createViatomPfPod);
  assert.strictEqual(pf.ViatomError, p60.ViatomError);
  assert.ok(Object.isFrozen(pf.viatomPfPodProfiles));
  assert.deepEqual(Object.keys(pf.viatomPfPodProfiles), Object.keys(models));
  for (const [model, id] of Object.entries(models)) {
    const p = pf.viatomPfPodProfiles[model];
    assert.equal(p.sdkModelId, id);
    assert.equal(p.gatt.service, "6e400001-b5a3-f393-e0a9-e50e24dcca9e");
    assert.equal(p.gatt.command, "6e400002-b5a3-f393-e0a9-e50e24dcca9e");
    assert.equal(p.gatt.response, "6e400003-b5a3-f393-e0a9-e50e24dcca9e");
    assert.equal(p.info, "f0");
    assert.equal(p.serial, true);
    assert.ok(Object.isFrozen(p));
    assert.ok(Object.isFrozen(p.gatt));
  }
});

test("every selected model performs only serial then INFO by default and snapshots complete identity bytes", async () => {
  for (const model of Object.keys(models)) {
    const p = pfPodPeer({ model }),
      c = pf.createViatomPfPod(p.options);
    p.options.expectedSerialPayload.fill(0);
    p.options.expectedInfoPayload.fill(0);
    await c.ready;
    assert.deepEqual(
      p.requests.map((r) => [r[2], r[4]]),
      [
        [240, 130],
        [240, 129],
      ],
    );
    const m = c.metadata();
    assert.equal(m.profile, "pf-pod-sdk139");
    assert.equal(m.model, model);
    assert.equal(m.identity, "selected-link-info-and-serial");
    assert.deepEqual(m.info.raw, pfPodInfo());
    assert.deepEqual(m.serialResponse.payload, pfPodSerial());
    assert.equal(m.automaticHeartbeat, false);
    assert.equal(m.automaticPolling, false);
    p.emit(15, 1, pcParameters(65535));
    const r = await c.read();
    assert.equal(r.kind, "pf-pod-data");
    assert.equal(r.frame.family, "pf-pod");
    assert.equal(r.data.pulseRate, 65535);
    const close = await c.close();
    assert.equal(close.forced, false);
    assert.equal(close.nativeAcquisitionStopped, false);
  }
});

test("every model binds structural browser/Capacitor-compatible GATT to NUS with no FFF fallback", async () => {
  for (const model of Object.keys(models)) {
    const p = pfPodPeer({ model }),
      proto = pf.viatomPfPodProfiles[model].gatt,
      g = gattFixture("oxy2", proto, { peer: p });
    const c = pf.createViatomPfPod(g.options);
    await c.ready;
    assert.deepEqual(g.requested, [
      proto.service,
      proto.command,
      proto.response,
    ]);
    await c.close();
    assert.equal(g.device.gatt.connected, false);
  }
  const p = pfPodPeer();
  p.link.maxWriteBytes = 1;
  const c = pf.createViatomPfPod(p.options);
  await c.ready;
  await c.heartbeat(255);
  assert.ok(p.writes.every((w) => w.length === 1));
  await c.close();
});

test("PF wire requests and every split retain complete source data and a distinct family", () => {
  for (const [op, v, type, id, body] of [
    ["serial", undefined, 240, 130, []],
    ["info-f0", undefined, 240, 129, []],
    ["branch", undefined, 240, 193, []],
    ["parameters", true, 15, 132, [1]],
    ["wave", false, 15, 133, [0]],
    ["heartbeat", 255, 15, 128, [255]],
  ]) {
    const b = [170, 85, type, body.length + 2, id, ...body];
    assert.deepEqual([...pf.encodeViatomPfPodRequest(op, v)], [...b, pcCrc(b)]);
  }
  const packets = [
    pcFrame(240, 1, pfPodInfo()),
    pcFrame(15, 1, pcParameters(65535)),
    pcFrame(15, 2, Uint8Array.of(255, 128, 0, 127, 3, 165)),
  ];
  const bytes = Uint8Array.from(packets.flatMap((b) => [...b]));
  for (let n = 0; n <= bytes.length; n++) {
    const d = pf.createViatomPfPodDecoder(),
      rows = [...d.push(bytes.slice(0, n)), ...d.push(bytes.slice(n))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "pf-pod"));
    assert.equal(d.finish().frames, 3);
  }
  assert.equal(pf.decodeViatomPfPodInfo(pfPodInfo()).format, "f0");
  assert.throws(() =>
    pf.decodeViatomPfPodData(p60.createViatomPc60Decoder().push(packets[0])[0]),
  );
  assert.throws(() => p60.decodeViatomPc60Data(decode(15, 1, pcParameters())));
});

test("source words,PI,status and waveform high bits are lossless across their full domains", () => {
  for (let pulse = 0; pulse < 65536; pulse++) {
    const r = pf.decodeViatomPfPodData(decode(15, 1, pcParameters(pulse)));
    assert.equal(r.pulseRate, pulse);
    assert.equal(r.pulseOutsideDocumentedRange, pulse > 511);
  }
  for (let n = 0; n < 256; n++) {
    const bytes = pcParameters(n, n, n);
    bytes[0] = n;
    bytes[3] = n;
    const r = pf.decodeViatomPfPodData(decode(15, 1, bytes)),
      w = pf.decodeViatomPfPodData(
        decode(15, 2, Uint8Array.of(n, n, n, n, n, 165)),
      );
    assert.equal(r.spo2, n);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.highBits[0], n >>> 7);
    assert.deepEqual([...w.extensions], [165]);
  }
});

test("common getters retain correlated parameters,source/user association,PPG and concrete native access", async () => {
  const p = pfPodPeer({ model: "POD-1W-WU" }),
    d = createHealthApi({
      finger: pf.viatomPfPodDevice(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("finger");
  await d.start({});
  const profile = await d.getProfile();
  assert.equal(profile.data.profile.model, "POD-1W-WU");
  p.emit(15, 1, pcParameters(65535));
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
  assert.equal(o.data.oxygenSaturation.parameters.perfusionIndexPercent, 25.5);
  assert.equal(o.raw.frame.family, "pf-pod");
  assert.deepEqual(o.raw.source, {
    ...p.options.source,
    deviceId: p.options.expectedDeviceId,
  });
  assert.ok(o.raw.frame.raw instanceof Uint8Array);
  p.emit(15, 1, pcParameters(79));
  const h = await d.getHeartRate();
  assert.deepEqual([...h.data.heartRate.values], [79]);
  assert.ok(h.data.heartRate.values instanceof Uint16Array);
  p.emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
  assert.deepEqual([...w.data.ppg.samples], [127, 0, 127, 0, 3]);
  assert.equal(w.data.ppg.continuity, "not-established");
  assert.equal(w.data.ppg.cadenceVerified, false);
  p.emit(15, 33, Uint8Array.of(3, 2, 1, 255));
  const e = await d.getEvents();
  assert.equal(e.raw.data.mode, "menu");
  assert.equal(e.raw.kind, "pf-pod-data");
  assert.equal((await d.api.connection().getSerial()).frame.family, "pf-pod");
  assert.equal("specific" in d, false);
  await d.disconnect();
});

test("wrong identity pins fail before streams and similar modern/advertised names fail before any I/O", async () => {
  for (const part of ["serial", "info", "link"]) {
    const p = pfPodPeer();
    if (part === "serial")
      p.options.expectedSerialPayload = Uint8Array.of(1, 2);
    if (part === "info") p.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (part === "link") p.link.id = "other";
    const c = pf.createViatomPfPod({
      ...p.options,
      streams: { parameters: true, wave: true },
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(p.requests.every((r) => r[2] === 240));
    await c.close();
  }
  const p = pfPodPeer();
  for (const model of [
    "PF-10AW-1",
    "PF-10BWS",
    "PF10BW-VE",
    "SA10AW-PU",
    "PF10AW-ME",
    "POD-1_SN",
    "POD-2B_SN",
    "S5W_SN",
    "PC-60FW",
    "__proto__",
  ])
    assert.throws(() => pf.createViatomPfPod({ ...p.options, model }));
  for (const extra of [
    { profile: "pc60-sdk139" },
    { expectedSerialPayload: undefined },
    { expectedSerialPayload: new Uint8Array(1) },
    { expectedInfoPayload: new Uint8Array(2) },
    { maxBufferedFrames: 4097 },
    { streams: { wave: 1 } },
    { heartbeatIntervalMs: 999 },
  ])
    assert.throws(() => pf.createViatomPfPod({ ...p.options, ...extra }));
  assert.equal(p.requests.length, 0);
});

test("bounded ring,CRC,short wave,encrypted handshake and unsolicited INFO faults settle with clean close", async () => {
  for (const fault of ["overflow", "crc", "short", "cipher", "identity"]) {
    const p = pfPodPeer(),
      c = pf.createViatomPfPod({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "overflow") {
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
    if (fault === "identity") p.emit(240, 1, pfPodInfo());
    await tick();
    await assert.rejects(c.read());
    assert.equal((await c.close()).forced, false);
  }
});

test("explicit feed ACKs and queries preserve all raw status/optical fields without hidden setup writes", async () => {
  const p = pfPodPeer(),
    c = pf.createViatomPfPod({
      ...p.options,
      streams: { parameters: true, wave: false },
    });
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => [r[2], r[4]]),
    [
      [240, 130],
      [240, 129],
      [15, 132],
      [15, 133],
    ],
  );
  assert.equal((await c.setStreaming("wave", true)).data.stream, "wave");
  assert.equal((await c.getBranch()).data.kind, "branch");
  p.emit(
    15,
    32,
    Uint8Array.of(255, 255, 255, 255, 0x78, 0x56, 0x34, 0x12, 165),
  );
  const r = await c.read();
  assert.equal(r.data.infraredRaw, 4294967295);
  assert.equal(r.data.sdkInfraredSigned, -1);
  assert.equal(r.data.redRaw, 0x12345678);
  await c.close();
});

test("shared link ownership covers PF/POD against PC60 and forced cleanup quarantine", async () => {
  const p = pfPodPeer(),
    c = pf.createViatomPfPod(p.options);
  await c.ready;
  const other = p60.createViatomPc60({
    ...p.options,
    profile: "pc60-sdk139",
    model: "PC-60FW",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  p.link.close = async () => ({ forced: true });
  assert.equal((await c.close()).forced, true);
  const retry = pf.createViatomPfPod(p.options);
  await assert.rejects(retry.ready, (e) => e.code === "ownership");
  await retry.close();
});

test("deadline,exclusive query and cancellation finish without leaving native commands or timers behind", async () => {
  const p = pfPodPeer({
      respond: ({ id }) => (id === 65 ? { noReply: true } : undefined),
    }),
    c = pf.createViatomPfPod({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const q = c.getBranch();
  await tick();
  await assert.rejects(c.getSerial(), (e) => e.code === "busy");
  await assert.rejects(q, (e) => e.code === "deadline");
  assert.equal((await c.close()).forced, false);
  const a = new AbortController(),
    p2 = pfPodPeer(),
    c2 = pf.createViatomPfPod({
      ...p2.options,
      signal: a.signal,
      heartbeatIntervalMs: 1000,
    });
  await c2.ready;
  await new Promise((r) => setTimeout(r, 1080));
  assert.equal(c2.stats().automaticHeartbeats, 1);
  a.abort();
  await tick();
  const count = p2.requests.length;
  await new Promise((r) => setTimeout(r, 1050));
  assert.equal(p2.requests.length, count);
  assert.equal((await c2.close()).forced, false);
});
