import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  decodeViatomCheckmeMonitor,
  createViatomCheckmeMonitorDecoder,
  createViatomCheckmeMonitor,
  viatomCheckmeMonitorDevice,
  viatomCheckmeMonitorGatt,
  createViatom,
} from "../dist/local/viatom.js";
import {
  monitorFrame,
  monitorOptions,
  monitorNative,
  monitorGatt,
} from "./fixtures/viatom-checkme-monitor.mjs";
const code = (c) => (e) => e.code === c;
test("Checkme Monitor raw signed ECG,unsigned pulse waves and distinct HR/PR remain exact", () => {
  const r = decodeViatomCheckmeMonitor(monitorFrame(), monitorOptions);
  assert.deepEqual(r.ecg.values, Int16Array.of(-32768, -1, 0, 1, 32767));
  assert.deepEqual(r.ppg.values, Uint16Array.of(0, 1, 32767, 32768, 65535));
  assert.equal(r.ecg.millivolts, null);
  assert.equal(r.ecg.sampleRateHz, 25);
  assert.equal(r.ecg.clockBasis, "sample-index-within-frame");
  assert.equal(r.integrity, "not-established");
  assert.equal(r.parameters.heartRate, 65535);
  assert.equal(r.parameters.pulseRate, 65534);
  assert.equal(r.headerByte3, 197);
});
test("Checkme Monitor native analysis/status/marker/reserved words are not reinterpreted", () => {
  const p = decodeViatomCheckmeMonitor(
    monitorFrame(),
    monitorOptions,
  ).parameters;
  assert.equal(p.stRaw, 65532);
  assert.equal(p.qrsRaw, 65533);
  assert.equal(p.pvcsRaw, 65531);
  assert.equal(p.rWaveMarkCode, 255);
  assert.equal(p.rWaveMark, false);
  assert.equal(p.pulseMarkCode, 255);
  assert.equal(p.oxygenNote, 253);
  assert.equal(p.ecgNote, 254);
  assert.equal(p.batteryPercent, 254);
  assert.equal(p.perfusionIndexPercent, 25.5);
  assert.deepEqual(p.reserved, Uint8Array.of(173, 181));
  assert.equal(
    decodeViatomCheckmeMonitor(monitorFrame({ marker: 1 }), monitorOptions)
      .parameters.rWaveMark,
    true,
  );
});
test("Checkme Monitor SDK/README scale discrepancy requires explicit choices alongside raw counts", () => {
  const a = decodeViatomCheckmeMonitor(monitorFrame(), {
      ...monitorOptions,
      calibration: "documented-0.0097683451362458",
    }).ecg,
    b = decodeViatomCheckmeMonitor(monitorFrame(), {
      ...monitorOptions,
      calibration: "sdk-4033/393204*1.05",
    }).ecg;
  assert.equal(a.millivolts[0], -32768 * 0.0097683451362458);
  assert.equal(b.millivolts[0], ((-32768 * 4033) / 393204) * 1.05);
  assert.notEqual(a.millivolts[0], b.millivolts[0]);
  assert.deepEqual(a.values, b.values);
});
test("Checkme Monitor strict frame/header/policy and exact length reject guesses", () => {
  for (const patch of [
    { profile: "auto" },
    { headerByte3: 300 },
    { headerByte3: undefined },
    { calibration: "auto" },
  ])
    assert.throws(
      () =>
        decodeViatomCheckmeMonitor(monitorFrame(), {
          ...monitorOptions,
          ...patch,
        }),
      code("input"),
    );
  for (const p of [0, 1, 2]) {
    const b = monitorFrame();
    b[p] ^= 1;
    assert.throws(
      () => decodeViatomCheckmeMonitor(b, monitorOptions),
      code("format"),
    );
  }
  for (const b of [
    monitorFrame().slice(1),
    Uint8Array.from([...monitorFrame(), 0]),
  ])
    assert.throws(() => decodeViatomCheckmeMonitor(b, monitorOptions));
  assert.throws(
    () =>
      decodeViatomCheckmeMonitor(monitorFrame(), {
        ...monitorOptions,
        headerByte3: 1,
      }),
    code("format"),
  );
});
test("Checkme Monitor frame snapshots preserve independent original bytes without source views", () => {
  const b = monitorFrame(),
    r = decodeViatomCheckmeMonitor(b, monitorOptions);
  b.fill(0);
  r.ecg.raw.fill(0);
  r.ppg.raw.fill(0);
  r.parameters.reserved.fill(0);
  assert.equal(r.raw[0], 165);
  assert.equal(r.raw[24], 173);
  assert.equal(r.ecg.values[0], -32768);
});
test("Checkme Monitor bounded decoder handles single-byte fragments and coalesced header variations", () => {
  const bytes = Uint8Array.from([
    ...monitorFrame({ header: 0 }),
    ...monitorFrame({ header: 255 }),
  ]);
  for (const width of [1, 7, 43, 86]) {
    const d = createViatomCheckmeMonitorDecoder(monitorOptions),
      out = [];
    for (let p = 0; p < bytes.length; p += width)
      out.push(...d.push(bytes.slice(p, p + width)));
    assert.equal(out.length, 2);
    assert.equal(out[1][3], 255);
    assert.equal(d.finish().frames, 2);
    assert.equal(d.stats().pendingBytes, 0);
  }
});
test("Checkme Monitor decoder corruption,truncation and capacities fail closed without resynchronizing", () => {
  const d = createViatomCheckmeMonitorDecoder(monitorOptions);
  assert.throws(() => d.push(Uint8Array.of(0)), code("format"));
  assert.throws(() => d.push(monitorFrame()), code("closed"));
  const partial = createViatomCheckmeMonitorDecoder(monitorOptions);
  partial.push(monitorFrame().slice(0, 42));
  assert.throws(() => partial.finish(), code("format"));
  assert.throws(
    () =>
      createViatomCheckmeMonitorDecoder({
        ...monitorOptions,
        maxFramesPerPush: 1,
      }).push(Uint8Array.from([...monitorFrame(), ...monitorFrame()])),
    code("capacity"),
  );
  assert.throws(
    () =>
      createViatomCheckmeMonitorDecoder({
        ...monitorOptions,
        maxChunkBytes: 42,
      }).push(monitorFrame()),
    code("capacity"),
  );
});
test("Checkme Monitor payload mutation is not falsely reported as checksum-verified", () => {
  const b = monitorFrame();
  b[4] ^= 1;
  const r = decodeViatomCheckmeMonitor(b, monitorOptions);
  assert.equal(r.ecg.values[0], -32767);
  assert.equal(r.integrity, "not-established");
});
test("Checkme Monitor native passive setup writes nothing and uses nonblocking demand decode", async () => {
  const f = monitorNative(),
    c = createViatomCheckmeMonitor(f.options);
  await c.ready;
  assert.equal(f.writes.length, 0);
  assert.equal(await c.read(), null);
  f.emit();
  assert.equal(c.stats().bufferedFrames, 1);
  const r = await c.read();
  assert.equal(r.data.ecg.values[0], -32768);
  assert.equal(r.index, 0);
  assert.equal(r.source.targetUserId, "fixture-owner");
  assert.equal(c.metadata().identity, "selected-device-only");
  assert.equal(c.metadata().readyScope, "subscribed");
  await c.close();
});
test("Checkme Monitor explicit byte01 startup/manual request gives transport-only receipts", async () => {
  const f = monitorNative({ requestFrames: 1 }),
    c = createViatomCheckmeMonitor({ ...f.options, startup: "request-byte01" });
  await c.ready;
  assert.deepEqual(f.writes, [Uint8Array.of(1)]);
  assert.equal(c.metadata().readyScope, "request-byte01-written");
  assert.equal((await c.read()).data.parameters.heartRate, 65535);
  const r = await c.requestStream();
  assert.equal(r.acknowledgement, "transport-write-only");
  assert.equal(c.stats().requestWrites, 2);
  await c.close();
});
test("Checkme Monitor queue overflow closes without silently replacing unread frames", async () => {
  const f = monitorNative(),
    c = createViatomCheckmeMonitor({ ...f.options, maxBufferedFrames: 1 });
  await c.ready;
  f.emit();
  f.emit();
  assert.equal(c.closed, true);
  await assert.rejects(c.read(), code("capacity"));
  assert.equal(c.metadata().failureCode, "capacity");
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
});
test("Checkme Monitor native malformed/fixed-header mismatch closes owned communication", async () => {
  for (const fixed of [false, true]) {
    const f = monitorNative(),
      c = createViatomCheckmeMonitor({
        ...f.options,
        headerByte3: fixed ? 1 : "preserve",
      });
    await c.ready;
    const b = monitorFrame();
    if (!fixed) b[2] = 44;
    f.emit(b);
    await assert.rejects(c.read(), code("format"));
    assert.equal((await c.close()).linkClosed, true);
  }
});
test("Checkme Monitor source/options snapshot and invalid startup policy do not infer identity", async () => {
  const f = monitorNative(),
    options = { ...f.options, headerByte3: 197 },
    c = createViatomCheckmeMonitor(options);
  options.headerByte3 = 0;
  await c.ready;
  f.emit();
  assert.equal((await c.read()).data.headerByte3, 197);
  await c.close();
  assert.throws(
    () => createViatomCheckmeMonitor({ ...f.options, startup: "auto" }),
    code("input"),
  );
});
test("Checkme Monitor shared link ownership prevents stealing a classic Viatom session", async () => {
  const f = monitorNative(),
    c = createViatomCheckmeMonitor(f.options);
  await c.ready;
  const other = createViatom({ ...f.options, family: "oxy" });
  await assert.rejects(other.ready, code("ownership"));
  await other.close();
  assert.equal(f.link.closed, false);
  await c.close();
});
test("Checkme Monitor manual request transport failure closes and serializes writes", async () => {
  const f = monitorNative(),
    c = createViatomCheckmeMonitor(f.options);
  await c.ready;
  let release, entered;
  const wait = new Promise((r) => (release = r)),
    start = new Promise((r) => (entered = r));
  f.link.write = async () => {
    entered();
    await wait;
  };
  const p = c.requestStream();
  await start;
  await assert.rejects(c.requestStream(), code("busy"));
  release();
  await p;
  f.link.write = async () => {
    throw Error("fixture");
  };
  await assert.rejects(c.requestStream(), code("transport"));
  assert.equal((await c.close()).linkClosed, true);
});
test("Checkme Monitor source cancellation and native stage deadline close without a stop claim", async () => {
  const f = monitorNative(),
    signal = new AbortController(),
    c = createViatomCheckmeMonitor({ ...f.options, signal: signal.signal });
  await c.ready;
  signal.abort();
  await assert.rejects(c.read(), code("aborted"));
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
  const g = monitorNative(),
    bad = createViatomCheckmeMonitor({
      ...g.options,
      openLink: () => new Promise(() => {}),
      timeoutMs: 5,
      closeTimeoutMs: 5,
    });
  await assert.rejects(bad.ready, code("deadline"));
  assert.equal((await bad.close()).forced, true);
});
test("Checkme Monitor late provider closes without subscription and reentrant close is stable", async () => {
  const f = monitorNative();
  let release;
  const wait = new Promise((r) => (release = r)),
    c = createViatomCheckmeMonitor({
      ...f.options,
      openLink: () => wait,
      timeoutMs: 5,
      closeTimeoutMs: 30,
    });
  await assert.rejects(c.ready, code("deadline"));
  release(f.link);
  await c.close();
  assert.equal(f.link.closed, true);
  assert.equal(f.writes.length, 0);
  const g = monitorNative(),
    other = createViatomCheckmeMonitor(g.options);
  await other.ready;
  const close = g.link.close;
  let nested;
  g.link.close = async () => {
    nested = other.close();
    return close();
  };
  const p = other.close();
  await p;
  assert.equal(p, nested);
});
test("Checkme Monitor uncertain native work forces bounded close and drops queued/partial frames", async () => {
  const f = monitorNative(),
    c = createViatomCheckmeMonitor({ ...f.options, closeTimeoutMs: 5 });
  await c.ready;
  f.emit();
  f.emit(monitorFrame().slice(0, 4));
  let release, entered;
  const wait = new Promise((r) => (release = r)),
    start = new Promise((r) => (entered = r));
  f.link.write = async () => {
    entered();
    await wait;
  };
  const p = c.requestStream();
  void p.catch(() => {});
  await start;
  assert.equal((await c.close()).forced, true);
  release();
  await assert.rejects(p);
  assert.equal(c.stats().discardedFrames, 1);
  assert.equal(c.stats().discardedPartialBytes, 4);
});
test("Checkme Monitor selected GATT uses canonical UUIDs and closes owned facade", async () => {
  const f = monitorGatt(viatomCheckmeMonitorGatt, { initialFrames: 1 }),
    c = createViatomCheckmeMonitor(f.options);
  await c.ready;
  assert.ok((await c.read()).data.ppg.values instanceof Uint16Array);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(f.device.gatt.connected, false);
  assert.ok(f.requested.includes(viatomCheckmeMonitorGatt.response));
});
test("Checkme Monitor common getters preserve exact types,native statuses and host-owned source", async () => {
  const f = monitorNative({ initialFrames: 5 }),
    d = createHealthApi({
      d: viatomCheckmeMonitorDevice(
        {
          ecg: true,
          ppg: true,
          heartRate: true,
          oxygenSaturation: true,
          events: true,
          profile: true,
        },
        f.options,
      ),
    }).device("d");
  await d.start({ source: { targetUserId: "other" } });
  assert.equal(
    (await d.getProfile()).data.profile.frameIntegrity,
    "not-established",
  );
  assert.ok((await d.getEcg()).data.ecg.values instanceof Int16Array);
  assert.ok((await d.getPpg()).data.ppg.values instanceof Uint16Array);
  const h = await d.getHeartRate();
  assert.equal(h.data.heartRate.values[0], 65535);
  assert.equal(h.data.heartRate.validity, "not-specified");
  assert.equal(h.raw.source.targetUserId, "fixture-owner");
  assert.equal(
    (await d.getOxygenSaturation()).data.oxygenSaturation.values[0],
    255,
  );
  const e = (await d.getEvents()).data.events;
  assert.equal(e.data.events.length, 2);
  assert.equal(e.data.events[1].code.value, 253);
  assert.equal(e.raw[0].data.parameters.pulseRate, 65534);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("Checkme Monitor common mapping refuses invented temperature and retains calibrated native tools", async () => {
  const f = monitorNative({ initialFrames: 1 });
  assert.throws(() =>
    viatomCheckmeMonitorDevice({ temperature: true }, f.options),
  );
  const d = createHealthApi({
    d: viatomCheckmeMonitorDevice(
      { ecg: true },
      { ...f.options, calibration: "sdk-4033/393204*1.05" },
    ),
  }).device("d");
  await d.start({});
  assert.ok((await d.getEcg()).data.ecg.millivolts instanceof Float64Array);
  assert.equal(typeof d.api.connection().requestStream, "function");
  await d.disconnect();
});
