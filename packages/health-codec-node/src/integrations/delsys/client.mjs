import { Worker } from "node:worker_threads";
import { isIP } from "node:net";
import {
  TrignoError,
  trignoPorts,
  trignoDevice as defineTrigno,
} from "health-codec/local/trigno";
import { createSource } from "health-codec";
/** One worker owns command/data sockets and framing. Read and control have separate single-request lanes. */
export function createTrignoSession(input) {
  const options = {
      ...input,
      source: createSource(input.source),
      ports: [...(input.ports ?? ["primary"])],
      legacySampleRates: { ...input.legacySampleRates },
      dataPorts: { ...input.dataPorts },
    },
    signal = options.signal;
  delete options.signal;
  const timeout = options.timeoutMs ?? 30000,
    startup = options.startupTimeoutMs ?? 60000,
    closeMs = options.closeTimeoutMs ?? 5000;
  if (options.ownership !== "exclusive") throw new TrignoError("ownership");
  if (
    !isIP(options.host ?? "127.0.0.1") ||
    !options.ports.length ||
    options.ports.length > 4 ||
    options.ports.some((p) => !Object.hasOwn(trignoPorts, p)) ||
    [timeout, startup, closeMs].some(
      (n) => !Number.isSafeInteger(n) || n < 1 || n > 120000,
    )
  )
    throw new TrignoError("input");
  if (signal?.aborted) throw new TrignoError("aborted");
  const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
      workerData: { options },
      resourceLimits: { maxOldGenerationSizeMb: 64 },
    }),
    pending = new Map(),
    lanes = new Set();
  let descriptor,
    nativeClosed = false,
    knownCloseReport,
    closed = false,
    closing = false,
    next = 0,
    readyResolve,
    readyReject,
    termination,
    closePromise;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  void ready.catch(() => {});
  const startupTimer = setTimeout(() => {
    readyReject(new TrignoError("deadline"));
    void force();
  }, startup);
  startupTimer.unref();
  const cleanup = () => {
    clearTimeout(startupTimer);
    signal?.removeEventListener("abort", abort);
  };
  function rejectPending(code) {
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(new TrignoError(code));
    }
    pending.clear();
    lanes.clear();
  }
  function force() {
    if (termination) return termination;
    closed = true;
    closing = true;
    cleanup();
    readyReject(new TrignoError("closed"));
    rejectPending("closed");
    termination = worker.terminate().then(() => {});
    return termination;
  }
  const abort = () => {
    readyReject(new TrignoError("aborted"));
    void close();
  };
  signal?.addEventListener("abort", abort, { once: true });
  function request(method, args = [], isClose = false) {
    if (closed || (closing && !isClose))
      return Promise.reject(new TrignoError("closed"));
    if (method === "read" && !options.ports.includes(args[0]))
      return Promise.reject(new TrignoError("input"));
    const lane =
      method === "read"
        ? "read:" + args[0]
        : method === "close"
          ? "close"
          : "control";
    if (lanes.has(lane)) return Promise.reject(new TrignoError("busy"));
    lanes.add(lane);
    return new Promise((resolve, reject) => {
      const id = ++next,
        timer = setTimeout(
          () => {
            pending.delete(id);
            lanes.delete(lane);
            reject(new TrignoError("deadline"));
            void force();
          },
          isClose ? closeMs : timeout + closeMs,
        );
      timer.unref();
      pending.set(id, { resolve, reject, timer, lane });
      try {
        worker.postMessage({ id, method, args });
      } catch {
        void force();
      }
    });
  }
  worker.on("message", (m) => {
    if (closed) return;
    if (m.type === "ready") {
      clearTimeout(startupTimer);
      descriptor = m.descriptor;
      readyResolve(descriptor);
      return;
    }
    if (m.type === "failed") {
      knownCloseReport = m.closeReport;
      readyReject(new TrignoError(m.code, m.reply));
      void force();
      return;
    }
    if (m.type !== "reply") return;
    nativeClosed = !!m.closed;
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    lanes.delete(p.lane);
    clearTimeout(p.timer);
    if (m.code)
      p.reject(new TrignoError(signal?.aborted ? "aborted" : m.code, m.reply));
    else
      p.resolve(
        p.lane.startsWith("read:")
          ? {
              ...m.value,
              descriptor,
              portDescriptor: descriptor.ports.find(
                (p) => p.port === m.value.port,
              ),
            }
          : m.value,
      );
  });
  worker.on("error", () => {
    readyReject(new TrignoError("transport"));
    rejectPending("transport");
    void force();
  });
  worker.on("exit", () => {
    if (!closed) {
      readyReject(new TrignoError("transport"));
      rejectPending("transport");
      void force();
    }
  });
  async function call(method, args) {
    await ready;
    if (signal?.aborted) throw new TrignoError("aborted");
    if (nativeClosed) throw new TrignoError("closed");
    return request(method, args);
  }
  function close() {
    if (closePromise) return closePromise;
    closing = true;
    closePromise = (async () => {
      if (knownCloseReport) {
        await force();
        return Object.freeze({ ...knownCloseReport, forced: false });
      }
      let result = {
        stop: "failed",
        portReports: [],
        forced: true,
        trailingBytes: null,
        stopError: "worker-terminated",
      };
      try {
        result = { ...(await request("close", [], true)), forced: false };
      } catch {
      } finally {
        await force();
      }
      return Object.freeze(result);
    })();
    return closePromise;
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed || closing || nativeClosed;
    },
    close,
    query: (q) => call("query", [q]),
    querySensor: (slot, q) => call("querySensor", [slot, q]),
    queryChannel: (slot, ch, q) => call("queryChannel", [slot, ch, q]),
    start: () => call("start", []),
    stop: () => call("stop", []),
    read: (port) => call("read", [port]),
  });
}
/** Explicit metric mapping; no primary-port=EMG or aux-port=acceleration guess. */
export function trignoDevice(mapping) {
  const pinned = { ...mapping },
    ports = Object.values(pinned);
  return defineTrigno(pinned, (input, signal) =>
    createTrignoSession({ ...input, ports, signal }),
  );
}
