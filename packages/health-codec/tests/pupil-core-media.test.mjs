import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  readPupilCoreImage,
  pupilCoreImageToRgba,
  createPupilCoreImageDecoder,
  createPupilCoreImageWorker,
  decodePupilCoreMessage,
  encodePupilCoreMessage,
  PupilCoreError,
} from "../dist/local/pupil-core.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const fixtures = JSON.parse(
  await readFile(
    new URL("./fixtures/pupil-core-media-reference.json", import.meta.url),
    "utf8",
  ),
);
const is = (code) => (error) =>
  error instanceof PupilCoreError && error.code === code;
const frame = (i = 0, patch = {}, attachments) => {
  const f = fixtures.images[i],
    topic = "frame.world";
  return decodePupilCoreMessage(
    encodePupilCoreMessage(
      topic,
      {
        topic,
        width: f.width,
        height: f.height,
        index: 12,
        timestamp: 535741.715303987,
        format: f.format,
        ...patch,
      },
      attachments ?? [Uint8Array.from(f.bytes)],
    ),
    { receivedTimeMs: 123 },
  );
};
const tick = () => new Promise((r) => setTimeout(r, 0));
function backend({
  ready = Promise.resolve(),
  decode,
  copy,
  dims = {},
  complete = true,
} = {}) {
  const stats = { opens: 0, closes: 0, imageCloses: 0, copies: 0 };
  class Backend {
    tracks = { ready };
    constructor(options) {
      stats.opens++;
      stats.options = options;
    }
    async decode() {
      if (decode) return decode();
      return {
        complete,
        image: {
          codedWidth: 16,
          codedHeight: 16,
          displayWidth: 16,
          displayHeight: 16,
          ...dims,
          colorSpace: {
            primaries: "bt709",
            transfer: "iec61966-2-1",
            matrix: "smpte170m",
            fullRange: true,
          },
          async copyTo(output, options) {
            stats.copies++;
            stats.copyOptions = options;
            if (copy) return copy(output);
            output.set(fixtures.images[2].rgba);
          },
          close() {
            stats.imageCloses++;
          },
        },
      };
    }
    close() {
      stats.closes++;
    }
  }
  return { Backend, stats };
}
test("independent Python expectations cover all256 gray values and BGR channel permutation", () => {
  for (let i = 0; i < 2; i++) {
    const native = frame(i),
      view = readPupilCoreImage(native),
      rgba = pupilCoreImageToRgba(native);
    assert.equal(view.data.stride, 16 * (i === 0 ? 1 : 3));
    assert.deepEqual([...rgba.data.pixels], fixtures.images[i].rgba);
    assert.equal(rgba.data.timestamp, native.data.timestamp);
    assert.equal(rgba.raw.receivedTimeMs, 123);
    assert.equal(rgba.data.stride, 64);
    assert.deepEqual(rgba.raw.raw, native.raw);
    assert.equal(
      rgba.data.conversion,
      i === 0 ? "gray-replication" : "bgr-permutation",
    );
  }
});
test("owned snapshots retain exact bytes and native source,without altering original input or adjacent Buffer memory", () => {
  const native = {
    ...frame(1),
    source: {
      targetUserId: "owner",
      deviceId: "core",
      connectionId: "camera",
      transport: "zmq",
    },
  };
  const bytes = Buffer.from(native.raw[2]),
    sub = Buffer.concat([Buffer.of(99), bytes, Buffer.of(88)]).subarray(
      1,
      1 + bytes.length,
    );
  native.raw[2] = sub;
  const result = readPupilCoreImage(native);
  sub.fill(0);
  native.source.targetUserId = "other";
  assert.deepEqual([...result.data.pixels], fixtures.images[1].bytes);
  assert.equal(result.raw.source.targetUserId, "owner");
  assert.equal(result.data.pixels.byteOffset, 0);
  assert.equal(
    result.data.pixels.buffer.byteLength,
    fixtures.images[1].bytes.length,
  );
});
test("raw multipart bytes are authoritative when a caller edits the separate parsed metadata", () => {
  const native = frame(0);
  native.data.width = 999;
  assert.equal(readPupilCoreImage(native).data.width, 16);
});
test("generic YUV and custom multi-plane formats remain opaque with every attachment retained", () => {
  for (const format of ["yuv", "depth16", "custom"]) {
    const native = frame(0, { format }, [
        Uint8Array.of(1, 2),
        Uint8Array.of(3, 4),
      ]),
      result = readPupilCoreImage(native);
    assert.equal(result.data.format, "opaque");
    assert.equal(result.data.sourceFormat, format);
    assert.equal(result.data.attachments.length, 2);
    assert.throws(() => pupilCoreImageToRgba(native), is("unsupported"));
  }
});
test("wrong dimensions,strides,extra/missing raw planes and shared inputs fail explicitly", () => {
  for (const native of [
    frame(0, { width: 17 }),
    frame(1, {}, []),
    frame(1, {}, [Uint8Array.of(1), Uint8Array.of(2)]),
  ])
    assert.throws(() => readPupilCoreImage(native), is("format"));
  assert.throws(
    () =>
      readPupilCoreImage({
        ...frame(0),
        raw: [new Uint8Array(new SharedArrayBuffer(2))],
      }),
    is("input"),
  );
  assert.throws(
    () => readPupilCoreImage({ ...frame(0), kind: "gaze" }),
    is("input"),
  );
});
test("pixel,message and output budgets are checked before decoding/allocating", async () => {
  assert.throws(
    () => readPupilCoreImage(frame(0), { maxPixels: 255 }),
    is("capacity"),
  );
  assert.throws(
    () => readPupilCoreImage(frame(0), { maxMessageBytes: 32 }),
    is("capacity"),
  );
  assert.throws(
    () => pupilCoreImageToRgba(frame(0), { maxOutputBytes: 1000 }),
    is("capacity"),
  );
  assert.throws(
    () => readPupilCoreImage(frame(0, { width: 32769 })),
    is("input"),
  );
  const { Backend, stats } = backend(),
    decoder = createPupilCoreImageDecoder({
      ImageDecoder: Backend,
      maxOutputBytes: 1000,
    });
  await assert.rejects(decoder.decode(frame(2)), is("capacity"));
  assert.equal(stats.opens, 0);
});
test("baseline/progressive JPEG SOF dimensions,precision and component count are inspected", () => {
  for (let i = 2; i < fixtures.images.length; i++) {
    const result = readPupilCoreImage(frame(i));
    assert.equal(result.data.coding, fixtures.images[i].coding);
    assert.equal(result.data.components, fixtures.images[i].components);
    assert.equal(result.data.precision, 8);
    assert.deepEqual([...result.data.encoded], fixtures.images[i].bytes);
  }
  assert.throws(
    () => readPupilCoreImage(frame(2, { width: 15 })),
    is("format"),
  );
});
test("malformed,truncated,unsupported JPEG headers never reach a native decoder", async () => {
  for (const data of [
    Uint8Array.of(255, 216, 255, 217),
    Uint8Array.from(fixtures.images[2].bytes.slice(0, -1)),
    Uint8Array.of(
      255,
      216,
      255,
      193,
      0,
      11,
      8,
      0,
      16,
      0,
      16,
      1,
      1,
      17,
      0,
      255,
      217,
    ),
    Uint8Array.of(
      255,
      216,
      255,
      192,
      0,
      11,
      12,
      0,
      16,
      0,
      16,
      1,
      1,
      17,
      0,
      255,
      217,
    ),
  ]) {
    const { Backend, stats } = backend(),
      decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend });
    await assert.rejects(decoder.decode(frame(2, {}, [data])));
    assert.equal(stats.opens, 0);
    assert.equal(decoder.closed, true);
  }
});
test("construction is inert; raw image decoding requires no native backend", async () => {
  const { Backend, stats } = backend(),
    decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend });
  assert.equal(stats.opens, 0);
  assert.deepEqual(
    [...(await decoder.decode(frame(0))).data.pixels],
    fixtures.images[0].rgba,
  );
  assert.equal(stats.opens, 0);
  decoder.close();
  await assert.rejects(decoder.decode(frame(0)), is("closed"));
});
test("JPEG native decoder receives bounded owned bytes,explicit conversion and close on every success", async () => {
  const { Backend, stats } = backend(),
    decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend });
  for (let i = 0; i < 2; i++) {
    const result = await decoder.decode(frame(2));
    assert.equal(result.data.conversion, "webcodecs-jpeg");
    assert.deepEqual([...result.data.pixels], fixtures.images[2].rgba);
    assert.equal(result.data.decoderColorSpace.fullRange, true);
  }
  assert.equal(stats.opens, 2);
  assert.equal(stats.closes, 2);
  assert.equal(stats.imageCloses, 2);
  assert.equal(stats.options.colorSpaceConversion, "none");
  assert.equal(stats.options.preferAnimation, false);
  assert.deepEqual(stats.copyOptions, {
    format: "RGBA",
    layout: [{ offset: 0, stride: 64 }],
  });
  decoder.close();
});
test("unexpected coded/display dimensions,incomplete result and copy failures close native resources", async () => {
  for (const options of [
    { dims: { codedWidth: 17 } },
    { dims: { displayWidth: 17 } },
    { complete: false },
    {
      copy: () => {
        throw Error("copy");
      },
    },
  ]) {
    const { Backend, stats } = backend(options),
      decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend });
    await assert.rejects(decoder.decode(frame(2)), is("format"));
    assert.equal(stats.closes, 1);
    assert.equal(stats.imageCloses, 1);
    assert.equal(decoder.closed, true);
  }
});
test("whole decode timeout closes a hung native backend without an unbounded pending consumer", async () => {
  const { Backend, stats } = backend({ ready: new Promise(() => {}) }),
    decoder = createPupilCoreImageDecoder({
      ImageDecoder: Backend,
      timeoutMs: 15,
    });
  await assert.rejects(decoder.decode(frame(2)), is("deadline"));
  assert.equal(stats.closes, 1);
  assert.equal(decoder.closed, true);
});
test("abort and close terminate one pending decode,busy rejects and late images are disposed", async () => {
  for (const method of ["abort", "close"]) {
    let finish;
    const { Backend, stats } = backend({
        decode: () => new Promise((r) => (finish = r)),
      }),
      decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend }),
      abort = new AbortController();
    const pending = decoder.decode(frame(2), { signal: abort.signal });
    await tick();
    await assert.rejects(decoder.decode(frame(2)), is("busy"));
    if (method === "abort") abort.abort();
    else decoder.close();
    await assert.rejects(
      pending,
      is(method === "abort" ? "aborted" : "closed"),
    );
    let lateCloses = 0;
    finish({
      complete: true,
      image: {
        close() {
          lateCloses++;
        },
      },
    });
    await tick();
    assert.equal(lateCloses, 1);
    assert.equal(stats.closes, 1);
  }
});
test("already aborted requests do not consume resources or close an otherwise reusable decoder", async () => {
  const { Backend, stats } = backend(),
    decoder = createPupilCoreImageDecoder({ ImageDecoder: Backend }),
    abort = new AbortController();
  abort.abort();
  await assert.rejects(
    decoder.decode(frame(2), { signal: abort.signal }),
    is("aborted"),
  );
  assert.equal(stats.opens, 0);
  assert.equal(decoder.closed, false);
  decoder.close();
});
test("canonical wire-v1 preserves projected pixels,native metadata and complete original multipart", () => {
  const result = pupilCoreImageToRgba(frame(1)),
    wire = decodeHealthWire(encodeHealthWire(result));
  assert.deepEqual(wire.data.pixels, result.data.pixels);
  assert.deepEqual(wire.raw.raw, result.raw.raw);
  assert.equal(wire.raw.data.format, "bgr");
});
function fakeWorker(run) {
  const listeners = new Map(),
    stats = { posts: 0, terminates: 0 };
  const worker = {
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
    terminate() {
      stats.terminates++;
    },
    postMessage(request, transfer) {
      stats.posts++;
      const payload = structuredClone(request, { transfer });
      run?.(payload, (value) => listeners.get("message")?.({ data: value }));
    },
  };
  return { worker, stats };
}
test("reusable image worker is lazy,owns copied inputs and transfers one job at a time", async () => {
  let calls = 0;
  const { worker, stats } = fakeWorker((request, emit) => {
    const frame = decodePupilCoreMessage(request.raw, {
        receivedTimeMs: request.receivedTimeMs,
      }),
      reading = pupilCoreImageToRgba(frame);
    queueMicrotask(() => emit({ type: "result", id: request.id, reading }));
  });
  const decoder = createPupilCoreImageWorker({
    workerFactory: () => {
      calls++;
      return worker;
    },
  });
  assert.equal(calls, 0);
  for (let i = 0; i < 2; i++) {
    const native = frame(1),
      pending = decoder.decode(native);
    await assert.rejects(decoder.decode(native), is("busy"));
    const result = await pending;
    assert.deepEqual([...result.data.pixels], fixtures.images[1].rgba);
    assert.ok(native.raw[2].length);
  }
  assert.equal(calls, 1);
  assert.equal(stats.posts, 2);
  decoder.close();
  assert.equal(stats.terminates, 1);
});
test("worker explicit ownership transfer detaches complete native frames but rejects Buffer/subviews", async () => {
  const { worker } = fakeWorker((request, emit) =>
      queueMicrotask(() =>
        emit({
          type: "result",
          id: request.id,
          reading: pupilCoreImageToRgba(decodePupilCoreMessage(request.raw)),
        }),
      ),
    ),
    decoder = createPupilCoreImageWorker({ workerFactory: () => worker });
  const native = frame(1),
    result = await decoder.decode(native, { transferInput: true });
  assert.equal(native.raw[2].byteLength, 0);
  assert.equal(result.data.pixels.length, 1024);
  decoder.close();
  const pooled = frame(1);
  pooled.raw[2] = Buffer.allocUnsafe(100).subarray(1, 3);
  const other = createPupilCoreImageWorker({ workerFactory: () => worker });
  await assert.rejects(
    other.decode(pooled, { transferInput: true }),
    is("ownership"),
  );
  other.close();
});
test("worker timeout,cancel and malformed replies terminate their isolated worker and release listeners", async () => {
  for (const scenario of ["timeout", "abort", "malformed"]) {
    const { worker, stats } = fakeWorker(
        scenario === "malformed"
          ? (request, emit) =>
              queueMicrotask(() => emit({ type: "result", id: request.id + 1 }))
          : undefined,
      ),
      decoder = createPupilCoreImageWorker({
        workerFactory: () => worker,
        timeoutMs: 15,
      }),
      abort = new AbortController(),
      pending = decoder.decode(frame(0), { signal: abort.signal });
    if (scenario === "abort") abort.abort();
    await assert.rejects(
      pending,
      is(
        scenario === "timeout"
          ? "deadline"
          : scenario === "abort"
            ? "aborted"
            : "format",
      ),
    );
    assert.equal(stats.terminates, 1);
    assert.equal(decoder.closed, true);
  }
});
