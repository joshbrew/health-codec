import test from "node:test";
import assert from "node:assert/strict";
import * as b from "../dist/local/viatom/bioland.js";
import * as all from "../dist/local/viatom.js";
import * as ap from "../dist/local/viatom/ap20.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  biolandPeer,
  biolandClock,
  biolandInfo,
  biolandGlucose,
  biolandFrame,
} from "./fixtures/viatom-bioland.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  frame = (id, p) =>
    b.createViatomBiolandDecoder().push(biolandFrame(id, p))[0],
  decode = (id, p) => b.decodeViatomBiolandData(frame(id, p));
test("selected SDK139 GATT uses1001 and never silently aliases conflicting manufacturer1003;public identity is canonical", () => {
  assert.strictEqual(b.createViatomBioland, all.createViatomBioland);
  assert.strictEqual(b.ViatomError, ap.ViatomError);
  assert.ok(Object.isFrozen(b.viatomBiolandGatt));
  assert.equal(
    b.viatomBiolandGatt.service,
    "00001000-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    b.viatomBiolandGatt.command,
    "00001001-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    b.viatomBiolandGatt.response,
    "00001002-0000-1000-8000-00805f9b34fb",
  );
});
test("explicit six-byte clock requests match independent sum-plus2 vectors;no ambient or clock-free query exists", () => {
  for (const [op, id] of [
    ["info", 0],
    ["glucose", 3],
  ]) {
    const h = [90, 10, id, 24, 2, 29, 23, 59, 58],
      expected = [...h, (h.reduce((a, b) => a + b, 0) + 2) % 256];
    assert.deepEqual(
      [...b.encodeViatomBiolandRequest(op, biolandClock)],
      expected,
    );
  }
  for (const clock of [
    undefined,
    {},
    { ...biolandClock, year: 1999 },
    { ...biolandClock, year: 2256 },
    { ...biolandClock, year: 2023 },
    { ...biolandClock, second: 60 },
    { ...biolandClock, month: NaN },
    { ...biolandClock, day: 1.5 },
  ])
    assert.throws(() => b.encodeViatomBiolandRequest("info", clock));
  assert.throws(() => b.encodeViatomBiolandRequest("reset", biolandClock));
});
test("strict255-byte bounded framer supports every split/coalescence,finish/reset and fails closed on corruption", () => {
  const packets = [
      biolandFrame(0, biolandInfo()),
      biolandFrame(3, biolandGlucose()),
      biolandFrame(2, Uint8Array.of(165, 5)),
      biolandFrame(5),
      biolandFrame(9, Uint8Array.of(255)),
    ],
    raw = Uint8Array.from(packets.flatMap((x) => [...x]));
  for (let i = 0; i <= raw.length; i++) {
    const d = b.createViatomBiolandDecoder(),
      rows = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      rows.map((x) => x.raw),
      packets,
    );
    assert.equal(d.finish().frames, 5);
    assert.throws(() => d.push(new Uint8Array()));
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
  const d = b.createViatomBiolandDecoder();
  d.push(raw.slice(0, 2));
  assert.equal(d.bufferedBytes, 2);
  assert.throws(() => d.finish());
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  const bad = packets[0].slice();
  bad[bad.length - 1] ^= 1;
  assert.throws(() => d.push(bad));
  assert.throws(() => d.push(raw));
  d.reset();
  assert.equal(d.push(raw).length, 5);
  for (const raw of [
    Uint8Array.of(90),
    Uint8Array.of(85, 3),
    new Uint8Array(65537),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...biolandFrame(5)]).flat(),
    ),
  ])
    assert.throws(() => b.createViatomBiolandDecoder().push(raw));
  const max = biolandFrame(77, new Uint8Array(251));
  assert.equal(b.createViatomBiolandDecoder().push(max)[0].payload.length, 251);
  assert.throws(() =>
    b.decodeViatomBiolandData({ ...frame(5), family: "ap20" }),
  );
});
test("all65536 glucose words preserve native mg/dL,exact markers and separate SDK float division without clipping", () => {
  for (let n = 0; n < 65536; n++) {
    const d = decode(3, biolandGlucose(n));
    assert.equal(d.valueMgDl, n);
    assert.equal(d.valueMmolL, n / 18);
    assert.equal(d.sdkValueMmolL, Math.fround(n / 18));
    assert.equal(
      d.documentedBoundary,
      n === 18 ? "lo-marker" : n === 707 ? "hi-marker" : null,
    );
    assert.equal(d.reservedRaw, 165);
    assert.deepEqual([...d.extensions], [90]);
  }
});
test("all raw INFO/countdown bytes retain unknown customer/device/battery codes,decimal versions and exact serial bytes", () => {
  for (let n = 0; n < 256; n++) {
    const info = Uint8Array.of(n, n, n, n, n, 32, 65, 0, 32),
      d = b.decodeViatomBiolandInfo(info),
      c = decode(2, Uint8Array.of(n, n, 165));
    assert.equal(d.sdkVersion, String(n).split("").join("."));
    assert.equal(d.customerTypeRaw, n);
    assert.equal(d.deviceTypeRaw, n);
    assert.equal(d.deviceCodeRaw, n);
    assert.equal(d.batteryRaw, n);
    assert.equal(d.batteryOutsideDocumentedRange, n > 100);
    assert.equal(d.serial, "A");
    assert.deepEqual([...d.serialBytes], [32, 65, 0, 32]);
    assert.equal(c.prefixRaw, n);
    assert.equal(c.valueRaw, n);
    assert.deepEqual([...c.extensions], [165]);
  }
  assert.equal(b.decodeViatomBiolandInfo(biolandInfo()).serial, null);
  for (const [bytes, text] of [
    [new Uint8Array(), ""],
    [Uint8Array.of(0xc2, 0xa0, 65, 0xc2, 0xa0), "\u00a0A\u00a0"],
    [Uint8Array.of(0xef, 0xbb, 0xbf, 65), "\ufeffA"],
  ]) {
    const d = b.decodeViatomBiolandInfo(
      Uint8Array.of(1, 0, 100, 2, 0, ...bytes),
    );
    assert.equal(d.serial, text);
  }
});
test("binary minute-civil calendar retains invalid values and byte5 without inventing seconds or UTC", () => {
  for (const [date, valid] of [
    [[24, 2, 29, 23, 59], true],
    [[23, 2, 29, 1, 0], false],
    [[100, 2, 29, 0, 0], false],
    [[0, 2, 29, 0, 0], true],
    [[255, 12, 31, 23, 59], true],
    [[24, 13, 1, 0, 0], false],
    [[24, 1, 1, 24, 0], false],
    [[24, 1, 1, 0, 60], false],
  ]) {
    const d = decode(3, biolandGlucose(100, date, 255));
    assert.equal(d.year, 2000 + date[0]);
    assert.equal(d.calendarValid, valid);
    assert.equal(d.reservedRaw, 255);
    assert.equal(d.second, undefined);
    assert.equal(d.utcMs, undefined);
    assert.equal(d.clockBasis, "device-civil-minute");
  }
});
test("short known prefixes fail;no-data and handshake preserve all bodies without fabricated success or acquisition status", () => {
  for (const [id, n] of [
    [0, 5],
    [3, 8],
    [2, 2],
  ])
    for (let i = 0; i < n; i++)
      assert.throws(() => decode(id, new Uint8Array(i)));
  for (const [id, kind] of [
    [5, "no-data"],
    [9, "handshake"],
    [77, "opaque"],
  ]) {
    const d = decode(id, Uint8Array.of(165, 255));
    assert.equal(d.kind, kind);
    assert.deepEqual([...d.raw], [165, 255]);
    assert.equal(d.success, undefined);
  }
});
test("passive native startup is zero-write on structural browser/Capacitor GATT;INFO caching/pins and source snapshots remain distinct", async () => {
  const p = biolandPeer(),
    g = gattFixture("oxy2", b.viatomBiolandGatt, { peer: p }),
    c = b.createViatomBioland(g.options);
  await c.ready;
  assert.equal(p.requests.length, 0);
  assert.equal(c.metadata().info, undefined);
  assert.equal(c.metadata().identity, "selected-link");
  assert.deepEqual(g.requested, Object.values(b.viatomBiolandGatt).slice(0, 3));
  p.emit(0, biolandInfo());
  const info = await c.read();
  assert.equal(info.data.kind, "info");
  assert.equal(c.metadata().sdkModelId, 82);
  assert.equal(c.metadata().automaticClockGeneration, false);
  assert.equal(
    c.metadata().gattConflict,
    "SDK1.3.9-write1001-vs-manufacturer-readme1003",
  );
  const m = c.metadata();
  m.info.raw.fill(0);
  assert.deepEqual(c.metadata().info.raw, biolandInfo());
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("opt-in INFO startup and native query clocks/pins are snapshotted before I/O and never replaced with host time", async () => {
  const p = biolandPeer(),
    clock = { ...biolandClock },
    pin = biolandInfo(),
    c = b.createViatomBioland({
      ...p.options,
      expectedInfoPayload: pin,
      startupInfoClock: clock,
    });
  clock.year = 2001;
  pin.fill(0);
  p.link.maxWriteBytes = 1;
  await c.ready;
  assert.equal(c.metadata().identity, "selected-link-info-pin");
  assert.deepEqual(
    p.requests[0],
    b.encodeViatomBiolandRequest("info", biolandClock),
  );
  assert.ok(p.writes.every((x) => x.length === 1));
  assert.equal(c.metadata().info.sdkVersion, "2.5.5");
  const r = await c.getInfo({ ...biolandClock, year: 2025, day: 28 });
  assert.equal(r.requestClock.year, 2025);
  assert.equal(r.data.batteryRaw, 100);
  assert.equal(r.frame.command, 0);
  await c.close();
});
test("explicit native glucose accepts a fresh03 result or05 no-data,not queued replay;countdown remains FIFO", async () => {
  for (const noData of [false, true]) {
    const p = biolandPeer({
        respond: (q) => {
          if (q.command === 3) {
            q.emit(2, Uint8Array.of(255, 5));
            q.emit(
              noData ? 5 : 3,
              noData ? Uint8Array.of(255) : biolandGlucose(123),
            );
            return { noReply: true };
          }
        },
      }),
      c = b.createViatomBioland(p.options);
    await c.ready;
    p.emit(3, biolandGlucose(99));
    const r = await c.getGlucose(biolandClock);
    assert.equal(r.reading.data.kind, noData ? "no-data" : "glucose");
    if (!noData) assert.equal(r.reading.data.valueMgDl, 123);
    assert.equal(r.correlation, "host-request-window");
    assert.deepEqual(
      r.request,
      b.encodeViatomBiolandRequest("glucose", biolandClock),
    );
    assert.equal((await c.read()).data.valueMgDl, 99);
    assert.equal((await c.read()).data.kind, "countdown");
    assert.equal(await c.read(), null);
    await c.close();
  }
});
test("familiar passive glucose/events/profile getters expose native variants and hints without requests or replay", async () => {
  const p = biolandPeer(),
    d = createHealthApi({
      meter: b.viatomBiolandDevice(
        { glucose: true, events: true, profile: true },
        p.options,
      ),
    }).device("meter");
  await d.start({});
  assert.equal(p.requests.length, 0);
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 82);
  p.emit(3, biolandGlucose());
  const g = await d.getGlucose();
  assert.equal(g.data.glucose.valueMgDl, 707);
  assert.equal(g.data.glucose.documentedBoundary, "hi-marker");
  assert.equal(g.raw.source.targetUserId, p.options.source.targetUserId);
  assert.equal(g.raw.clockBasis, "host-receipt");
  assert.equal(g.data.glucose.clockBasis, "device-civil-minute");
  p.emit(5, Uint8Array.of(255));
  assert.equal((await d.getGlucose()).data.glucose.kind, "no-data");
  p.emit(2, Uint8Array.of(255, 4));
  const e = await d.getEvents();
  assert.equal(e.raw.data.valueRaw, 4);
  assert.equal(e.data.events.data.events[0].code.value, 2);
  assert.equal(p.requests.length, 0);
  assert.equal(d.api.connection().metadata().profile, "bioland-bgm-sdk139");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("packet/backing-byte ring limits enforce exact admission,wrap without replay and erase on close/fault", async () => {
  const p = biolandPeer(),
    c = b.createViatomBioland({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 32,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emit(3, biolandGlucose(i));
    assert.equal(c.stats().queuedBytes, 32);
    assert.equal((await c.read()).data.valueMgDl, i);
    assert.equal(c.stats().queuedBytes, 0);
  }
  p.emit(5);
  p.emitRaw(Uint8Array.of(85, 4));
  const a = c.close(),
    again = c.close();
  assert.strictEqual(a, again);
  const close = await a;
  assert.equal(close.partialBytes, 2);
  assert.equal(close.discardedFrames, 1);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(c.stats().queuedBytes, 0);
  for (const extra of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 31 }]) {
    const p = biolandPeer(),
      c = b.createViatomBioland({ ...p.options, ...extra });
    await c.ready;
    p.emit(3, biolandGlucose());
    if (extra.maxBufferedFrames) p.emit(5);
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(c.stats().queuedFrames, 0);
    await c.close();
  }
});
test("native INFO and selected link pin mismatches fail closed;malformed live or bad checksums never become readings", async () => {
  for (const fault of ["info", "link"]) {
    const p = biolandPeer();
    if (fault === "link") p.link.id = "other";
    const c = b.createViatomBioland({
      ...p.options,
      expectedInfoPayload: Uint8Array.of(1, 2, 3, 4, 5),
      startupInfoClock: biolandClock,
    });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    await c.close();
  }
  for (const fault of ["info", "glucose", "countdown", "checksum"]) {
    const p = biolandPeer(),
      c = b.createViatomBioland(p.options);
    await c.ready;
    if (fault === "checksum") {
      const a = biolandFrame(5);
      a[a.length - 1] ^= 1;
      p.emitRaw(a);
    } else
      p.emit(
        fault === "info" ? 0 : fault === "glucose" ? 3 : 2,
        new Uint8Array(),
      );
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "format");
    await c.close();
  }
});
test("invalid profiles,clock choices,pins,limits and unsupported common metrics reject before native writes", async () => {
  const p = biolandPeer();
  for (const extra of [
    { profile: "bioland-bgm-readme" },
    { expectedDeviceId: "" },
    { expectedInfoPayload: new Uint8Array(4) },
    { startupInfoClock: {} },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { maxBufferedBytes: 4194305 },
  ])
    assert.throws(() => b.createViatomBioland({ ...p.options, ...extra }));
  for (const m of [{}, { glucose: false }, { heartRate: true }])
    assert.throws(() => b.viatomBiolandDevice(m, p.options));
  assert.equal(p.requests.length, 0);
  const c = b.createViatomBioland(p.options);
  await c.ready;
  await assert.rejects(c.getInfo());
  await assert.rejects(c.getGlucose({ ...biolandClock, second: 60 }));
  assert.equal(p.requests.length, 0);
  await c.close();
});
test("demand deadlines,busy,abort and shared ownership/forced-close quarantine settle through canonical lifetime", async () => {
  const p = biolandPeer({ respond: () => ({ noReply: true }) }),
    c = b.createViatomBioland({ ...p.options, timeoutMs: 40 });
  await c.ready;
  const pending = c.getGlucose(biolandClock);
  await tick();
  await assert.rejects(c.getInfo(biolandClock), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = biolandPeer({ respond: () => ({ noReply: true }) }),
    d = b.createViatomBioland({ ...q.options, signal: a.signal });
  await d.ready;
  const wait = d.getGlucose(biolandClock);
  await tick();
  a.abort();
  await assert.rejects(wait);
  await d.close();
  assert.equal(d.stats().queuedBytes, 0);
  const x = biolandPeer(),
    first = b.createViatomBioland(x.options);
  await first.ready;
  const second = all.createViatomBioland(x.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(x.state.closeCalls, 0);
  x.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = b.createViatomBioland(x.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
