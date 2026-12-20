// src/integrations/myfitnesspal/files/myfitnesspal.ts
import { readCsv, readCsvStream, csvCells, CsvImportError } from "./csv.js";
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new MyFitnessPalImportError("input");
  return v;
};
var MyFitnessPalImportError = class extends Error {
  code;
  line;
  constructor(code, line = 0) {
    super(`MyFitnessPal import failed: ${code} (line ${line})`);
    this.name = "MyFitnessPalImportError";
    this.code = code;
    this.line = line;
  }
};
var kinds = ["nutrition", "progress", "exercise"];
var convert = (e) => e instanceof CsvImportError ? new MyFitnessPalImportError(e.code, e.line) : e;
function check(o) {
  if (!o || !kinds.includes(o.kind)) throw new MyFitnessPalImportError("input");
}
function readMyFitnessPalCsv(input, o) {
  check(o);
  let iterator;
  try {
    iterator = readCsv(input, o);
  } catch (e) {
    throw convert(e);
  }
  return (function* () {
    try {
      yield* iterator;
    } catch (e) {
      throw convert(e);
    }
  })();
}
async function* readMyFitnessPalCsvStream(input, o) {
  check(o);
  try {
    yield* readCsvStream(input, o);
  } catch (e) {
    throw convert(e);
  }
}
var myFitnessPalCells = csvCells;
function createMyFitnessPalImportClient(options) {
  if (!options || typeof options.authorize !== "function" || typeof options.onBatch !== "function") throw new MyFitnessPalImportError("input");
  const s = options.source;
  if (!s || [s.exportId, s.ownerId, s.targetUserId].some((v) => typeof v !== "string" || !v.length || v.length > 512 || /[\x00-\x1f\x7f]/.test(v))) throw new MyFitnessPalImportError("input");
  integer(s.importedTimeMs, 0, Number.MAX_SAFE_INTEGER);
  const authorize = options.authorize, onBatch = options.onBatch;
  const source = Object.freeze({ exportId: s.exportId, ownerId: s.ownerId, targetUserId: s.targetUserId, importedTimeMs: s.importedTimeMs, providerId: "myfitnesspal", transport: "file", identityBinding: "host-asserted-export" }), batchSize = integer(options.batchSize ?? 128, 1, 1024);
  let busy = false;
  async function consume(make, signal) {
    if (busy) throw new MyFitnessPalImportError("capacity");
    busy = true;
    let sequence = 0, rows = 0;
    try {
      await authorize(source);
      let events = [];
      const flush = async () => {
        if (signal?.aborted) throw new MyFitnessPalImportError("aborted");
        await authorize(source);
        if (signal?.aborted) throw new MyFitnessPalImportError("aborted");
        await onBatch(Object.freeze({ source, sequence: sequence++, events: Object.freeze(events) }));
        events = [];
      };
      for await (const event of make()) {
        if (signal?.aborted) throw new MyFitnessPalImportError("aborted");
        events.push(Object.freeze(event));
        if (event.type === "row") rows++;
        if (events.length >= batchSize) await flush();
      }
      if (events.length) await flush();
      if (signal?.aborted) throw new MyFitnessPalImportError("aborted");
      await authorize(source);
      if (signal?.aborted) throw new MyFitnessPalImportError("aborted");
      return Object.freeze({ complete: true, source, rows, batches: sequence });
    } finally {
      busy = false;
    }
  }
  return Object.freeze({ importCsv: (input, o) => {
    if (busy) return Promise.reject(new MyFitnessPalImportError("capacity"));
    const iterator = readMyFitnessPalCsv(input, o);
    return consume(() => iterator, o.signal);
  }, importCsvStream: (input, o) => consume(() => readMyFitnessPalCsvStream(input, o), o.signal) });
}
export {
  MyFitnessPalImportError,
  createMyFitnessPalImportClient,
  myFitnessPalCells,
  readMyFitnessPalCsv,
  readMyFitnessPalCsvStream
};
