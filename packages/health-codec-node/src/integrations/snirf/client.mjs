import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import {
  SnirfError,
  snirfDevice as defineSnirf,
} from "health-codec/files/snirf";
const bound = (v, d, max) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new SnirfError("input");
  return v;
};
/** One owned file worker; no global cache, background reads or unbounded request queue. */
export async function openSnirfFile(input) {
  if (
    !input ||
    typeof input.path !== "string" ||
    !isAbsolute(input.path) ||
    input.path.length > 4096 ||
    input.path.includes("\0")
  )
    throw new SnirfError("input");
  const maxFileBytes = bound(input.maxFileBytes, 268435456, 4294967296),
    timeoutMs = bound(input.timeoutMs, 30000, 120000),
    { path, signal, ...options } = input;
  delete options.timeoutMs;
  delete options.maxFileBytes;
  if (signal?.aborted) throw new SnirfError("aborted");
  const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
    workerData: { path, maxFileBytes, options },
    resourceLimits: { maxOldGenerationSizeMb: 128 },
  });
  let closed = false,
    pending,
    next = 0,
    manifest,
    readyResolve,
    readyReject,
    closing;
  const metadata = new Map(),
    ready = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
    });
  const timer = setTimeout(() => {
    stop("bounds");
  }, timeoutMs);
  timer.unref();
  const cleanup = () => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  };
  function stop(code) {
    if (closed) return closing;
    closed = true;
    cleanup();
    readyReject(new SnirfError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new SnirfError(code));
      pending = undefined;
    }
    metadata.clear();
    closing = worker.terminate().then(() => {});
    return closing;
  }
  const abort = () => {
    void stop("aborted");
  };
  signal?.addEventListener("abort", abort, { once: true });
  function request(method, args) {
    if (closed) return Promise.reject(new SnirfError("closed"));
    if (pending) return Promise.reject(new SnirfError("busy"));
    return new Promise((resolve, reject) => {
      const id = ++next,
        timer = setTimeout(() => {
          void stop("bounds");
        }, timeoutMs);
      timer.unref();
      pending = { id, resolve, reject, timer };
      try {
        worker.postMessage({ id, method, args });
      } catch {
        void stop("backend");
      }
    });
  }
  worker.on("message", (m) => {
    if (closed) return;
    if (m.type === "ready") {
      clearTimeout(timer);
      manifest = m.manifest;
      readyResolve();
      return;
    }
    if (m.type === "failed") {
      void stop(m.code);
      return;
    }
    if (m.type !== "reply" || !pending || m.id !== pending.id) return;
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    if (m.code) {
      p.reject(new SnirfError(m.code));
      return;
    }
    let value = m.value;
    if (value?.subjectPath) {
      const { subjectPath, metadataRef, metadata: detail, ...data } = value,
        subject = manifest.subjects.find((s) => s.path === subjectPath);
      if (metadataRef) {
        if (detail) metadata.set(metadataRef, detail);
        value = { ...data, ...metadata.get(metadataRef), subject };
      } else value = { ...data, subject };
    }
    p.resolve(value);
  });
  worker.on("error", () => {
    void stop("backend");
  });
  worker.on("exit", () => {
    if (!closed) void stop("backend");
  });
  try {
    await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    readData: (...args) => request("readData", args),
    readAux: (...args) => request("readAux", args),
    readStim: (...args) => request("readStim", args),
    readDataset: (...args) => request("readDataset", args),
    async close() {
      if (closed) {
        await closing;
        return;
      }
      if (pending) {
        await stop("closed");
        return;
      }
      try {
        await request("close", []);
      } finally {
        await stop("closed");
      }
    },
  });
}
/** Common finite-file handle. Filesystem setup is host-owned; never register arbitrary remote paths without host authorization. */
export function snirfDevice(options = {}) {
  return defineSnirf({
    ...options,
    open: (input, signal) => openSnirfFile({ ...input, signal }),
  });
}
