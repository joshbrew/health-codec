import { readCsvStream, CsvImportError } from "../../files/csv.js";
import { neInteger, neText, readNeuroelectricsInfo } from "./info.js";
import {
  NeuroelectricsError,
  type NeuroelectricsInput,
  type NeuroelectricsLayout,
  type NeuroelectricsReadOptions,
  type NeuroelectricsBatch,
  type NeuroelectricsColumn,
  type NeuroelectricsEeg,
  type NeuroelectricsMotion,
  type NeuroelectricsEvents,
} from "./types.js";

/** Snapshots configuration and reparses supplied companion text; caller-owned metadata objects never bypass validation. */
export function validateNeuroelectricsLayout(
  input: NeuroelectricsLayout,
): NeuroelectricsLayout {
  if (
    !input ||
    !Array.isArray(input.eeg) ||
    input.eeg.length < 1 ||
    input.eeg.length > 256
  )
    throw new NeuroelectricsError("input");
  const eeg = Object.freeze(
    Array.from(input.eeg, (c) => Object.freeze({ label: neText(c?.label) })),
  );
  if (
    (input.accelerometer !== undefined &&
      (!input.accelerometer || typeof input.accelerometer !== "object")) ||
    (input.additional !== undefined &&
      (!input.additional || typeof input.additional !== "object"))
  )
    throw new NeuroelectricsError("input");
  const accelerometer =
    input.accelerometer === undefined
      ? undefined
      : Object.freeze({ unit: neText(input.accelerometer.unit) });
  const additional =
    input.additional === undefined
      ? undefined
      : Object.freeze({
          label: neText(input.additional.label),
          ...(input.additional.unit === undefined
            ? {}
            : { unit: neText(input.additional.unit) }),
        });
  const info =
    input.info === undefined
      ? undefined
      : readNeuroelectricsInfo(input.info.text);
  const rate = input.sampleRateHz ?? info?.eegSamplingRateHz;
  if (
    rate !== undefined &&
    (!Number.isFinite(rate) || rate <= 0 || rate > 1000000)
  )
    throw new NeuroelectricsError("input");
  if (
    info &&
    ((info.eegChannels !== undefined && info.eegChannels !== eeg.length) ||
      (info.eegUnit !== undefined && info.eegUnit !== "nV") ||
      (info.eegSamplingRateHz !== undefined &&
        rate !== info.eegSamplingRateHz) ||
      (info.accelerometerEnabled !== undefined &&
        info.accelerometerEnabled !== !!accelerometer) ||
      (accelerometer &&
        ((info.accelerometerChannels !== undefined &&
          info.accelerometerChannels !== 3) ||
          (info.accelerometerUnit !== undefined &&
            info.accelerometerUnit !== accelerometer.unit))) ||
      info.montage.some(
        (c) => c.channel > eeg.length || c.label !== eeg[c.channel - 1].label,
      ))
  )
    throw new NeuroelectricsError("format");
  return Object.freeze({
    eeg,
    ...(accelerometer ? { accelerometer } : {}),
    ...(additional ? { additional } : {}),
    ...(rate === undefined ? {} : { sampleRateHz: rate }),
    ...(info ? { info } : {}),
  });
}
function columns(
  layout: NeuroelectricsLayout,
): Omit<NeuroelectricsColumn, "values">[] {
  const out: Omit<NeuroelectricsColumn, "values">[] = layout.eeg.map((c) => ({
    column: 0,
    label: c.label,
    kind: "eeg",
    unit: "nV",
  }));
  if (layout.accelerometer)
    for (const axis of ["x", "y", "z"])
      out.push({
        column: 0,
        label: axis,
        kind: "accelerometer",
        unit: layout.accelerometer.unit,
      });
  if (layout.additional)
    out.push({ column: 0, ...layout.additional, kind: "additional" });
  out.push(
    { column: 0, label: "marker", kind: "marker" },
    { column: 0, label: "timestamp", kind: "timestamp", unit: "ms" },
  );
  return out.map((c, column) => ({ ...c, column }));
}
async function* chunks(
  input: NeuroelectricsInput,
  max: number,
  signal?: AbortSignal,
): AsyncGenerator<Uint8Array> {
  if (signal?.aborted) throw new NeuroelectricsError("aborted");
  if (typeof input === "string") {
    // ASCII is the native format: reject non-ASCII rather than silently replacing UTF-16 surrogates.
    for (let at = 0; at < input.length; at += max) {
      if (signal?.aborted) throw new NeuroelectricsError("aborted");
      const part = input.slice(at, at + max);
      if (/[^\x00-\x7f]/.test(part)) throw new NeuroelectricsError("format");
      yield new TextEncoder().encode(part);
    }
  } else if (input instanceof Uint8Array) {
    if (!(input.buffer instanceof ArrayBuffer))
      throw new NeuroelectricsError("input");
    // Snapshot the complete in-memory source once, before any asynchronous yield.
    const owned = new Uint8Array(input);
    if (owned.some((n) => n > 127)) throw new NeuroelectricsError("format");
    for (let at = 0; at < owned.length; at += max)
      yield owned.subarray(at, at + max);
  } else {
    if (!input || typeof input[Symbol.asyncIterator] !== "function")
      throw new NeuroelectricsError("input");
    for await (const chunk of input) {
      if (
        !(chunk instanceof Uint8Array) ||
        !(chunk.buffer instanceof ArrayBuffer)
      )
        throw new CsvImportError("input");
      if (chunk.byteLength > max) throw new CsvImportError("capacity");
      if (chunk.some((n) => n > 127)) throw new NeuroelectricsError("format");
      yield chunk;
    }
  }
}
/** Demand-driven ASCII TSV import, O(one source chunk + one bounded batch). Invalid rows are never skipped.
 * Explicit EEG/[XYZ]/[AddSensor]/marker/Unix-ms layout; owned Float64 columns preserve integer/decimal precision.
 * Safe integer timestamps/markers are retained, including repeated/regressing source clocks and held trigger levels.
 * Gzip, NEDF, SDEEG and live NIC TCP are distinct, unimplemented source formats. */
