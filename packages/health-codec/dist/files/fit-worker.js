// src/files/fit-worker.ts
import { FitError, readFit } from "./fit.js";
function readFitInWorker(input, options) {
  const batchSize = options.batchSize ?? 128, timeoutMs = options.timeoutMs ?? 3e4, maxBytes = options.maxBytes ?? 16 * 1024 * 1024;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1024 || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 12e4 || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || typeof options.onBatch !== "function") return Promise.reject(new FitError("input", 0));
  if (!(input instanceof Uint8Array) || input.length > maxBytes || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) return Promise.reject(new FitError("input", 0));
  if (options.signal?.aborted) return Promise.reject(new FitError("aborted", 0));
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = options.workerFactory?.() ?? new Worker(new URL("../workers/fit-browser.js", import.meta.url), { type: "module" });
    } catch (error) {
      reject(error);
      return;
    }
    let finished = false, consuming = false, expected = 0, timer;
    const cleanup = (error, success = false) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", aborted);
      worker.removeEventListener("message", message);
      worker.removeEventListener("error", failed);
      worker.removeEventListener("messageerror", failed);
      worker.terminate();
      if (success) resolve();
      else reject(error ?? new Error("FIT import failed"));
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cleanup(new Error("FIT worker deadline exceeded")), timeoutMs);
    };
    const aborted = () => cleanup(new FitError("aborted", 0));
    const failed = () => cleanup(new Error("FIT worker failed"));
    const message = (event) => {
      const data = event.data;
      if (finished) return;
      if (data?.type === "error") {
        cleanup(new FitError(data.code, data.offset));
        return;
      }
      if (data?.type === "done" && !consuming) {
        cleanup(void 0, true);
        return;
      }
      if (data?.type !== "batch" || consuming || data.sequence !== expected || !Array.isArray(data.events) || data.events.length < 1 || data.events.length > batchSize) {
        cleanup(new Error("Invalid FIT worker protocol"));
        return;
      }
      consuming = true;
      arm();
      Promise.resolve().then(() => {
        if (!finished) return options.onBatch(data.events);
      }).then(() => {
        if (finished) return;
        consuming = false;
        expected++;
        arm();
        try {
          worker.postMessage({ type: "ack", sequence: data.sequence });
        } catch (error) {
          cleanup(error);
        }
      }, cleanup);
    };
    worker.addEventListener("message", message);
    worker.addEventListener("error", failed);
    worker.addEventListener("messageerror", failed);
    options.signal?.addEventListener("abort", aborted, { once: true });
    if (options.signal?.aborted) {
      aborted();
      return;
    }
    arm();
    const { maxRecords, maxFiles, maxDeveloperFields } = options;
    try {
      const bytes = new Uint8Array(input);
      worker.postMessage({ type: "start", bytes, batchSize, options: { maxBytes, maxRecords, maxFiles, maxDeveloperFields } }, [bytes.buffer]);
    } catch (error) {
      cleanup(error);
    }
  });
}
function startFitWorker(port) {
  let iterator, awaiting = false, sequence = 0, started = false, closed = false, batchSize = 128;
  const fail = (error) => {
    if (closed) return;
    closed = true;
    iterator?.return?.();
    iterator = void 0;
    port.postMessage({ type: "error", code: error instanceof FitError ? error.code : "input", offset: error instanceof FitError ? error.offset : 0 });
  };
  const pump = () => {
    try {
      const events = [];
      while (events.length < batchSize) {
        const next = iterator.next();
        if (next.done) break;
        events.push(next.value);
      }
      if (!events.length) {
        closed = true;
        iterator = void 0;
        port.postMessage({ type: "done" });
        return;
      }
      const buffers = /* @__PURE__ */ new Set();
      const visit = (value) => {
        if (value instanceof Uint8Array) {
          buffers.add(value.buffer);
          return;
        }
        if (value && typeof value === "object") for (const child of Object.values(value)) visit(child);
      };
      visit(events);
      awaiting = true;
      port.postMessage({ type: "batch", sequence, events }, [...buffers]);
    } catch (error) {
      fail(error);
    }
  };
  port.onMessage((data) => {
    if (closed) return;
    if (data?.type === "ack" && awaiting && data.sequence === sequence) {
      awaiting = false;
      sequence++;
      pump();
      return;
    }
    if (data?.type !== "start" || started || !Number.isInteger(data.batchSize) || data.batchSize < 1 || data.batchSize > 1024) {
      fail(new FitError("input", 0));
      return;
    }
    started = true;
    batchSize = data.batchSize;
    try {
      iterator = readFit(data.bytes, data.options);
      pump();
    } catch (error) {
      fail(error);
    }
  });
}
export {
  readFitInWorker,
  startFitWorker
};
