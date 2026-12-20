// src/integrations/myfitnesspal/files/myfitnesspal-worker.ts
import { readMyFitnessPalCsv, MyFitnessPalImportError } from "./myfitnesspal.js";
function readMyFitnessPalCsvInWorker(input, options) {
  const batchSize = options.batchSize ?? 128, timeoutMs = options.timeoutMs ?? 3e4, maxBytes = options.maxBytes ?? 16777216;
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 67108864 || input.length > maxBytes || !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1024 || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 12e4 || typeof options.onBatch !== "function") return Promise.reject(new MyFitnessPalImportError("input"));
  if (options.signal?.aborted) return Promise.reject(new MyFitnessPalImportError("aborted"));
  const owned = new Uint8Array(input);
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = options.workerFactory?.() ?? new Worker(new URL("../workers/myfitnesspal-browser.js", import.meta.url), { type: "module" });
    } catch {
      reject(new MyFitnessPalImportError("worker"));
      return;
    }
    let done = false, consuming = false, sequence = 0, timer;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      worker.removeEventListener("message", message);
      worker.removeEventListener("error", failed);
      worker.removeEventListener("messageerror", failed);
      worker.terminate();
      if (error) reject(error);
      else resolve();
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(new MyFitnessPalImportError("deadline")), timeoutMs);
    };
    const abort = () => finish(new MyFitnessPalImportError("aborted")), failed = () => finish(new MyFitnessPalImportError("worker"));
    const message = (event) => {
      if (done) return;
      const m = event.data;
      if (m?.type === "error") {
        const codes = ["input", "format", "capacity", "aborted", "deadline", "worker"];
        finish(new MyFitnessPalImportError(codes.includes(m.code) ? m.code : "worker", Number.isSafeInteger(m.line) && m.line >= 0 ? m.line : 0));
        return;
      }
      if (m?.type === "done" && !consuming) {
        finish();
        return;
      }
      if (m?.type !== "batch" || consuming || m.sequence !== sequence || !Array.isArray(m.events) || !m.events.length || m.events.length > batchSize) {
        failed();
        return;
      }
      consuming = true;
      arm();
      Promise.resolve().then(() => {
        if (!done) return options.onBatch(m.events);
      }).then(() => {
        if (done) return;
        consuming = false;
        sequence++;
        arm();
        try {
          worker.postMessage({ type: "ack", sequence: m.sequence });
        } catch {
          failed();
        }
      }, finish);
    };
    worker.addEventListener("message", message);
    worker.addEventListener("error", failed);
    worker.addEventListener("messageerror", failed);
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) {
      abort();
      return;
    }
    arm();
    const { kind, delimiter, header, columnPolicy, maxRows, maxColumns, maxCellChars, maxRowChars } = options;
    try {
      worker.postMessage({ type: "start", bytes: owned, batchSize, options: { kind, delimiter, header, columnPolicy, maxBytes, maxRows, maxColumns, maxCellChars, maxRowChars } }, [owned.buffer]);
    } catch {
      failed();
    }
  });
}
function startMyFitnessPalWorker(port) {
  let iterator, started = false, closed = false, awaiting = false, sequence = 0, batchSize = 128;
  const fail = (e) => {
    if (closed) return;
    closed = true;
    iterator?.return(void 0);
    iterator = void 0;
    port.postMessage({ type: "error", code: e instanceof MyFitnessPalImportError ? e.code : "worker", line: e instanceof MyFitnessPalImportError ? e.line : 0 });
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
      awaiting = true;
      port.postMessage({ type: "batch", sequence, events });
    } catch (e) {
      fail(e);
    }
  };
  port.onMessage((m) => {
    if (closed) return;
    if (m?.type === "ack" && awaiting && m.sequence === sequence) {
      awaiting = false;
      sequence++;
      pump();
      return;
    }
    if (m?.type !== "start" || started || !Number.isInteger(m.batchSize) || m.batchSize < 1 || m.batchSize > 1024) {
      fail(new MyFitnessPalImportError("worker"));
      return;
    }
    started = true;
    batchSize = m.batchSize;
    try {
      iterator = readMyFitnessPalCsv(m.bytes, m.options);
      pump();
    } catch (e) {
      fail(e);
    }
  });
}
export {
  readMyFitnessPalCsvInWorker,
  startMyFitnessPalWorker
};
