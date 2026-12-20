import { viatomBound, viatomBytes, encodeViatomRequest } from "../codec.js";
import { ViatomError } from "../types.js";
import type {
  ViatomVentilatorFileData,
  ViatomVentilatorListRequest,
  ViatomVentilatorStatistics,
  ViatomVentilatorStatisticsSummary,
  ViatomVentilatorStatisticsMetrics,
} from "./record-types.js";
/** Internal exact source body; trailing five reserved request bytes remain zero. */
export function ventilatorListBody(
  input: ViatomVentilatorListRequest,
): Uint8Array {
  if (!input || ![1, 2].includes(input.recordType))
    throw new ViatomError("input");
  const start = viatomBound(input.startTimeRaw, 0, 4294967295),
    body = new Uint8Array(10);
  new DataView(body.buffer).setUint32(0, start, true);
  body[4] = input.recordType;
  return body;
}
/** Readonly0x31 list query; explicit raw native start seconds, never implicit clock synchronization. */
export function encodeViatomVentilatorFileListQuery(
  input: ViatomVentilatorListRequest,
  counter = 0,
) {
  return encodeViatomRequest("oxy2", 49, counter, ventilatorListBody(input));
}
/** Internal source32-byte UTF8 filename plus zeroLE32 initial offset. No truncation, path, NUL or unpaired-surrogate replacement. */
export function ventilatorFileName(name: string): Uint8Array {
  if (
    typeof name !== "string" ||
    !name ||
    name === "." ||
    name === ".." ||
    /[\u0000-\u001f\u007f/\\:*?"<>|]/.test(name)
  )
    throw new ViatomError("input");
  const encoded = new TextEncoder().encode(name);
  if (encoded.length > 32 || new TextDecoder().decode(encoded) !== name)
    throw new ViatomError("input");
  const body = new Uint8Array(36);
  body.set(encoded);
  return body;
}
/** Internal finite transfer encoder. Does not expose therapy, deletion, WiFi or auth writes. */
export function encodeVentilatorFileCommand(
  command: number,
  body: Uint8Array,
  counter: number,
): Uint8Array {
  const length =
    command === 49
      ? 10
      : command === 50
        ? 36
        : command === 51
          ? 4
          : command === 52
            ? 0
            : -1;
  if (length < 0 || body.length !== length)
    throw new ViatomError("unsupported");
  return encodeViatomRequest("oxy2", command, counter, body);
}
/** Internal parsing of an already validated, owned plaintext frame body. */
export function decodeVentilatorFileData(
  command: number,
  raw: Uint8Array,
  maxRecords = 4096,
): ViatomVentilatorFileData | null {
  if (command === 49 && raw.length >= 12) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
      count = d.getUint16(10, true);
    if (count > maxRecords) throw new ViatomError("capacity");
    if (12 + count * 10 > raw.length) return null;
    return {
      kind: "record-list",
      raw,
      startTimeRaw: d.getUint32(0, true),
      recordTypeRaw: raw[4],
      countRaw: count,
      reservedRaw: raw.slice(5, 10),
      records: Array.from({ length: count }, (_, i) => {
        const offset = 12 + i * 10;
        return {
          raw: raw.slice(offset, offset + 10),
          measureTimeRaw: d.getUint32(offset, true),
          updateTimeRaw: d.getUint32(offset + 4, true),
          reservedRaw: raw.slice(offset + 8, offset + 10),
          clockBasis: "device-seconds-unspecified-epoch-zone" as const,
        };
      }),
      clockBasis: "device-seconds-unspecified-epoch-zone",
      extensions: raw.slice(12 + count * 10),
    };
  }
  if (command === 50 && raw.length >= 4) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    return {
      kind: "file-start",
      raw,
      declaredBytesRaw: d.getUint32(0, true),
      sdkDeclaredBytes: d.getInt32(0, true),
      extensions: raw.slice(4),
    };
  }
  if (command === 51 || command === 52)
    return { kind: command === 51 ? "file-data" : "file-end", raw };
  return null;
}
const summaryKeys = [
  "duration",
  "usageDays",
  "moreThan4hDays",
  "meanSecond",
  "spont",
  "ahiCount",
  "aiCount",
  "hiCount",
  "oaiCount",
  "caiCount",
  "rearCount",
  "sniCount",
  "pbCount",
  "takeOffCount",
  "llTime",
] as const;
const metricLayout = [
  ["pressure", 10, 4],
  ["ipap", 10, 4],
  ["epap", 10, 4],
  ["vt", 1, 3],
  ["mv", 10, 3],
  ["leak", 10, 4],
  ["rr", 1, 3],
  ["ti", 10, 3],
  ["ie", 10000, 3],
  ["spo2", 1, 0],
  ["pr", 1, 2],
  ["hr", 1, 2],
] as const;
/** Complete native statistics, including all five slots per metric, ignored bytes and suffix. Raw unsigned and source signed/float projections are separate. */
export function decodeViatomVentilatorStatistics(
  input: Uint8Array,
  maxBytes = 4194304,
): ViatomVentilatorStatistics {
  const max = viatomBound(maxBytes, 314, 67108864),
    raw = viatomBytes(input, 314, max),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const summary = Object.fromEntries(
    summaryKeys.map((key, i) => [key, d.getUint32(10 + i * 4, true)]),
  ) as unknown as ViatomVentilatorStatisticsSummary;
  const sdkSummary = Object.fromEntries(
    summaryKeys.map((key, i) => [key, d.getInt32(10 + i * 4, true)]),
  ) as unknown as ViatomVentilatorStatisticsSummary;
  const metrics = Object.fromEntries(
    metricLayout.map(([key, divisor, reportIndex], i) => {
      const words = Uint32Array.from({ length: 5 }, (_, j) =>
          d.getUint32(74 + i * 20 + j * 4, true),
        ),
        values = Float64Array.from(words, (n) => n / divisor);
      const signed = Int32Array.from(words, (n) => n | 0),
        sdkValues =
          divisor === 1
            ? signed
            : Float32Array.from(signed, (n) => Math.fround(n) / divisor);
      return [key, { raw: words, values, sdkValues, divisor, reportIndex }];
    }),
  ) as unknown as ViatomVentilatorStatisticsMetrics;
  return {
    kind: "statistics",
    layout: "sdk139-fixed314",
    raw,
    fileVersionRaw: raw[0],
    fileTypeRaw: raw[1],
    summary,
    sdkSummary,
    metrics,
    reservedRaw: Uint8Array.from([
      ...raw.subarray(2, 10),
      ...raw.subarray(70, 74),
    ]),
    extensions: raw.subarray(314),
    pressureUnit: "device-setting-required",
    integrity: "not-established",
  };
}