export async function* readNeuroelectricsEasy(
  input: NeuroelectricsInput,
  config: NeuroelectricsLayout,
  options: NeuroelectricsReadOptions = {},
): AsyncGenerator<NeuroelectricsBatch> {
  const layout = validateNeuroelectricsLayout(config),
    spec = columns(layout),
    size = neInteger(options.batchSamples ?? 1024, 1, 65536),
    maxBytes = neInteger(options.maxBytes ?? 16777216, 1, 8 * 1024 ** 3),
    maxRows = neInteger(options.maxRows ?? 1000000, 1, 1000000000),
    maxChunk = neInteger(options.maxChunkBytes ?? 1048576, 1, 16777216),
    budget = neInteger(options.maxBatchBytes ?? 16777216, 128, 67108864);
  if (size * spec.length * 8 > budget)
    throw new NeuroelectricsError("capacity");
  if (
    (typeof input === "string" &&
      input.length > Math.min(maxBytes, 67108864)) ||
    (input instanceof Uint8Array &&
      input.byteLength > Math.min(maxBytes, 67108864))
  )
    throw new NeuroelectricsError("capacity");
  let rows: { line: number; cells: readonly string[] }[] = [],
    values = spec.map(() => new Float64Array(size)),
    firstSample = 0,
    retained = size * spec.length * 8;
  const flush = (): NeuroelectricsBatch => {
    const n = rows.length,
      batch = Object.freeze({
        format: "neuroelectrics-easy" as const,
        firstSample,
        sampleCount: n,
        layout,
        columns: Object.freeze(
          spec.map((c, i) =>
            Object.freeze({
              ...c,
              values: n === size ? values[i] : values[i].slice(0, n),
            }),
          ),
        ),
        rows: Object.freeze(rows),
      });
    firstSample += n;
    rows = [];
    values = spec.map(() => new Float64Array(size));
    retained = size * spec.length * 8;
    return batch;
  };
  try {
    for await (const row of readCsvStream(
      chunks(input, maxChunk, options.signal),
      {
        kind: "neuroelectrics-easy",
        delimiter: "\t",
        header: false,
        maxBytes,
        maxRows,
        maxChunkBytes: maxChunk,
        maxColumns: spec.length,
        maxCellChars: 128,
        maxRowChars: spec.length * 129,
        signal: options.signal,
      },
    )) {
      if (row.type !== "row") throw new NeuroelectricsError("format");
      if (row.cells.length !== spec.length)
        throw new NeuroelectricsError("format", row.lineStart);
      retained += row.cells.reduce((n, s) => n + s.length * 2 + 16, 32);
      if (retained > budget)
        throw new NeuroelectricsError("capacity", row.lineStart);
      for (const [i, cell] of row.cells.entries()) {
        const s = cell.trim();
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))
          throw new NeuroelectricsError("format", row.lineStart);
        const n = Number(s),
          kind = spec[i].kind;
        if (
          (kind === "timestamp" || kind === "marker") &&
          !/^[+-]?\d+$/.test(s)
        )
          throw new NeuroelectricsError("format", row.lineStart);
        if (
          !Number.isFinite(n) ||
          (kind === "timestamp" && !Number.isSafeInteger(n)) ||
          (kind === "marker" &&
            (!Number.isSafeInteger(n) || n < -2147483648 || n > 4294967295))
        )
          throw new NeuroelectricsError("format", row.lineStart);
        values[i][rows.length] = n;
      }
      rows.push(Object.freeze({ line: row.lineStart, cells: row.cells }));
      if (rows.length === size) yield flush();
    }
    if (rows.length) yield flush();
  } catch (e) {
    if (e instanceof NeuroelectricsError) throw e;
    if (e instanceof CsvImportError)
      throw new NeuroelectricsError(
        e.code === "input" || e.code === "capacity" || e.code === "aborted"
          ? e.code
          : "format",
        e.line,
      );
    throw new NeuroelectricsError(
      options.signal?.aborted ? "aborted" : "format",
    );
  }
}
/** Zero-copy projection of an owned parser batch. No referencing, filtering, unit conversion or interpolation. */
export function neuroelectricsEeg(
  batch: NeuroelectricsBatch,
): NeuroelectricsEeg {
  return {
    unit: "nV",
    channels: batch.columns.slice(0, batch.layout.eeg.length),
    timestampsMs: batch.columns.at(-1)!.values,
    ...(batch.layout.sampleRateHz === undefined
      ? {}
      : { sampleRateHz: batch.layout.sampleRateHz }),
  };
}
/** Undefined when motion was not explicitly selected; acquisition-rate metadata does not change EEG-aligned row timing. */
export function neuroelectricsMotion(
  batch: NeuroelectricsBatch,
): NeuroelectricsMotion | undefined {
  if (!batch.layout.accelerometer) return undefined;
  const n = batch.layout.eeg.length;
  return {
    unit: batch.layout.accelerometer.unit,
    x: batch.columns[n].values,
    y: batch.columns[n + 1].values,
    z: batch.columns[n + 2].values,
    timestampsMs: batch.columns.at(-1)!.values,
    ...(batch.layout.info?.accelerometerSamplingRateHz === undefined
      ? {}
      : { sampleRateHz: batch.layout.info.accelerometerSamplingRateHz }),
  };
}
/** Every nonzero native marker becomes one canonical event, including held values, negatives and packet-loss/stimulation markers. No clinical interpretation or edge detection. */
export function neuroelectricsEvents(
  batch: NeuroelectricsBatch,
): NeuroelectricsEvents {
  const markers = batch.columns.at(-2)!.values,
    times = batch.columns.at(-1)!.values;
  return Array.from(markers, (value, i) =>
    value === 0
      ? undefined
      : {
          clock: { kind: "utc-ms" as const, timeMs: times[i] },
          code: { system: "neuroelectrics-nic-marker", value },
        },
  ).filter((e): e is NonNullable<typeof e> => e !== undefined);
}
