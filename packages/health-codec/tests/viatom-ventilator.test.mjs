import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/ventilator.js";
import * as all from "../dist/local/viatom.js";
import * as a from "../dist/local/viatom/ad5.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  ventilatorFrame,
  ventilatorParameters,
  ventilatorEvent,
  ventilatorRealtime,
  ventilatorPeer,
} from "./fixtures/viatom-ventilator.mjs";
const frame = (raw) => v.createViatomVentilatorDecoder().push(raw)[0],
  parse = (raw) => v.decodeViatomVentilatorData(frame(raw)),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("five exact SDK model selections,canonical factories/errors and reviewed source GATT", () => {
  assert.deepEqual(v.viatomVentilatorModels, {
    R20: 107,
    R21: 115,
    R10: 116,
    R11: 117,
    LERES: 108,
  });
  assert.ok(Object.isFrozen(v.viatomVentilatorModels));
  assert.strictEqual(v.createViatomVentilator, all.createViatomVentilator);
  assert.strictEqual(
    v.ViatomVentilatorQueryError,
    all.ViatomVentilatorQueryError,
  );
  assert.strictEqual(v.ViatomError, a.ViatomError);
  assert.equal(
    v.viatomVentilatorGatt.service,
    "14839ac4-7d7e-415c-9a42-167340cf2339",
  );
  assert.ok(Object.isFrozen(v.viatomVentilatorGatt));
});
test("finite read-only source queries preserve request counter and exact CRC with no write/body escape", () => {
  for (const q of ["rt-param", "rt-state"]) {
    for (const n of [0, 1, 254, 255]) {
      const raw = v.encodeViatomVentilatorQuery(q, n);
      assert.deepEqual(
        raw,
        ventilatorFrame(q === "rt-param" ? 54 : 53, new Uint8Array(), 0, n),
      );
    }
  }
  for (const q of ["start", "stop", "settings", "alarm", "clock", "auth", 54])
    assert.throws(() => v.encodeViatomVentilatorQuery(q));
});
test("every frame split/coalescence/duplicate preserves full pkgType/counter/body without echo/clock inference", () => {
  const rows = [
      ventilatorFrame(54, ventilatorParameters()),
      ventilatorFrame(53, Uint8Array.of(4, 255, 3, 2)),
      ventilatorFrame(55, ventilatorEvent()),
      ventilatorFrame(57, ventilatorRealtime()),
    ],
    bytes = Uint8Array.from(rows.flatMap((r) => [...r]));
  for (let i = 0; i <= bytes.length; i++) {
    const d = v.createViatomVentilatorDecoder(),
      out = [...d.push(bytes.slice(0, i)), ...d.push(bytes.slice(i))];
    assert.deepEqual(
      out.map((r) => r.raw),
      rows,
    );
    assert.equal(out[0].counterRaw, 77);
    assert.equal(out[0].packageTypeRaw, 1);
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(rows[0]).length, 1);
  }
});
test("all65536 twelve-word scalar combinations retain unsignedLE16,exact scaling and SDK-f32 views", () => {
  for (let n = 0; n < 65536; n++) {
    const words = Array.from({ length: 12 }, (_, i) => n ^ (i * 4097)),
      r = v.decodeViatomVentilatorParameters(ventilatorParameters(words));
    assert.deepEqual(r.words, Uint16Array.from(words));
    assert.equal(r.values.pressure, words[0] / 10);
    assert.equal(r.sdkValues.pressure, Math.fround(words[0] / 10));
    assert.equal(r.values.ie, words[8] / 10000);
    assert.equal(r.sdkValues.ie, Math.fround(words[8] / 10000));
    assert.equal(r.values.hr, words[11]);
    assert.equal(r.values.pr, words[10]);
    assert.equal(r.values.vt, words[3]);
    assert.equal(r.pressureUnit, "device-setting-required");
  }
});
test("state/event full raw bytes preserve exactly-one booleans and original LE32 seconds without timezone subtraction", () => {
  for (let n = 0; n < 256; n++) {
    const s = parse(ventilatorFrame(53, Uint8Array.of(n, n, 255, 254, 165)));
    assert.equal(s.ventilationModeRaw, n);
    assert.equal(s.ventilated, n === 1);
    assert.equal(s.ventilatedRaw, n);
    assert.equal(s.deviceModeRaw, 255);
    assert.deepEqual(s.extensions, Uint8Array.of(165));
  }
  const e = parse(ventilatorFrame(55, ventilatorEvent()));
  assert.equal(e.deviceTimestampRaw, 4294967295);
  assert.equal(e.clockBasis, "device-seconds-unspecified-epoch-zone");
  assert.equal(e.alarm, false);
  assert.equal(e.alarmRaw, 255);
  assert.equal(e.alarmLevelRaw, 4);
  assert.equal(e.eventIdRaw, 4660);
  assert.deepEqual(e.extensions, Uint8Array.of(165));
});
test("combined source waves retain signed pressure/flow,unsigned volume,SDK pressure and16 ignored parameter bytes without invented Hz", () => {
  const d = parse(ventilatorFrame(57, ventilatorRealtime()));
  assert.equal(d.kind, "realtime");
  assert.deepEqual(d.pressureRaw, Int16Array.of(-32768, 32767));
  assert.deepEqual(d.pressureSdk, Float32Array.of(-3276.8, 3276.7));
  assert.deepEqual(d.flowRaw, Int16Array.of(-123, 123));
  assert.deepEqual(d.volumeRaw, Uint16Array.of(65535, 0));
  assert.deepEqual(d.parameters.extensions, new Uint8Array(16).fill(165));
  assert.deepEqual(d.extensions, Uint8Array.of(165));
  assert.equal(d.sampleRateHz, null);
  assert.equal(d.continuity, "not-established");
  const raw = ventilatorRealtime();
  new DataView(raw.buffer).setUint16(40, 65535, true);
  assert.throws(() =>
    v.decodeViatomVentilatorData(frame(ventilatorFrame(57, raw))),
  );
});
test("count/body bounds apply before array allocation;short/error/unsupported packets remain typed/raw", () => {
  const raw = ventilatorRealtime().slice(0, -3);
  assert.equal(parse(ventilatorFrame(57, raw)).reason, "incomplete-wave-body");
  for (const [c, min] of [
    [53, 4],
    [54, 24],
    [55, 8],
    [57, 44],
  ])
    for (let n = 0; n < min; n++)
      assert.equal(
        parse(ventilatorFrame(c, new Uint8Array(n))).reason,
        "short-known-prefix",
      );
  for (let n = 0; n < 256; n++) {
    if (n === 1) continue;
    const e = parse(ventilatorFrame(54, Uint8Array.of(165), n));
    assert.equal(e.kind, "response-error");
    assert.equal(e.packageTypeRaw, n);
    assert.deepEqual(e.raw, Uint8Array.of(165));
  }
  assert.equal(
    parse(ventilatorFrame(99, Uint8Array.of(42))).reason,
    "unsupported-command",
  );
});
test("shared CRC/inverse/length/chunk/per-push caps and finish/reset fail closed;standalone decoded frame rechecks wire", () => {
  const raw = ventilatorFrame(54, ventilatorParameters());
  for (const i of [0, 2, 31]) {
    const b = raw.slice();
    b[i] ^= 1;
    assert.throws(() => frame(b));
  }
  assert.throws(() => v.createViatomVentilatorDecoder(23).push(raw));
  assert.throws(() =>
    v.createViatomVentilatorDecoder().push(new Uint8Array(65537)),
  );
  assert.throws(() =>
    v
      .createViatomVentilatorDecoder()
      .push(
        Uint8Array.from(
          Array.from({ length: 65 }, () => [...ventilatorFrame(99)]).flat(),
        ),
      ),
  );
  const d = v.createViatomVentilatorDecoder();
  d.push(raw.slice(0, 10));
  assert.throws(() => d.finish());
  assert.throws(() => d.push(raw));
  d.reset();
  d.push(raw);
  d.finish();
  assert.throws(() => d.push(raw));
  assert.throws(() =>
    v.decodeViatomVentilatorData({ ...frame(raw), command: 53 }),
  );
});
test("all five selected model literals share passive owned GATT and separate explicit telemetry queries", async () => {
  for (const [model, id] of Object.entries(v.viatomVentilatorModels)) {
    const p = ventilatorPeer(),
      g = gattFixture("oxy2", v.viatomVentilatorGatt, { peer: p }),
      c = v.createViatomVentilator({ ...g.options, model });
    await c.ready;
    assert.equal(p.state.calls.length, 0);
    assert.equal(c.metadata().sdkModelId, id);
    assert.equal(c.metadata().model, model);
    assert.equal((await c.getRtParam()).data.values.hr, 76);
    const s = await c.getRtState();
    assert.equal(s.data.ventilatedRaw, 255);
    assert.equal(s.data.ventilated, false);
    assert.deepEqual(
      p.state.calls.map((b) => b[1]),
      [54, 53],
    );
    assert.equal(await c.read(), null);
    await c.close();
    assert.equal(g.device.gatt.connected, false);
  }
});
test("common respiration/HR/oxygen each query and preserve correlated PR/HR/raw fields;events drains passive complete source", async () => {
  const p = ventilatorPeer(),
    d = createHealthApi({
      vent: v.viatomVentilatorDevice(
        {
          respiration: true,
          heartRate: true,
          oxygenSaturation: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("vent");
  await d.start({});
  assert.equal((await d.getRespiration()).data.respiration.values.ie, 0.2);
  const h = (await d.getHeartRate()).data.heartRate;
  assert.deepEqual(h.values, Uint16Array.of(76));
  assert.equal(h.sourceField, "hr");
  assert.equal(h.parameters.values.pr, 75);
  assert.deepEqual(
    (await d.getOxygenSaturation()).data.oxygenSaturation.values,
    Uint16Array.of(98),
  );
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 107);
  p.emitRaw(ventilatorFrame(57, ventilatorRealtime()));
  assert.equal((await d.getEvents()).raw.data.kind, "realtime");
  p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
  assert.equal(
    (await d.getEvents()).data.events.data.events[0].code.value,
    4660,
  );
  assert.equal("specific" in d, false);
  for (let i = 0; i < 65; i++) p.emitRaw(ventilatorFrame(99, Uint8Array.of(i)));
  const batch = await d.api.connection().readBatch();
  assert.equal(batch.length, 64);
  assert.deepEqual(
    batch.map((r) => r.data.raw[0]),
    Array.from({ length: 64 }, (_, i) => i),
  );
  assert.equal((await d.api.connection().readBatch())[0].data.raw[0], 64);
  await d.disconnect();
  assert.deepEqual(
    p.state.calls.map((b) => b[1]),
    [54, 54, 54],
  );
});
test("exact104-byte parameter ring charge,wrap,batches and partial close erase all arrays without stop", async () => {
  const p = ventilatorPeer(),
    c = v.createViatomVentilator({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 104,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emitRaw(ventilatorFrame(54, ventilatorParameters()));
    assert.equal(c.stats().queuedBytes, 104);
    assert.equal((await c.read()).index, i);
  }
  for (const n of [0, 257, NaN, 1.5]) await assert.rejects(c.readBatch(n));
  assert.equal(c.closed, false);
  p.emitRaw(ventilatorFrame(54, ventilatorParameters()));
  p.emitRaw(ventilatorFrame(99).slice(0, 3));
  const close = c.close();
  assert.strictEqual(close, c.close());
  const r = await close;
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.partialBytes, 3);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(c.stats().pendingBytes, 0);
});
test("queue/sample limits and protected key/auth replies fault before retention;no crypto fallback or key-bearing event", async () => {
  for (const o of [
    { maxBufferedBytes: 103 },
    { maxBufferedFrames: 1 },
    { maxSamples: 1 },
    { protected: true },
  ]) {
    const p = ventilatorPeer(),
      { protected: protectedTest, ...nativeOptions } = o,
      c = v.createViatomVentilator({ ...p.options, ...nativeOptions });
    await c.ready;
    if (o.maxSamples) p.emitRaw(ventilatorFrame(57, ventilatorRealtime()));
    else if (protectedTest)
      p.emitRaw(ventilatorFrame(255, Uint8Array.of(1, 2, 3, 4)));
    else {
      p.emitRaw(ventilatorFrame(54, ventilatorParameters()));
      if (o.maxBufferedFrames)
        p.emitRaw(ventilatorFrame(54, ventilatorParameters()));
    }
    await tick();
    await assert.rejects(
      c.read(),
      (e) => e.code === (protectedTest ? "access-required" : "capacity"),
    );
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
    assert.equal(p.state.calls.length, 0);
  }
});
test("explicit query failure retains full response type/raw on native error while short reply fails closed", async () => {
  for (const cfg of [{ errorType: 9 }, { short: true }]) {
    const p = ventilatorPeer(cfg),
      c = v.createViatomVentilator(p.options);
    await c.ready;
    await assert.rejects(c.getRtParam(), (e) => {
      assert.ok(e instanceof v.ViatomVentilatorQueryError);
      assert.equal(e.code, cfg.short ? "format" : "device");
      assert.equal(e.response.frame.command, 54);
      assert.equal(
        e.response.data.kind,
        cfg.short ? "opaque" : "response-error",
      );
      return true;
    });
    await c.close();
  }
});
test("query busy/deadline/abort,interleaved events and cross-family owner quarantine share canonical lifetime", async () => {
  const p = ventilatorPeer({ hold: true }),
    c = v.createViatomVentilator(p.options);
  await c.ready;
  const pending = c.getRtParam();
  await tick();
  await assert.rejects(c.getRtState(), (e) => e.code === "busy");
  p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
  p.state.held();
  assert.equal((await pending).data.kind, "parameters");
  assert.equal((await c.read()).data.kind, "event");
  const { model: ignoredModel, ...ad5Options } = p.options;
  const other = a.createViatomAd5({ ...ad5Options, profile: "vtm-ad5-sdk139" });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  p.link.close = async () => ({ forced: true });
  assert.equal((await c.close()).forced, true);
  const again = v.createViatomVentilator(p.options);
  await assert.rejects(again.ready, (e) => e.code === "ownership");
  await again.close();
  const q = ventilatorPeer({ hold: true }),
    d = v.createViatomVentilator({ ...q.options, timeoutMs: 20 });
  await d.ready;
  await assert.rejects(d.getRtParam(), (e) => e.code === "deadline");
  await d.close();
  const z = ventilatorPeer({ hold: true }),
    abort = new AbortController(),
    e = v.createViatomVentilator({ ...z.options, signal: abort.signal });
  await e.ready;
  const wait = e.getRtState();
  await tick();
  abort.abort();
  await assert.rejects(wait);
  await e.close();
});
test("unsupported encryption/model/identity/poll/pressure-unit/actuation assumptions and mapping reject before I/O", () => {
  const p = ventilatorPeer();
  for (const o of [
    { profile: "auto" },
    { model: "R200" },
    { key: new Uint8Array(16) },
    { encryptionKey: new Uint8Array(16) },
    { cipher: {} },
    { startup: "feed" },
    { expectedSerial: "x" },
    { pollIntervalMs: 100 },
    { pressureUnit: "hPa" },
    { settings: {} },
    { maxSamples: 0 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
  ])
    assert.throws(() => v.createViatomVentilator({ ...p.options, ...o }));
  for (const m of [{}, { ppg: true }, { respiration: false }])
    assert.throws(() => v.viatomVentilatorDevice(m, p.options));
  assert.equal(p.state.calls.length, 0);
});
