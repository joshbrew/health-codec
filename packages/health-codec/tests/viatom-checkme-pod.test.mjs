import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  decodeViatomCheckmePodLive,
  openViatomCheckmePodLog,
  createViatomCheckmePod,
  viatomCheckmePodGatt,
  viatomCheckmePodDevice,
  viatomCheckmePodLogDevice,
  createViatomCheckmeLe,
} from "../dist/local/viatom.js";
import {
  podLive,
  podLog,
  podNative,
  podGatt,
  podPins,
  podLogOptions,
} from "./fixtures/viatom-checkme-pod.mjs";
import { source } from "./fixtures/viatom.mjs";
import { nativeCheckme } from "./fixtures/viatom-checkme-le-native.mjs";
const code = (c) => (e) => e.code === c,
  liveOptions = { profile: "checkme-pod-param20-i16-v1" };
test("Checkme Pod full unsigned vitals and native sensor/status bits remain exact", () => {
  const r = decodeViatomCheckmePodLive(podLive(), liveOptions),
    p = r.parameters;
  assert.equal(p.heartRate, 65535);
  assert.equal(p.oxygenSaturation, 65535);
  assert.equal(p.perfusionIndexPercent, 25.5);
  assert.equal(p.temperatureRaw, 65535);
  assert.equal(p.temperatureCelsius, 6553.5);
  assert.equal(p.oxygenProbeState, 3);
  assert.equal(p.temperatureProbeState, 3);
  assert.equal(p.unknownSensorBits, 240);
  assert.equal(p.batteryState, 255);
  assert.equal(p.batteryPercent, 254);
  assert.equal(p.runStatus, 253);
  assert.equal(p.raw.length, 20);
  assert.equal(p.raw[19], 181);
});
test("Checkme Pod wave retains all signed extremes and125Hz packet-local clock without gain/sentinel coercion", () => {
  const w = decodeViatomCheckmePodLive(podLive(), liveOptions).wave;
  assert.deepEqual(w.values, Int16Array.of(-32768, -1, 0, 1, 32767));
  assert.equal(w.sampleRateHz, 125);
  assert.equal(w.clockBasis, "sample-index-within-response");
  assert.equal("millivolts" in w, false);
  assert.equal(w.raw[0], 0);
  assert.equal(w.raw[1], 128);
});
test("Checkme Pod pure codec rejects unknown profile,short/odd/tail and declared count mismatch", () => {
  for (const b of [
    new Uint8Array(21),
    podLive({ extra: 1 }),
    podLive({ declared: 4 }),
    podLive({ declared: 6 }),
  ])
    assert.throws(() => decodeViatomCheckmePodLive(b, liveOptions));
  assert.throws(() =>
    decodeViatomCheckmePodLive(podLive(), { profile: "auto" }),
  );
  const empty = decodeViatomCheckmePodLive(
    podLive({ samples: [] }),
    liveOptions,
  );
  assert.equal(empty.wave.values.length, 0);
});
test("Checkme Pod pure decoding snapshots source bytes and preserves the original packet independently", () => {
  const b = podLive(),
    r = decodeViatomCheckmePodLive(b, liveOptions);
  b.fill(0);
  r.parameters.raw.fill(0);
  r.wave.raw.fill(0);
  assert.equal(r.raw[4], 255);
  assert.equal(r.raw[7], 255);
  assert.equal(r.wave.values[0], -32768);
});
test("Checkme Pod oxi_T rows preserve duplicates,byte rates,u16 temperature,reserved data and invalid dates", () => {
  const b = podLog(),
    r = openViatomCheckmePodLog(b, podLogOptions),
    first = r.readBlock(2),
    last = r.readBlock(1);
  assert.equal(r.metadata().records, 3);
  assert.deepEqual(first.records[0].raw, first.records[1].raw);
  assert.equal(first.records[0].calendar.valid, true);
  assert.equal(first.records[0].temperatureRaw, 0);
  assert.equal(last.records[0].temperatureCelsius, 6553.5);
  assert.equal(last.records[0].heartRate, 255);
  assert.equal(last.records[0].leadType, 254);
  assert.equal(last.records[0].calendar.valid, false);
  assert.equal(last.records[0].raw[16], 184);
  assert.equal("timestamp" in last.records[0], false);
  assert.equal(last.done, true);
  r.close();
});
test("Checkme Pod log strict profile,complete rows,allocation/record/block limits and empty EOF", () => {
  const b = podLog();
  for (const patch of [
    { profile: "auto" },
    { checksum: "require" },
    { checksum: undefined },
    { maxBytes: b.length - 1 },
    { maxRecords: 2 },
  ])
    assert.throws(() =>
      openViatomCheckmePodLog(b, { ...podLogOptions, ...patch }),
    );
  assert.throws(
    () => openViatomCheckmePodLog(b.slice(0, -1), podLogOptions),
    code("format"),
  );
  const r = openViatomCheckmePodLog(b, podLogOptions);
  for (const n of [0, -1, 4097, NaN, 1.5])
    assert.throws(() => r.readBlock(n), code("input"));
  r.close();
  const e = openViatomCheckmePodLog(new Uint8Array(), podLogOptions);
  assert.equal(e.readBlock().done, true);
  assert.equal(e.readBlock().count, 0);
  e.close();
});
test("Checkme Pod log source/header/block snapshots and closed tools retain no shared input view", () => {
  const b = podLog(),
    r = openViatomCheckmePodLog(b, podLogOptions);
  b.fill(0);
  r.bytes().fill(0);
  r.readBlock(1).raw.fill(0);
  assert.equal(r.bytes()[0], 232);
  r.close();
  r.close();
  assert.throws(() => r.bytes(), code("closed"));
  assert.throws(() => r.readBlock(), code("closed"));
});
test("Checkme Pod native INFO pins branch before any live request and startup stays INFO-only", async () => {
  const f = podNative(),
    c = createViatomCheckmePod(f.options);
  await c.ready;
  assert.deepEqual(
    f.nativeState.commands.map((x) => x.command),
    [20],
  );
  assert.equal(c.metadata().profile, "checkme-pod-classic-v1");
  assert.equal(c.metadata().info.BranchCode, podPins.BranchCode);
  const r = await c.read();
  assert.equal(r.raw.status, 0);
  assert.equal(r.data.wave.values[0], -32768);
  assert.equal(r.source.deviceId, "selected");
  assert.equal(f.nativeState.commands.at(-1).command, 32);
  await c.close();
});
for (const key of Object.keys(podPins))
  test(`Checkme Pod exact ${key} pin rejects a different device/format before query`, async () => {
    const f = podNative({ info: { [key]: "other" } }),
      c = createViatomCheckmePod(f.options);
    await assert.rejects(c.ready, code("ownership"));
    await c.close();
    assert.equal(
      f.nativeState.commands.some((c) => c.command === 32),
      false,
    );
  });
