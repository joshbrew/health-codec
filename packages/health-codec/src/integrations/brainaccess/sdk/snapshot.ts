import { createSource } from "../../../core/index.js";
import type { SourceIdentity } from "../../../core/index.js";
import {
  BrainAccessSdkError as E,
  type BrainAccessSdkMetadata as Meta,
  type BrainAccessSdkChunk,
  type BrainAccessSdkReading,
  type BrainAccessSdkLimits,
  type BrainAccessSdkValues,
} from "./types.js";

export function sdkObject(value: unknown, keys: readonly string[]) {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new E("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new E("input");
    out[key] = d.value;
  }
  return out;
}
export function sdkInteger(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new E("capacity");
  return value;
}
export function sdkArray(value: unknown, min: number, max: number): unknown[] {
  if (
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype ||
    value.length < min ||
    value.length > max ||
    Reflect.ownKeys(value).length !== value.length + 1
  )
    throw new E("capacity");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new E("input");
    out.push(d.value);
  }
  return out;
}
function text(value: unknown, max = 256): string {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    throw new E("input");
  return value;
}
export function sdkSource(value: unknown) {
  const s = sdkObject(value, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    text(s[key]);
  return createSource(s as unknown as SourceIdentity);
}
export function sdkSameSource(a: SourceIdentity, b: SourceIdentity) {
  if (
    ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => a[k as keyof SourceIdentity] !== b[k as keyof SourceIdentity],
    )
  )
    throw new E("ownership");
}
function version(value: unknown) {
  const v = sdkObject(value, ["major", "minor", "patch"]);
  return Object.freeze({
    major: sdkInteger(v.major, 0, 255),
    minor: sdkInteger(v.minor, 0, 255),
    patch: sdkInteger(v.patch, 0, 255),
  });
}
const metadataKeys = [
  "profile",
  "source",
  "deviceName",
  "sdkVersion",
  "coreVersion",
  "sizeTBits",
  "deviceInfo",
  "features",
  "sampleRateHz",
  "measurementMode",
  "channels",
];
const validatedMetadata = new WeakSet<object>();
function word(value: unknown, bits: 32 | 64) {
  if (
    typeof value !== "bigint" ||
    value < 0n ||
    value > (1n << BigInt(bits)) - 1n
  )
    throw new E("format");
  return value;
}
/** Snapshot the observed3.6.1 callback row map and exact device identity. No native runtime/model capability lookup. */
export function validateBrainAccessSdkMetadata(
  input: Meta,
  expectedSource: SourceIdentity,
): Readonly<Meta> {
  const v = sdkObject(input, metadataKeys);
  if (
    v.profile !== "brainaccess-python-3.6.1" ||
    v.sdkVersion !== "3.6.1" ||
    ![32, 64].includes(v.sizeTBits as number) ||
    ![250, 500, 1000, 2000, 4000, 8000, 16000].includes(
      v.sampleRateHz as number,
    ) ||
    !["voltage", "test-signal", "impedance-excitation", "unknown"].includes(
      v.measurementMode as string,
    )
  )
    throw new E("metadata");
  const source = sdkSource(v.source);
  sdkSameSource(source, sdkSource(expectedSource));
  const d = sdkObject(v.deviceInfo, [
    "model",
    "hardwareVersion",
    "firmwareVersion",
    "serialNumber",
    "samplesPerPacket",
  ]);
  const f = sdkObject(v.features, [
    "accelerometer",
    "gyroscope",
    "bipolar",
    "electrodeCount",
  ]);
  for (const k of ["accelerometer", "gyroscope", "bipolar"])
    if (typeof f[k] !== "boolean") throw new E("metadata");
  const ids = new Set<number>();
  const channels = sdkArray(v.channels, 1, 256).map((raw, index) => {
    const c = sdkObject(raw, ["channelId", "index", "dtype", "label"]),
      channelId = sdkInteger(c.channelId, 0, 65535);
    if (
      c.index !== index ||
      ids.has(channelId) ||
      !["float32", "uint8", "size_t", "float64"].includes(c.dtype as string)
    )
      throw new E("metadata");
    ids.add(channelId);
    return Object.freeze({
      channelId,
      index,
      dtype: c.dtype,
      label: text(c.label),
    }) as Meta["channels"][number];
  });
  const metadata = Object.freeze({
    profile: v.profile,
    source,
    deviceName: text(v.deviceName),
    sdkVersion: v.sdkVersion,
    coreVersion: version(v.coreVersion),
    sizeTBits: v.sizeTBits,
    deviceInfo: Object.freeze({
      model: sdkInteger(d.model, 0, 255),
      hardwareVersion: version(d.hardwareVersion),
      firmwareVersion: version(d.firmwareVersion),
      serialNumber: word(d.serialNumber, v.sizeTBits as 32 | 64),
      samplesPerPacket: sdkInteger(d.samplesPerPacket, 1, 65536),
    }),
    features: Object.freeze({
      ...f,
      electrodeCount: sdkInteger(f.electrodeCount, 0, 255),
    }),
    sampleRateHz: v.sampleRateHz,
    measurementMode: v.measurementMode,
    channels: Object.freeze(channels),
  }) as Readonly<Meta>;
  validatedMetadata.add(metadata);
  return metadata;
}
export function sdkLimits(input: BrainAccessSdkLimits) {
  const v = sdkObject(input, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return {
    maxSamples: sdkInteger(v.maxSamples ?? 4096, 1, 65536),
    maxValues: sdkInteger(v.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: sdkInteger(v.maxRetainedBytes ?? 8388608, 1024, 67108864),
  };
}
const types = {
  float32: Float32Array,
  uint8: Uint8Array,
  float64: Float64Array,
};
/** Copy callback-owned arrays once,after validating every dtype/shape/source/budget. Preserve nonfinite signals and exact size_t words.
 * Copy native pointers inside the SDK callback before returning;this later JS snapshot cannot extend native pointer lifetimes. */
export function snapshotBrainAccessSdkChunk(
  input: BrainAccessSdkChunk,
  metadata: Readonly<Meta>,
  limits: BrainAccessSdkLimits = {},
  previousSequence?: number,
): BrainAccessSdkReading {
  if (!validatedMetadata.has(metadata))
    metadata = validateBrainAccessSdkMetadata(
      metadata,
      sdkSource(sdkObject(metadata, metadataKeys).source),
    );
  if (previousSequence !== undefined)
    sdkInteger(previousSequence, 0, Number.MAX_SAFE_INTEGER);
  const l = sdkLimits(limits),
    v = sdkObject(input, [
      "source",
      "sequence",
      "sampleCount",
      "receivedTimeNs",
      "rows",
    ]);
  const source = sdkSource(v.source);
  sdkSameSource(source, metadata.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER),
    sampleCount = sdkInteger(v.sampleCount, 1, l.maxSamples);
  if (previousSequence !== undefined && sequence <= previousSequence)
    throw new E("sequence");
  const receivedTimeNs = word(v.receivedTimeNs, 64),
    rows = sdkArray(v.rows, metadata.channels.length, metadata.channels.length);
  if (rows.length * sampleCount > l.maxValues) throw new E("capacity");
  let inputBytes = 0,
    outputBytes = 0;
  const buffers = new Set<ArrayBuffer>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i],
      c = metadata.channels[i],
      C =
        c.dtype === "size_t"
          ? metadata.sizeTBits === 64
            ? BigUint64Array
            : Uint32Array
          : types[c.dtype];
    if (
      !ArrayBuffer.isView(row) ||
      Object.getPrototypeOf(row) !== C.prototype ||
      ["buffer", "byteOffset", "byteLength", "length"].some((k) =>
        Object.hasOwn(row, k),
      )
    )
      throw new E("format");
    const a = row as BrainAccessSdkValues;
    if (
      !(a.buffer instanceof ArrayBuffer) ||
      Object.getPrototypeOf(a.buffer) !== ArrayBuffer.prototype ||
      Object.hasOwn(a.buffer, "byteLength") ||
      a.length !== sampleCount
    )
      throw new E("format");
    if (!buffers.has(a.buffer)) {
      buffers.add(a.buffer);
      inputBytes += a.buffer.byteLength;
    }
    outputBytes += a.byteLength;
    if (inputBytes > l.maxRetainedBytes || outputBytes > l.maxRetainedBytes)
      throw new E("capacity");
    const binary =
      (c.channelId >= 513 && c.channelId < 2049) || c.channelId === 2625;
    if (binary)
      for (const value of a)
        if (value !== 0 && value !== 1 && value !== 0n && value !== 1n)
          throw new E("format");
    if (c.channelId === 0 && c.dtype !== "size_t") throw new E("format");
  }
  return {
    source,
    sequence,
    sampleCount,
    receivedTimeNs,
    rows: rows.map((r) => (r as BrainAccessSdkValues).slice()),
    metadata,
  };
}
