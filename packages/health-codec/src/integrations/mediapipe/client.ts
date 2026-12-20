import {
  MediaPipeError,
  type MediaPipeOptions,
  type MediaPipeTask,
  type MediaPipeFrame,
  type MediaPipeSession,
  type MediaPipeReading,
  type MediaPipeCloseResult,
  type MediaPipeFrameReader,
  type MediaPipeWorkerLike,
} from "./types.js";
import {
  mediaPipeConfig,
  mpObject,
  mpSource,
  mpInt,
  mpView,
  validateMediaPipeReading,
} from "./codec.js";
const workers = new WeakSet<object>();
const mediaPipeErrorCodes = new Set([
  "input",
  "format",
  "capacity",
  "unsupported",
  "backend",
  "busy",
  "closed",
  "aborted",
  "deadline",
  "ownership",
]);
/** Explicit startup owns one worker and optional source. Inference blocks only this worker;one transferred frame is admitted at a time. */
export function createMediaPipe<const T extends MediaPipeTask>(
  options: MediaPipeOptions<T>,
  reader?: MediaPipeFrameReader,
): MediaPipeSession<T> {
  const profile = mediaPipeConfig(options),
    source = mpSource(options.source);
  if (
    reader !== undefined &&
    (!reader ||
      typeof reader.next !== "function" ||
      typeof reader.close !== "function")
  )
    throw new MediaPipeError("input");
  if (options.signal?.aborted) throw new MediaPipeError("aborted");
  let worker: MediaPipeWorkerLike;
  try {
    const url =
      options.workerUrl ??
      new URL("../workers/mediapipe-browser.js", import.meta.url);
    worker = options.workerFactory
      ? options.workerFactory(url)
      : new Worker(url, { type: "module", name: "health-codec-mediapipe" });
  } catch {
    throw new MediaPipeError("unsupported");
  }
  if (workers.has(worker)) throw new MediaPipeError("ownership");
  workers.add(worker);
  const life = new AbortController();
  let closed = false,
    lastFailure: MediaPipeError | undefined,
    id = 0,
    lastTimestamp = -1,
    submitted = 0,
    completed = 0,
    closing: Promise<MediaPipeCloseResult> | undefined;
  let pending:
    | {
        id: number;
        resolve: (v: unknown) => void;
        reject: (e: MediaPipeError) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    | undefined;
  let closeAck: ((v: unknown) => void) | undefined,
    closeId = -1;
  const failure = (code: string) =>
    new MediaPipeError(
      mediaPipeErrorCodes.has(code)
        ? (code as MediaPipeError["code"])
        : "backend",
    );
  const request = (
    method: string,
    args: unknown,
    transfer: Transferable[] = [],
  ) =>
    new Promise<unknown>((resolve, reject) => {
      if (closed) {
        reject(new MediaPipeError("closed"));
        return;
      }
      if (pending) {
        reject(new MediaPipeError("busy"));
        return;
      }
      const number = ++id,
        timer = setTimeout(
          () => fail(new MediaPipeError("deadline")),
          profile.limits.timeoutMs,
        );
      pending = { id: number, resolve, reject, timer };
      try {
        worker.postMessage({ id: number, method, args }, transfer);
      } catch {
        fail(new MediaPipeError("backend"));
      }
    });
  const receive: EventListener = (e) => {
    try {
      const data = mpObject((e as MessageEvent).data, ["id", "value", "error"]);
      if (closed) {
        if (data.id === closeId) closeAck?.(data);
        return;
      }
      if (!pending || data.id !== pending.id)
        throw new MediaPipeError("format");
      if (data.error !== null) {
        const error = mpObject(data.error, ["code"]);
        throw failure(String(error.code));
      }
      const p = pending;
      pending = undefined;
      clearTimeout(p.timer);
      p.resolve(data.value);
    } catch (e) {
      fail(e instanceof MediaPipeError ? e : new MediaPipeError("format"));
    }
  };
  const error: EventListener = () => fail(new MediaPipeError("backend"));
  function fail(error: MediaPipeError) {
    if (closed) return;
    lastFailure = error;
    void close();
  }
  const abort = () => fail(new MediaPipeError("aborted"));
  function close(): Promise<MediaPipeCloseResult> {
    return (closing ??= (async () => {
      closed = true;
      life.abort();
      options.signal?.removeEventListener("abort", abort);
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(lastFailure ?? new MediaPipeError("closed"));
        pending = undefined;
      }
      const ack = new Promise<unknown>((resolve) => {
        closeAck = resolve;
      });
      closeId = ++id;
      try {
        worker.postMessage({ id: closeId, method: "close", args: {} });
      } catch {
        closeAck?.(null);
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      const value = await Promise.race([
        ack,
        new Promise((resolve) => {
          timer = setTimeout(
            () => resolve(null),
            profile.limits.closeTimeoutMs,
          );
        }),
      ]);
      clearTimeout(timer);
      closeAck = undefined;
      let taskClosed = false,
        workerTerminated = false,
        frameSourceClosed: boolean | null = reader ? false : null;
      try {
        const a = mpObject(value, ["id", "value", "error"]);
        const v = mpObject(a.value, ["taskClosed"]);
        taskClosed = a.error === null && v.taskClosed === true;
      } catch {}
      worker.removeEventListener("message", receive);
      worker.removeEventListener("error", error);
      worker.removeEventListener("messageerror", error);
      try {
        worker.terminate();
        workerTerminated = true;
        workers.delete(worker);
      } catch {}
      if (reader) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          frameSourceClosed = await Promise.race([
            Promise.resolve()
              .then(() => reader.close())
              .then(() => true),
            new Promise<boolean>((resolve) => {
              timer = setTimeout(
                () => resolve(false),
                profile.limits.closeTimeoutMs,
              );
            }),
          ]);
        } catch {
          frameSourceClosed = false;
        } finally {
          clearTimeout(timer);
        }
      }
      return Object.freeze({
        forced: !taskClosed || !workerTerminated || frameSourceClosed === false,
        taskClosed,
        workerTerminated,
        frameSourceClosed,
        ...(lastFailure ? { failure: { code: lastFailure.code } } : {}),
      });
    })());
  }
  worker.addEventListener("message", receive);
  worker.addEventListener("error", error);
  worker.addEventListener("messageerror", error);
  options.signal?.addEventListener("abort", abort, { once: true });
  const ready = request("init", { profile, source })
    .then((v) => {
      const o = mpObject(v, ["task", "initialized"]);
      if (o.task !== profile.task || o.initialized !== true)
        throw new MediaPipeError("ownership");
    })
    .catch((e) => {
      const f = e instanceof MediaPipeError ? e : new MediaPipeError("backend");
      fail(f);
      throw f;
    });
  void ready.catch(() => {});
  async function inferFrame(
    frame: MediaPipeFrame,
    fromReader = false,
  ): Promise<MediaPipeReading<T>> {
    if (closed) throw new MediaPipeError("closed");
    if (pending || (reading && !fromReader)) throw new MediaPipeError("busy");
    const f = mpObject(frame, ["image", "timestampMs", "rotationDegrees"]);
    const time = f.timestampMs,
      rotation = f.rotationDegrees ?? 0;
    if (
      typeof time !== "number" ||
      !Number.isFinite(time) ||
      time < 0 ||
      !Number.isSafeInteger(rotation) ||
      (rotation as number) % 90 ||
      (profile.runningMode === "VIDEO" && time <= lastTimestamp)
    )
      throw new MediaPipeError("input");
    let width: number,
      height: number,
      image = f.image,
      transfer: Transferable[];
    if (
      (typeof ImageBitmap === "function" && image instanceof ImageBitmap) ||
      (typeof VideoFrame === "function" && image instanceof VideoFrame)
    ) {
      if (
        ["width", "height", "displayWidth", "displayHeight"].some((k) =>
          Object.getOwnPropertyDescriptor(image, k),
        )
      )
        throw new MediaPipeError("input");
      const v = image as ImageBitmap & VideoFrame;
      width = "displayWidth" in image ? v.displayWidth : v.width;
      height = "displayHeight" in image ? v.displayHeight : v.height;
      transfer = [image as ImageBitmap];
    } else {
      const v = mpObject(image, ["width", "height", "data"]);
      width = mpInt(v.width, 1, 8192);
      height = mpInt(v.height, 1, 8192);
      const a = mpView(v.data, Uint8ClampedArray);
      if (
        !(a instanceof Uint8ClampedArray) ||
        Object.getPrototypeOf(a) !== Uint8ClampedArray.prototype ||
        !(a.buffer instanceof ArrayBuffer) ||
        a.byteOffset !== 0 ||
        a.byteLength !== a.buffer.byteLength ||
        a.length !== width * height * 4
      )
        throw new MediaPipeError("input");
      image = { width, height, data: a };
      transfer = [a.buffer];
    }
    mpInt(width, 1, 8192);
    mpInt(height, 1, 8192);
    if (width * height > profile.limits.maxInputPixels)
      throw new MediaPipeError("capacity");
    await ready;
    if (closed) throw new MediaPipeError("closed");
    if (pending || (reading && !fromReader)) throw new MediaPipeError("busy");
    const input = {
      timestampMs: time,
      clockId: profile.clockId,
      width,
      height,
      rotationDegrees: rotation,
    };
    lastTimestamp = time;
    submitted++;
    try {
      const v = await request("infer", { image, input }, transfer);
      const reading = validateMediaPipeReading(profile, source, v);
      if (
        reading.sequence !== completed ||
        Object.keys(input).some(
          (k) =>
            reading.input[k as keyof typeof reading.input] !==
            input[k as keyof typeof input],
        )
      )
        throw new MediaPipeError("ownership");
      completed++;
      return reading;
    } catch (e) {
      const f = e instanceof MediaPipeError ? e : new MediaPipeError("backend");
      if (f.code !== "busy") fail(f);
      throw f;
    }
  }
  let reading = false;
  const result: MediaPipeSession<T> = {
    source,
    ready,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    infer: (frame) => inferFrame(frame),
    async read() {
      if (closed) throw new MediaPipeError("closed");
      if (!reader) throw new MediaPipeError("unsupported");
      if (reading || pending) throw new MediaPipeError("busy");
      reading = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let abortRead: (() => void) | undefined;
      try {
        await ready;
        const frame = await Promise.race([
          reader.next(life.signal).then((frame) => {
            if (closed && frame) {
              if (
                (typeof ImageBitmap === "function" &&
                  frame.image instanceof ImageBitmap) ||
                (typeof VideoFrame === "function" &&
                  frame.image instanceof VideoFrame)
              )
                (frame.image as ImageBitmap).close();
              throw new MediaPipeError("closed");
            }
            return frame;
          }),
          new Promise<never>((_, reject) => {
            abortRead = () =>
              reject(lastFailure ?? new MediaPipeError("closed"));
            life.signal.addEventListener("abort", abortRead, { once: true });
            if (life.signal.aborted) abortRead();
          }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(
              () => reject(new MediaPipeError("deadline")),
              profile.limits.timeoutMs,
            );
          }),
        ]);
        if (frame === null) return null;
        if (closed) {
          if ("close" in frame.image) (frame.image as ImageBitmap).close();
          throw new MediaPipeError("closed");
        }
        return await inferFrame(frame, true);
      } catch (e) {
        const f =
          e instanceof MediaPipeError ? e : new MediaPipeError("backend");
        if (f.code !== "busy") fail(f);
        throw f;
      } finally {
        clearTimeout(timer);
        if (abortRead) life.signal.removeEventListener("abort", abortRead);
        reading = false;
      }
    },
    metadata() {
      if (closed) throw new MediaPipeError("closed");
      return structuredClone(profile);
    },
    stats: () =>
      Object.freeze({ submitted, completed, pending: !!pending || reading }),
    close() {
      life.abort();
      return close();
    },
  };
  if (options.signal?.aborted) abort();
  return Object.freeze(result);
}
