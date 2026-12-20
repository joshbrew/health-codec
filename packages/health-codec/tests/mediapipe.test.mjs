import test from "node:test";
import assert from "node:assert/strict";
import {
  createMediaPipe,
  mediaPipeDevice,
  mediaPipeConfig,
  snapshotMediaPipeResult,
  validateMediaPipeReading,
  mediaPipeCamera,
  mediaPipeVideo,
} from "../dist/local/mediapipe.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  FakeWorker,
  options,
  source,
  runtime,
  result,
  frame,
} from "./fixtures/mediapipe.mjs";
const code = (c) => (e) => e.code === c;
test("all five exact task output shapes retain original numeric fields,classifications,transforms and vendor fields", () => {
  for (const task of ["pose", "hand", "face", "holistic", "gesture"]) {
    const p = mediaPipeConfig(options(task)),
      r = result(task),
      copy = snapshotMediaPipeResult(p, r, true);
    assert.deepEqual(copy, r);
    const payload = {
      source,
      task,
      kind: "model-inference",
      sequence: 0,
      input: {
        timestampMs: 1,
        clockId: "input-ms",
        width: 3,
        height: 2,
        rotationDegrees: 0,
      },
      result: r,
    };
    assert.equal(
      validateMediaPipeReading(p, source, payload).kind,
      "model-inference",
    );
    assert.throws(
      () => snapshotMediaPipeResult(p, { ...r, unknown: [] }),
      code("format"),
    );
  }
});
test("callback masks are copied before SDK reuse;declared-but-absent interpolation stays null and client keeps the owned array", () => {
  const p = mediaPipeConfig(options("pose")),
    native = Float32Array.of(-0, NaN, 0.3, 1),
    raw = {
      ...result("pose"),
      segmentationMasks: [
        { width: 2, height: 2, getAsFloat32Array: () => native },
      ],
    };
  const r = snapshotMediaPipeResult(p, raw, true);
  native.fill(0);
  const mask = r.segmentationMasks[0];
  assert.equal(mask.interpolateValues, null);
  assert.ok(Object.is(mask.data[0], -0));
  assert.ok(Number.isNaN(mask.data[1]));
  assert.equal(
    snapshotMediaPipeResult(p, r).segmentationMasks[0].data,
    mask.data,
  );
  assert.throws(
    () =>
      snapshotMediaPipeResult(
        mediaPipeConfig(options("pose", { maxResultBytes: 1024 })),
        raw,
        true,
      ),
    code("capacity"),
  );
});
test("hidden/accessor/sparse/security-shaped setup and result values reject without executing getters or starting workers", () => {
  let touched = false,
    started = 0;
  const bad = {
    ...options(),
    workerFactory() {
      started++;
      return new FakeWorker();
    },
  };
  Object.defineProperty(bad, "task", {
    enumerable: true,
    get() {
      touched = true;
      return "pose";
    },
  });
  assert.throws(() => createMediaPipe(bad), code("input"));
  assert.equal(touched, false);
  assert.equal(started, 0);
  for (const extra of [
    { task: "unknown" },
    { options: { numFaces: 2 } },
    { runtime: { ...runtime, modelAssetPath: "javascript:bad" } },
    { maxInputPixels: 0 },
    { options: { numPoses: 17 } },
    { runningMode: "LIVE_STREAM" },
  ])
    assert.throws(
      () => createMediaPipe({ ...options(), ...extra }),
      code("input"),
    );
  const sparse = [];
  sparse.length = 2;
  assert.throws(() =>
    snapshotMediaPipeResult(mediaPipeConfig(options()), {
      landmarks: sparse,
      worldLandmarks: [],
    }),
  );
  const output = result("pose");
  Object.defineProperty(output.landmarks[0][0], "x", {
    enumerable: true,
    get() {
      touched = true;
      return 1;
    },
  });
  assert.throws(() =>
    snapshotMediaPipeResult(mediaPipeConfig(options()), output, true),
  );
  assert.equal(touched, false);
  const data = new Float32Array(4);
  Object.defineProperty(data, "buffer", {
    get() {
      touched = true;
      throw Error("must not execute");
    },
  });
  assert.throws(() =>
    snapshotMediaPipeResult(mediaPipeConfig(options()), {
      ...result("pose"),
      segmentationMasks: [
        {
          width: 2,
          height: 2,
          interpolateValues: null,
          storage: "float32",
          data,
        },
      ],
    }),
  );
  assert.equal(touched, false);
});
test("one transferred RGBA frame at a time,pinned source clock and strictly increasing VIDEO timestamps", async () => {
  const w = new FakeWorker(),
    c = createMediaPipe(options("pose", { workerFactory: () => w }));
  try {
    await c.ready;
    const f = frame();
    const r = await c.infer(f);
    assert.equal(f.image.data.byteLength, 0);
    assert.equal(r.input.timestampMs, 1);
    assert.equal(r.sequence, 0);
    assert.ok(Object.is(r.result.landmarks[0][0].x, -0));
    const repeat = frame();
    await assert.rejects(c.infer(repeat), code("input"));
    assert.equal(repeat.image.data.byteLength, 24);
    assert.equal(c.closed, false);
    assert.equal((await c.infer(frame(2))).sequence, 1);
  } finally {
    assert.equal((await c.close()).forced, false);
  }
  assert.equal(w.terminated, true);
  assert.ok([...w.listeners.values()].every((s) => s.size === 0));
});
test("busy/oversized/subview rejection preserves unadmitted input buffers;deadline closes the owned worker", async () => {
  const w = new FakeWorker("infer-hang"),
    c = createMediaPipe(
      options("pose", { workerFactory: () => w, timeoutMs: 30 }),
    );
  await c.ready;
  const work = c.infer(frame());
  const other = frame(2);
  await assert.rejects(c.infer(other), code("busy"));
  assert.equal(other.image.data.byteLength, 24);
  await assert.rejects(work, code("deadline"));
  assert.equal((await c.close()).failure.code, "deadline");
  assert.equal(w.terminated, true);
  const d = createMediaPipe(options("pose", { maxInputPixels: 5 }));
  await d.ready;
  const input = frame();
  await assert.rejects(d.infer(input), code("capacity"));
  assert.equal(input.image.data.byteLength, 24);
  await d.close();
  const e = createMediaPipe(options());
  await e.ready;
  const sub = frame();
  sub.image.data = new Uint8ClampedArray(new ArrayBuffer(30), 1, 24);
  await assert.rejects(e.infer(sub), code("input"));
  await e.close();
});
test("wrong owner/replayed responses fail closed;worker lease prevents accidental sharing and releases after termination", async () => {
  for (const mode of ["wrong-owner", "replay"]) {
    const w = new FakeWorker(mode),
      c = createMediaPipe(options("pose", { workerFactory: () => w }));
    try {
      await c.ready;
      if (mode === "replay") await c.infer(frame());
      await assert.rejects(c.infer(frame(2)), code("ownership"));
    } finally {
      await c.close();
      assert.equal(w.terminated, true);
    }
  }
  const w = new FakeWorker(),
    a = createMediaPipe(options("pose", { workerFactory: () => w }));
  await a.ready;
  assert.throws(
    () => createMediaPipe(options("pose", { workerFactory: () => w })),
    code("ownership"),
  );
  assert.equal(w.terminated, false);
  await a.close();
});
test("IMAGE mode preserves repeated source timestamps;startup/close failure receipts distinguish task acknowledgment from terminate invocation", async () => {
  const c = createMediaPipe(options("face", { runningMode: "IMAGE" }));
  await c.ready;
  await c.infer(frame());
  await c.infer(frame());
  await c.close();
  const h = createMediaPipe(
    options("pose", {
      workerFactory: () => new FakeWorker("startup-hang"),
      timeoutMs: 10,
    }),
  );
  await assert.rejects(h.ready, code("deadline"));
  assert.equal((await h.close()).workerTerminated, true);
  for (const mode of ["close-fail", "close-hang"]) {
    const c = createMediaPipe(
      options("pose", { workerFactory: () => new FakeWorker(mode) }),
    );
    await c.ready;
    const close = await c.close();
    assert.equal(close.forced, true);
    assert.equal(close.taskClosed, false);
    assert.equal(close.workerTerminated, true);
    assert.equal(await c.close(), close);
  }
});
test("common activity/profile/mask getters are demand-only and preserve raw owned-mask identity;disconnect closes the source", async () => {
  let reads = 0,
    closed = 0;
  const def = mediaPipeDevice({
    ...options("pose", {
      workerFactory: () => new FakeWorker("masks"),
      options: { outputSegmentationMasks: true },
    }),
    frames: async () => ({
      next: async () => frame(++reads),
      close() {
        closed++;
      },
    }),
  });
  const d = createHealthApi({ body: def }).device("body");
  await d.start({});
  assert.equal(reads, 0);
  assert.equal((await d.getProfile()).data.profile.kind, "model-inference");
  assert.equal(reads, 0);
  const activity = await d.getActivity();
  assert.equal(activity.data.activity, activity.raw);
  const mask = await d.getImaging();
  assert.equal(
    mask.data.imaging.masks[0].data,
    mask.raw.result.segmentationMasks[0].data,
  );
  await d.disconnect();
  assert.equal(closed, 1);
  assert.equal(d.api.lastCloseResult.frameSourceClosed, true);
});
test("closing during a host frame wait settles immediately;late input bitmaps are closed instead of leaked", async () => {
  const original = globalThis.ImageBitmap;
  class Bitmap {
    width = 3;
    height = 2;
    closed = false;
    close() {
      this.closed = true;
    }
  }
  globalThis.ImageBitmap = Bitmap;
  try {
    let resolve;
    const c = createMediaPipe(options(), {
      next: () => new Promise((r) => (resolve = r)),
      close() {},
    });
    await c.ready;
    const reading = c.read();
    await Promise.resolve();
    const other = frame(2);
    await assert.rejects(c.infer(other), code("busy"));
    assert.equal(other.image.data.byteLength, 24);
    assert.equal(c.closed, false);
    const rejection = assert.rejects(reading, code("closed"));
    await c.close();
    await rejection;
    const late = new Bitmap();
    resolve({ image: late, timestampMs: 1 });
    await Promise.resolve();
    assert.equal(late.closed, true);
  } finally {
    if (original === undefined) delete globalThis.ImageBitmap;
    else globalThis.ImageBitmap = original;
  }
});
test("camera registration is inert,copies constraints and rejects accessors;video helper cancels only its owned callback", async () => {
  let got = false;
  const bad = {};
  Object.defineProperty(bad, "width", {
    enumerable: true,
    get() {
      got = true;
      return 1;
    },
  });
  assert.throws(() => mediaPipeCamera(bad));
  assert.equal(got, false);
  assert.equal(typeof mediaPipeCamera({ width: { ideal: 640 } }), "function");
  const create = globalThis.createImageBitmap;
  globalThis.createImageBitmap = async () => ({ close() {} });
  let cancelled = false;
  const reader = await mediaPipeVideo({
    requestVideoFrameCallback() {
      return 23;
    },
    cancelVideoFrameCallback(id) {
      assert.equal(id, 23);
      cancelled = true;
    },
  })(new AbortController().signal);
  try {
    const wait = reader.next(new AbortController().signal);
    const reject = assert.rejects(wait, code("aborted"));
    reader.close();
    await reject;
    assert.equal(cancelled, true);
  } finally {
    if (create === undefined) delete globalThis.createImageBitmap;
    else globalThis.createImageBitmap = create;
  }
});
test("camera permission abort settles before grant and stops each late-granted synthetic track exactly once", async () => {
  const nav = Object.getOwnPropertyDescriptor(globalThis, "navigator"),
    doc = Object.getOwnPropertyDescriptor(globalThis, "document");
  let grant,
    stops = 0;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      mediaDevices: { getUserMedia: () => new Promise((r) => (grant = r)) },
    },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {},
  });
  try {
    const controller = new AbortController(),
      opening = mediaPipeCamera()(controller.signal),
      reject = assert.rejects(opening, code("aborted"));
    controller.abort();
    await reject;
    grant({
      getTracks: () => [
        {
          stop() {
            stops++;
          },
        },
      ],
    });
    await Promise.resolve();
    assert.equal(stops, 1);
  } finally {
    if (nav) Object.defineProperty(globalThis, "navigator", nav);
    else delete globalThis.navigator;
    if (doc) Object.defineProperty(globalThis, "document", doc);
    else delete globalThis.document;
  }
});
test("untrusted common setup cannot replace host source/model/camera configuration;source cleanup failures remain explicit", async () => {
  let opens = 0;
  const d = createHealthApi({
    body: mediaPipeDevice({
      ...options(),
      frames: async () => {
        opens++;
        return { next: async () => null, close() {} };
      },
    }),
  }).device("body");
  await assert.rejects(d.start({ runtime: { moduleUrl: "untrusted" } }));
  assert.equal(opens, 0);
  const c = createMediaPipe(options("pose", { closeTimeoutMs: 5 }), {
    next: async () => null,
    close: () => new Promise(() => {}),
  });
  await c.ready;
  const close = await c.close();
  assert.equal(close.frameSourceClosed, false);
  assert.equal(close.forced, true);
  assert.equal(close.workerTerminated, true);
});
