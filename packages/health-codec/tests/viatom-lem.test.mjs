import test from "node:test";
import assert from "node:assert/strict";
import * as l from "../dist/local/viatom/lem.js";
import * as all from "../dist/local/viatom.js";
import * as a from "../dist/local/viatom/ad5.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { lemFrame, lemInfo, lemPeer } from "./fixtures/viatom-lem.mjs";
const parse = (b) =>
    l.decodeViatomLemData(l.createViatomLemDecoder().push(b)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("LEM1 SDK27 owns canonical readonly factories/errors and exact FFB UART", () => {
  assert.strictEqual(l.createViatomLem, all.createViatomLem);
  assert.strictEqual(l.ViatomError, a.ViatomError);
  assert.equal(l.viatomLemGatt.service, "0000ffb0-0000-1000-8000-00805f9b34fb");
  assert.equal(l.viatomLemGatt.command, "0000ffb1-0000-1000-8000-00805f9b34fb");
  assert.equal(
    l.viatomLemGatt.response,
    "0000ffb2-0000-1000-8000-00805f9b34fb",
  );
  assert.ok(Object.isFrozen(l.viatomLemGatt));
  assert.equal(l.encodeViatomLemRequest, undefined);
});
test("readonly source query vectors preserve zero checksum-slot CRC quirk and reject every other command name", () => {
  for (const query of ["info", "battery"]) {
    const raw = l.encodeViatomLemQuery(query),
      n = query === "info" ? 0 : 1;
    assert.equal(raw.length, n + 9);
    assert.deepEqual(
      raw.slice(0, 7),
      Uint8Array.of(85, 170, 0, 0, 0, query === "info" ? 128 : 2, n),
    );
    assert.equal(raw.at(-1), 254);
    let crc = 0;
    for (const byte of [...raw.slice(0, -2), 0]) {
      for (let bit = 7; bit >= 0; bit--) {
        const top = crc >>> 7;
        crc = (crc << 1) & 255;
        if (top ^ ((byte >>> bit) & 1)) crc ^= 7;
      }
    }
    assert.equal(raw.at(-2), crc);
    assert.equal(
      Buffer.from(raw).toString("hex"),
      query === "info" ? "55aa0000008000c7fe" : "55aa0000000201002dfe",
    );
  }
  for (const q of ["heat", "mode", "level", "time", 3, 128, null, undefined])
    assert.throws(() => l.encodeViatomLemQuery(q));
});
test("all256 body lengths and arbitrary reserved/trailer bytes remain raw without fabricated integrity validation", () => {
  const d = l.createViatomLemDecoder();
  for (let n = 0; n < 256; n++) {
    const body = Uint8Array.from({ length: n }, (_, i) => i),
      raw = lemFrame(
        99,
        body,
        Uint8Array.of(n, 255, 85),
        Uint8Array.of(n, 170),
      ),
      f = d.push(raw)[0];
    assert.deepEqual(f.raw, raw);
    assert.deepEqual(f.payload, body);
    assert.deepEqual(f.headerReservedRaw, Uint8Array.of(n, 255, 85));
    assert.deepEqual(f.trailerRaw, Uint8Array.of(n, 170));
    assert.equal(f.payloadLengthRaw, n);
    assert.equal(f.integrity, "header-length-only-no-trailer-validation");
  }
  assert.equal(d.finish().frames, 256);
});
test("every split/coalesced/duplicate frame keeps embedded55AA and finishes/resets independently", () => {
  const frames = [
      lemInfo(),
      lemFrame(2, Uint8Array.of(85, 170)),
      lemFrame(1),
      lemInfo(),
    ],
    raw = Uint8Array.from(frames.flatMap((f) => [...f]));
  for (let i = 0; i <= raw.length; i++) {
    const d = l.createViatomLemDecoder();
    assert.deepEqual(
      [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))].map((f) => f.raw),
      frames,
    );
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(frames[0]).length, 1);
  }
});
test("all65536 battery/heat bytes retain reserved/status/extensions and source true-only-one boolean without clamping", () => {
  const d = l.createViatomLemDecoder();
  for (let n = 0; n < 65536; n++) {
    const battery = n & 255,
      heat = n >>> 8,
      r = l.decodeViatomLemData(
        d.push(lemInfo(battery, heat, battery, heat, battery))[0],
      );
    assert.equal(r.batteryRaw, battery);
    assert.equal(r.batteryOutsideDocumentedRange, battery < 1 || battery > 100);
    assert.equal(r.heatModeRaw, heat);
    assert.equal(r.heatMode, heat === 1);
    assert.equal(r.heatModeOutsideDocumentedRange, heat > 1);
    assert.equal(r.reservedRaw, 255);
    assert.equal(r.massageLevelOutsideDocumentedRange, heat > 15);
    assert.equal(
      r.massageMode,
      ["vitality", "dynamic", "hammering", "soothing", "automatic"][battery] ??
        null,
    );
    assert.equal(r.configuredMinutes, [15, 10, 5][battery] ?? null);
    assert.deepEqual(r.extensions, Uint8Array.of(165));
  }
});
test("every scalar command/value and extension preserves source enums/ranges;switch/unknown/short prefixes stay opaque", () => {
  for (let c = 0; c < 256; c++) {
    const empty = parse(lemFrame(c));
    assert.equal(empty.kind, "opaque");
    for (let n = 0; n < 256; n++) {
      const r = parse(lemFrame(c, Uint8Array.of(n, 165)));
      if (c >= 2 && c <= 6) {
        assert.equal(r.kind, c === 2 ? "battery" : "setting");
        assert.equal(c === 2 ? r.batteryRaw : r.valueRaw, n);
        assert.deepEqual(r.extensions, Uint8Array.of(165));
        if (c === 3) assert.equal(r.value, n === 1);
        if (c === 6) assert.equal(r.value, [15, 10, 5][n] ?? null);
      } else assert.equal(r.kind, "opaque");
    }
  }
  for (let n = 0; n < 6; n++) {
    const r = parse(lemFrame(129, new Uint8Array(n)));
    assert.equal(r.reason, "short-info");
    assert.equal(r.batteryRaw, undefined);
  }
  assert.equal(
    parse(lemFrame(1, Uint8Array.of(1))).reason,
    "device-switch-unparsed",
  );
});
test("strict header/length/chunk/frame caps,poisoned finish and reset fail visibly without resync", () => {
  for (const raw of [
    Uint8Array.of(0),
    Uint8Array.of(85, 0),
    new Uint8Array(65537),
    Uint8Array.from(Array.from({ length: 257 }, () => [...lemFrame(1)]).flat()),
  ])
    assert.throws(() => l.createViatomLemDecoder().push(raw));
  const d = l.createViatomLemDecoder();
  d.push(lemInfo().slice(0, 7));
  assert.equal(d.bufferedBytes, 7);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(new Uint8Array()));
  d.reset();
  d.push(lemInfo());
  d.finish();
  assert.throws(() => d.push(lemInfo()));
  for (const cap of [8, 265, NaN, 9.5])
    assert.throws(() => l.createViatomLemDecoder(cap));
  assert.throws(() => l.createViatomLemDecoder(9).push(lemInfo()));
  const f = l.createViatomLemDecoder().push(lemInfo())[0];
  assert.throws(() => l.decodeViatomLemData({ ...f, command: 2 }));
  assert.throws(() => l.decodeViatomLemData({ ...f, payloadLengthRaw: 255 }));
});
test("granted GATT setup is passive;explicit readonly info/battery queries retain raw source and do not enter unsolicited FIFO", async () => {
  const p = lemPeer(),
    g = gattFixture("oxy2", l.viatomLemGatt, { peer: p }),
    c = l.createViatomLem(g.options);
  await c.ready;
  assert.deepEqual(g.requested, Object.values(l.viatomLemGatt).slice(0, 3));
  assert.equal(p.state.calls.length, 0);
  const i = await c.getInfo();
  assert.equal(i.data.configuredMinutes, 5);
  assert.equal(i.source.connectionId, "lem-fixture");
  assert.equal(i.clockBasis, "host-receipt");
  const b = await c.getBattery();
  assert.equal(b.data.batteryRaw, 0);
  assert.equal(b.data.outsideDocumentedRange, true);
  assert.deepEqual(b.data.extensions, Uint8Array.of(255));
  assert.deepEqual(
    p.state.calls.map((b) => b[5]),
    [128, 2],
  );
  assert.deepEqual(await c.readBatch(), []);
  assert.equal(c.stats().receivedRecords, 2);
  assert.equal(c.stats().deliveredRecords, 2);
  assert.equal(c.metadata().sdkModelId, 27);
  assert.equal(c.metadata().nativeSensorWaveforms, false);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("common profile performs one readonly query;events/native batch share unsolicited FIFO and preserve setting/raw context", async () => {
  const p = lemPeer(),
    d = createHealthApi({
      massager: l.viatomLemDevice({ profile: true, events: true }, p.options),
    }).device("massager");
  await d.start({});
  assert.equal(p.state.calls.length, 0);
  const r = await d.getProfile();
  assert.equal(r.data.profile.info.massageMode, "automatic");
  assert.equal(r.data.profile.sdkModelId, 27);
  assert.equal(r.raw.frame.command, 129);
  p.emitRaw(lemFrame(3, Uint8Array.of(255, 42)));
  const e = await d.getEvents();
  assert.equal(e.raw.data.field, "heatMode");
  assert.equal(e.raw.data.value, false);
  assert.equal(e.raw.data.valueRaw, 255);
  p.emitInfo();
  p.emitRaw(lemFrame(2, Uint8Array.of(101)));
  assert.deepEqual(
    (await d.api.connection().readBatch(2)).map((r) => r.data.kind),
    ["info", "battery"],
  );
  assert.equal("specific" in d, false);
  assert.equal((await d.getPpg()).status, "unsupported");
  for (let i = 0; i < 65; i++) p.emitRaw(lemFrame(1));
  assert.equal((await d.api.connection().readBatch()).length, 64);
  assert.equal((await d.api.connection().readBatch()).length, 1);
  await d.disconnect();
  assert.equal(p.state.calls.length, 1);
});
test("unsolicited ring exact charges,wrap,partial close and bounded batches release all retained arrays", async () => {
  const p = lemPeer(),
    c = l.createViatomLem({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 36,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emitInfo();
    assert.equal(c.stats().queuedBytes, 36);
    assert.equal((await c.read()).index, i);
  }
  p.emitRaw(lemFrame(99, Uint8Array.of(42)));
  assert.equal(c.stats().queuedBytes, 17);
  assert.equal((await c.readBatch()).length, 1);
  for (const n of [0, 257, NaN, 1.5]) await assert.rejects(c.readBatch(n));
  assert.equal(c.closed, false);
  p.emitInfo();
  p.emitRaw(lemInfo().slice(0, 8));
  const end = c.close();
  assert.strictEqual(end, c.close());
  const r = await end;
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.partialBytes, 8);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(p.state.calls.length, 0);
});
test("count/byte overflow and malformed input clear previously queued source records fail closed", async () => {
  for (const limits of [
    { maxBufferedBytes: 35 },
    { maxBufferedFrames: 1 },
    { badHeader: true },
  ]) {
    const p = lemPeer(),
      c = l.createViatomLem({ ...p.options, ...limits });
    await c.ready;
    p.emitInfo();
    if (limits.maxBufferedFrames) p.emitInfo();
    if (limits.badHeader) p.emitRaw(Uint8Array.of(0));
    await tick();
    await assert.rejects(
      c.read(),
      (e) => e.code === (limits.badHeader ? "format" : "capacity"),
    );
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
  }
});
test("five-byte INFO query reply fails closed rather than reproducing SDK out-of-bounds access;unsolicited five-byte INFO stays opaque", async () => {
  const p = lemPeer({ shortInfo: true }),
    c = l.createViatomLem(p.options);
  await c.ready;
  p.emitRaw(lemFrame(129, new Uint8Array(5)));
  assert.equal((await c.read()).data.reason, "short-info");
  await assert.rejects(c.getInfo(), (e) => e.code === "format");
  await c.close();
});
test("native query exclusivity/deadline and abort cancel owned operations without actuation or background polls", async () => {
  const p = lemPeer({ hold: true }),
    c = l.createViatomLem(p.options);
  await c.ready;
  const pending = c.getInfo();
  await tick();
  await assert.rejects(c.getBattery(), (e) => e.code === "busy");
  p.emitRaw(lemFrame(5, Uint8Array.of(7, 42)));
  p.state.held();
  assert.equal((await pending).data.kind, "info");
  const observed = await c.read();
  assert.equal(observed.data.field, "massageLevel");
  assert.equal(observed.data.valueRaw, 7);
  assert.deepEqual(observed.data.extensions, Uint8Array.of(42));
  await c.close();
  const q = lemPeer({ hold: true }),
    d = l.createViatomLem({ ...q.options, timeoutMs: 20 });
  await d.ready;
  await assert.rejects(d.getInfo(), (e) => e.code === "deadline");
  await d.close();
  q.state.held();
  assert.equal(d.stats().queuedFrames, 0);
  const z = lemPeer({ hold: true }),
    abort = new AbortController(),
    e = l.createViatomLem({ ...z.options, signal: abort.signal });
  await e.ready;
  const wait = e.getBattery();
  await tick();
  abort.abort();
  await assert.rejects(wait);
  await e.close();
  assert.deepEqual(
    z.state.calls.map((b) => b[5]),
    [2],
  );
});
test("selected links,cross-family owners and forced-close quarantine share the canonical GATT lifetime", async () => {
  const p = lemPeer();
  p.link.id = "other";
  const c = l.createViatomLem(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
  const q = lemPeer(),
    d = l.createViatomLem(q.options);
  await d.ready;
  const e = a.createViatomAd5({ ...q.options, profile: "vtm-ad5-sdk139" });
  await assert.rejects(e.ready, (x) => x.code === "ownership");
  await e.close();
  assert.equal(q.state.closeCalls, 0);
  q.link.close = async () => ({ forced: true });
  assert.equal((await d.close()).forced, true);
  const f = l.createViatomLem(q.options);
  await assert.rejects(f.ready, (x) => x.code === "ownership");
  await f.close();
});
test("unsupported setup/identity/sensor/actuation and wrong selected mappings reject before I/O", () => {
  const p = lemPeer();
  for (const extra of [
    { profile: "lem" },
    { expectedSerial: "x" },
    { startup: "info" },
    { pollIntervalMs: 100 },
    { sampleRateHz: 50 },
    { heatMode: true },
    { massageTime: 1 },
    { maxFrameBytes: 265 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
  ])
    assert.throws(() => l.createViatomLem({ ...p.options, ...extra }));
  for (const mapping of [{}, { ppg: true }, { profile: false }])
    assert.throws(() => l.viatomLemDevice(mapping, p.options));
  assert.equal(p.state.calls.length, 0);
});
