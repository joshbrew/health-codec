// src/files/recording-worker.ts
import { HealthImportError, importInteger, utf8Length } from "./binary.js";
async function* readHealthFile(input, format, options = {}) {
  yield* selectReader(input, format, options);
}
var formats = /* @__PURE__ */ new Set(["edf", "xdf", "apple-health", "gpx", "tcx", "avro", "embraceplus", "empatica-e4", "empatica-biomarker", "empatica-report"]);
async function* selectReader(input, format, options, worker = false) {
  switch (format) {
    case "edf": {
      if (typeof input === "string") throw new HealthImportError("input");
      const { openEdf } = await import("./edf.js");
      const file = await openEdf(input, options);
      yield file.header;
      yield* file.records();
      return;
    }
    case "xdf": {
      if (typeof input === "string") throw new HealthImportError("input");
      const { readXdf } = await import("./xdf.js");
      yield* readXdf(input, options);
      return;
    }
    case "avro": {
      if (typeof input === "string") throw new HealthImportError("input");
      const { readAvro } = await import("./avro.js");
      yield* readAvro(input, options);
      return;
    }
    case "apple-health":
    case "gpx":
    case "tcx": {
      const { readAppleHealthXml, readGpx, readTcx } = await import("./health-xml.js");
      const read = { "apple-health": readAppleHealthXml, gpx: readGpx, tcx: readTcx }[format];
      yield* read(input, options);
      return;
    }
    case "embraceplus":
    case "empatica-e4":
    case "empatica-biomarker":
    case "empatica-report":
      yield* readEmpatica(input, format, options, worker);
      return;
    default:
      throw new HealthImportError("input");
  }
}
async function* readEmpatica(input, format, options, worker) {
  const readers = await import("./empatica.js");
  try {
    yield* empaticaEvents(readers, input, format, options);
  } catch (error) {
    if (worker && error instanceof readers.EmpaticaError) {
      const { code } = error;
      if (code === "input" || code === "format" || code === "capacity" || code === "aborted") throw new HealthImportError(code);
    }
    throw error;
  }
}
function empaticaEvents(readers, input, format, options) {
  if (format === "embraceplus") {
    if (typeof input === "string") throw new HealthImportError("input");
    return readers.readEmbracePlus(input, options);
  }
  const csv = input instanceof Blob ? input.stream() : input;
  if (format === "empatica-e4") {
    const config = options;
    return readers.readEmpaticaE4(csv, config.kind, config);
  } else if (format === "empatica-biomarker") {
    const config = options;
    return readers.readEmpaticaBiomarker(csv, config.kind, config);
  } else {
    const config = options;
    return readers.readEmpaticaReport(csv, config.kind, config);
  }
}
function readRecordingInWorker(input, options) {
  let batchSize, timeoutMs;
  try {
    batchSize = importInteger(options.batchSize ?? 16, 1, 256);
    timeoutMs = importInteger(options.timeoutMs ?? 3e4, 1, 3e5);
    if (!formats.has(options.format) || typeof options.onBatch !== "function" || options.signal?.aborted) throw new HealthImportError(options.signal?.aborted ? "aborted" : "input");
    const bytes = typeof input === "string" ? utf8Length(input) : input instanceof Uint8Array ? input.byteLength : typeof Blob !== "undefined" && input instanceof Blob ? input.size : NaN;
    const limits = options.options, max = limits?.maxFileBytes ?? limits?.maxBytes ?? 8 * 1024 ** 3;
    if (!Number.isSafeInteger(bytes) || bytes > max || input instanceof Uint8Array && typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new HealthImportError("capacity");
  } catch (error) {
    return Promise.reject(error);
  }
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = options.workerFactory?.() ?? new Worker(new URL("../workers/recording-browser.js", import.meta.url), { type: "module" });
    } catch {
      reject(new HealthImportError("worker"));
      return;
    }
    let closed = false, consuming = false, sequence = 0, timer;
    const close = (error) => {
      if (closed) return;
      closed = true;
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
      timer = setTimeout(() => close(new HealthImportError("deadline")), timeoutMs);
    };
    const abort = () => close(new HealthImportError("aborted")), failed = () => close(new HealthImportError("worker"));
    const message = (event) => {
      const data = event.data;
      if (closed) return;
      if (data?.type === "error") {
        const codes = ["input", "format", "capacity", "truncated", "unsupported", "aborted", "deadline", "worker"];
        close(new HealthImportError(codes.includes(data.code) ? data.code : "worker", Number.isSafeInteger(data.offset) && data.offset >= 0 ? data.offset : 0));
        return;
      }
      if (data?.type === "done" && !consuming) {
        close();
        return;
      }
      if (data?.type !== "batch" || consuming || data.sequence !== sequence || !Array.isArray(data.events) || !data.events.length || data.events.length > batchSize) {
        failed();
        return;
      }
      consuming = true;
      arm();
      Promise.resolve().then(() => {
        if (!closed) return options.onBatch(data.events);
      }).then(() => {
        if (closed) return;
        consuming = false;
        sequence++;
        arm();
        try {
          worker.postMessage({ type: "ack", sequence: data.sequence });
        } catch {
          failed();
        }
      }, () => close(new HealthImportError("worker")));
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
    try {
      const owned = input instanceof Uint8Array ? new Uint8Array(input) : input;
      worker.postMessage({ type: "start", input: owned, format: options.format, options: options.options ?? {}, batchSize }, owned instanceof Uint8Array ? [owned.buffer] : []);
    } catch {
      failed();
    }
  });
}
function startRecordingWorker(port) {
  let started = false, closed = false, awaiting = false, pumping = false, sequence = 0, batchSize = 16, iterator;
  const fail = (error) => {
    if (closed) return;
    closed = true;
    void Promise.resolve(iterator?.return?.()).catch(() => {
    });
    port.postMessage({ type: "error", code: error instanceof HealthImportError ? error.code : "format", offset: error instanceof HealthImportError ? error.offset : 0 });
  };
  const pump = async () => {
    if (pumping || closed) return;
    pumping = true;
    try {
      const events = [], buffers = /* @__PURE__ */ new Set();
      let bytes = 0;
      const visit = (value) => {
        if (ArrayBuffer.isView(value)) {
          const buffer = value.buffer;
          if (!buffers.has(buffer)) {
            buffers.add(buffer);
            bytes += buffer.byteLength;
          }
        } else if (typeof value === "string") bytes += value.length * 2;
        else if (typeof value === "number" || typeof value === "bigint") bytes += 8;
        else if (value instanceof Map) {
          for (const [k, v] of value) {
            visit(k);
            visit(v);
          }
        } else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) {
          if (k !== "header") visit(v);
        }
      };
      while (events.length < batchSize && bytes < 4 * 1024 ** 2) {
        const next = await iterator.next();
        if (closed) return;
        if (next.done) break;
        visit(next.value);
        events.push(next.value);
      }
      if (!events.length) {
        closed = true;
        port.postMessage({ type: "done" });
        return;
      }
      awaiting = true;
      port.postMessage({ type: "batch", sequence, events }, [...buffers]);
    } catch (error) {
      fail(error);
    } finally {
      pumping = false;
    }
  };
  port.onMessage((data) => {
    if (closed) return;
    if (data?.type === "ack" && awaiting && data.sequence === sequence) {
      awaiting = false;
      sequence++;
      void Promise.resolve().then(pump);
      return;
    }
    if (data?.type !== "start" || started) {
      fail(new HealthImportError("input"));
      return;
    }
    started = true;
    try {
      batchSize = importInteger(data.batchSize, 1, 256);
      iterator = selectReader(data.input, data.format, data.options ?? {}, true);
      void pump();
    } catch (error) {
      fail(error);
    }
  });
}
export {
  readHealthFile,
  readRecordingInWorker,
  startRecordingWorker
};
