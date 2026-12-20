import test from "node:test";
import assert from "node:assert/strict";
import * as f from "../dist/local/viatom/fhr666.js";
import * as all from "../dist/local/viatom.js";
import * as m from "../dist/local/viatom/md1000.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  fhr666Frame,
  fhr666Info,
  fhr666Peer,
} from "./fixtures/viatom-fhr666.mjs";
const parse = (b) =>
    f.decodeViatomFhr666Data(f.createViatomFhr666Decoder().push(b)[0]),
  tick = () => new Promise((r) => setTimeout(r, 0));
test("FHR666 SDK28 has exact AE GATT and canonical isolated/aggregate identity without native writer", () => {
  assert.strictEqual(f.createViatomFhr666, all.createViatomFhr666);
  assert.strictEqual(f.ViatomError, m.ViatomError);
  assert.deepEqual(Object.values(f.viatomFhr666Gatt).slice(0, 3), [
    "0000ae30-0000-1000-8000-00805f9b34fb",
    "0000ae01-0000-1000-8000-00805f9b34fb",
    "0000ae02-0000-1000-8000-00805f9b34fb",
  ]);
  assert.ok(Object.isFrozen(f.viatomFhr666Gatt));
  assert.equal(f.encodeViatomFhr666Request, undefined);
});
test("all12bit source lengths retain high flags/raw trailers and source15 extra byte without checksum/PCM invention", () => {
  for (let length = 3; length < 4096; length++) {
    const size = 4 + length + (length === 15 ? 1 : 0),
      payload = Uint8Array.from(
        { length: size - 7 },
        (_, i) => (i + length) & 255,
      ),
      raw = fhr666Frame(10, payload, { declaredLength: length, flags: 240 }),
      d = f.createViatomFhr666Decoder(),
      frame = d.push(raw)[0];
    assert.equal(frame.raw.length, size);
    assert.equal(frame.declaredLengthRaw, length);
    assert.equal(frame.lengthFlagsRaw, 240);
    assert.equal(frame.length15ExtraByte, length === 15);
    assert.deepEqual(frame.payload, payload);
    assert.deepEqual(frame.trailerRaw, Uint8Array.of(18, 52));
    assert.deepEqual(f.decodeViatomFhr666Data(frame).raw, payload);
    assert.equal(d.finish().frames, 1);
  }
});
test("every split/coalesced packet handles special length15,embedded headers,duplicate and empty audio in order", () => {
  const rows = [
      fhr666Info(),
      fhr666Frame(10, Uint8Array.of(165, 90, 0, 255, 128)),
      fhr666Frame(10),
      fhr666Info(),
    ],
    raw = Uint8Array.from(rows.flatMap((b) => [...b]));
  for (let i = 0; i <= raw.length; i++) {
    const d = f.createViatomFhr666Decoder(),
      frames = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      frames.map((f) => f.raw),
      rows,
    );
    assert.equal(d.finish().frames, 4);
    d.reset();
    assert.equal(d.push(rows[0]).length, 1);
  }
});
test("all65536 status scalar pairs preserve source values/range flags,unparsed bytes and name projection", () => {
  for (let n = 0; n < 65536; n++) {
    const hr = n & 255,
      volume = n >>> 8,
      strength = (volume ^ 85) & 255,
      battery = (hr ^ 170) & 255,
      d = parse(fhr666Info(hr, volume, strength, battery));
    assert.equal(d.kind, "info");
    assert.equal(d.heartRateRaw, hr);
    assert.equal(d.volumeRaw, volume);
    assert.equal(d.strengthRaw, strength);
    assert.equal(d.batteryLevelRaw, battery);
    assert.deepEqual(d.outsideDocumentedRange, {
      heartRate: hr < 60 || hr > 240,
      volume: volume > 6,
      strength: strength > 2,
      battery: battery > 6,
    });
    assert.equal(d.unparsedPrefixRaw, 99);
    assert.deepEqual(d.unparsedMiddle, Uint8Array.of(165, 90));
    assert.deepEqual(d.extensions, Uint8Array.of(222, 173));
    assert.equal(d.batteryPercent, undefined);
  }
});
test("all256 byte-to-Java-char values retain four exact name bytes without UTF8 decoding or trimming", () => {
  for (let n = 0; n < 256; n++) {
    const bytes = Uint8Array.of(n, 255 - n, 0, 128),
      d = parse(fhr666Info(123, 6, 2, 6, bytes));
    assert.deepEqual(d.deviceNameBytes, bytes);
    assert.equal(d.deviceName.length, 4);
    assert.deepEqual(
      [...d.deviceName].map((c) => c.charCodeAt(0)),
      [...bytes].map((b) => (b < 128 ? b : b + 65280)),
    );
    assert.equal(d.deviceNameEncoding, "sdk-signed-byte-java-char");
  }
});
test("unknown commands/short info remain opaque and all audio bytes retain unknown native encoding/rate/channels", () => {
  for (let cmd = 0; cmd < 256; cmd++) {
    const data = parse(fhr666Frame(cmd, Uint8Array.of(255, 0, 128)));
    if (cmd === 10) {
      assert.equal(data.kind, "audio");
      assert.equal(data.encoding, "unspecified");
      assert.equal(data.sampleRateHz, null);
      assert.equal(data.channels, null);
    } else {
      assert.equal(data.kind, "opaque");
      assert.equal(data.reason, cmd === 4 ? "short-info" : "unknown-command");
      assert.equal(data.command, cmd);
    }
    assert.deepEqual(data.raw, Uint8Array.of(255, 0, 128));
  }
  assert.equal(parse(fhr666Frame(10)).raw.length, 0);
});
test("strict framing,input/frame caps,incomplete length15 and reset/finish fail visibly without speculative resync", () => {
  for (const bytes of [
    Uint8Array.of(0),
    Uint8Array.of(165, 0),
    Uint8Array.of(165, 90, 0, 2),
    new Uint8Array(65537),
    Uint8Array.from(
      Array.from({ length: 257 }, () => [...fhr666Frame(10)]).flat(),
    ),
  ])
    assert.throws(() => f.createViatomFhr666Decoder().push(bytes));
  const d = f.createViatomFhr666Decoder();
  d.push(fhr666Info().slice(0, -1));
  assert.equal(d.bufferedBytes, 19);
  assert.throws(() => d.finish());
  assert.throws(() => d.push(new Uint8Array()));
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  d.push(fhr666Info());
  d.finish();
  assert.throws(() => d.push(new Uint8Array()));
  assert.throws(() => f.createViatomFhr666Decoder(19).push(fhr666Info()));
  for (const max of [6, 4100, NaN, 7.5])
    assert.throws(() => f.createViatomFhr666Decoder(max));
  const frame = f.createViatomFhr666Decoder().push(fhr666Info())[0];
  assert.throws(() =>
    f.decodeViatomFhr666Data({ ...frame, declaredLengthRaw: 16 }),
  );
  assert.throws(() =>
    f.decodeViatomFhr666Data({ ...frame, lengthFlagsRaw: 0 }),
  );
});
test("granted AE GATT subscribes with zero native writes,typed SDK28 profile and full last-status snapshots", async () => {
  const p = fhr666Peer(),
    g = gattFixture("oxy2", f.viatomFhr666Gatt, { peer: p }),
    c = f.createViatomFhr666(g.options);
  await c.ready;
  assert.equal(p.state.writes, 0);
  assert.deepEqual(g.requested, Object.values(f.viatomFhr666Gatt).slice(0, 3));
  assert.equal(c.metadata().lastInfo, null);
  p.emitInfo();
  const r = await c.read();
  assert.equal(r.source.connectionId, "fhr666-fixture");
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal(c.metadata().sdkModelId, 28);
  const meta = c.metadata();
  meta.lastInfo.raw.fill(0);
  meta.reportedDeviceNameBytes.fill(0);
  assert.equal(c.metadata().lastInfo.raw[0], 99);
  assert.equal(c.metadata().reportedDeviceNameBytes[0], 70);
  await c.close();
  assert.equal(g.device.gatt.connected, false);
  assert.equal(p.state.writes, 0);
});
test("familiar HR/audio/events/profile retain source fields and encoded byte indices on one bounded cursor", async () => {
  const p = fhr666Peer(),
    d = createHealthApi({
      meter: f.viatomFhr666Device(
        { heartRate: true, audio: true, events: true, profile: true },
        p.options,
      ),
    }).device("meter");
  await d.start({});
  p.emitInfo();
  const h = await d.getHeartRate();
  assert.deepEqual(h.data.heartRate.values, Uint8Array.of(123));
  assert.equal(h.data.heartRate.unit, "native-hr-byte");
  assert.equal(h.data.heartRate.parameters.volumeRaw, 6);
  p.emitAudio(Uint8Array.of(165, 90, 0, 255));
  const a = (await d.getAudio()).data.audio;
  assert.deepEqual(a.raw, Uint8Array.of(165, 90, 0, 255));
  assert.equal(a.startByteIndex, 0);
  assert.equal(a.encoding, "unspecified");
  p.emitAudio(Uint8Array.of(9, 8));
  const next = await d.api.connection().read();
  assert.equal(next.audioStartByteIndex, 4);
  p.emitRaw(fhr666Frame(99, Uint8Array.of(42)));
  assert.equal((await d.getEvents()).raw.data.reason, "unknown-command");
  assert.equal((await d.getProfile()).data.profile.lastInfo.batteryLevelRaw, 6);
  assert.equal(await d.api.connection().read(), null);
  assert.equal("specific" in d, false);
  await d.disconnect();
  assert.equal(p.state.writes, 0);
});
test("exact raw-array/string queue charges wrap,overflow and partial close clear records without inventing stop", async () => {
  const p = fhr666Peer(),
    c = f.createViatomFhr666({
      ...p.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 64,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    p.emitInfo();
    assert.equal(c.stats().queuedBytes, 64);
    assert.equal((await c.read()).index, i);
    assert.equal(c.stats().queuedBytes, 0);
  }
  p.emitInfo();
  p.emitRaw(fhr666Info().slice(0, 9));
  const close = c.close();
  assert.strictEqual(close, c.close());
  const r = await close;
  assert.equal(r.discardedRecords, 1);
  assert.equal(r.partialBytes, 9);
  assert.equal(r.nativeAcquisitionStopped, false);
  assert.equal(c.stats().pendingBytes, 0);
  assert.equal(p.state.writes, 0);
  for (const limits of [{ maxBufferedBytes: 63 }, { maxBufferedFrames: 1 }]) {
    const q = fhr666Peer(),
      d = f.createViatomFhr666({ ...q.options, ...limits });
    await d.ready;
    q.emitInfo();
    if (limits.maxBufferedFrames) q.emitInfo();
    await tick();
    await assert.rejects(d.read(), (e) => e.code === "capacity");
    assert.equal(d.stats().queuedBytes, 0);
    assert.equal(d.stats().queuedFrames, 0);
    await d.close();
  }
});
test("audio-only raw byte budgets/indices and empty packets do not manufacture sample counts or timestamps", async () => {
  const p = fhr666Peer(),
    c = f.createViatomFhr666({ ...p.options, maxBufferedBytes: 18 });
  await c.ready;
  p.emitAudio(Uint8Array.of(1, 2, 3));
  assert.equal(c.stats().queuedBytes, 18);
  assert.equal((await c.read()).audioStartByteIndex, 0);
  p.emitAudio(new Uint8Array());
  assert.equal((await c.read()).audioStartByteIndex, 3);
  assert.equal(c.stats().receivedAudioBytes, 3);
  assert.equal(c.metadata().lastInfo, null);
  await c.close();
});
test("optional raw-name pin is copied,stable first name is checked and malformed info does not fabricate metadata", async () => {
  const p = fhr666Peer(),
    name = new TextEncoder().encode("FHR6"),
    c = f.createViatomFhr666({ ...p.options, expectedDeviceNameBytes: name });
  name.fill(0);
  await c.ready;
  p.emitRaw(fhr666Frame(4, Uint8Array.of(0)));
  await c.read();
  assert.equal(c.metadata().lastInfo, null);
  p.emitInfo();
  await c.read();
  p.emitInfo(123, 6, 2, 6, new Uint8Array(4));
  await tick();
  await assert.rejects(c.read(), (e) => e.code === "ownership");
  await c.close();
  const q = fhr666Peer(),
    d = f.createViatomFhr666(q.options);
  await d.ready;
  q.emitInfo();
  q.emitInfo(123, 6, 2, 6, new Uint8Array(4));
  await tick();
  await assert.rejects(d.read(), (e) => e.code === "ownership");
  assert.equal(d.stats().queuedFrames, 0);
  await d.close();
});
test("unsupported setup/query/PCM/mapping claims reject before opening and never add a native writer", () => {
  const p = fhr666Peer();
  for (const extra of [
    { profile: "fhr" },
    { startup: "realtime" },
    { model: 28 },
    { expectedSerial: "x" },
    { expectedDeviceNameBytes: new Uint8Array(5) },
    { maxFrameBytes: 4100 },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 0 },
    { audioEncoding: "pcm" },
    { sampleRateHz: 8000 },
    { pollIntervalMs: 100 },
  ])
    assert.throws(() => f.createViatomFhr666({ ...p.options, ...extra }));
  for (const mapping of [{}, { audio: false }, { ppg: true }])
    assert.throws(() => f.viatomFhr666Device(mapping, p.options));
  assert.equal(p.state.writes, 0);
});
test("framing faults,wrong link and foreign granted service fail closed without fallback or native side effects", async () => {
  const p = fhr666Peer(),
    c = f.createViatomFhr666(p.options);
  await c.ready;
  p.emitInfo();
  p.emitRaw(Uint8Array.of(165, 0));
  await tick();
  await assert.rejects(c.read());
  assert.equal(c.stats().queuedBytes, 0);
  await c.close();
  const q = fhr666Peer();
  q.link.id = "wrong";
  const d = f.createViatomFhr666(q.options);
  await assert.rejects(d.ready, (e) => e.code === "ownership");
  await d.close();
  const z = fhr666Peer(),
    g = gattFixture("oxy2", m.viatomMd1000Gatt, { peer: z }),
    e = f.createViatomFhr666(g.options);
  await assert.rejects(e.ready);
  assert.deepEqual(g.requested, [f.viatomFhr666Gatt.service]);
  await e.close();
  assert.equal(z.state.writes, 0);
});
test("deadline,abort,duplicate acquisition and forced-close quarantine reuse the canonical owned link lifecycle", async () => {
  const p = fhr666Peer();
  p.link.ready = new Promise(() => {});
  const c = f.createViatomFhr666({ ...p.options, timeoutMs: 20 });
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  await c.close();
  const q = fhr666Peer(),
    abort = new AbortController(),
    d = f.createViatomFhr666({ ...q.options, signal: abort.signal });
  await d.ready;
  q.emitInfo();
  abort.abort();
  await tick();
  await assert.rejects(d.read());
  assert.equal(d.stats().queuedBytes, 0);
  await d.close();
  const z = fhr666Peer(),
    first = f.createViatomFhr666(z.options);
  await first.ready;
  const second = all.createViatomFhr666(z.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = f.createViatomFhr666(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
