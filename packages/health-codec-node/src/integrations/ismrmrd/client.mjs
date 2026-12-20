import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import { isIP } from "node:net";
import { IsmrmrdError } from "health-codec/clinical/ismrmrd";
const bound = (v, def, max) => {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new IsmrmrdError("input");
  return v;
};
export function openIsmrmrdFile(input) {
  return start(input, "file");
}
export function connectIsmrmrd(input) {
  return start(input, "tcp");
}
async function start(input, kind) {
  if (!input) throw new IsmrmrdError("input");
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
    throw new IsmrmrdError("input");
  if (
    (input.byteOrder !== undefined &&
      !["little", "big"].includes(input.byteOrder)) ||
    (input.sizeTBytes !== undefined && ![4, 8].includes(input.sizeTBytes)) ||
    (input.allowEof !== undefined && typeof input.allowEof !== "boolean")
  )
    throw new IsmrmrdError("input");
  const timeoutMs = bound(input.timeoutMs, 30000, 120000),
    signal = input.signal,
    options = {
      byteOrder: input.byteOrder ?? "little",
      sizeTBytes: input.sizeTBytes ?? 8,
      allowEof: input.allowEof ?? false,
      maxMessageBytes: bound(input.maxMessageBytes, 67108864, 268435456),
      maxMetadataBytes: bound(input.maxMetadataBytes, 1048576, 16777216),
      maxChunkBytes: bound(input.maxChunkBytes, 65536, 16777216),
      maxDimensions: bound(input.maxDimensions, 16, 64),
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
    throw new IsmrmrdError("input");
  if (signal?.aborted) throw new IsmrmrdError("aborted");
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
    messages: 0,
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
  timer.unref();
  function stop(code) {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new IsmrmrdError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new IsmrmrdError(code));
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
      resolveReady();
      return;
    }
    if (m.type === "failed") {
      void stop(m.code);
      return;
    }
    if (m.type === "reply" && pending && m.id === pending.id) {
      const p = pending;
      pending = undefined;
      clearTimeout(p.timer);
      stats = m.stats;
      if (m.code) {
        p.reject(new IsmrmrdError(m.code));
        void stop(m.code);
      } else {
        const done = m.result.done,
          closeMessage = m.result.value?.kind === "close";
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
      if (pending) return Promise.reject(new IsmrmrdError("busy"));
      if (ended) return Promise.resolve({ done: true, value: undefined });
      if (closed)
        return Promise.reject(
          new IsmrmrdError(signal?.aborted ? "aborted" : "closed"),
        );
      return new Promise((resolve, reject) => {
        const id = ++nextId,
          timer = setTimeout(() => void stop("timeout"), timeoutMs);
        timer.unref();
        pending = { id, timer, resolve, reject };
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
