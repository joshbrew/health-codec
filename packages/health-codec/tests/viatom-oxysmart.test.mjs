import test from "node:test";
import assert from "node:assert/strict";
import * as ox from "../dist/local/viatom/oxysmart.js";
import * as classic from "../dist/local/viatom/pf-pod.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcParameters, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  oxySmartPeer,
  oxySmartInfo,
  oxySmartSerial,
} from "./fixtures/viatom-oxysmart.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
const decode = (type, id, bytes) =>
  ox.createViatomOxySmartDecoder().push(pcFrame(type, id, bytes))[0];
test("OxySmart model14 owns its NUS/F0/serial policy and aggregate factory/error identity", () => {
  assert.strictEqual(ox.createViatomOxySmart, all.createViatomOxySmart);
  assert.strictEqual(ox.ViatomError, classic.ViatomError);
  assert.deepEqual(Object.keys(ox.viatomOxySmartProfiles), ["OxySmart"]);
  const p = ox.viatomOxySmartProfiles.OxySmart;
  assert.equal(p.sdkModelId, 14);
  assert.equal(p.info, "f0");
  assert.equal(p.serial, true);
  assert.deepEqual(
    [p.gatt.service, p.gatt.command, p.gatt.response],
    [1, 2, 3].map((n) => `6e40000${n}-b5a3-f393-e0a9-e50e24dcca9e`),
  );
  assert.ok(Object.isFrozen(p));
  assert.ok(Object.isFrozen(ox.viatomOxySmartProfiles));
  assert.ok(Object.isFrozen(p.gatt));
});
test("selected queries/controls match independent CRC vectors;every frame split preserves OxySmart raw/family", () => {
  for (const [op, value, type, id, body] of [
    ["serial", undefined, 240, 130, []],
    ["info-f0", undefined, 240, 129, []],
    ["branch", undefined, 240, 193, []],
    ["parameters", true, 15, 132, [1]],
    ["wave", false, 15, 133, [0]],
    ["heartbeat", 5, 15, 128, [5]],
  ]) {
    const b = [170, 85, type, body.length + 2, id, ...body];
    assert.deepEqual(
      [...ox.encodeViatomOxySmartRequest(op, value)],
      [...b, pcCrc(b)],
    );
  }
  const packets = [
      pcFrame(240, 1, oxySmartInfo()),
      pcFrame(15, 1, pcParameters(65535)),
      pcFrame(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165)),
    ],
    b = Uint8Array.from(packets.flatMap((r) => [...r]));
  for (let split = 0; split <= b.length; split++) {
    const d = ox.createViatomOxySmartDecoder(),
      rows = [...d.push(b.slice(0, split)), ...d.push(b.slice(split))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.ok(rows.every((r) => r.family === "oxysmart"));
    assert.equal(d.finish().frames, 3);
  }
  assert.throws(() =>
    classic.decodeViatomPfPodData(decode(15, 1, pcParameters())),
  );
  const frame = classic.createViatomPfPodDecoder().push(packets[1])[0];
  assert.throws(() => ox.decodeViatomOxySmartData(frame));
});
test("all65536 pulse words and256 scalar/status/wave bytes retain source values rather than applying a different product codec", () => {
  for (let pulse = 0; pulse < 65536; pulse++) {
    const r = ox.decodeViatomOxySmartData(decode(15, 1, pcParameters(pulse)));
    assert.equal(r.pulseRate, pulse);
    assert.equal(r.pulseOutsideDocumentedRange, pulse > 511);
  }
  for (let n = 0; n < 256; n++) {
    const bytes = pcParameters(n, n, n);
    bytes[0] = n;
    bytes[3] = n;
    const r = ox.decodeViatomOxySmartData(decode(15, 1, bytes)),
      w = ox.decodeViatomOxySmartData(
        decode(15, 2, Uint8Array.of(n, n, n, n, n, 165)),
      );
    assert.equal(r.spo2, n);
    assert.equal(r.spo2Invalid, n === 0);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.pulseSearching, !!(n & 4));
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.highBits[0], n >>> 7);
    assert.deepEqual([...w.extensions], [165]);
  }
  const info = ox.decodeViatomOxySmartInfo(oxySmartInfo());
  assert.equal(info.format, "f0");
  assert.deepEqual(info.nameBytes, oxySmartInfo().slice(3));
  assert.equal(info.deviceName, null);
});
test("setup pins complete serial+INFO before stream writes,uses exact structural GATT and obeys narrow host writes", async () => {
  const p = oxySmartPeer(),
    g = gattFixture("oxy2", ox.viatomOxySmartProfiles.OxySmart.gatt, {
      peer: p,
    }),
    c = ox.createViatomOxySmart(g.options);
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
  assert.deepEqual(c.metadata().serialResponse.payload, oxySmartSerial());
  assert.deepEqual(c.metadata().info.raw, oxySmartInfo());
  assert.equal(c.metadata().model, "OxySmart");
  assert.equal(c.metadata().automaticHeartbeat, false);
  const proto = ox.viatomOxySmartProfiles.OxySmart.gatt;
  assert.deepEqual(g.requested, [proto.service, proto.command, proto.response]);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
  const q = oxySmartPeer();
  q.link.maxWriteBytes = 1;
  const d = ox.createViatomOxySmart({
    ...q.options,
    streams: { parameters: true, wave: false },
  });
  await d.ready;
  assert.deepEqual(
    q.requests.map((r) => r[4]),
    [130, 129, 132, 133],
  );
  await d.heartbeat(255);
  assert.ok(q.writes.every((w) => w.length === 1));
  await d.close();
  for (const field of ["serial", "info", "link"]) {
    const q = oxySmartPeer();
    if (field === "serial")
      q.options.expectedSerialPayload = Uint8Array.of(1, 2);
    if (field === "info")
      q.options.expectedInfoPayload = Uint8Array.of(1, 2, 3);
    if (field === "link") q.link.id = "other";
    const d = ox.createViatomOxySmart({
      ...q.options,
      streams: { wave: true },
    });
    await assert.rejects(d.ready, (e) => e.code === "ownership");
    assert.ok(q.requests.every((r) => r[2] === 240));
    await d.close();
  }
});
test("common getters expose correlated raw SpO2/pulse/PI,PPG,events and OxySmart-native query hints", async () => {
  const p = oxySmartPeer(),
    d = createHealthApi({
      ox: ox.viatomOxySmartDevice(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ox");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.profile, "oxysmart-sdk139");
  p.emit(15, 1, pcParameters(65535));
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
  assert.equal(o.data.oxygenSaturation.parameters.perfusionIndexPercent, 25.5);
  assert.equal(o.raw.kind, "oxysmart-data");
  assert.equal(o.raw.source.targetUserId, p.options.source.targetUserId);
  p.emit(15, 1, pcParameters(79));
  const h = await d.getHeartRate();
  assert.ok(h.data.heartRate.values instanceof Uint16Array);
  assert.deepEqual([...h.data.heartRate.values], [79]);
  p.emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 127, 0, 3]);
  assert.equal(w.data.ppg.cadenceVerified, false);
  assert.equal(w.data.ppg.continuity, "not-established");
  p.emit(15, 33, Uint8Array.of(3, 2, 1, 255));
  const e = await d.getEvents();
  assert.equal(e.raw.data.mode, "menu");
  assert.equal(e.raw.frame.family, "oxysmart");
  assert.equal((await d.api.connection().getInfo()).data.format, "f0");
  assert.deepEqual(
    (await d.api.connection().getSerial()).data.raw,
    oxySmartSerial(),
  );
  assert.equal((await d.api.connection().getBranch()).data.kind, "branch");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("native ring preserves opaque/optical frames without overwrite,while malformed/CRC/encryption/unsolicited identity fail visibly", async () => {
  const p = oxySmartPeer(),
    c = ox.createViatomOxySmart({ ...p.options, maxBufferedFrames: 1 });
  await c.ready;
  for (let i = 0; i < 9; i++) {
    p.emit(15, 2, Uint8Array.of(i, 128, 255, 0, 3));
    assert.equal((await c.read()).waveStartIndex, i * 5);
    assert.equal(await c.read(), null);
  }
  p.emit(
    15,
    32,
    Uint8Array.of(255, 255, 255, 255, 0x78, 0x56, 0x34, 0x12, 165),
  );
  const optical = await c.read();
  assert.equal(optical.data.infraredRaw, 4294967295);
  assert.equal(optical.data.redRaw, 0x12345678);
  assert.equal(optical.data.sdkInfraredSigned, -1);
  p.emit(15, 77, Uint8Array.of(0, 255));
  const opaque = await c.read();
  assert.equal(opaque.data.kind, "opaque");
  assert.deepEqual([...opaque.data.raw], [0, 255]);
  await c.close();
  for (const fault of ["overflow", "crc", "short", "cipher", "identity"]) {
    const p = oxySmartPeer(),
      c = ox.createViatomOxySmart({ ...p.options, maxBufferedFrames: 1 });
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
    if (fault === "identity") p.emit(240, 1, oxySmartInfo());
    await tick();
    await assert.rejects(c.read());
    assert.equal((await c.close()).forced, false);
  }
});
test("exclusive query/deadline,cross-entry ownership and forced-close quarantine settle without stealing a native connection", async () => {
  const p = oxySmartPeer({
      respond: ({ id }) => (id === 65 ? { noReply: true } : undefined),
    }),
    c = ox.createViatomOxySmart({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const pending = c.getBranch();
  await tick();
  await assert.rejects(c.getSerial(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const q = oxySmartPeer(),
    first = ox.createViatomOxySmart(q.options);
  await first.ready;
  const other = classic.createViatomPfPod({
    ...q.options,
    profile: "pf-pod-sdk139",
    model: "POD-1",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(q.state.closeCalls, 0);
  q.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const retry = all.createViatomOxySmart(q.options);
  await assert.rejects(retry.ready, (e) => e.code === "ownership");
  await retry.close();
});
test("owned optional heartbeat stops on cancellation;invalid model/pins/options reject before I/O", async () => {
  const p = oxySmartPeer(),
    a = new AbortController(),
    c = ox.createViatomOxySmart({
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
  const q = oxySmartPeer();
  for (const extra of [
    { model: "Oxysmart" },
    { model: "OxySmart2" },
    { model: "PF-10AW1" },
    { model: "__proto__" },
    { profile: "pf-pod-sdk139" },
    { expectedSerialPayload: undefined },
    { expectedInfoPayload: new Uint8Array(2) },
    { maxBufferedFrames: 4097 },
    { streams: { wave: 1 } },
    { heartbeatIntervalMs: 999 },
  ])
    assert.throws(() => ox.createViatomOxySmart({ ...q.options, ...extra }));
  assert.equal(q.requests.length, 0);
});
