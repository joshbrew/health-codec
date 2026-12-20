import { createSource, type SourceIdentity } from "../../../core/index.js";
import {
  TmsiSdkError as E,
  type TmsiSdkMetadata,
  type TmsiSdkChunk,
  type TmsiSdkReading,
  type TmsiSdkLimits,
  type TmsiSdkChannel,
} from "./types.js";

export function sdkObject(value: unknown, keys: readonly string[]) {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new E("input");
  const copy: Record<string, unknown> = Object.create(null);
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
    copy[key] = d.value;
  }
  return copy;
}
export function sdkInteger(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("capacity");
  return v;
}
function numeric(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new E("metadata");
  return v;
}
function text(v: unknown) {
  if (typeof v !== "string" || v.length > 256 || /[\x00-\x1f\x7f]/.test(v))
    throw new E("metadata");
  return v;
}
export function sdkArray(v: unknown, min: number, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Array.prototype ||
    v.length < min ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new E("capacity");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new E("input");
    return d.value;
  });
}
export function sdkSource(v: unknown) {
  const s = sdkObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (!text(s[k]).length) throw new E("ownership");
  return createSource(s as unknown as SourceIdentity);
}
export function sdkSameSource(a: SourceIdentity, b: SourceIdentity) {
  if (
    a.targetUserId !== b.targetUserId ||
    a.connectionId !== b.connectionId ||
    a.deviceId !== b.deviceId ||
    a.transport !== b.transport
  )
    throw new E("ownership");
}
export function sdkLimits(v: TmsiSdkLimits = {}) {
  const o = sdkObject(v, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return Object.freeze({
    maxSamples: sdkInteger(o.maxSamples ?? 4096, 1, 65536),
    maxValues: sdkInteger(o.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: sdkInteger(o.maxRetainedBytes ?? 8388608, 1024, 67108864),
  });
}
const checkedMetadata = new WeakSet<object>();
const typedPrototype = Object.getPrototypeOf(Float64Array.prototype);
const arrayBuffer = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "buffer",
)!.get!;
const arrayLength = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "length",
)!.get!;
const bufferLength = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
)!.get!;
/** Validate complete emitted-row ordering and provenance;no SDK imports,device inference or defaults for unknown model/mode. */
export function validateTmsiSdkMetadata(
  input: TmsiSdkMetadata,
  expectedSource?: SourceIdentity,
): Readonly<TmsiSdkMetadata> {
  if (checkedMetadata.has(input)) {
    if (expectedSource) sdkSameSource(input.source, expectedSource);
    return input;
  }
  const m = sdkObject(input, [
    "profile",
    "source",
    "serialNumber",
    "model",
    "mode",
    "acquisition",
    "sampleSetRateHz",
    "channels",
  ]);
  if (
    m.profile !== "tmsi-python-5.3.0.0-sample-data" ||
    !["saga", "apex"].includes(m.model as string) ||
    !["signal", "impedance"].includes(m.mode as string) ||
    !["live", "stored", "unknown"].includes(m.acquisition as string)
  )
    throw new E("metadata");
  const source = sdkSource(m.source);
  if (expectedSource) sdkSameSource(source, expectedSource);
  const serialNumber = sdkInteger(m.serialNumber, 0, 4294967295),
    rate =
      m.sampleSetRateHz === null
        ? null
        : numeric(m.sampleSetRateHz, Number.MIN_VALUE, 1000000);
  const complex = m.model === "apex" && m.mode === "impedance",
    seen = new Set<number>();
  const channels = sdkArray(m.channels, 1, 256).map((row) => {
    const keys = complex
      ? ["channelIndex", "name", "realUnit", "imaginaryUnit"]
      : [
          "channelIndex",
          "name",
          "unit",
          "channelType",
          "format",
          "exponent",
          "channelDivider",
          "impedanceDivider",
          "sampleRateHz",
          "bandwidth",
          "reference",
        ];
    const c = sdkObject(row, keys),
      channelIndex = sdkInteger(c.channelIndex, 0, 65535);
    if (seen.has(channelIndex)) throw new E("metadata");
    seen.add(channelIndex);
    const common = { channelIndex, name: text(c.name) };
    if (complex)
      return Object.freeze({
        ...common,
        realUnit: text(c.realUnit),
        imaginaryUnit: text(c.imaginaryUnit),
      });
    return Object.freeze({
      ...common,
      unit: text(c.unit),
      channelType: sdkInteger(c.channelType, 0, 65535),
      format: sdkInteger(c.format, 0, 65535),
      exponent: sdkInteger(c.exponent, -32768, 32767),
      channelDivider: sdkInteger(c.channelDivider, -1, 31),
      impedanceDivider: sdkInteger(c.impedanceDivider, -1, 31),
      sampleRateHz: numeric(c.sampleRateHz, 0, 1000000),
      bandwidth: numeric(c.bandwidth, 0, 4294967295),
      reference: sdkInteger(c.reference, 0, 1),
    }) as TmsiSdkChannel;
  });
  if (channels.length * (complex ? 2 : 1) > 256) throw new E("capacity");
  const value = Object.freeze({
    ...m,
    source,
    serialNumber,
    sampleSetRateHz: rate,
    channels: Object.freeze(channels),
  }) as unknown as Readonly<TmsiSdkMetadata>;
  checkedMetadata.add(value);
  return value;
}
/** Own the original sample-major SampleData and every deinterleaved row once. Keeps all IEEE754 values exactly;no filtering,scaling,overflow repair,status decoding or inferred timestamps. */
export function snapshotTmsiSdkSampleData(
  input: TmsiSdkChunk,
  metadata: TmsiSdkMetadata,
  limits: TmsiSdkLimits = {},
  previousSequence?: number,
): TmsiSdkReading {
  const l = sdkLimits(limits),
    m = validateTmsiSdkMetadata(metadata),
    v = sdkObject(input, [
      "source",
      "sequence",
      "receivedTimeNs",
      "sampleData",
    ]),
    source = sdkSource(v.source);
  sdkSameSource(source, m.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (
    previousSequence !== undefined &&
    sdkInteger(previousSequence, 0, Number.MAX_SAFE_INTEGER) >= sequence
  )
    throw new E("sequence");
  if (
    typeof v.receivedTimeNs !== "bigint" ||
    v.receivedTimeNs < 0n ||
    v.receivedTimeNs > 18446744073709551615n
  )
    throw new E("format");
  const sd = sdkObject(v.sampleData, [
      "num_sample_sets",
      "num_samples_per_sample_set",
      "samples",
    ]),
    count = sdkInteger(sd.num_sample_sets, 1, l.maxSamples),
    width = sdkInteger(sd.num_samples_per_sample_set, 1, 256);
  const complex = m.model === "apex" && m.mode === "impedance";
  if (width !== m.channels.length * (complex ? 2 : 1)) throw new E("format");
  const values = sdkInteger(width * count, 1, l.maxValues),
    array = sd.samples;
  if (
    !ArrayBuffer.isView(array) ||
    Object.getPrototypeOf(array) !== Float64Array.prototype
  )
    throw new E("format");
  const buffer = arrayBuffer.call(array),
    length = arrayLength.call(array);
  if (!(buffer instanceof ArrayBuffer) || length !== values)
    throw new E("format");
  if (
    bufferLength.call(buffer) > l.maxRetainedBytes ||
    values * 16 > l.maxRetainedBytes
  )
    throw new E("capacity");
  // Native typed-array prototypes avoid caller-supplied slice/iterator methods.
  const samples = new Float64Array(values);
  Float64Array.prototype.set.call(samples, array as Float64Array);
  const rows = Array.from({ length: width }, () => new Float64Array(count));
  for (let i = 0, offset = 0; i < count; i++)
    for (let j = 0; j < width; j++, offset++) rows[j][i] = samples[offset];
  const impedance =
    m.mode !== "impedance"
      ? null
      : complex
        ? {
            model: "apex" as const,
            channels: (
              m.channels as readonly import("./types.js").TmsiSdkApexImpedanceChannel[]
            ).map((channel, i) => ({
              channel,
              real: rows[i * 2],
              imaginary: rows[i * 2 + 1],
            })),
          }
        : {
            model: "saga" as const,
            unit: "device-native" as const,
            channels: (m.channels as readonly TmsiSdkChannel[]).map(
              (channel, i) => ({ channel, values: rows[i] }),
            ),
          };
  return {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleData: {
      num_sample_sets: count,
      num_samples_per_sample_set: width,
      samples,
    },
    metadata: m,
    rows,
    impedance,
  };
}
