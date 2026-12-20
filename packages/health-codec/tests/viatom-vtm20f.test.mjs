import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/vtm20f.js";
import * as all from "../dist/local/viatom.js";
import * as a from "../dist/local/viatom/ad5.js";
import * as m from "../dist/local/viatom/md1000.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  vtm20fFrame,
  vtm20fParameters,
  vtm20fWave,
  vtm20fPeer,
} from "./fixtures/viatom-vtm20f.mjs";
const parse = (raw) =>
    v.decodeViatomVtm20fData(v.createViatomVtm20fDecoder().push(raw)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("VTM20F SDK15 has canonical exports/errors and reviewed FFE UUIDs without aliasing AD5 wire policy", () => {
  assert.strictEqual(v.createViatomVtm20f, all.createViatomVtm20f);
  assert.strictEqual(v.ViatomError, a.ViatomError);
  assert.deepEqual(v.viatomVtm20fGatt, a.viatomAd5Gatt);
  assert.ok(Object.isFrozen(v.viatomVtm20fGatt));
  assert.equal(
    v.viatomVtm20fGatt.service,
    "0000ffe0-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(v.encodeViatomVtm20fRequest, undefined);
});
test("all252 legal total-length values retain payload/trailer without inferred checksum or FHR length15 quirk", () => {
  for (let n = 4; n < 256; n++) {
    const payload = Uint8Array.from({ length: n - 4 }, (_, i) => (i + n) & 255),
      raw = vtm20fFrame(99, payload, n),
      d = v.createViatomVtm20fDecoder(),
      frame = d.push(raw)[0];
    assert.equal(frame.raw.length, n);
    assert.equal(frame.declaredLengthRaw, n);
    assert.deepEqual(frame.payload, payload);
    assert.deepEqual(frame.trailerRaw, Uint8Array.of(n));
    assert.deepEqual(v.decodeViatomVtm20fData(frame).raw, payload);
    assert.equal(d.finish().frames, 1);
  }
});
test("every split/coalesced/duplicate frame handles embeddedFE and source extensions without data loss", () => {
  const rows = [
      vtm20fParameters(),
      vtm20fWave(),
      vtm20fFrame(99, Uint8Array.of(254, 255, 0)),
      vtm20fWave(),
    ],
    raw = Uint8Array.from(rows.flatMap((b) => [...b]));
  for (let i = 0; i <= raw.length; i++) {
    const d = v.createViatomVtm20fDecoder(),
      out = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      out.map((f) => f.raw),
      rows,
    );
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(rows[0]).length, 1);
  }
});
test("all65536 pulse/PI raw words preserve fullBE16,exact double/SDK-float units and source range/invalid flags", () => {
  const decoder = v.createViatomVtm20fDecoder();
  for (let n = 0; n < 65536; n++) {
    const pi = n ^ 65535,
      spo2 = n & 255,
      d = v.decodeViatomVtm20fData(
        decoder.push(vtm20fParameters(n, spo2, pi, n & 255))[0],
      );
    assert.equal(d.pulseRateRaw, n);
    assert.equal(d.perfusionIndexRaw, pi);
    assert.equal(d.perfusionIndexPercent, pi / 1000);
    assert.equal(d.sdkPerfusionIndexPercent, Math.fround(pi / 1000));
    assert.deepEqual(d.invalid, {
      pulse: n === 0,
      oxygen: spo2 === 0,
      perfusionIndex: pi === 0,
    });
    assert.deepEqual(d.outsideDocumentedRange, {
      pulse: n > 511,
      oxygen: spo2 > 100,
      perfusionIndex: pi / 1000 > 25.5,
    });
    assert.equal(d.sequenceRaw, n & 255);
    assert.deepEqual(d.extensions, Uint8Array.of(165));
  }
});
test("all65536 waveform/flag pairs retain published full8bit wave,no unused inversion and every raw status bit", () => {
  const decoder = v.createViatomVtm20fDecoder();
  for (let n = 0; n < 65536; n++) {
    const wave = n & 255,
      flags = n >>> 8,
      d = v.decodeViatomVtm20fData(
        decoder.push(vtm20fWave(wave, flags, flags, wave))[0],
      );
    assert.equal(d.waveRaw, wave);
    assert.equal(d.flagsRaw, flags);
    assert.equal(d.unknownFlagsRaw, flags & 240);
    assert.equal(d.pulseSound, !!(flags & 1));
    assert.equal(d.sensorOff, !!(flags & 2));
    assert.equal(d.disturb, !!(flags & 4));
    assert.equal(d.lowPi, !!(flags & 8));
    assert.equal(d.sequenceRaw, wave);
    assert.equal(d.barChartRaw, flags);
    assert.equal(d.documentedNominalRateHz, 50);
    assert.equal(d.invertedWave, undefined);
  }
});
test("short known prefixes and all unknown commands remain opaque without synthesized zeros or sample points", () => {
  for (let command = 0; command < 256; command++) {
    const d = parse(vtm20fFrame(command, Uint8Array.of(255)));
    assert.equal(d.kind, "opaque");
    assert.equal(d.command, command);
    assert.equal(
      d.reason,
      command === 85
        ? "short-parameters"
        : command === 86
          ? "short-wave"
          : "unknown-command",
    );
    assert.deepEqual(d.raw, Uint8Array.of(255));
  }
  for (let n = 0; n < 6; n++)
    assert.equal(parse(vtm20fFrame(85, new Uint8Array(n))).kind, "opaque");
  for (let n = 0; n < 4; n++)
    assert.equal(parse(vtm20fFrame(86, new Uint8Array(n))).kind, "opaque");
});
test("header/length/input/frame caps and finish/reset reject malformed streams without speculative resync", () => {
  for (const raw of [
    Uint8Array.of(0),
    Uint8Array.of(254, 3),
    new Uint8Array(65537),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...vtm20fFrame(99)]).flat(),
    ),
  ])
    assert.throws(() => v.createViatomVtm20fDecoder().push(raw));
  const d = v.createViatomVtm20fDecoder();
  d.push(vtm20fParameters().slice(0, 4));
  assert.equal(d.bufferedBytes, 4);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(new Uint8Array()));
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  d.push(vtm20fWave());
  d.finish();
  assert.throws(() => d.push(new Uint8Array()));
  assert.throws(() => v.createViatomVtm20fDecoder(8).push(vtm20fParameters()));
  for (const cap of [3, 256, NaN, 4.5])
    assert.throws(() => v.createViatomVtm20fDecoder(cap));
  const f = v.createViatomVtm20fDecoder().push(vtm20fWave())[0];
  assert.throws(() =>
    v.decodeViatomVtm20fData({ ...f, declaredLengthRaw: 10 }),
  );
  assert.throws(() => v.decodeViatomVtm20fData({ ...f, command: 85 }));
});
test("granted FFE GATT is passive and returns exact SDK15/source/receipt evidence without native identity", async () => {
  const p = vtm20fPeer(),
    g = gattFixture("oxy2", v.viatomVtm20fGatt, { peer: p }),
    c = v.createViatomVtm20f(g.options);
  await c.ready;
  assert.equal(p.state.writes, 0);
  assert.deepEqual(g.requested, Object.values(v.viatomVtm20fGatt).slice(0, 3));
  p.emitParameters();
  const r = await c.read();
  assert.equal(r.data.pulseRateRaw, 65535);
  assert.equal(r.source.connectionId, "vtm20f-fixture");
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(c.metadata().sdkModelId, 15);
  assert.equal(c.metadata().model, "VTM 20F");
  assert.equal(c.metadata().identity, "selected-link-no-native-identity");
  await c.close();
  assert.equal(g.device.gatt.connected, false);
  assert.equal(p.state.writes, 0);
});
test("selected common SpO2/HR/PPG/events/profile retain correlated native parameters,full wave and separate host index", async () => {
  const p = vtm20fPeer(),
    d = createHealthApi({
      meter: v.viatomVtm20fDevice(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("meter");
  await d.start({});
  p.emitParameters();
  const o = (await d.getOxygenSaturation()).data.oxygenSaturation;
  assert.deepEqual(o.values, Uint8Array.of(98));
  assert.equal(o.parameters.pulseRateRaw, 65535);
  assert.equal(o.parameters.sdkPerfusionIndexPercent, Math.fround(12.345));
  p.emitWave(255, 255, 99, 255);
  const w = (await d.getPpg()).data.ppg;
  assert.deepEqual(w.values, Uint8Array.of(255));
  assert.equal(w.startIndex, 0);
  assert.equal(w.sequenceRaw, 255);
  p.emitParameters(0, 0, 0, 0);
  const h = (await d.getHeartRate()).data.heartRate;
  assert.deepEqual(h.values, Uint16Array.of(0));
  assert.deepEqual(h.invalid, Uint8Array.of(1));
  p.emitWave(128, 0, 1, 0);
  assert.equal((await d.getPpg()).data.ppg.startIndex, 1);
  p.emitRaw(vtm20fFrame(99, Uint8Array.of(42)));
  assert.equal((await d.getEvents()).raw.data.reason, "unknown-command");
  assert.equal((await d.getProfile()).data.profile.ppgDocumentedRateHz, 50);
  assert.deepEqual(await d.api.connection().readBatch(), []);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("bounded readBatch drains in source order on the same cursor,returns immediately and validates limits without closing", async () => {
  const p = vtm20fPeer(),
    c = v.createViatomVtm20f(p.options);
  await c.ready;
  assert.deepEqual(await c.readBatch(), []);
  p.emitParameters();
  p.emitWave();
  p.emitWave(128, 0, 2, 0);
  p.emitRaw(vtm20fFrame(99));
  const first = await c.readBatch(2);
  assert.deepEqual(
    first.map((r) => r.index),
    [0, 1],
  );
  assert.equal(first[1].waveStartIndex, 0);
  assert.equal((await c.read()).waveStartIndex, 1);
  const last = await c.readBatch();
  assert.deepEqual(
    last.map((r) => r.index),
    [3],
  );
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(c.stats().deliveredRecords, 4);
  for (const cap of [0, 257, NaN, 1.5]) await assert.rejects(c.readBatch(cap));
  assert.equal(c.closed, false);
  for (let i = 0; i < 65; i++) p.emitWave();
  assert.equal((await c.readBatch()).length, 64);
  assert.equal((await c.readBatch()).length, 1);
  await c.close();
});
test("exact array/extension queue charges,wrap,partial close and overflow erase retention without automatic stop", async () => {
  const p = vtm20fPeer(),
    c = v.createViatomVtm20f({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 27,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emitParameters();
    assert.equal(c.stats().queuedBytes, 27);
    assert.equal((await c.read()).index, i);
  }
  p.emitWave();
  assert.equal(c.stats().queuedBytes, 21);
  p.emitRaw(vtm20fParameters().slice(0, 5));
  const close = c.close();
  assert.strictEqual(close, c.close());
  const r = await close;
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.partialBytes, 5);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(p.state.writes, 0);
  for (const limits of [{ maxBufferedBytes: 26 }, { maxBufferedFrames: 1 }]) {
    const q = vtm20fPeer(),
      d = v.createViatomVtm20f({ ...q.options, ...limits });
    await d.ready;
    q.emitParameters();
    if (limits.maxBufferedFrames) q.emitWave();
    await tick();
    await assert.rejects(d.read(), (e) => e.code === "capacity");
    assert.equal(d.stats().queuedFrames, 0);
    await d.close();
  }
});
test("unsupported source/profile/polling/identity/sampling claims and wrong mappings reject before I/O", () => {
  const p = vtm20fPeer();
  for (const extra of [
    { profile: "vtm20f" },
    { startup: "realtime" },
    { expectedSerial: "x" },
    { expectedInfoPayload: new Uint8Array(4) },
    { model: 15 },
    { sampleRateHz: 50 },
    { pollIntervalMs: 100 },
    { maxFrameBytes: 256 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
  ])
    assert.throws(() => v.createViatomVtm20f({ ...p.options, ...extra }));
  for (const mapping of [{}, { ppg: false }, { ecg: true }])
    assert.throws(() => v.viatomVtm20fDevice(mapping, p.options));
  assert.equal(p.state.writes, 0);
});
test("wrong selected host link/foreign service/foreign framing fail closed without transport or decoder fallback", async () => {
  const p = vtm20fPeer();
  p.link.id = "other";
  const c = v.createViatomVtm20f(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
  const q = vtm20fPeer(),
    g = gattFixture("oxy2", m.viatomMd1000Gatt, { peer: q }),
    d = v.createViatomVtm20f(g.options);
  await assert.rejects(d.ready);
  assert.deepEqual(g.requested, [v.viatomVtm20fGatt.service]);
  await d.close();
  const z = vtm20fPeer(),
    e = v.createViatomVtm20f(z.options);
  await e.ready;
  z.emitWave();
  z.emitRaw(Uint8Array.of(255, 252));
  await tick();
  await assert.rejects(e.read(), (x) => x.code === "format");
  assert.equal(e.stats().queuedBytes, 0);
  await e.close();
});
test("native pulse/PPG sequence wraps and unknown extensions do not invent loss recovery,time interpolation or extra samples", async () => {
  const p = vtm20fPeer(),
    c = v.createViatomVtm20f(p.options);
  await c.ready;
  p.emitParameters(500, 100, 25500, 255);
  p.emitWave(99, 1, 2, 255);
  p.emitWave(100, 0, 3, 0);
  p.emitRaw(vtm20fFrame(86, Uint8Array.of(254, 128, 255, 2, 1, 2, 3, 4, 5)));
  const rows = await c.readBatch();
  assert.deepEqual(
    rows.filter((r) => r.data.kind === "wave").map((r) => r.waveStartIndex),
    [0, 1, 2],
  );
  assert.equal(rows[0].data.sequenceRaw, 255);
  assert.equal(rows[2].data.sequenceRaw, 0);
  assert.equal(rows[3].data.extensions.length, 5);
  assert.equal(c.stats().retainedWavePoints, 3);
  assert.equal(c.metadata().continuity, "not-established");
  assert.equal(rows[3].data.deviceTime, undefined);
  await c.close();
});
test("deadlines,abort and shared AD5/VTM20F ownership quarantine fence cleanup with zero source commands", async () => {
  const p = vtm20fPeer();
  p.link.ready = new Promise(() => {});
  const c = v.createViatomVtm20f({ ...p.options, timeoutMs: 20 });
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  await c.close();
  const q = vtm20fPeer(),
    abort = new AbortController(),
    d = v.createViatomVtm20f({ ...q.options, signal: abort.signal });
  await d.ready;
  q.emitWave();
  abort.abort();
  await tick();
  await assert.rejects(d.readBatch());
  assert.equal(d.stats().queuedBytes, 0);
  await d.close();
  const z = vtm20fPeer(),
    first = v.createViatomVtm20f(z.options);
  await first.ready;
  const second = a.createViatomAd5({ ...z.options, profile: "vtm-ad5-sdk139" });
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = all.createViatomVtm20f(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
  assert.equal(z.state.writes, 0);
});
