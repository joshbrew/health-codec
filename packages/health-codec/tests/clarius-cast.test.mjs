import test from "node:test";
import assert from "node:assert/strict";
import {
  captureClariusCastEvent as capture,
  clariusCastDevice,
  clariusCastEventBytes,
} from "../dist/local/clarius.js";
import { createHealthApi } from "../dist/api/index.js";
import { position, processed, raw, spectral } from "./clarius-cast-fixture.mjs";
const context = () => ({ signal: new AbortController().signal });
async function harness(options = {}) {
  let callbacks,
    closed = 0;
  const def = clariusCastDevice({
    ...options,
    connect: async (input, cb, signal) => {
      callbacks = cb;
      return {
        headerVersion: "13.1.0",
        closed: false,
        nativeTool: () => input.id,
        close() {
          closed++;
        },
      };
    },
  });
  const device = createHealthApi({ cast: def }).device("cast");
  await device.start({ id: 7 });
  return { def, device, cb: callbacks, closed: () => closed };
}
test("all native image fields, all TGC slots and tagged positions snapshot before callback return", () => {
  for (const input of [processed(), raw(), spectral()]) {
    const copy = capture(input);
    assert.deepEqual(structuredClone(copy), input);
    input.data.fill(0);
    assert.notDeepEqual(copy.data, input.data);
    assert.ok(Object.isFrozen(copy.info));
    assert.ok(Object.isFrozen(copy));
    if ("positions" in input) {
      if (input.positions.length) {
        input.positions[0].qw = 99;
        assert.equal(copy.positions[0].qw, 2);
      }
      input.info.tgc[9].gain = 999;
      assert.equal(copy.info.tgc[9].gain, 39);
    }
  }
});
test("compressed processed/raw bytes remain opaque, with exact declared sizes", () => {
  for (const format of [2, 3]) {
    const p = processed();
    p.info.format = format;
    p.info.bitsPerPixel = 0;
    assert.equal(capture(p).data.length, 8);
  }
  const r = raw();
  r.info.jpeg = 4;
  r.info.lines = 99;
  assert.equal(capture(r).data.length, 4);
  const gray = processed();
  gray.info.format = 1;
  gray.info.bitsPerPixel = 8;
  gray.info.imageSize = 2;
  gray.data = gray.data.slice(0, 2);
  assert.equal(capture(gray).data.length, 2);
});
test("signed clocks, nonfinite doubles, flags and nonunit quaternions are preserved without invented spectral timestamp", () => {
  const p = position();
  p.ax = NaN;
  p.gy = Infinity;
  const e = capture({ kind: "imu", position: p });
  assert.equal(e.position.tm, -(1n << 63n));
  assert.ok(Number.isNaN(e.position.ax));
  assert.equal(e.position.gy, Infinity);
  assert.equal(e.position.qw, 2);
  assert.equal("tm" in capture(spectral()).info, false);
  assert.equal(capture(processed()).info.overlay, 7);
  for (const t of [1, 1n << 63n, -(1n << 63n) - 1n])
    assert.throws(() => capture({ kind: "imu", position: position(t) }), {
      code: "invalid-output",
    });
});
test("invalid layout, packed bits, size mismatch and limits fail before callback buffer copy", () => {
  for (const mutate of [
    (p) => (p.info.width = -1),
    (p) => (p.info.bitsPerPixel = 16),
    (p) => (p.info.imageSize = 7),
    (p) => (p.info.format = 4),
    (p) => p.info.tgc.pop(),
    (p) => (p.info.tm = 2),
    (p) => p.positions.push({}),
    (p) => (p.info.extra = 1),
  ]) {
    const p = processed();
    mutate(p);
    assert.throws(() => capture(p), { code: "invalid-output" });
  }
  const r = raw();
  r.info.bitsPerSample = 12;
  assert.throws(() => capture(r), { code: "invalid-output" });
  assert.throws(() => capture(processed(), { maxFrameBytes: 7 }), {
    code: "capacity",
  });
  const huge = raw();
  huge.info.lines = 2147483647;
  huge.info.samples = 2147483647;
  assert.throws(() => capture(huge), { code: "capacity" });
  assert.throws(
    () => capture({ kind: "error", message: "éé" }, { maxTextBytes: 3 }),
    { code: "capacity" },
  );
});
test("accessors, sparse arrays, shared payloads and mismatched kind are rejected", () => {
  let called = 0;
  const p = processed();
  Object.defineProperty(p.info, "width", {
    get() {
      called++;
      return 2;
    },
  });
  assert.throws(() => capture(p), { code: "invalid-output" });
  assert.equal(called, 0);
  const sparse = processed();
  delete sparse.info.tgc[2];
  assert.throws(() => capture(sparse), { code: "invalid-output" });
  const shared = raw();
  shared.data = new Uint8Array(new SharedArrayBuffer(4));
  assert.throws(() => capture(shared), { code: "invalid-output" });
  assert.throws(() => capture({ kind: "invented" }), {
    code: "invalid-output",
  });
});
test("ready, diagnostic, freeze, button and progress events preserve native values", () => {
  for (const e of [
    { kind: "ready", stream: 4, timestamp: -1n, size: 128 },
    { kind: "error", message: "native diagnostic" },
    { kind: "freeze", state: 2 },
    { kind: "button", button: 77, clicks: 3 },
    { kind: "progress", progress: -1 },
  ])
    assert.deepEqual(capture(e), e);
});
test("common event/imaging/axis routes preserve native host tools and whole correlated events", async () => {
  const h = await harness();
  assert.equal(h.device.api.connection().nativeTool(), 7);
  const p = processed();
  h.cb.newProcessedImageFn(p.data, p.info, p.positions.length, p.positions);
  p.data.fill(0);
  const image = await h.device.getImaging();
  assert.equal(image.data.imaging.data[0], 1);
  assert.equal(image.raw.positions[0].qw, 2);
  h.cb.newImuDataFn(position(17n));
  const axis = await h.device.getGyroscope();
  assert.deepEqual(axis.data.gyroscope, {
    x: 1,
    y: 2,
    z: 3,
    unit: "rad/s",
    timestampNs: 17n,
  });
  assert.equal(axis.raw.position.ax, 4);
  h.cb.newImuDataFn(position());
  const m = await h.device.getMagnetometer();
  assert.equal(m.data.magnetometer.unit, "earth-field-normalized");
  h.cb.newImageReadyFn(2, 3n, 4);
  assert.equal((await h.device.getEvents()).data.events.kind, "ready");
  await h.device.disconnect();
  assert.equal(h.closed(), 1);
  h.cb.progressFn(5);
  assert.equal(h.closed(), 1);
});
test("native npos count/null rules fail visibly without throwing through SDK callback", async () => {
  for (const [count, positions] of [
    [1, null],
    [-1, []],
    [0, [position()]],
    [2, [position()]],
  ]) {
    const h = await harness();
    const p = processed();
    assert.doesNotThrow(() =>
      h.cb.newProcessedImageFn(p.data, p.info, count, positions),
    );
    const r = await h.device.getEvents();
    assert.notEqual(r.status, "ok");
    assert.equal(h.closed(), 1);
    await h.device.disconnect();
  }
  const h = await harness();
  const p = raw();
  h.cb.newRawImageFn(p.data, p.info, 0, null);
  assert.equal((await h.device.getEvents()).status, "ok");
  await h.device.disconnect();
});
test("callback overflow fails/closes instead of unbounded queuing or silent loss", async () => {
  const h = await harness({ maxBufferedReadings: 2 });
  h.cb.progressFn(1);
  h.cb.progressFn(2);
  h.cb.progressFn(3);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.closed(), 1);
  assert.equal(h.device.api.bufferStats().retainedReadings, 0);
  assert.notEqual((await h.device.getEvents()).status, "ok");
  await h.device.disconnect();
});
test("byte bound counts entire owned payload and metadata, including all positions", async () => {
  assert.equal(clariusCastEventBytes(capture(processed())), 8 + 1024 + 128);
  const h = await harness({ maxBufferedBytes: 100 });
  h.cb.newImuDataFn(position());
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.closed(), 1);
  await h.device.disconnect();
});
test("idle policy and active-route filtering count discarded callbacks; one reader lease", async () => {
  const h = await harness({ bufferWhileIdle: false });
  h.cb.progressFn(1);
  assert.equal(h.device.api.bufferStats().ignored, 1);
  const ctx = { ...context(), session: h.device.api.connection() };
  const iterator = h.def.streams.imaging(undefined, ctx),
    pending = iterator.next();
  await new Promise((resolve) => setImmediate(resolve));
  await assert.rejects(h.def.getEvents(undefined, ctx), { code: "busy" });
  h.cb.newImuDataFn(position());
  const r = raw();
  h.cb.newRawImageFn(r.data, r.info, 0, null);
  assert.equal((await pending).value.data.kind, "raw");
  assert.equal(h.device.api.bufferStats().ignored, 2);
  await iterator.return();
  assert.equal(h.device.api.bufferStats().retainedReadings, 0);
  await h.device.disconnect();
});
test("aborted pending read closes native host and rejects late data; late setup host also closes", async () => {
  const h = await harness(),
    abort = new AbortController(),
    ctx = { signal: abort.signal, session: h.device.api.connection() },
    pending = h.def.getEvents(undefined, ctx);
  abort.abort();
  await assert.rejects(pending, { code: "aborted" });
  assert.equal(h.closed(), 1);
  h.cb.newImuDataFn(position());
  await h.device.disconnect();
  let resolve,
    closes = 0;
  const late = clariusCastDevice({
      connect: () => new Promise((r) => (resolve = r)),
    }),
    life = new AbortController(),
    opening = late.setup({}, { signal: life.signal });
  life.abort();
  resolve({
    headerVersion: "13.1.0",
    closed: false,
    close() {
      closes++;
    },
  });
  await assert.rejects(opening, { code: "aborted" });
  assert.equal(closes, 1);
});
test("wrong host header contract is cleaned up; construction is inert", async () => {
  let opens = 0,
    closes = 0;
  const d = clariusCastDevice({
    connect: async () => {
      opens++;
      return {
        headerVersion: "12",
        closed: false,
        close() {
          closes++;
        },
      };
    },
  });
  assert.equal(opens, 0);
  await assert.rejects(d.setup({}, context()), { code: "invalid-output" });
  assert.equal(closes, 1);
});
test("4097 demanded callback samples retain at most one owned event and no history", async () => {
  const h = await harness();
  for (let i = 0; i < 4097; i++) {
    h.cb.newImuDataFn(position(BigInt(i)));
    const r = await h.device.getEvents();
    assert.equal(r.data.events.position.tm, BigInt(i));
    assert.equal(h.device.api.bufferStats().retainedReadings, 0);
  }
  assert.equal(h.device.api.bufferStats().delivered, 4097);
  await h.device.disconnect();
});
