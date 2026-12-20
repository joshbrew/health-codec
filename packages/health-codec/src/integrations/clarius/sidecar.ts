import { HealthImportError as E } from "../../files/binary.js";
import { parseOptions, parseNativeYaml, object, textBytes } from "./yaml.js";
import type {
  ClariusQuantity,
  ClariusTgcPoint,
  ClariusSidecarParseOptions,
  ClariusMetadataRecord,
  ClariusMetadataNative,
  ClariusImuRecord,
  ClariusImuNative,
  ClariusTgcRecord,
  ClariusMetadataMatch,
} from "./sidecar-types.js";
import type { ClariusRawHeader } from "./types.js";
export function timestamp(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value))
    return BigInt(value);
  throw new E("format");
}
const number = (v: unknown) => typeof v === "number";
const count = (v: unknown) =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 0xffffffff;
export function known(
  record: unknown,
  checks: Readonly<Record<string, (v: unknown) => boolean>>,
): void {
  if (!object(record)) throw new E("format");
  for (const [key, check] of Object.entries(checks))
    if (Object.hasOwn(record, key) && !check(record[key]))
      throw new E("format");
}
/** Decode a native numeric/unit token without rescaling. Unknown unit spellings remain exact. */
export function clariusQuantity(value: unknown): ClariusQuantity | undefined {
  if (typeof value === "number")
    return Object.freeze({ value, unit: "", raw: String(value) });
  if (typeof value !== "string") return;
  const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(.*?)\s*$/i.exec(
    value,
  );
  if (!m) return;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) throw new E("format");
  return Object.freeze({ value: n, unit: m[2], raw: value });
}
export function parseTgcCurve(
  text: string,
  maxValues = 200000,
): readonly ClariusTgcPoint[] {
  const points: ClariusTgcPoint[] = [];
  let at = 0;
  const pair = /\s*\{\s*([^,{}]+),\s*([^{}]+)\}/y;
  while (at < text.length) {
    if (!text.slice(at).trim()) break;
    if ((points.length + 1) * 5 > maxValues) throw new E("capacity");
    pair.lastIndex = at;
    const m = pair.exec(text);
    if (!m) throw new E("format");
    const depth = clariusQuantity(m[1].trim()),
      gain = clariusQuantity(m[2].trim());
    if (!depth || !gain) throw new E("format");
    points.push(Object.freeze({ depth, gain }));
    at = pair.lastIndex;
  }
  return Object.freeze(points);
}
/** Native acquisition metadata with typed known fields,unknown extensions and original text.
 * Shapes/units are inspected without deriving frequency,scan geometry,calibration or a new clock. */
export function parseClariusMetadata(
  text: string,
  input: ClariusSidecarParseOptions = {},
): ClariusMetadataRecord {
  const o = parseOptions(input),
    native = parseNativeYaml(text, o),
    numericOrText = (v: unknown) => number(v) || typeof v === "string";
  known(native, {
    "software version": (v) => typeof v === "string" || number(v),
    "iso time/date": (v) => typeof v === "string",
    probe: object,
    frames: count,
    "frame rate": numericOrText,
    "transmit frequency": numericOrText,
    "imaging depth": numericOrText,
    "focal depth": numericOrText,
    tgc: (v) => typeof v === "string",
    size: object,
    type: (v) => typeof v === "string",
    compression: (v) => typeof v === "string",
    "sampling rate": numericOrText,
    "delay samples": count,
    lines: (v) => Array.isArray(v) && v.every(object),
  });
  if (native.probe)
    known(native.probe, {
      elements: count,
      pitch: numericOrText,
      radius: numericOrText,
    });
  if (native.size)
    known(native.size, {
      "samples per line": count,
      "number of lines": count,
      "sample size": numericOrText,
    });
  if (Array.isArray(native.lines))
    for (const line of native.lines)
      known(line, {
        "rx element": number,
        "tx element": number,
        angle: numericOrText,
      });
  if (native.compound !== undefined && !object(native.compound))
    throw new E("format");
  if (native.roi !== undefined)
    known(native.roi, {
      "start line": number,
      "end line": number,
      "start sample": number,
      "end sample": number,
    });
  const quantities: Partial<
    Record<
      | "frame rate"
      | "transmit frequency"
      | "imaging depth"
      | "focal depth"
      | "sampling rate",
      ClariusQuantity
    >
  > = {};
  for (const key of [
    "frame rate",
    "transmit frequency",
    "imaging depth",
    "focal depth",
    "sampling rate",
  ] as const) {
    const q = clariusQuantity(native[key]);
    if (q) quantities[key] = q;
  }
  return Object.freeze({
    kind: "metadata",
    native: native as ClariusMetadataNative,
    raw: text,
    quantities: Object.freeze(quantities),
    nominalTgc:
      typeof native.tgc === "string"
        ? parseTgcCurve(native.tgc, o.maxValues)
        : undefined,
  });
}
/** One native IMU YAML document. Preserve Euler/temperature/stationary/extensions and q0..q3;
 * no quaternion normalization,gravity subtraction,Euler conversion or guessed magnetometer unit. */
