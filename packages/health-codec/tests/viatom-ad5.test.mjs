import test from "node:test";
import assert from "node:assert/strict";
import * as a from "../dist/local/viatom/ad5.js";
import * as all from "../dist/local/viatom.js";
import * as p from "../dist/local/viatom/poctor.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { ad5Peer, ad5Record } from "./fixtures/viatom-ad5.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  parse = (b) => a.decodeViatomAd5Data(a.createViatomAd5Decoder().push(b)[0]);
test("AD5 isolated/aggregate share canonical factories/errors and exact SDK50 GATT route", () => {
  assert.strictEqual(a.createViatomAd5, all.createViatomAd5);
  assert.strictEqual(a.ViatomError, p.ViatomError);
  assert.ok(Object.isFrozen(a.viatomAd5Gatt));
  assert.deepEqual(Object.values(a.viatomAd5Gatt).slice(0, 3), [
    "0000ffe0-0000-1000-8000-00805f9b34fb",
    "0000fff2-0000-1000-8000-00805f9b34fb",
    "0000ffe4-0000-1000-8000-00805f9b34fb",
  ]);
});
test("all fixed-frame splits/coalescence/duplicate bytes preserve full source and finish state", () => {
  const rows = [ad5Record(), ad5Record(0, 255, 255), ad5Record()],
    raw = Uint8Array.from(rows.flatMap((x) => [...x]));
  for (let i = 0; i <= raw.length; i++) {
    const d = a.createViatomAd5Decoder(),
      out = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      out.map((x) => x.raw),
      rows,
    );
    assert.equal(d.finish().frames, 3);
    d.reset();
    assert.equal(d.push(rows[0]).length, 1);
  }
});
test("all65536 HR pairs and256 command/tail bytes remain unsigned without sentinel/role/checksum invention", () => {
  for (let n = 0; n < 65536; n++) {
    const raw = ad5Record(n & 255, n >>> 8),
      d = parse(raw);
    assert.equal(d.hr1, n & 255);
    assert.equal(d.hr2, n >>> 8);
    assert.deepEqual(d.raw, raw);
    assert.deepEqual(d.unparsedTail, Uint8Array.of(16, 32, 64, 128));
  }
  for (let n = 0; n < 256; n++) {
    const d = parse(ad5Record(0, 255, n, undefined, new Uint8Array(4).fill(n)));
    assert.equal(d.command, n);
    assert.ok(d.unparsedTail.every((b) => b === n));
  }
});
test("serial preserves exact8 bytes,Java edge trim,BOM,strict UTF8 failures and no false replacement identity", () => {
  for (const [bytes, serial] of [
    [Uint8Array.of(0, 9, 32, 65, 66, 32, 31, 0), "AB"],
    [new TextEncoder().encode(" A\u00a0B  \0"), "A\u00a0B"],
    [Uint8Array.of(239, 187, 191, 65, 0, 0, 0, 0), "\ufeffA"],
    [Uint8Array.of(255, 65, 0, 0, 0, 0, 0, 0), null],
  ]) {
    const d = parse(ad5Record(1, 2, 0, bytes));
    assert.deepEqual(d.serialBytes, bytes);
    assert.equal(d.serial, serial);
    assert.equal(d.serialUtf8Valid, serial !== null);
  }
});
test("strict headers/fixed sizes/input/frame caps fail closed and reset clears incomplete state", () => {
  const d = a.createViatomAd5Decoder();
  d.push(ad5Record().slice(0, 16));
  assert.equal(d.bufferedBytes, 16);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(ad5Record()));
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  d.push(ad5Record());
  d.finish();
  assert.throws(() => d.push(new Uint8Array()));
  for (const bytes of [
    Uint8Array.of(0),
    Uint8Array.of(255, 0),
    new Uint8Array(65537),
    Uint8Array.from(Array.from({ length: 257 }, () => [...ad5Record()]).flat()),
  ])
    assert.throws(() => a.createViatomAd5Decoder().push(bytes));
  const f = a.createViatomAd5Decoder().push(ad5Record())[0];
  assert.throws(() => a.decodeViatomAd5Data({ ...f, raw: f.raw.slice(0, 16) }));
  assert.throws(() => a.decodeViatomAd5Data({ ...f, command: 42 }));
});
test("source start/stop command bytes are finite and have no fictional checksum or acknowledgement", () => {
  assert.deepEqual(
    a.encodeViatomAd5Control("start-realtime"),
    Uint8Array.of(255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252),
  );
  assert.deepEqual(
    a.encodeViatomAd5Control("stop-realtime"),
    Uint8Array.of(255, 250, 10, 10),
  );
  assert.throws(() => a.encodeViatomAd5Control("reset"));
});
test("granted GATT subscription stays passive,records host receipt/source and does not assert identity before first report", async () => {
  const x = ad5Peer(),
    g = gattFixture("oxy2", a.viatomAd5Gatt, { peer: x }),
    c = a.createViatomAd5({
      ...x.options,
      openLink: undefined,
      device: g.device,
    });
  await c.ready;
  assert.equal(x.state.writes.length, 0);
  assert.deepEqual(g.requested, Object.values(a.viatomAd5Gatt).slice(0, 3));
  assert.equal(c.metadata().reportedSerialBytes, null);
  x.emit();
  const r = await c.read();
  assert.equal(r.source.targetUserId, x.options.source.targetUserId);
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(r.data.hr2, 234);
  assert.equal(c.metadata().reportedSerial, "SYNTH001");
  assert.equal(c.metadata().sdkModelId, 50);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("familiar HR/events/profile and native cursor retain correlated channels with unknown wire units and one FIFO", async () => {
  const x = ad5Peer(),
    d = createHealthApi({
      meter: a.viatomAd5Device(
        { heartRate: true, events: true, profile: true },
        x.options,
      ),
    }).device("meter");
  await d.start({});
  x.emit();
  const r = await d.getHeartRate();
  assert.deepEqual(r.data.heartRate.values, Uint8Array.of(123, 234));
  assert.deepEqual(r.data.heartRate.channels, ["hr1", "hr2"]);
  assert.equal(r.data.heartRate.unit, "native-hr-byte");
  assert.ok(r.raw.frame.raw instanceof Uint8Array);
  x.emit(0, 255, 42);
  assert.equal((await d.getEvents()).raw.data.command, 42);
  assert.equal(await d.api.connection().read(), null);
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 50);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("explicit controls reuse shared lifetime/serialization,no-ACK receipts and immutable metadata snapshots", async () => {
  const x = ad5Peer(),
    c = a.createViatomAd5(x.options);
  await c.ready;
  const receipt = await c.startRealtime();
  assert.equal(receipt.acknowledgement, "transport-write-only");
  receipt.raw.fill(0);
  assert.equal(c.metadata().lastControl.raw[0], 255);
  const copy = c.metadata();
  copy.lastControl.raw.fill(0);
  assert.equal(c.metadata().lastControl.raw[0], 255);
  await c.stopRealtime();
  assert.deepEqual(
    x.state.writes.map((b) => [...b]),
    [
      [255, 253, 0, 0, 0, 0, 0, 0, 0, 0, 252],
      [255, 250, 10, 10],
    ],
  );
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
  assert.equal(x.state.writes.length, 2);
});
test("startup realtime is deliberate,ready includes write,and default delay is SDK2000ms", async () => {
  const x = ad5Peer(),
    c = a.createViatomAd5({ ...x.options, startup: "realtime" });
  await c.ready;
  assert.equal(x.state.writes.length, 1);
  assert.equal(c.metadata().lastControl.control, "start-realtime");
  await c.close();
  const q = ad5Peer(),
    d = a.createViatomAd5({ ...q.options, controlDelayMs: undefined });
  await d.ready;
  assert.equal(d.metadata().controlDelayMs, 2000);
  assert.equal(q.state.writes.length, 0);
  await d.close();
});
test("all raw/projection/string queue charges,wrap,limits,partial cleanup and no automatic stop", async () => {
  const raw = ad5Record(),
    charge = 17 + 15 + 17 + 8 + 4 + 16,
    x = ad5Peer(),
    c = a.createViatomAd5({
      ...x.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: charge,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    x.emitRaw(raw);
    assert.equal(c.stats().queuedBytes, charge);
    assert.equal((await c.read()).index, i);
    assert.equal(c.stats().queuedBytes, 0);
  }
  x.emitRaw(raw);
  x.emitRaw(raw.slice(0, 7));
  const closing = c.close();
  assert.strictEqual(closing, c.close());
  const r = await closing;
  assert.equal(r.partialBytes, 7);
  assert.equal(r.discardedRecords, 1);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(x.state.writes.length, 0);
  for (const limits of [
    { maxBufferedBytes: charge - 1 },
    { maxBufferedFrames: 1 },
  ]) {
    const q = ad5Peer(),
      d = a.createViatomAd5({ ...q.options, ...limits });
    await d.ready;
    q.emit();
    if (limits.maxBufferedFrames) q.emit();
    await tick();
    await assert.rejects(d.read(), (e) => e.code === "capacity");
    assert.equal(d.stats().queuedFrames, 0);
    await d.close();
  }
});
test("explicit and first-report serial pins are copied,checked before delivery and preserve reported bytes", async () => {
  const pin = ad5Record().slice(3, 11),
    x = ad5Peer(),
    c = a.createViatomAd5({ ...x.options, expectedSerialBytes: pin });
  pin.fill(0);
  await c.ready;
  x.emit();
  const m = c.metadata();
  m.reportedSerialBytes.fill(0);
  assert.equal(c.metadata().reportedSerialBytes[0], 83);
  await c.read();
  x.emit(1, 2, 0, new TextEncoder().encode("DIFF0001"));
  await tick();
  await assert.rejects(c.read(), (e) => e.code === "ownership");
  await c.close();
  const q = ad5Peer(),
    d = a.createViatomAd5(q.options);
  await d.ready;
  q.emit();
  q.emit(1, 2, 0, new Uint8Array(8));
  await tick();
  await assert.rejects(d.read(), (e) => e.code === "ownership");
  await d.close();
});
test("bad settings/mapping/profile/wire claims reject before opening", () => {
  const x = ad5Peer();
  for (const extra of [
    { profile: "ad5" },
    { model: 12 },
    { expectedDeviceId: "" },
    { expectedSerialBytes: new Uint8Array(7) },
    { startup: "clock" },
    { controlDelayMs: 30001 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { setTime: true },
    { pollIntervalMs: 5 },
  ])
    assert.throws(() => a.createViatomAd5({ ...x.options, ...extra }));
  for (const mapping of [{}, { heartRate: false }, { ppg: true }])
    assert.throws(() => a.viatomAd5Device(mapping, x.options));
  assert.equal(x.state.writes.length, 0);
});
test("busy controls,abort during delay,write deadline and failed startup settle without late writes", async () => {
  const x = ad5Peer(),
    c = a.createViatomAd5({ ...x.options, controlDelayMs: 15 });
  await c.ready;
  const start = c.startRealtime();
  await tick();
  await assert.rejects(c.stopRealtime(), (e) => e.code === "busy");
  await start;
  await c.close();
  const q = ad5Peer(),
    abort = new AbortController(),
    d = a.createViatomAd5({
      ...q.options,
      signal: abort.signal,
      controlDelayMs: 50,
    });
  await d.ready;
  const command = d.startRealtime();
  await tick();
  abort.abort();
  await assert.rejects(command);
  await d.close();
  assert.equal(q.state.writes.length, 0);
  const z = ad5Peer();
  z.state.onWrite = () => new Promise(() => {});
  const f = a.createViatomAd5({
    ...z.options,
    timeoutMs: 20,
    closeTimeoutMs: 20,
    startup: "realtime",
  });
  await assert.rejects(f.ready, (e) => e.code === "deadline");
  await f.close();
});
test("wrong links,duplicate owners and forced close quarantine protect the canonical shared GATT lifetime", async () => {
  const bad = ad5Peer();
  bad.link.id = "wrong";
  const b = a.createViatomAd5(bad.options);
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  const x = ad5Peer(),
    c = a.createViatomAd5(x.options);
  await c.ready;
  const d = all.createViatomAd5(x.options);
  await assert.rejects(d.ready, (e) => e.code === "ownership");
  await d.close();
  assert.equal(x.state.closeCalls, 0);
  x.link.close = async () => ({ forced: true });
  assert.equal((await c.close()).forced, true);
  const f = a.createViatomAd5(x.options);
  await assert.rejects(f.ready, (e) => e.code === "ownership");
  await f.close();
});