test("Checkme Pod invalid live layout fails closed without coercing count mismatch", async () => {
  const f = podNative({ live: podLive({ declared: 1 }) }),
    c = createViatomCheckmePod(f.options);
  await c.ready;
  await assert.rejects(c.read(), code("format"));
  assert.equal(c.closed, true);
  assert.equal(f.link.closed, true);
});
test("Checkme Pod known list uses canonical counter/END session and fixed parser", async () => {
  const f = podNative(),
    c = createViatomCheckmePod(f.options);
  await c.ready;
  const r = await c.readLog();
  assert.equal(r.name, "oxi_T.dat");
  assert.equal(r.metadata.records, 3);
  assert.equal(r.integrity, "unverified");
  assert.equal(r.end.status, 0);
  assert.equal(f.nativeState.ends, 1);
  assert.deepEqual(
    f.nativeState.commands.filter((x) => x.command === 4).map((x) => x.counter),
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal((await c.close()).fileReadClosed, true);
});
test("Checkme Pod common live getters expose exact types/zero-only validity and native methods", async () => {
  const f = podNative(),
    d = createHealthApi({
      d: viatomCheckmePodDevice(
        {
          heartRate: true,
          oxygenSaturation: true,
          temperature: true,
          ppg: true,
          events: true,
          profile: true,
        },
        f.options,
      ),
    }).device("d");
  await d.start({ source: { targetUserId: "other" } });
  const p = (await d.getProfile()).data.profile;
  assert.equal(p.info.BranchCode, podPins.BranchCode);
  assert.equal(f.nativeState.commands.length, 1);
  const h = await d.getHeartRate();
  assert.ok(h.data.heartRate.values instanceof Uint16Array);
  assert.equal(h.data.heartRate.values[0], 65535);
  assert.equal(h.data.heartRate.invalid[0], 0);
  assert.equal(h.raw.source.targetUserId, "fixture-owner");
  const s = await d.getOxygenSaturation();
  assert.ok(s.data.oxygenSaturation.values instanceof Uint16Array);
  assert.equal(s.data.oxygenSaturation.values[0], 65535);
  const t = (await d.getTemperature()).data.temperature;
  assert.ok(t.values instanceof Float64Array);
  assert.equal(t.rawValues[0], 65535);
  assert.equal(t.probeState, 3);
  assert.equal(t.validity, "not-specified");
  assert.ok((await d.getPpg()).data.ppg.values instanceof Int16Array);
  assert.equal(
    (await d.getEvents()).data.events.data.events[0].code.value,
    253,
  );
  assert.equal(typeof d.api.connection().readLog, "function");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("Checkme Pod live zero flags preserve native states and require demand without autonomous polls", async () => {
  const f = podNative({
      live: podLive({ heartRate: 0, saturation: 0, flags: 0 }),
    }),
    d = createHealthApi({
      d: viatomCheckmePodDevice(
        { heartRate: true, oxygenSaturation: true },
        f.options,
      ),
    }).device("d");
  await d.start({});
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.nativeState.commands.length, 1);
  assert.equal((await d.getHeartRate()).data.heartRate.invalid[0], 1);
  assert.equal(
    (await d.getOxygenSaturation()).data.oxygenSaturation.invalid[0],
    1,
  );
  await d.disconnect();
});
test("Checkme Pod live poll shares command ownership and cannot steal LE link", async () => {
  const f = podNative(),
    c = createViatomCheckmePod(f.options);
  await c.ready;
  const le = createViatomCheckmeLe({
    ...f.options,
    profile: "checkme-le-classic-v1",
  });
  await assert.rejects(le.ready, code("ownership"));
  await le.close();
  assert.equal(f.link.closed, false);
  const a = c.read();
  await assert.rejects(c.read(), code("busy"));
  await a;
  await c.close();
});
test("Checkme Pod selected Capacitor-compatible GATT facade reuses UUIDs and owned cleanup", async () => {
  const f = podGatt(viatomCheckmePodGatt),
    c = createViatomCheckmePod(f.options);
  await c.ready;
  assert.equal((await c.read()).data.parameters.heartRate, 65535);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(f.device.gatt.connected, false);
  assert.ok(f.requested.includes(viatomCheckmePodGatt.response));
});
test("Checkme Pod compact native finite list completes END/close before getters and snapshots pins", async () => {
  const f = podNative(),
    { source: nativeSource, ...native } = f.options,
    d = createHealthApi({
      d: viatomCheckmePodLogDevice(
        { heartRate: true, temperature: true, events: true, profile: true },
        { ...podLogOptions, source: nativeSource, native, batchRecords: 2 },
      ),
    }).device("d");
  native.expectedInfo.BranchCode = "other";
  await d.start({ native: { expectedInfo: { SN: "other" } } });
  assert.equal(f.link.closed, true);
  const receipt = d.api.connection().acquisition();
  assert.equal(receipt.close.fileReadClosed, true);
  assert.equal(receipt.metadata.profile, "checkme-pod-classic-v1");
  assert.equal(receipt.metadata.info.BranchCode, podPins.BranchCode);
  assert.equal("bytes" in receipt.download, false);
  const r = await d.getHeartRate();
  assert.deepEqual(r.data.heartRate.values, Uint8Array.of(0, 0));
  assert.deepEqual(r.data.heartRate.invalid, Uint8Array.of(1, 1));
  assert.equal(r.raw.source.deviceId, "selected");
  assert.equal((await d.getTemperature()).data.temperature.values[0], 6553.5);
  await d.disconnect();
});
test("Checkme Pod offline finite getters/events retain source clocks and all duplicate rows", async () => {
  const d = createHealthApi({
    d: viatomCheckmePodLogDevice(
      { events: true, profile: true },
      { ...podLogOptions, source, open: () => podLog(), batchRecords: 2 },
    ),
  }).device("d");
  await d.start({});
  assert.equal(d.api.connection().acquisition(), null);
  const batches = [];
  for await (const r of d.stream("events")) batches.push(r.data.events);
  assert.equal(batches.length, 2);
  assert.equal(batches[0].data.events[0].clock.unit, "record-index");
  assert.equal(batches[0].data.events[1].clock.value, 1);
  assert.equal(batches[1].done, true);
  await d.disconnect();
});
test("Checkme Pod finite/live mappings reject fabricated sensors and mutually exclusive sources", () => {
  const f = podNative();
  assert.throws(() => viatomCheckmePodDevice({ ecg: true }, f.options));
  assert.throws(() =>
    viatomCheckmePodLogDevice(
      { ppg: true },
      { ...podLogOptions, source, open: () => podLog() },
    ),
  );
  const { source: nativeSource, ...native } = f.options;
  assert.throws(() =>
    viatomCheckmePodLogDevice(
      { heartRate: true },
      { ...podLogOptions, source: nativeSource, native, open: () => podLog() },
    ),
  );
  assert.throws(() =>
    createViatomCheckmePod({
      ...f.options,
      expectedInfo: { ...podPins, BranchCode: undefined },
    }),
  );
});
test("Classic Checkme list downloads propagate caller byte and record caps into strict readers", async () => {
  for (const pod of [false, true]) {
    const f = pod ? podNative() : nativeCheckme(),
      c = pod
        ? createViatomCheckmePod(f.options)
        : createViatomCheckmeLe(f.options);
    await c.ready;
    await assert.rejects(
      pod ? c.readLog({ maxRecords: 2 }) : c.readLog("ecg", { maxRecords: 2 }),
      code("capacity"),
    );
    assert.equal((await c.close()).fileReadClosed, true);
    const stride = pod ? 17 : 10,
      name = pod ? "oxi_T.dat" : "ecg.dat",
      bytes = new Uint8Array(Math.ceil(4194305 / stride) * stride),
      options = {
        files: { [name]: bytes },
        chunkBytes: 65528,
        fragment: 65536,
      };
    const large = pod ? podNative(options) : nativeCheckme(options),
      client = pod
        ? createViatomCheckmePod({ ...large.options, maxPayloadBytes: 65535 })
        : createViatomCheckmeLe({ ...large.options, maxPayloadBytes: 65535 });
    await client.ready;
    const result = pod
      ? await client.readLog({ maxBytes: 8388608 })
      : await client.readLog("ecg", { maxBytes: 8388608 });
    assert.equal(result.bytes.length, bytes.length);
    assert.equal(result.metadata.records, bytes.length / stride);
    await client.close();
  }
});
test("Checkme Pod late file bytes after cancellation cannot start a finite reader", async () => {
  let release, entered;
  const wait = new Promise((r) => (release = r)),
    start = new Promise((r) => (entered = r)),
    d = createHealthApi({
      d: viatomCheckmePodLogDevice(
        { heartRate: true },
        {
          ...podLogOptions,
          source,
          open: () => {
            entered();
            return wait;
          },
        },
      ),
    }).device("d");
  const p = d.start({});
  void p.catch(() => {});
  await start;
  const close = d.disconnect();
  release(podLog());
  await close;
  await assert.rejects(p);
});