export function parseClariusImu(
  text: string,
  input: ClariusSidecarParseOptions = {},
): ClariusImuRecord {
  const o = parseOptions(input),
    native = parseNativeYaml(text, o),
    ts = timestamp(native.timestamp);
  const checks: Record<string, (v: unknown) => boolean> = {
    orientation: object,
    stationary: (v) => typeof v === "boolean",
  };
  for (const key of [
    "gyroscope x",
    "gyroscope y",
    "gyroscope z",
    "accelerometer x",
    "accelerometer y",
    "accelerometer z",
    "magnetometer x",
    "magnetometer y",
    "magnetometer z",
    "roll",
    "pitch",
    "yaw",
    "temperature",
  ])
    checks[key] = number;
  known(native, checks);
  if (native.orientation)
    known(native.orientation, {
      q0: number,
      q1: number,
      q2: number,
      q3: number,
    });
  const axes = <U extends string>(prefix: string, unit: U) =>
    Object.freeze({
      timestampNs: ts,
      x: native[prefix + " x"] as number | undefined,
      y: native[prefix + " y"] as number | undefined,
      z: native[prefix + " z"] as number | undefined,
      unit,
    });
  return Object.freeze({
    kind: "imu",
    native: native as ClariusImuNative,
    raw: text,
    timestampNs: ts,
    accelerometer: axes("accelerometer", "g-normalized"),
    gyroscope: axes("gyroscope", "rad/s"),
    magnetometer: axes("magnetometer", o.magnetometerUnit),
    magnetometerUnitSource:
      o.magnetometerUnit === "unresolved"
        ? "unresolved-source-conflict"
        : "caller",
  });
}
/** One TGC timestamp row,including an explicitly empty curve. No nominal-curve fallback. */
export function parseClariusTgcRecord(
  text: string,
  input: ClariusSidecarParseOptions = {},
): ClariusTgcRecord {
  const o = parseOptions(input);
  if (typeof text !== "string") throw new E("input");
  if (text.length > o.maxDocumentBytes || textBytes(text) > o.maxDocumentBytes)
    throw new E("capacity");
  for (const line of text.split(/\r\n|\r|\n/))
    if (textBytes(line) > o.maxLineBytes) throw new E("capacity");
  const body = text
    .split(/\r\n|\r|\n/)
    .map((s) => s.replace(/^\uFEFF/, ""))
    .filter((s) => s.trim() && !s.trimStart().startsWith("#"));
  if (body.length !== 1) throw new E("format");
  const m = /^\s*timestamp\s*:\s*([+-]?\d+)([^\r\n]*)$/.exec(body[0]);
  if (!m) throw new E("format");
  if (m[1].length > 4096) throw new E("capacity");
  const ts = BigInt(m[1]);
  if (ts < 0n) throw new E("format");
  const tail = m[2].replace(/\s+#.*$/, "");
  return Object.freeze({
    kind: "tgc",
    timestampNs: ts,
    curve: parseTgcCurve(tail, o.maxValues - 1),
    raw: text,
  });
}
/** Explicit same-capture structural match. No field overwrite,unit conversion or kind inference. */
export function checkClariusMetadata(
  header: ClariusRawHeader,
  metadata: ClariusMetadataRecord,
): ClariusMetadataMatch {
  const n = metadata.native,
    checked: string[] = [];
  for (const [key, expected] of [["frames", header.numFrames]] as const)
    if (n[key] !== undefined) {
      if (n[key] !== expected) throw new E("format");
      checked.push(key);
    }
  const size = n.size;
  if (size) {
    for (const [key, expected] of [
      ["samples per line", header.numSamplesPerLine],
      ["number of lines", header.numScanLines],
    ] as const)
      if (size[key] !== undefined) {
        if (size[key] !== expected) throw new E("format");
        checked.push("size." + key);
      }
    if (size["sample size"] !== undefined) {
      const q = clariusQuantity(size["sample size"]);
      if (!q || !["", "byte", "bytes"].includes(q.unit))
        throw new E("unsupported");
      if (q.value !== header.sampleSizeInBytes) throw new E("format");
      checked.push("size.sample size");
    }
  }
  if (n.lines !== undefined) {
    if (n.lines.length !== header.numScanLines) throw new E("format");
    checked.push("lines.length");
  }
  return Object.freeze({ header, metadata, checked: Object.freeze(checked) });
}
