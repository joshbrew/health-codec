// src/cloud/helpers.ts
var errorCodes = /* @__PURE__ */ new Set(["invalid-input", "forbidden", "unauthorized", "reauthorization-required", "rate-limited", "transient", "provider-error", "protocol", "deadline", "closed", "stale", "capacity", "store"]);
var CloudError = class extends Error {
  code;
  retryAtMs;
  upstreamStatus;
  constructor(code, retryAtMs, upstreamStatus) {
    const safe = errorCodes.has(code) ? code : "provider-error";
    super(`Cloud operation failed: ${safe}`);
    this.name = "CloudError";
    this.code = safe;
    if (Number.isSafeInteger(retryAtMs) && retryAtMs >= 0) this.retryAtMs = retryAtMs;
    if (Number.isSafeInteger(upstreamStatus) && upstreamStatus >= 0 && upstreamStatus <= 1e6) this.upstreamStatus = upstreamStatus;
  }
};
function parseCloudJson(source, numericMode = "json") {
  if (!["json", "lossless-integers"].includes(numericMode)) throw new CloudError("invalid-input");
  if (numericMode === "json") return JSON.parse(source);
  const pieces = [];
  let index = 0, previous = 0;
  while (index < source.length) {
    const char = source[index];
    if (char === '"') {
      index++;
      while (index < source.length) {
        const next = source[index++];
        if (next === "\\") index++;
        else if (next === '"') break;
      }
      continue;
    }
    if (char === "-" || char >= "0" && char <= "9") {
      const start = index;
      while (index < source.length && /[0-9eE.+-]/.test(source[index])) index++;
      const token = source.slice(start, index);
      if (/^-?(0|[1-9][0-9]*)$/.test(token) && !Number.isSafeInteger(Number(token))) {
        if (token.length > 128) throw new CloudError("protocol");
        pieces.push(source.slice(previous, start), JSON.stringify(token));
        previous = index;
      }
      continue;
    }
    index++;
  }
  pieces.push(source.slice(previous));
  return JSON.parse(pieces.join(""));
}
function json(value, maxBytes = 1048576) {
  let count = 0, characters = 0;
  const visit = (input, depth) => {
    if (++count > 65536 || depth > 32) throw new CloudError("protocol");
    if (input === null || typeof input === "boolean") return input;
    if (typeof input === "number" && Number.isFinite(input)) return input;
    if (typeof input === "string") {
      characters += input.length;
      if (characters > maxBytes) throw new CloudError("protocol");
      return input;
    }
    if (!input || typeof input !== "object") throw new CloudError("protocol");
    if (Array.isArray(input)) {
      if (input.length > 65536) throw new CloudError("protocol");
      const out2 = [];
      for (let index = 0; index < input.length; index++) {
        const field = Object.getOwnPropertyDescriptor(input, String(index));
        if (!field || !("value" in field)) throw new CloudError("protocol");
        out2.push(visit(field.value, depth + 1));
      }
      return out2;
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new CloudError("protocol");
    const out = /* @__PURE__ */ Object.create(null);
    for (const key of Object.keys(input)) {
      const field = Object.getOwnPropertyDescriptor(input, key);
      if (!("value" in field)) throw new CloudError("protocol");
      characters += key.length;
      if (characters > maxBytes) throw new CloudError("protocol");
      out[key] = visit(field.value, depth + 1);
    }
    return out;
  };
  const result = visit(value, 0);
  if (new TextEncoder().encode(JSON.stringify(result)).length > maxBytes) throw new CloudError("protocol");
  return result;
}

// src/integrations/cronometer/files/cronometer.ts
import { readCsv, readCsvStream, csvCells, CsvImportError } from "./csv.js";
var CronometerImportError = class extends Error {
  code;
  line;
  constructor(code, line = 0) {
    super(`Cronometer import failed: ${code} (line ${line})`);
    this.name = "CronometerImportError";
    this.code = code;
    this.line = line;
  }
};
var kinds = ["servings", "daily-nutrition", "biometrics", "exercises", "notes", "food", "recipe", "chart"];
var convert = (e) => e instanceof CsvImportError ? new CronometerImportError(e.code, e.line) : e;
function check(o) {
  if (!o || !kinds.includes(o.kind)) throw new CronometerImportError("input");
}
function readCronometerCsv(input, o) {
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
async function* readCronometerCsvStream(input, o) {
  check(o);
  try {
    yield* readCsvStream(input, o);
  } catch (e) {
    throw convert(e);
  }
}
var cronometerCells = csvCells;
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CronometerImportError("input");
  return v;
};
function byteLength(s) {
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 128) bytes++;
    else if (c < 2048) bytes += 2;
    else if (c >= 55296 && c <= 56319) {
      const next = s.charCodeAt(++i);
      if (!(next >= 56320 && next <= 57343)) throw new CronometerImportError("format");
      bytes += 4;
    } else {
      if (c >= 56320 && c <= 57343) throw new CronometerImportError("format");
      bytes += 3;
    }
  }
  return bytes;
}
function snapshot(input, max) {
  if (typeof input === "string") {
    if (input.length > max || byteLength(input) > max) throw new CronometerImportError("capacity");
    return input;
  }
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new CronometerImportError("input");
  if (input.byteLength > max) throw new CronometerImportError("capacity");
  return new Uint8Array(input);
}
function readCronometerRecipeJson(input, options = {}) {
  const max = integer(options.maxBytes ?? 4 * 1024 * 1024, 1, 16 * 1024 * 1024), owned = snapshot(input, max);
  let sourceText;
  try {
    sourceText = typeof owned === "string" ? owned : new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(owned);
    const source = sourceText.startsWith("\uFEFF") ? sourceText.slice(1) : sourceText, parsed = parseCloudJson(source, "lossless-integers");
    if (!parsed || typeof parsed !== "object") throw new CronometerImportError("format");
    return { kind: "recipe", raw: json(parsed, max), sourceText };
  } catch (e) {
    throw e instanceof CronometerImportError ? e : new CronometerImportError("format");
  }
}
function createCronometerImportClient(options) {
  if (!options || typeof options.authorize !== "function" || typeof options.onBatch !== "function") throw new CronometerImportError("input");
  const s = options.source;
  if (!s || [s.exportId, s.ownerId, s.targetUserId].some((v) => typeof v !== "string" || !v.length || v.length > 512 || /[\x00-\x1f\x7f]/.test(v))) throw new CronometerImportError("input");
  integer(s.importedTimeMs, 0, Number.MAX_SAFE_INTEGER);
  const authorize = options.authorize, onBatch = options.onBatch;
  const source = Object.freeze({ exportId: s.exportId, ownerId: s.ownerId, targetUserId: s.targetUserId, importedTimeMs: s.importedTimeMs, providerId: "cronometer", transport: "file", identityBinding: "host-asserted-export" }), batchSize = integer(options.batchSize ?? 128, 1, 1024);
  let busy = false;
  async function consume(make, signal) {
    if (busy) throw new CronometerImportError("capacity");
    busy = true;
    let sequence = 0, rows = 0;
    try {
      await authorize(source);
      let events = [];
      const flush = async () => {
        if (signal?.aborted) throw new CronometerImportError("aborted");
        await authorize(source);
        if (signal?.aborted) throw new CronometerImportError("aborted");
        await onBatch(Object.freeze({ source, sequence: sequence++, events: Object.freeze(events) }));
        events = [];
      };
      for await (const event of make()) {
        if (signal?.aborted) throw new CronometerImportError("aborted");
        events.push(Object.freeze(event));
        if (event.type === "row") rows++;
        if (events.length >= batchSize) await flush();
      }
      if (events.length) await flush();
      if (signal?.aborted) throw new CronometerImportError("aborted");
      await authorize(source);
      if (signal?.aborted) throw new CronometerImportError("aborted");
      return Object.freeze({ complete: true, source, rows, batches: sequence });
    } finally {
      busy = false;
    }
  }
  return Object.freeze({ importCsv: (input, o) => {
    if (busy) return Promise.reject(new CronometerImportError("capacity"));
    const iterator = readCronometerCsv(input, o);
    return consume(() => iterator, o.signal);
  }, importCsvStream: (input, o) => consume(() => readCronometerCsvStream(input, o), o.signal) });
}
export {
  CronometerImportError,
  createCronometerImportClient,
  cronometerCells,
  readCronometerCsv,
  readCronometerCsvStream,
  readCronometerRecipeJson
};
