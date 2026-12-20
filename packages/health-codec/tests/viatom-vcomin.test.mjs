import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/vcomin.js";
import * as all from "../dist/local/viatom.js";
import * as m from "../dist/local/viatom/md1000.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { vcominPeer, vcominRecord } from "./fixtures/viatom-vcomin.mjs";
const parse = (raw) =>
    v.decodeViatomVcominData(v.createViatomVcominDecoder().push(raw)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("VCOMIN isolated/aggregate share factories/errors and exact reviewed FFF SDK21 transport", () => {
  assert.strictEqual(v.createViatomVcomin, all.createViatomVcomin);
  assert.strictEqual(v.ViatomError, m.ViatomError);
  assert.ok(Object.isFrozen(v.viatomVcominGatt));
  assert.deepEqual(Object.values(v.viatomVcominGatt).slice(0, 3), [
    "0000fff0-0000-1000-8000-00805f9b34fb",
    "0000fff2-0000-1000-8000-00805f9b34fb",
    "0000fff1-0000-1000-8000-00805f9b34fb",
  ]);
  assert.equal(v.encodeViatomVcominRequest, undefined);
});
test("every fixed-frame split/coalescence/duplicate preserves all bytes and does not scan embedded headers", () => {
  const packets = [
      vcominRecord(),
      vcominRecord(85, 170, 255),
      vcominRecord(0, 255),
      vcominRecord(),
    ],
    raw = Uint8Array.from(packets.flatMap((b) => [...b]));
  for (let i = 0; i <= raw.length; i++) {
    const d = v.createViatomVcominDecoder(),
      out = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      out.map((f) => f.raw),
      packets,
    );
    assert.deepEqual(
      out.map((f) => f.payload),
      packets.map((b) => b.slice(2)),
    );
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
});
test("all65536 source HR pairs retain unsigned raw bytes and all command values remain uninterpreted", () => {
  const decoder = v.createViatomVcominDecoder();
  for (let n = 0; n < 65536; n++) {
    const raw = vcominRecord(n & 255, n >>> 8, n & 255),
      d = v.decodeViatomVcominData(decoder.push(raw)[0]);
    assert.equal(d.hr1Raw, n & 255);
    assert.equal(d.hr2Raw, n >>> 8);
    assert.equal(d.command, n & 255);
    assert.deepEqual(d.raw, raw);
    assert.equal(d.sampleRateHz, undefined);
    assert.equal(d.invalid, undefined);
  }
});
test("fixed header,size,input/frame caps and reset/finish fail closed without checksum/resync invention", () => {
  for (const raw of [
    Uint8Array.of(0),
    Uint8Array.of(85, 0),
    new Uint8Array(65537),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...vcominRecord()]).flat(),
    ),
  ])
    assert.throws(() => v.createViatomVcominDecoder().push(raw));
  const d = v.createViatomVcominDecoder();
  d.push(vcominRecord().slice(0, 4));
  assert.equal(d.bufferedBytes, 4);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(new Uint8Array()));
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  d.push(vcominRecord());
  d.finish();
  assert.throws(() => d.push(new Uint8Array()));
  const frame = v.createViatomVcominDecoder().push(vcominRecord())[0];
  assert.throws(() =>
    v.decodeViatomVcominData({ ...frame, raw: frame.raw.slice(0, 4) }),
  );
  assert.throws(() => v.decodeViatomVcominData({ ...frame, command: 99 }));
  assert.throws(() => v.decodeViatomVcominData({ ...frame, family: "ad5" }));
});
test("granted BLE subscription is zero-write with native SDK21/source receipts and no fabricated serial", async () => {
  const p = vcominPeer(),
    g = gattFixture("oxy2", v.viatomVcominGatt, { peer: p }),
    c = v.createViatomVcomin(g.options);
  await c.ready;
  assert.equal(p.state.writes, 0);
  assert.deepEqual(g.requested, Object.values(v.viatomVcominGatt).slice(0, 3));
  p.emit(20, 140, 42);
  const r = await c.read();
  assert.equal(r.data.hr1Raw, 20);
  assert.equal(r.data.hr2Raw, 140);
  assert.equal(r.data.command, 42);
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(r.source.connectionId, "vcomin-fixture");
  assert.equal(c.metadata().sdkModelId, 21);
  assert.equal(c.metadata().model, "VCOMIN");
  assert.equal(c.metadata().serial, undefined);
  assert.equal(c.metadata().identity, "selected-link-no-native-identity");
  await c.close();
  assert.equal(g.device.gatt.connected, false);
  assert.equal(p.state.writes, 0);
});
test("common HR reproduces SDK byte4 publication while native/raw retains first HR byte and unknown command", async () => {
  const p = vcominPeer(),
    d = createHealthApi({
      meter: v.viatomVcominDevice(
        { heartRate: true, events: true, profile: true },
        p.options,
      ),
    }).device("meter");
  await d.start({});
  for (const [hr1, hr2] of [
    [20, 140],
    [255, 0],
    [0, 255],
    [85, 170],
  ]) {
    p.emit(hr1, hr2, 99);
    const r = await d.getHeartRate();
    assert.deepEqual(r.data.heartRate.values, Uint8Array.of(hr2));
    assert.equal(r.data.heartRate.sourceField, "hr2Raw");
    assert.equal(r.data.heartRate.unit, "native-hr-byte");
    assert.equal(r.data.heartRate.parameters.hr1Raw, hr1);
    assert.equal(r.data.heartRate.parameters.command, 99);
    assert.equal(r.raw.data.hr2Raw, hr2);
  }
  p.emit(1, 2, 255);
  assert.equal((await d.getEvents()).raw.data.command, 255);
  assert.equal(
    (await d.getProfile()).data.profile.commonHeartRateSource,
    "hr2Raw",
  );
  assert.equal(await d.api.connection().read(), null);
  assert.equal("specific" in d, false);
  await d.disconnect();
  assert.equal(p.state.writes, 0);
});
test("source/link/limits snapshots cannot be retargeted after construction and returned metadata is independent", async () => {
  const p = vcominPeer(),
    input = { ...p.options, source: { ...p.options.source } },
    c = v.createViatomVcomin(input);
  input.expectedDeviceId = "other";
  input.source.targetUserId = "other";
  await c.ready;
  p.emit();
  const r = await c.read();
  assert.equal(r.source.targetUserId, "fixture-owner");
  assert.equal(r.source.deviceId, "selected");
  const meta = c.metadata();
  meta.deviceId = "spoof";
  assert.equal(c.metadata().deviceId, "selected");
  await c.close();
});
test("13-byte retained record charges,ring wrap and partial close release data without hidden stop writes", async () => {
  const p = vcominPeer(),
    c = v.createViatomVcomin({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 13,
    });
  await c.ready;
  for (let i = 0; i < 10; i++) {
    p.emit();
    assert.equal(c.stats().queuedBytes, 13);
    assert.equal((await c.read()).index, i);
    assert.equal(c.stats().queuedBytes, 0);
  }
  p.emit();
  p.emitRaw(vcominRecord().slice(0, 3));
  const close = c.close();
  assert.strictEqual(close, c.close());
  const r = await close;
  assert.equal(r.partialBytes, 3);
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedFrames, 0);
  assert.equal(p.state.writes, 0);
});
test("byte/count overflow faults erase the queue instead of overwriting records", async () => {
  for (const limits of [{ maxBufferedBytes: 12 }, { maxBufferedFrames: 1 }]) {
    const p = vcominPeer(),
      c = v.createViatomVcomin({ ...p.options, ...limits });
    await c.ready;
    p.emit();
    if (limits.maxBufferedFrames) p.emit();
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(c.stats().queuedFrames, 0);
    await c.close();
  }
});
test("unsupported profile/startup/identity/history/unit assumptions reject before opening", () => {
  const p = vcominPeer();
  for (const extra of [
    { profile: "vcomin" },
    { startup: "realtime" },
    { expectedSerial: "x" },
    { expectedSerialBytes: new Uint8Array(8) },
    { expectedDeviceNameBytes: new Uint8Array(4) },
    { expectedInfoPayload: new Uint8Array(4) },
    { model: 21 },
    { pollIntervalMs: 100 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { maxBufferedBytes: 67108865 },
  ])
    assert.throws(() => v.createViatomVcomin({ ...p.options, ...extra }));
  for (const mapping of [{}, { heartRate: false }, { audio: true }])
    assert.throws(() => v.viatomVcominDevice(mapping, p.options));
  assert.equal(p.state.writes, 0);
});
test("wrong selected link/foreign GATT/foreign framing fail without automatic device selection or fallback", async () => {
  const p = vcominPeer();
  p.link.id = "other";
  const c = v.createViatomVcomin(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
  const q = vcominPeer(),
    g = gattFixture("oxy2", m.viatomMd1000Gatt, { peer: q }),
    d = v.createViatomVcomin(g.options);
  await assert.rejects(d.ready);
  assert.deepEqual(g.requested, [v.viatomVcominGatt.service]);
  await d.close();
  const z = vcominPeer(),
    e = v.createViatomVcomin(z.options);
  await e.ready;
  z.emit();
  z.emitRaw(Uint8Array.of(170, 85));
  await tick();
  await assert.rejects(e.read(), (x) => x.code === "format");
  assert.equal(e.stats().queuedBytes, 0);
  await e.close();
  assert.equal(z.state.writes, 0);
});
test("deadline,abort and cross-family owner quarantine use the shared lifetime with zero native controls", async () => {
  const p = vcominPeer();
  p.link.ready = new Promise(() => {});
  const c = v.createViatomVcomin({ ...p.options, timeoutMs: 20 });
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  await c.close();
  const q = vcominPeer(),
    abort = new AbortController(),
    d = v.createViatomVcomin({ ...q.options, signal: abort.signal });
  await d.ready;
  q.emit();
  abort.abort();
  await tick();
  await assert.rejects(d.read());
  assert.equal(d.stats().queuedBytes, 0);
  await d.close();
  const z = vcominPeer(),
    first = v.createViatomVcomin(z.options);
  await first.ready;
  const second = m.createViatomMd1000({
    ...z.options,
    profile: "md1000af4-sdk139",
  });
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = all.createViatomVcomin(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
  assert.equal(z.state.writes, 0);
});
