// src/files/edf.ts
import { binaryFile, fileBytes, checkImportAbort, HealthImportError, importInteger, utf8 } from "./binary.js";
import { binaryFile as binaryFile2, HealthImportError as HealthImportError2 } from "./binary.js";
var ascii = (bytes, start, size) => {
  const field = bytes.subarray(start, start + size);
  if (field.some((b) => b < 32 || b > 126)) throw new HealthImportError("format", start);
  return String.fromCharCode(...field).trimEnd();
};
function numeric(text, offset, integer = false) {
  if (!(integer ? /^[+-]?\d+$/ : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/).test(text.trim())) throw new HealthImportError("format", offset);
  const n = Number(text);
  if (!Number.isFinite(n) || integer && !Number.isSafeInteger(n)) throw new HealthImportError("format", offset);
  return n;
}
function edfAnnotations(raw) {
  const result = [];
  let start = 0;
  while (start < raw.length) {
    if (raw[start] === 0) {
      start++;
      continue;
    }
    const end = raw.indexOf(0, start);
    if (end < 0) throw new HealthImportError("format", start);
    const bytes = raw.slice(start, end), first = bytes.indexOf(20);
    if (first < 1 || bytes[bytes.length - 1] !== 20) throw new HealthImportError("format", start);
    const clock = utf8(bytes.subarray(0, first)), parts = clock.split("");
    if (parts.length > 2 || !/^[+-]\d+(?:\.\d+)?$/.test(parts[0]) || parts.length === 2 && !/^\d+(?:\.\d+)?$/.test(parts[1])) throw new HealthImportError("format", start);
    const onsetSeconds = Number(parts[0]), durationSeconds = parts.length === 2 ? Number(parts[1]) : void 0;
    if (!Number.isFinite(onsetSeconds) || durationSeconds !== void 0 && !Number.isFinite(durationSeconds)) throw new HealthImportError("format", start);
    result.push({ onsetSeconds, ...durationSeconds === void 0 ? {} : { durationSeconds }, texts: utf8(bytes.subarray(first + 1, bytes.length - 1)).split(""), raw: bytes });
    start = end + 1;
  }
  return result;
}
async function openEdf(input, options = {}) {
  checkImportAbort(options.signal);
  if (input instanceof Uint8Array && input.length > (options.maxFileBytes ?? 8 * 1024 ** 3)) throw new HealthImportError("capacity");
  const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  const maxFile = importInteger(options.maxFileBytes ?? 8 * 1024 ** 3, 256, Number.MAX_SAFE_INTEGER), maxSignals = importInteger(options.maxSignals ?? 512, 1, 4096);
  const maxRecord = importInteger(options.maxRecordBytes ?? 16 * 1024 ** 2, 2, 64 * 1024 ** 2), maxRecords = importInteger(options.maxRecords ?? 1e7, 1, 1e8);
  const maxSamples = importInteger(options.maxSamplesPerRecord ?? 1e6, 1, 8e6);
  if (!source || typeof source.read !== "function" || !Number.isSafeInteger(source.size) || source.size < 256 || source.size > maxFile) throw new HealthImportError("capacity");
  const initial = await fileBytes(source, 0, 256, options.signal), bdf = initial[0] === 255 && String.fromCharCode(...initial.subarray(1, 8)) === "BIOSEMI";
  if (!bdf && ascii(initial, 0, 8).trim() !== "0") throw new HealthImportError("unsupported");
  const ns = numeric(ascii(initial, 252, 4), 252, true), headerBytes = numeric(ascii(initial, 184, 8), 184, true);
  if (ns < 1 || ns > maxSignals || headerBytes !== 256 + ns * 256) throw new HealthImportError("format", 184);
  const raw = new Uint8Array(headerBytes);
  raw.set(initial);
  raw.set(await fileBytes(source, 256, headerBytes - 256, options.signal), 256);
  const recordDurationSeconds = numeric(ascii(raw, 244, 8), 244), declaredRecords = numeric(ascii(raw, 236, 8), 236, true);
  if (recordDurationSeconds <= 0 || declaredRecords < -1) throw new HealthImportError("format", 236);
  let cursor = 256;
  const column = (size) => {
    const out = Array.from({ length: ns }, (_, i) => ascii(raw, cursor + i * size, size));
    cursor += size * ns;
    return out;
  };
  const labels = column(16), transducers = column(80), units = column(8), pmin = column(8), pmax = column(8), dmin = column(8), dmax = column(8), filters = column(80), samples = column(8), reservedSignals = column(32);
  let sampleCount = 0;
  const signals = labels.map((label, index) => {
    const physicalMin = numeric(pmin[index], 256), physicalMax = numeric(pmax[index], 256), digitalMin = numeric(dmin[index], 256, true), digitalMax = numeric(dmax[index], 256, true), samplesPerRecord = numeric(samples[index], 256, true);
    if (digitalMin >= digitalMax || digitalMin < (bdf ? -8388608 : -32768) || digitalMax > (bdf ? 8388607 : 32767) || samplesPerRecord < 1) throw new HealthImportError("format", 256);
    sampleCount += samplesPerRecord;
    if (sampleCount > maxSamples) throw new HealthImportError("capacity", 256);
    return Object.freeze({ index, label, transducer: transducers[index], unit: units[index], physicalMin, physicalMax, digitalMin, digitalMax, prefilter: filters[index], samplesPerRecord, sampleRateHz: samplesPerRecord / recordDurationSeconds, reserved: reservedSignals[index], annotation: label === (bdf ? "BDF Annotations" : "EDF Annotations") });
  });
  const recordBytes = sampleCount * (bdf ? 3 : 2), payload = source.size - headerBytes;
  if (recordBytes > maxRecord) throw new HealthImportError("capacity", headerBytes);
  if (payload < 0 || payload % recordBytes !== 0 || declaredRecords !== -1 && payload / recordBytes !== declaredRecords) throw new HealthImportError("truncated", headerBytes);
  const records = payload / recordBytes;
  if (records > maxRecords) throw new HealthImportError("capacity");
  const reserved = ascii(raw, 192, 44), plus = reserved.startsWith(bdf ? "BDF+" : "EDF+");
  const continuity = plus ? reserved[4] === "C" ? "continuous" : reserved[4] === "D" ? "discontinuous" : void 0 : "unspecified";
  if (!continuity || plus && !signals.some((s) => s.annotation)) throw new HealthImportError("format", 192);
  const header = { kind: "header", format: bdf ? "bdf" : "edf", version: raw.slice(0, 8), patient: ascii(raw, 8, 80), recording: ascii(raw, 88, 80), startDate: ascii(raw, 168, 8), startTime: ascii(raw, 176, 8), reserved, continuity, headerBytes, declaredRecords, records, recordDurationSeconds, recordBytes, signals, raw };
  Object.freeze(signals);
  Object.freeze(header);
  return Object.freeze({
    header,
    async *records(o = {}) {
      const from = importInteger(o.fromRecord ?? 0, 0, records), to = importInteger(o.toRecord ?? records, from, records);
      for (let index = from; index < to; index++) {
        const offset = headerBytes + index * recordBytes, bytes = await fileBytes(source, offset, recordBytes, o.signal ?? options.signal), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        let pos = 0;
        const blocks = signals.map((signal) => {
          const start = pos, digital = bdf ? new Int32Array(signal.samplesPerRecord) : new Int16Array(signal.samplesPerRecord);
          for (let i = 0; i < digital.length; i++, pos += bdf ? 3 : 2) digital[i] = bdf ? (bytes[pos] | bytes[pos + 1] << 8 | bytes[pos + 2] << 16) << 8 >> 8 : view.getInt16(pos, true);
          const rawSignal = bytes.slice(start, pos);
          if (signal.annotation) return { signalIndex: signal.index, digital, raw: rawSignal, annotations: edfAnnotations(rawSignal) };
          const physical = o.physical === false ? void 0 : Float64Array.from(digital, (n) => signal.physicalMin + (n - signal.digitalMin) * (signal.physicalMax - signal.physicalMin) / (signal.digitalMax - signal.digitalMin));
          return { signalIndex: signal.index, digital, raw: rawSignal, ...physical ? { physical } : {} };
        });
        const firstAnnotation = blocks.find((b) => b.annotations)?.annotations?.[0];
        if (plus && (!firstAnnotation || firstAnnotation.texts[0] !== "")) throw new HealthImportError("format", offset);
        yield { kind: "record", index, offset, onsetSeconds: firstAnnotation?.onsetSeconds ?? index * recordDurationSeconds, onsetSource: firstAnnotation ? "annotation" : "nominal", signals: blocks };
      }
    }
  });
}
export {
  HealthImportError2 as HealthImportError,
  binaryFile2 as binaryFile,
  edfAnnotations,
  openEdf
};
