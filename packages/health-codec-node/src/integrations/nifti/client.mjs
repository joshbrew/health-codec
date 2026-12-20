import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import { NiftiError } from "health-codec/files/nifti";
function niftiLimit(v, def, max) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new NiftiError("input");
  return v;
}
const validPath = (p) =>
  typeof p === "string" &&
  isAbsolute(p) &&
  p.length <= 4096 &&
  !p.includes("\0");
/** One file worker, one pending read, transferred owned blocks. No filesystem access until called. */
export async function openNiftiFile(input) {
  if (
    !input ||
    !validPath(input.path) ||
    (input.imagePath !== undefined && !validPath(input.imagePath)) ||
    !["none", "gzip"].includes(input.compression ?? "none") ||
    !["none", "gzip"].includes(input.imageCompression ?? "none") ||
    (!input.imagePath && input.imageCompression)
  )
    throw new NiftiError("input");
  const {
    signal,
    path,
    imagePath,
    compression = "none",
    imageCompression = "none",
  } = input;
  const options = {
      maxReadBytes: niftiLimit(input.maxReadBytes, 8388608, 67108864),
      maxHeaderBytes: niftiLimit(input.maxHeaderBytes, 1048576, 16777216),
      maxExtensions: niftiLimit(input.maxExtensions, 256, 4096),
    },
    maxFileBytes = niftiLimit(input.maxFileBytes, 34359738368, 1099511627776),
    maxInflatedBytes = niftiLimit(input.maxInflatedBytes, 134217728, 536870912),
    timeoutMs = niftiLimit(input.timeoutMs, 30000, 120000);
  if (signal?.aborted) throw new NiftiError("aborted");
  const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
    workerData: {
      path,
      imagePath,
      compression,
      imageCompression,
      maxFileBytes,
      maxInflatedBytes,
      options,
    },
    resourceLimits: { maxOldGenerationSizeMb: 128 },
  });
  let closed = false,
    pending,
    next = 0,
    closing,
    resolveReady,
    rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const timer = setTimeout(() => void stop("timeout"), timeoutMs);
  timer.unref();
  function stop(code) {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new NiftiError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new NiftiError(code));
      pending = undefined;
    }
    return (closing = worker.terminate().then(() => {}));
  }
  const abort = () => void stop("aborted");
  signal?.addEventListener("abort", abort, { once: true });
  worker.on("error", () => void stop("io"));
  worker.on("exit", () => {
    if (!closed) void stop("io");
  });
  worker.on("message", (m) => {
    if (closed) return;
    if (m.type === "ready") {
      clearTimeout(timer);
      resolveReady(m.manifest);
      return;
    }
    if (m.type === "failed") {
      void stop(m.code);
      return;
    }
    if (m.type === "reply" && pending && pending.id === m.id) {
      const p = pending;
      pending = undefined;
      clearTimeout(p.timer);
      if (m.code) p.reject(new NiftiError(m.code));
      else p.resolve(m.value);
    }
  });
  let manifest;
  try {
    manifest = await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    readVoxels(request) {
      if (closed)
        return Promise.reject(
          new NiftiError(signal?.aborted ? "aborted" : "closed"),
        );
      if (pending) return Promise.reject(new NiftiError("busy"));
      if (
        !request ||
        typeof (request.start ?? 0n) !== "bigint" ||
        !Number.isSafeInteger(request.count) ||
        request.count < 0
      )
        return Promise.reject(new NiftiError("input"));
      // Only documented scalars cross the worker boundary; caller objects are never cloned wholesale.
      return new Promise((resolve, reject) => {
        const id = ++next,
          timer = setTimeout(() => void stop("timeout"), timeoutMs);
        timer.unref();
        pending = { id, timer, resolve, reject };
        worker.postMessage({
          id,
          request: { start: request.start ?? 0n, count: request.count },
        });
      });
    },
    async close() {
      await stop("closed");
    },
  });
}
