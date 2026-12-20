import { HealthImportError as E } from "../../files/binary.js";
import type {
  ClariusRawKind,
  ClariusRawOptions,
  ClariusRawHeader,
  ClariusRawFrame,
  ClariusRawSamples,
} from "./types.js";
export function fields(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const result: Record<string, unknown> = {};
  for (const k of Reflect.ownKeys(value)) {
    const p = Object.getOwnPropertyDescriptor(value, k)!;
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in p))
      throw new E("input");
    result[k] = p.value;
  }
  return result;
}
export function uint(value: unknown, min: number, max: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new E("input");
  return value;
}
export function rawOptions<K extends ClariusRawKind>(
  value: ClariusRawOptions<K>,
) {
  const o = fields(value, [
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs",
    "signal",
  ]);
  if (
    (o.kind !== undefined &&
      !["native", "envelope", "rf", "iq", "channel-rf"].includes(
        o.kind as string,
      )) ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  return Object.freeze({
    kind: (o.kind === undefined ? "native" : o.kind) as K,
    maxFileBytes: uint(
      o.maxFileBytes === undefined ? 8 * 1024 ** 3 : o.maxFileBytes,
      20,
      1024 ** 4,
    ),
    maxFrameBytes: uint(
      o.maxFrameBytes === undefined ? 64 * 1024 ** 2 : o.maxFrameBytes,
      0,
      256 * 1024 ** 2,
    ),
    maxFrames: uint(
      o.maxFrames === undefined ? 1000000 : o.maxFrames,
      0,
      0xffffffff,
    ),
    timeoutMs: uint(o.timeoutMs === undefined ? 15000 : o.timeoutMs, 1, 300000),
    closeTimeoutMs: uint(
      o.closeTimeoutMs === undefined ? 2000 : o.closeTimeoutMs,
      1,
      30000,
    ),
    signal: o.signal as AbortSignal | undefined,
  });
}
/** Decode exactly20 native header bytes. Sample width is authoritative for representation;
 * host kind validates width without asserting changed ID numbers or per-probe features. */
export function decodeClariusRawHeader(bytes: Uint8Array): ClariusRawHeader {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new E("input");
  if (bytes.length < 20) throw new E("truncated");
  if (bytes.length > 20) throw new E("format");
  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 3 &&
    bytes[3] === 4
  )
    throw new E("unsupported");
  const d = new DataView(bytes.buffer, bytes.byteOffset, 20),
    sampleSize = d.getUint32(16, true);
  if (![1, 2, 4].includes(sampleSize)) throw new E("unsupported");
  return Object.freeze({
    id: d.getUint32(0, true),
    numFrames: d.getUint32(4, true),
    numScanLines: d.getUint32(8, true),
    numSamplesPerLine: d.getUint32(12, true),
    sampleSizeInBytes: sampleSize as 1 | 2 | 4,
  });
}
export function layout(
  header: ClariusRawHeader,
  o: ReturnType<typeof rawOptions>,
) {
  const expected =
    o.kind === "envelope"
      ? 1
      : o.kind === "iq"
        ? 4
        : o.kind === "rf" || o.kind === "channel-rf"
          ? 2
          : header.sampleSizeInBytes;
  if (header.sampleSizeInBytes !== expected) throw new E("format");
  if (header.numFrames > o.maxFrames) throw new E("capacity");
  const payload =
    BigInt(header.numScanLines) *
    BigInt(header.numSamplesPerLine) *
    BigInt(header.sampleSizeInBytes);
  const total = 20n + BigInt(header.numFrames) * (8n + payload);
  if (payload > BigInt(o.maxFrameBytes) || total > BigInt(o.maxFileBytes))
    throw new E("capacity");
  return Object.freeze({
    payloadBytes: Number(payload),
    frameBytes: Number(payload) + 8,
    totalBytes: Number(total),
  });
}
const littleEndian = /* @__PURE__ */ (() =>
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1)();
export function rawFrame<K extends ClariusRawKind>(
  header: ClariusRawHeader,
  headerBytes: Uint8Array,
  bytes: Uint8Array,
  index: number,
  offset: number,
  kind: K,
): ClariusRawFrame<K> {
  // Sources may return Buffer/subarrays;Uint8Array.from always takes an owned aligned snapshot.
  const raw = Uint8Array.from(bytes),
    d = new DataView(raw.buffer),
    width = header.sampleSizeInBytes;
  let samples: Uint8Array | Int16Array;
  if (width === 1) samples = raw.subarray(8);
  else if (littleEndian)
    samples = new Int16Array(raw.buffer, 8, (raw.length - 8) / 2);
  else {
    const s = new Int16Array((raw.length - 8) / 2);
    for (let i = 0; i < s.length; i++) s[i] = d.getInt16(8 + i * 2, true);
    samples = s;
  }
  return Object.freeze({
    kind,
    header,
    index,
    fileOffset: offset,
    timestampNs: d.getBigUint64(0, true),
    encoding:
      width === 1
        ? "uint8"
        : width === 4
          ? kind === "iq"
            ? "iq-int16-le"
            : "int16-pairs-le"
          : "int16-le",
    shape: Object.freeze([
      header.numScanLines,
      header.numSamplesPerLine,
      width === 4 ? 2 : 1,
    ] as const),
    components: Object.freeze(
      width === 4
        ? kind === "iq"
          ? (["I", "Q"] as const)
          : (["component0", "component1"] as const)
        : (["value"] as const),
    ),
    samples: samples as ClariusRawSamples<K>,
    raw,
    rawHeader: Uint8Array.from(headerBytes),
  });
}
