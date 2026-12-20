import test from "node:test";
import assert from "node:assert/strict";
import * as l from "../dist/local/viatom/lpm311.js";
import * as all from "../dist/local/viatom.js";
import * as a from "../dist/local/viatom/ad5.js";
import { createHealthApi, healthGetters } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { lpm311Record, lpm311Peer } from "./fixtures/viatom-lpm311.mjs";
const parse = (raw) =>
    l.decodeViatomLpm311Data(l.createViatomLpm311Decoder().push(raw)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("LPM311 SDK78 canonical exports,duplexFFE1 route and exact finite ASCII data request", () => {
  assert.strictEqual(l.createViatomLpm311, all.createViatomLpm311);
  assert.strictEqual(l.ViatomError, a.ViatomError);
  assert.equal(healthGetters.lipids, "getLipids");
  assert.equal(
    l.viatomLpm311Gatt.service,
    "0000ffe0-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(
    l.viatomLpm311Gatt.command,
    "0000ffe1-0000-1000-8000-00805f9b34fb",
  );
  assert.equal(l.viatomLpm311Gatt.command, l.viatomLpm311Gatt.response);
  assert.ok(Object.isFrozen(l.viatomLpm311Gatt));
  assert.equal(
    Buffer.from(l.encodeViatomLpm311DataRequest()).toString("hex"),
    "636f6e6e656374",
  );
});
test("fixed44 no-header framing preserves every split/coalescence/duplicate and all44 opaque raw bytes", () => {
  const frames = [
      lpm311Record(),
      lpm311Record({ user: "def" }),
      new Uint8Array(44),
    ],
    raw = Uint8Array.from(frames.flatMap((b) => [...b]));
  for (let i = 0; i <= raw.length; i++) {
    const d = l.createViatomLpm311Decoder(),
      out = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      out.map((f) => f.raw),
      frames,
    );
    assert.deepEqual(
      out.map((f) => f.payload),
      frames,
    );
    assert.ok(
      out.every((f) => f.integrity === "size-only-no-header-or-checksum"),
    );
    assert.equal(d.finish().frames, 3);
    d.reset();
    assert.equal(d.push(frames[0]).length, 1);
  }
});
test("all65536 source words keep strict hexadecimal/signed values,unit scaling and separate SDK LDL/ratio calculations", () => {
  const decoder = l.createViatomLpm311Decoder();
  for (let n = 0; n < 65536; n++) {
    const h = n + 1,
      t = 65535 - n,
      hex = (x) => x.toString(16).padStart(8, "0"),
      unit = String(n & 1),
      r = l.decodeViatomLpm311Data(
        decoder.push(
          lpm311Record({
            cholesterol: hex(n),
            hdl: hex(h),
            triglycerides: hex(t),
            unit,
          }),
        )[0],
      ),
      scale = unit === "0" ? 100 : 1,
      c = n / scale,
      hv = h / scale,
      tv = t / scale;
    assert.equal(r.reported.cholesterol.word, n);
    assert.equal(r.reported.hdl.value, hv);
    assert.equal(r.reported.triglycerides.value, tv);
    assert.equal(r.sdk.cholesterol, c);
    assert.equal(
      r.sdk.calculatedLdl,
      n === 0 || t === 0 ? 0 : c - hv - tv / (unit === "0" ? 2.2 : 5),
    );
    const ranges =
      unit === "0" ? [2.59, 12.93, 0.39, 2.59] : [100, 500, 15, 100];
    assert.equal(
      r.sdk.calculatedCholesterolHdlRatio,
      n === 0 ||
        c < ranges[0] ||
        c > ranges[1] ||
        hv < ranges[2] ||
        hv > ranges[3]
        ? 0
        : c / hv,
    );
  }
});
test("lowercase-first-f sentinel,uppercase signed32 and malformed permissive SDK hex remain separate from strict values", () => {
  const missing = parse(lpm311Record({ cholesterol: "f0000001" }));
  assert.equal(missing.reported.cholesterol.sourceMissing, true);
  assert.equal(missing.reported.cholesterol.word, 4026531841);
  assert.equal(missing.reported.cholesterol.value, null);
  assert.equal(missing.sdk.cholesterol, 0);
  assert.deepEqual(missing.sdk.display.cholesterol, {
    kind: "below",
    threshold: 100,
  });
  const upper = parse(lpm311Record({ cholesterol: "FFFFFFFF" }));
  assert.equal(upper.reported.cholesterol.word, 4294967295);
  assert.equal(upper.reported.cholesterol.signedWord, -1);
  assert.equal(upper.reported.cholesterol.value, -1);
  assert.equal(upper.sdk.cholesterol, -1);
  const invalid = parse(lpm311Record({ cholesterol: "zz000001" }));
  assert.equal(invalid.reported.cholesterol.word, null);
  assert.equal(invalid.reported.cholesterol.value, null);
  assert.equal(invalid.sdk.cholesterol, -285212671);
  const raw = lpm311Record();
  raw[15] = 255;
  assert.equal(parse(raw).sdk.cholesterol, null);
});
test("unknown/malformed unit and calendar fields preserve text/nulls,source zero fallback and local-civil validity", () => {
  for (const unit of ["2", "9", "x"]) {
    const d = parse(lpm311Record({ unit, date: "xxxx1301329960" }));
    assert.equal(d.unit, null);
    assert.equal(d.reported.cholesterol.value, null);
    assert.equal(d.calendar.year, null);
    assert.equal(d.calendar.valid, false);
    assert.equal(d.sdk.calendar.year, 0);
    assert.equal(d.sdk.unitCode, unit === "x" ? 0 : Number(unit));
    assert.equal(d.sdk.cholesterol, unit === "x" ? 2 : 200);
    assert.equal(d.sdk.calculatedLdl, unit === "x" ? 2 - 0.5 - 1 / 2.2 : 0);
  }
  assert.equal(parse(lpm311Record()).calendar.valid, true);
  assert.equal(
    parse(lpm311Record({ date: "20230229123456" })).calendar.valid,
    false,
  );
  assert.equal(
    parse(lpm311Record({ date: "00000101000000" })).calendar.valid,
    false,
  );
});
test("source display thresholds and zero/negative LDL/ratio behavior stay tagged as SDK outputs", () => {
  const below = parse(
    lpm311Record({
      cholesterol: "00000063",
      hdl: "0000000E",
      triglycerides: "0000002C",
    }),
  );
  assert.deepEqual(below.sdk.display.cholesterol, {
    kind: "below",
    threshold: 100,
  });
  assert.deepEqual(below.sdk.display.hdl, { kind: "below", threshold: 15 });
  assert.deepEqual(below.sdk.display.triglycerides, {
    kind: "below",
    threshold: 45,
  });
  assert.deepEqual(below.sdk.display.calculatedCholesterolHdlRatio, {
    kind: "missing",
  });
  const above = parse(
    lpm311Record({
      cholesterol: "000001F5",
      hdl: "00000065",
      triglycerides: "0000028B",
    }),
  );
  assert.deepEqual(above.sdk.display.cholesterol, {
    kind: "above",
    threshold: 500,
  });
  assert.deepEqual(above.sdk.display.hdl, { kind: "above", threshold: 100 });
  assert.deepEqual(above.sdk.display.triglycerides, {
    kind: "above",
    threshold: 650,
  });
  const normal = parse(lpm311Record());
  assert.equal(normal.sdk.calculatedLdl, 130);
  assert.deepEqual(normal.sdk.display.calculatedLdl, {
    kind: "value",
    value: 130,
  });
  assert.equal(normal.sdk.calculatedCholesterolHdlRatio, 4);
});
test("strict user UTF8,raw3bytes and Java edge trim keep BOM/NBSP/invalid source distinctions", () => {
  for (const user of [
    Uint8Array.of(0, 65, 32),
    Uint8Array.of(239, 187, 191),
    Uint8Array.of(194, 160, 65),
    Uint8Array.of(255, 65, 0),
  ]) {
    const d = parse(lpm311Record({ user }));
    assert.deepEqual(d.userRaw, user);
    if (user[0] === 0) assert.equal(d.user, "A");
    if (user[0] === 239) assert.equal(d.user, "\ufeff");
    if (user[0] === 194) assert.equal(d.user, "\u00a0A");
    if (user[0] === 255) {
      assert.equal(d.user, null);
      assert.equal(d.sdk.user, "\ufffdA");
    }
  }
});
test("partial/oversized input,per-push cap,finish/reset and mismatched frame policy reject without false header checks", () => {
  const d = l.createViatomLpm311Decoder();
  d.push(lpm311Record().slice(0, 43));
  assert.equal(d.bufferedBytes, 43);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(new Uint8Array()));
  d.reset();
  d.push(lpm311Record());
  assert.equal(d.finish().frames, 1);
  assert.throws(() => d.push(lpm311Record()));
  assert.throws(() =>
    l.createViatomLpm311Decoder().push(new Uint8Array(65537)),
  );
  assert.throws(() =>
    l.createViatomLpm311Decoder().push(new Uint8Array(44 * 257)),
  );
  assert.throws(() =>
    l.decodeViatomLpm311Data({ family: "other", raw: lpm311Record() }),
  );
});
test("granted duplex GATT passive setup,explicit source write and typed source reports use one native cursor", async () => {
  const p = lpm311Peer(),
    g = gattFixture("oxy2", l.viatomLpm311Gatt, { peer: p }),
    c = l.createViatomLpm311(g.options);
  await c.ready;
  assert.deepEqual(g.requested, Object.values(l.viatomLpm311Gatt).slice(0, 3));
  assert.equal(p.state.calls.length, 0);
  const receipt = await c.requestData();
  assert.equal(receipt.acknowledgement, "not-provided");
  assert.equal(receipt.acquisitionComplete, false);
  const r = await c.read();
  assert.equal(r.source.connectionId, "lpm311-fixture");
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(r.data.unit, "mg/dL");
  assert.equal(r.data.sdk.calculatedLdl, 130);
  assert.equal(c.metadata().sdkModelId, 78);
  assert.equal(c.metadata().transferCompletion, "not-established");
  assert.equal(await c.read(), null);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
});
test("common getLipids/events/profile retain full panel,calculated/raw distinction,local clock and native tools", async () => {
  const p = lpm311Peer(),
    d = createHealthApi({
      analyzer: l.viatomLpm311Device(
        { lipids: true, events: true, profile: true },
        { ...p.options, startup: "request-data" },
      ),
    }).device("analyzer");
  await d.start({});
  const r = await d.getLipids();
  assert.equal(r.data.lipids.reported.cholesterol.value, 200);
  assert.equal(r.data.lipids.sdk.calculatedLdl, 130);
  assert.equal(r.raw.frame.raw.length, 44);
  assert.equal(
    r.data.lipids.calendar.clockBasis,
    "device-local-civil-unspecified-zone",
  );
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 78);
  p.emit({ unit: "9" });
  assert.equal((await d.getEvents()).raw.data.unit, null);
  for (let i = 0; i < 65; i++) p.emit();
  assert.equal((await d.api.connection().readBatch()).length, 64);
  assert.equal((await d.api.connection().readBatch()).length, 1);
  assert.equal("specific" in d, false);
  assert.equal((await d.getGlucose()).status, "unsupported");
  await d.disconnect();
  assert.equal(p.state.calls.length, 1);
});
test("exact retained array/UTF16 charges,ring wrap,partial close and batch validation release retention", async () => {
  const p = lpm311Peer(),
    c = l.createViatomLpm311({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 225,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emit();
    assert.equal(c.stats().queuedBytes, 225);
    assert.equal((await c.read()).index, i);
  }
  for (const n of [0, 257, NaN, 1.5]) await assert.rejects(c.readBatch(n));
  assert.equal(c.closed, false);
  p.emit();
  p.emitRaw(lpm311Record().slice(0, 10));
  const end = c.close();
  assert.strictEqual(end, c.close());
  const r = await end;
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.partialBytes, 10);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(c.stats().pendingBytes, 0);
});
test("byte/count/chunk faults clear prior records without native query/retry/stop", async () => {
  for (const options of [
    { maxBufferedBytes: 224 },
    { maxBufferedFrames: 1 },
    { badChunk: true },
  ]) {
    const p = lpm311Peer(),
      c = l.createViatomLpm311({ ...p.options, ...options });
    await c.ready;
    p.emit();
    if (options.maxBufferedFrames) p.emit();
    if (options.badChunk) p.emitRaw(new Uint8Array(65537));
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
    assert.equal(p.state.calls.length, 0);
  }
});
test("source delay,default1000ms,busy/deadline/abort fence writes and no-ACK request does not await records", async () => {
  const p = lpm311Peer({ reply: false }),
    c = l.createViatomLpm311({ ...p.options, requestDelayMs: 20 });
  await c.ready;
  const pending = c.requestData();
  await tick();
  assert.equal(p.state.calls.length, 0);
  await assert.rejects(c.requestData(), (e) => e.code === "busy");
  assert.equal((await pending).command, "connect");
  assert.equal(await c.read(), null);
  await c.close();
  const q = lpm311Peer(),
    d = l.createViatomLpm311({
      ...q.options,
      requestDelayMs: 100,
      timeoutMs: 20,
    });
  await d.ready;
  await assert.rejects(d.requestData(), (e) => e.code === "deadline");
  await d.close();
  assert.equal(q.state.calls.length, 0);
  const z = lpm311Peer(),
    abort = new AbortController(),
    e = l.createViatomLpm311({
      ...z.options,
      requestDelayMs: 100,
      signal: abort.signal,
    });
  await e.ready;
  const wait = e.requestData();
  await tick();
  abort.abort();
  await assert.rejects(wait);
  await e.close();
  assert.equal(z.state.calls.length, 0);
  const f = l.createViatomLpm311({
    ...lpm311Peer().options,
    requestDelayMs: undefined,
  });
  await f.ready;
  assert.equal(f.metadata().requestDelayMs, 1000);
  await f.close();
});
test("selected host pin,cross-family ownership and forced-close quarantine share canonical link lifetime", async () => {
  const p = lpm311Peer();
  p.link.id = "other";
  const c = l.createViatomLpm311(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
  const q = lpm311Peer(),
    d = l.createViatomLpm311(q.options);
  await d.ready;
  const other = a.createViatomAd5({ ...q.options, profile: "vtm-ad5-sdk139" });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(q.state.closeCalls, 0);
  q.link.close = async () => ({ forced: true });
  assert.equal((await d.close()).forced, true);
  const f = l.createViatomLpm311(q.options);
  await assert.rejects(f.ready, (e) => e.code === "ownership");
  await f.close();
});
test("unsupported source profiles,identity,polls/clock/completion claims and wrong mappings reject before I/O", () => {
  const p = lpm311Peer();
  for (const extra of [
    { profile: "auto" },
    { startup: "stream" },
    { requestDelayMs: -1 },
    { expectedSerial: "x" },
    { pollIntervalMs: 100 },
    { setTime: true },
    { recordCount: 5 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
  ])
    assert.throws(() => l.createViatomLpm311({ ...p.options, ...extra }));
  for (const m of [{}, { glucose: true }, { lipids: false }])
    assert.throws(() => l.viatomLpm311Device(m, p.options));
  assert.equal(p.state.calls.length, 0);
});
