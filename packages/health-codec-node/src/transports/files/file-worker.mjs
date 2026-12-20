import { Worker } from "node:worker_threads";
/** Freeze cloned metadata/structural arrays while leaving owned typed-array
 * contents readable. Shared views retain their original buffer relationships. */
export function freezeFileStructure(value, seen = new WeakSet()) {
  if (
    !value ||
    typeof value !== "object" ||
    ArrayBuffer.isView(value) ||
    value instanceof ArrayBuffer ||
    seen.has(value)
  )
    return value;
  seen.add(value);
  for (const v of Object.values(value)) freezeFileStructure(v, seen);
  return Object.freeze(value);
}
/** Shared readonly parser-worker transport. Trusted adapters fix the module,
 * workerData and decoder;network setup cannot choose executable code or paths. */
export async function openReadOnlyFileWorker({
  url,
  workerData,
  signal,
  Error: ErrorType,
  codes,
  requestTimeoutMs,
  closeTimeoutMs,
  prepareHeader = freezeFileStructure,
  decode = (v) => v,
}) {
  const allowed = new Set(codes),
    failure = (code) => new ErrorType(allowed.has(code) ? code : "transport");
  if (signal?.aborted) throw failure("aborted");
  const worker = new Worker(url, {
      workerData,
      resourceLimits: { maxOldGenerationSizeMb: 128 },
    }),
    threadId = worker.threadId;
  let closed = false,
    exited = false,
    closing,
    termination,
    pending,
    header,
    next = 0,
    reads = 0,
    readyResolve,
    readyReject,
    exitResolve;
  const ready = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
    }),
    exit = new Promise((resolve) => {
      exitResolve = resolve;
    });
  const cleanup = () => {
    clearTimeout(startup);
    signal?.removeEventListener("abort", abort);
  };
  const terminate = () =>
    (termination ??= worker
      .terminate()
      .catch(() => {})
      .then(() => exit));
  const stop = (code) => {
    closed = true;
    cleanup();
    const e = failure(code);
    readyReject(e);
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(e);
      pending = undefined;
    }
    void terminate();
  };
  // Common owners already schedule close before aborting their lifetime signal.
  const abort = () =>
      queueMicrotask(() => {
        if (!closing && !closed) stop("aborted");
      }),
    startup = setTimeout(() => stop("deadline"), requestTimeoutMs);
  startup.unref();
  signal?.addEventListener("abort", abort, { once: true });
  worker.on("message", (m) => {
    if (m?.type === "failed") {
      stop(m.code);
      return;
    }
    if (m?.type === "ready") {
      if (closed) return;
      clearTimeout(startup);
      try {
        header = prepareHeader(m.header);
        readyResolve();
      } catch {
        stop("format");
      }
      return;
    }
    if (m?.type !== "reply" || !pending || m.id !== pending.id) return;
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    if (m.code) {
      p.reject(failure(m.code));
      stop(m.code);
      return;
    }
    if (p.method === "read") reads++;
    p.resolve(m.value);
  });
  worker.on("error", () => stop("transport"));
  worker.on("exit", () => {
    exited = true;
    exitResolve();
    if (!closed && !closing) stop("transport");
  });
  function request(method, timeout = requestTimeoutMs) {
    if (closed || (closing && method !== "close"))
      return Promise.reject(failure("closed"));
    if (pending) return Promise.reject(failure("busy"));
    return new Promise((resolve, reject) => {
      const id = ++next,
        timer = setTimeout(() => stop("deadline"), timeout);
      timer.unref();
      pending = { id, method, resolve, reject, timer };
      try {
        worker.postMessage({ id, method });
      } catch {
        stop("transport");
      }
    });
  }
  async function close() {
    if (closing) return closing;
    if (closed) {
      await terminate();
      return { forced: true, workerExited: true };
    }
    if (pending) {
      stop("closed");
      await terminate();
      return { forced: true, workerExited: true };
    }
    closing = (async () => {
      let acknowledged = false;
      const timer = setTimeout(() => stop("deadline"), closeTimeoutMs);
      timer.unref();
      try {
        await request("close", closeTimeoutMs);
        acknowledged = true;
        await exit;
      } catch {
        await terminate();
      } finally {
        clearTimeout(timer);
        closed = true;
        cleanup();
      }
      return Object.freeze({
        forced: !acknowledged || termination !== undefined,
        workerExited: true,
      });
    })();
    return closing;
  }
  try {
    if (signal?.aborted) stop("aborted");
    await ready;
  } catch (e) {
    await terminate();
    throw e;
  }
  return Object.freeze({
    get closed() {
      return closed || !!closing;
    },
    metadata: () => header,
    stats: () =>
      Object.freeze({
        readRequests: reads,
        pending: pending ? 1 : 0,
        maxPending: 1,
        workerThreadId: threadId,
        workerExited: exited,
      }),
    async read() {
      const value = await request("read");
      if (value === null) return null;
      try {
        return decode(value, header);
      } catch {
        stop("format");
        await terminate();
        throw failure("format");
      }
    },
    close,
  });
}
