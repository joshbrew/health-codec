import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import { isIP } from "node:net";
import { MrdError } from "health-codec/clinical/mrd";
const bound = (v, def, max) => {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) throw new MrdError("input");
  return v;
};
export function openMrdFile(input) {
  return start(input, "file");
}
export function connectMrd(input) {
  return start(input, "tcp");
}
async function start(input, kind) {
  if (!input) throw new MrdError("input");
  if (
    (kind === "file" &&
      (typeof input.path !== "string" ||
        !isAbsolute(input.path) ||
        input.path.length > 4096 ||
        input.path.includes("\0"))) ||
    (kind === "tcp" &&
      (typeof input.host !== "string" ||
        !isIP(input.host) ||
        !Number.isInteger(input.port) ||
        input.port < 1 ||
        input.port > 65535))
  )
    throw new MrdError("input");
  if (
    !["binary", "ndjson"].includes(input.format) ||
    (input.protocol !== undefined &&
      !["Mrd", "MrdNoiseCovariance"].includes(input.protocol))
  )
    throw new MrdError("input");
  const timeoutMs = bound(input.timeoutMs, 30000, 120000),
    signal = input.signal,
    options = {
      format: input.format,
      protocol: input.protocol ?? "Mrd",
      maxRecordBytes: bound(input.maxRecordBytes, 16777216, 268435456),
      maxDecodedBytes: bound(input.maxDecodedBytes, 67108864, 268435456),
      maxSchemaBytes: bound(input.maxSchemaBytes, 1048576, 16777216),
      maxStringBytes: bound(input.maxStringBytes, 1048576, 16777216),
      maxValues: bound(input.maxValues, 1048576, 8388608),
      maxChunkBytes: bound(input.maxChunkBytes, 65536, 16777216),
      maxDimensions: bound(input.maxDimensions, 16, 32),
      maxDepth: bound(input.maxDepth, 64, 128),
    };
  const config =
    kind === "file"
      ? {
          path: input.path,
          maxFileBytes: bound(input.maxFileBytes, 34359738368, 1099511627776),
        }
      : {
          host: input.host,
          port: input.port,
          maxBufferedBytes: bound(input.maxBufferedBytes, 1048576, 16777216),
          connectTimeoutMs: bound(input.connectTimeoutMs, 10000, 120000),
        };
  if (kind === "tcp" && config.maxBufferedBytes < 65536)
    throw new MrdError("input");
  if (signal?.aborted) throw new MrdError("aborted");
  const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
    workerData: { kind, ...config, options },
    resourceLimits: { maxOldGenerationSizeMb: 128 },
  });
  let closed = false,
    pending,
    closing,
    nextId = 0,
    ended = false,
    resolveReady,
    rejectReady;
  let stats = {
    records: 0,
    receivedBytes: 0,
    bufferedBytes: 0,
    reading: false,
    closed: false,
  };
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const timer = setTimeout(() => void stop("timeout"), timeoutMs);
  const readyDeadline = performance.now() + timeoutMs;
  timer.unref();
  function stop(code) {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new MrdError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new MrdError(code));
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
      if (performance.now() > readyDeadline) {
        void stop("timeout");
        return;
      }
      clearTimeout(timer);
      resolveReady();
      return;
    }
    if (m.type === "failed") {
      void stop(m.code);
      return;
    }
    if (m.type === "reply" && pending && m.id === pending.id) {
      if (performance.now() > pending.deadline) {
        void stop("timeout");
        return;
      }
      const p = pending;
      pending = undefined;
      clearTimeout(p.timer);
      stats = m.stats;
      if (m.code) {
        p.reject(new MrdError(m.code));
        void stop(m.code);
      } else {
        const done = m.result.done,
          closeMessage = m.result.value?.kind === "end";
        if (done || closeMessage) {
          ended = true;
          void stop("closed");
        }
        p.resolve(m.result);
      }
    }
  });
  try {
    await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  const messages = Object.freeze({
    [Symbol.asyncIterator]() {
      return this;
    },
    next() {
      if (pending) return Promise.reject(new MrdError("busy"));
      if (ended) return Promise.resolve({ done: true, value: undefined });
      if (closed)
        return Promise.reject(
          new MrdError(signal?.aborted ? "aborted" : "closed"),
        );
      return new Promise((resolve, reject) => {
        const id = ++nextId,
          timer = setTimeout(() => void stop("timeout"), timeoutMs);
        timer.unref();
        pending = {
          id,
          timer,
          resolve,
          reject,
          deadline: performance.now() + timeoutMs,
        };
        worker.postMessage({ id });
      });
    },
    async return() {
      ended = true;
      await stop("closed");
      return { done: true, value: undefined };
    },
  });
  return Object.freeze({
    messages,
    get closed() {
      return closed;
    },
    async close() {
      await stop("closed");
    },
    stats() {
      return Object.freeze({ ...stats, reading: !!pending, closed });
    },
  });
}
