import { sagaStructures } from "./abi-schema.js";
import type {
  TmsiSagaDescriptor,
  TmsiSagaMetadata,
  TmsiSagaChunk,
  TmsiSagaReading,
} from "./types.js";
import type { TmsiSagaStructures } from "./abi-types.js";
import { TmsiSdkError as E, type TmsiSdkLimits } from "../sdk/types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
} from "../sdk/snapshot.js";
import {
  nativeArray,
  nativeStructure,
  nativeText,
} from "../native-structure.js";
/** Strict snapshot of the exact named SAGA packed declaration. */
export function snapshotTmsiSagaStructure<K extends keyof TmsiSagaStructures>(
  input: unknown,
  name: K,
): TmsiSagaStructures[K] {
  return nativeStructure(
    input,
    sagaStructures[name].fields,
    sagaStructures,
  ) as unknown as TmsiSagaStructures[K];
}
export function validateTmsiSagaDescriptor(
  input: TmsiSagaDescriptor,
): TmsiSagaDescriptor {
  const d = sdkObject(input, ["status", "configuration", "channels"]),
    status = snapshotTmsiSagaStructure(d.status, "TMSiDevStatReport"),
    configuration = snapshotTmsiSagaStructure(
      d.configuration,
      "TMSiDevGetConfig",
    ),
    channels = sdkArray(d.channels, 1, 256).map((c) =>
      snapshotTmsiSagaStructure(c, "TMSiDevChDesc"),
    );
  if (
    status.NrOfChannels !== channels.length ||
    configuration.NrOfChannels !== channels.length ||
    status.DRSerialNr !== configuration.DRSerialNumber ||
    configuration.BaseSampleRateHz === 0 ||
    Number(status.NrOfBatteries) > 16
  )
    throw new E("metadata");
  for (const ch of channels)
    for (const field of ["ChanDivider", "ImpDivider"] as const)
      if (Number(ch[field]) < -1 || Number(ch[field]) > 31)
        throw new E("metadata");
  return { status, configuration, channels } as unknown as TmsiSagaDescriptor;
}
export function sagaMetadata(
  input: TmsiSagaMetadata,
  expected?: TmsiSagaMetadata["source"],
): TmsiSagaMetadata {
  const m = sdkObject(input, [
    "profile",
    "source",
    "mode",
    "descriptor",
    "activeChannelIndices",
  ]);
  if (
    m.profile !== "tmsi-saga-python-interface-5.3.0.0-c" ||
    !["signal", "impedance"].includes(m.mode as string)
  )
    throw new E("metadata");
  const source = sdkSource(m.source);
  if (expected) sdkSameSource(source, expected);
  const descriptor = validateTmsiSagaDescriptor(
      m.descriptor as TmsiSagaDescriptor,
    ),
    indices = sdkArray(m.activeChannelIndices, 1, 256).map((i) =>
      sdkInteger(i, 0, descriptor.channels.length - 1),
    ),
    expectedIndices = descriptor.channels.flatMap((ch, i) =>
      ch[m.mode === "signal" ? "ChanDivider" : "ImpDivider"] >= 0 ? [i] : [],
    );
  if (
    indices.length !== expectedIndices.length ||
    indices.some((i, k) => i !== expectedIndices[k])
  )
    throw new E("metadata");
  return {
    profile: m.profile,
    source,
    mode: m.mode,
    descriptor,
    activeChannelIndices: indices,
  } as TmsiSagaMetadata;
}
/** Owned C floats and word-exact deinterleaved rows. No scalar math touches the raw bits. */
function copyNativeChunk(
  input: TmsiSagaChunk,
  metadata: TmsiSagaMetadata,
  limits: TmsiSdkLimits = {},
  previousSequence?: number,
): TmsiSagaChunk {
  const l = sdkLimits(limits),
    v = sdkObject(input, [
      "source",
      "sequence",
      "receivedTimeNs",
      "sampleCount",
      "dataType",
      "samples",
    ]),
    source = sdkSource(v.source);
  sdkSameSource(source, metadata.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER),
    count = sdkInteger(v.sampleCount, 1, l.maxSamples),
    width = metadata.activeChannelIndices.length,
    values = sdkInteger(width * count, 1, l.maxValues);
  if (previousSequence !== undefined && sequence <= previousSequence)
    throw new E("sequence");
  if (
    typeof v.receivedTimeNs !== "bigint" ||
    v.receivedTimeNs < 0n ||
    v.receivedTimeNs > 18446744073709551615n ||
    v.dataType !== (metadata.mode === "signal" ? 1 : 2)
  )
    throw new E("format");
  nativeArray(v.samples, Float32Array.prototype, values, l.maxRetainedBytes);
  if (values * 8 > l.maxRetainedBytes) throw new E("capacity");
  const samples = new Float32Array(values);
  Float32Array.prototype.set.call(samples, v.samples as Float32Array);
  return {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount: count,
    dataType: v.dataType as 1 | 2,
    samples,
  };
}
/** Validate/copy a raw C frame without allocating deinterleaved rows. */
export function snapshotTmsiSagaNativeChunk(
  input: TmsiSagaChunk,
  metadata: TmsiSagaMetadata,
  limits: TmsiSdkLimits = {},
  previousSequence?: number,
): TmsiSagaChunk {
  return copyNativeChunk(
    input,
    sagaMetadata(metadata),
    limits,
    previousSequence,
  );
}
export function snapshotTmsiSagaChunk(
  input: TmsiSagaChunk,
  metadata: TmsiSagaMetadata,
  limits: TmsiSdkLimits = {},
  previousSequence?: number,
): TmsiSagaReading {
  metadata = sagaMetadata(metadata);
  const frame = copyNativeChunk(input, metadata, limits, previousSequence),
    { samples, sampleCount: count } = frame,
    width = metadata.activeChannelIndices.length;
  const sampleWords = new Uint32Array(samples.buffer),
    rows = Array.from({ length: width }, () => new Float32Array(count)),
    words = rows.map((row) => new Uint32Array(row.buffer));
  for (let i = 0, k = 0; i < count; i++)
    for (let j = 0; j < width; j++, k++) words[j][i] = sampleWords[k];
  return { ...frame, metadata, rows, words };
}
export function sagaText(bytes: Uint8Array) {
  return nativeText(bytes);
}
