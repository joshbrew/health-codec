import test from "node:test";
import assert from "node:assert/strict";
import * as m from "../dist/local/viatom/md1000.js";
import * as a from "../dist/local/viatom/ad5.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { md1000Peer } from "./fixtures/viatom-md1000.mjs";
import { ad5Peer, ad5Record } from "./fixtures/viatom-ad5.mjs";
import { gattFixture } from "./fixtures/viatom.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
test("MD1000 public factory identity,shared errors/codecs and exact SDK12 duplex GATT stay distinct from SDK50", () => {
  assert.strictEqual(m.createViatomMd1000, all.createViatomMd1000);
  assert.strictEqual(m.ViatomError, a.ViatomError);
  assert.equal(typeof all.createViatomAd5Decoder, "function");
  assert.equal(typeof all.decodeViatomAd5Data, "function");
  assert.ok(Object.isFrozen(m.viatomMd1000Gatt));
  assert.notEqual(m.viatomMd1000Gatt.service, a.viatomAd5Gatt.service);
  assert.equal(
    m.viatomMd1000Gatt.service,
    "00005500-d102-11e1-9b23-00025b00a5a5",
  );
  assert.equal(
    m.viatomMd1000Gatt.command,
    "00005501-d102-11e1-9b23-00025b00a5a5",
  );
  assert.equal(m.viatomMd1000Gatt.command, m.viatomMd1000Gatt.response);
});
test("MD1000 exposes canonical full shared Ad5Data,unknown command/tail/units and invalid UTF8 serial without inventing sensor meanings", () => {
  for (const raw of [
    ad5Record(0, 255, 255),
    ad5Record(255, 0, 42, Uint8Array.of(255, 65, 0, 0, 0, 0, 0, 0)),
  ]) {
    const frame = m.createViatomAd5Decoder().push(raw)[0],
      d = m.decodeViatomAd5Data(frame),
      expected = a.decodeViatomAd5Data(a.createViatomAd5Decoder().push(raw)[0]);
    assert.deepEqual(d, expected);
    assert.equal(frame.family, "ad5");
    assert.deepEqual(d.raw, raw);
    assert.deepEqual(d.unparsedTail, raw.slice(13));
    assert.equal(d.hr1, raw[11]);
    assert.equal(d.hr2, raw[12]);
    assert.equal(d.clock, undefined);
    assert.equal(d.fetalSubject, undefined);
  }
});
test("every source frame split/coalescence reaches the MD1000 session in order with source receipts and no SDK50 metadata", async () => {
  const raw = Uint8Array.from([...ad5Record(), ...ad5Record(0, 255, 255)]);
  for (let i = 0; i <= raw.length; i++) {
    const p = md1000Peer(),
      c = m.createViatomMd1000(p.options);
    await c.ready;
    p.emitRaw(raw.slice(0, i));
    p.emitRaw(raw.slice(i));
    const first = await c.read(),
      second = await c.read();
    assert.equal(first.data.hr1, 123);
    assert.equal(second.data.hr2, 255);
    assert.equal(second.index, 1);
    assert.equal(second.source.connectionId, "md1000-fixture");
    assert.equal(second.clockBasis, "host-receipt");
    assert.equal(c.metadata().sdkModelId, 12);
    assert.equal(c.metadata().profile, "md1000af4-sdk139");
    assert.equal(c.metadata().model, "MD1000AF4");
    await c.close();
  }
});
test("granted duplex GATT stays passive,receives notifications and writes explicit source controls on the same characteristic", async () => {
  const p = md1000Peer(),
    g = gattFixture("oxy2", m.viatomMd1000Gatt, { peer: p }),
    c = m.createViatomMd1000(g.options);
  await c.ready;
  assert.deepEqual(g.requested, [
    m.viatomMd1000Gatt.service,
    m.viatomMd1000Gatt.command,
    m.viatomMd1000Gatt.response,
  ]);
  assert.equal(p.state.writes.length, 0);
  assert.equal(c.metadata().reportedSerialBytes, null);
  p.emit();
  assert.equal((await c.read()).data.serial, "SYNTH001");
  const start = await c.startRealtime();
  assert.equal(start.acknowledgement, "transport-write-only");
  p.emit(0, 255);
  assert.equal((await c.read()).data.hr2, 255);
  await c.stopRealtime();
  assert.deepEqual(
    p.state.writes.map((b) => [...b]),
    [
      [255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252],
      [255, 250, 10, 10],
    ],
  );
  const result = await c.close();
  assert.equal(result.nativeAcquisitionStopped, false);
  assert.equal(p.state.writes.length, 2);
  assert.equal(g.device.gatt.connected, false);
});
test("explicit realtime startup includes delayed source enable in ready,while passive default retains SDK2000ms policy without background writes", async () => {
  const p = md1000Peer(),
    c = m.createViatomMd1000({ ...p.options, startup: "realtime" });
  await c.ready;
  assert.equal(p.state.writes.length, 1);
  assert.equal(c.metadata().lastControl.control, "start-realtime");
  const snapshot = c.metadata();
  snapshot.lastControl.raw.fill(0);
  assert.equal(c.metadata().lastControl.raw[0], 255);
  await c.close();
  const q = md1000Peer(),
    d = m.createViatomMd1000({ ...q.options, controlDelayMs: undefined });
  await d.ready;
  assert.equal(d.metadata().controlDelayMs, 2000);
  assert.equal(d.metadata().startup, "passive");
  assert.equal(q.state.writes.length, 0);
  await d.close();
});
test("MD1000 familiar HR/events/profile and canonical native cursor preserve correlated channels and raw source", async () => {
  const p = md1000Peer(),
    d = createHealthApi({
      meter: m.viatomMd1000Device(
        { heartRate: true, events: true, profile: true },
        p.options,
      ),
    }).device("meter");
  await d.start({});
  const profile = (await d.getProfile()).data.profile;
  assert.equal(profile.sdkModelId, 12);
  assert.equal(profile.model, "MD1000AF4");
  p.emit();
  const h = await d.getHeartRate();
  assert.deepEqual(h.data.heartRate.values, Uint8Array.of(123, 234));
  assert.equal(h.data.heartRate.unit, "native-hr-byte");
  assert.deepEqual(h.data.heartRate.channels, ["hr1", "hr2"]);
  assert.equal(h.raw.source.targetUserId, "fixture-owner");
  p.emit(0, 255, 42);
  assert.equal((await d.getEvents()).raw.data.command, 42);
  assert.equal(await d.api.connection().read(), null);
  assert.equal(d.api.connection().metadata().profile, "md1000af4-sdk139");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("raw serial pin snapshots,stable first report and defensive returned metadata prevent cross-device delivery", async () => {
  const p = md1000Peer(),
    pin = ad5Record().slice(3, 11),
    c = m.createViatomMd1000({ ...p.options, expectedSerialBytes: pin });
  pin.fill(0);
  await c.ready;
  p.emit();
  await c.read();
  const view = c.metadata();
  view.reportedSerialBytes.fill(0);
  assert.equal(c.metadata().reportedSerialBytes[0], 83);
  p.emit(1, 2, 0, new Uint8Array(8));
  await tick();
  await assert.rejects(c.read(), (e) => e.code === "ownership");
  await c.close();
  const q = md1000Peer(),
    d = m.createViatomMd1000(q.options);
  await d.ready;
  q.emit();
  q.emit(1, 2, 0, new Uint8Array(8));
  await tick();
  await assert.rejects(d.read(), (e) => e.code === "ownership");
  assert.equal(d.stats().queuedFrames, 0);
  await d.close();
});
test("exact queue budgets,wrap and partial close clear retained data with no automatic acquisition stop", async () => {
  const p = md1000Peer(),
    charge = 77,
    c = m.createViatomMd1000({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: charge,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emit();
    assert.equal(c.stats().queuedBytes, charge);
    assert.equal((await c.read()).index, i);
    assert.equal(c.stats().queuedBytes, 0);
  }
  p.emit();
  p.emitRaw(ad5Record().slice(0, 4));
  const close = c.close();
  assert.strictEqual(close, c.close());
  const r = await close;
  assert.equal(r.partialBytes, 4);
  assert.equal(r.discardedRecords, 1);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedFrames, 0);
  assert.equal(p.state.writes.length, 0);
  for (const limits of [{ maxBufferedBytes: 76 }, { maxBufferedFrames: 1 }]) {
    const q = md1000Peer(),
      d = m.createViatomMd1000({ ...q.options, ...limits });
    await d.ready;
    q.emit();
    if (limits.maxBufferedFrames) q.emit();
    await tick();
    await assert.rejects(d.read(), (e) => e.code === "capacity");
    assert.equal(d.stats().queuedBytes, 0);
    await d.close();
  }
});
test("wrong profiles/options and unsupported mappings reject before opening instead of aliasing/probing another device", () => {
  const p = md1000Peer();
  for (const extra of [
    { profile: "vtm-ad5-sdk139" },
    { profile: "md1000" },
    { model: 50 },
    { expectedSerialBytes: new Uint8Array(7) },
    { startup: "clock" },
    { controlDelayMs: -1 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { pollIntervalMs: 10 },
  ])
    assert.throws(() => m.createViatomMd1000({ ...p.options, ...extra }));
  assert.throws(() => a.createViatomAd5(p.options));
  for (const mapping of [{}, { heartRate: false }, { ppg: true }])
    assert.throws(() => m.viatomMd1000Device(mapping, p.options));
  assert.equal(p.state.writes.length, 0);
});
test("wrong granted service never falls back to AD5 and wrong selected host link closes before reading", async () => {
  const p = md1000Peer(),
    g = gattFixture("oxy2", a.viatomAd5Gatt, { peer: p }),
    c = m.createViatomMd1000(g.options);
  await assert.rejects(c.ready);
  assert.deepEqual(g.requested, [m.viatomMd1000Gatt.service]);
  await c.close();
  assert.equal(p.state.writes.length, 0);
  const q = md1000Peer();
  q.link.id = "other";
  const d = m.createViatomMd1000(q.options);
  await assert.rejects(d.ready, (e) => e.code === "ownership");
  await d.close();
});
test("shared MD1000/AD5 leases prevent double subscription and retain forced-close quarantine across profile factories", async () => {
  const p = ad5Peer(),
    c = a.createViatomAd5(p.options);
  await c.ready;
  const d = m.createViatomMd1000({ ...p.options, profile: "md1000af4-sdk139" });
  await assert.rejects(d.ready, (e) => e.code === "ownership");
  await d.close();
  assert.equal(p.state.closeCalls, 0);
  p.link.close = async () => ({ forced: true });
  assert.equal((await c.close()).forced, true);
  const e = m.createViatomMd1000({ ...p.options, profile: "md1000af4-sdk139" });
  await assert.rejects(e.ready, (x) => x.code === "ownership");
  await e.close();
});
test("abort during delayed startup and blocked-write deadlines settle without late native writes or leaked queue", async () => {
  const p = md1000Peer(),
    abort = new AbortController(),
    c = m.createViatomMd1000({
      ...p.options,
      startup: "realtime",
      controlDelayMs: 50,
      signal: abort.signal,
    });
  await tick();
  abort.abort();
  await assert.rejects(c.ready);
  await c.close();
  assert.equal(p.state.writes.length, 0);
  assert.equal(c.stats().queuedBytes, 0);
  const q = md1000Peer();
  q.state.onWrite = () => new Promise(() => {});
  const d = m.createViatomMd1000({
    ...q.options,
    startup: "realtime",
    timeoutMs: 20,
    closeTimeoutMs: 20,
  });
  await assert.rejects(d.ready, (e) => e.code === "deadline");
  await d.close();
});
