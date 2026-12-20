import { apexStructures } from "./abi-schema.js";
import type { TmsiApexStructures } from "./abi-types.js";
import type {
  TmsiApexMetadata,
  TmsiApexDescriptor,
  TmsiApexChunk,
  TmsiApexReading,
} from "./types.js";
import { nativeStructure, nativeArray } from "../native-structure.js";
import { TmsiSdkError as E, type TmsiSdkLimits } from "../sdk/types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
} from "../sdk/snapshot.js";
export function snapshotTmsiApexStructure<K extends keyof TmsiApexStructures>(
  value: unknown,
  name: K,
): TmsiApexStructures[K] {
  return nativeStructure(
    value,
    apexStructures[name].fields,
    apexStructures,
  ) as unknown as TmsiApexStructures[K];
}
export function validateTmsiApexDescriptor(
  input: TmsiApexDescriptor,
): TmsiApexDescriptor {
  const d = sdkObject(input, [
    "info",
    "configuration",
    "header",
    "channels",
    "cyclingStates",
    "references",
    "impedanceChannels",
  ]);
  const info = snapshotTmsiApexStructure(d.info, "TMSiDevInfoReport"),
    configuration = snapshotTmsiApexStructure(
      d.configuration,
      "TMSiDevSamplingCfg",
    ),
    header = snapshotTmsiApexStructure(d.header, "TMSiSampleMetadataHeader");
  const channels = sdkArray(d.channels, 1, 256).map((v) =>
      snapshotTmsiApexStructure(v, "TMSiChannelMetadata"),
    ),
    cyclingStates = sdkArray(d.cyclingStates, 0, 256).map((v) =>
      snapshotTmsiApexStructure(v, "TMSiCyclingStateMetadata"),
    ),
    references = sdkArray(d.references, 0, 256).map((v) =>
      snapshotTmsiApexStructure(v, "TMSiDevChanRef"),
    ),
    impedanceChannels = sdkArray(d.impedanceChannels, 0, 256).map((v) =>
      snapshotTmsiApexStructure(v, "TMSiImpedanceMetadata"),
    );
  if (
    info.NrOfChannels !== channels.length ||
    header.NrOfChannels !== channels.length ||
    header.NrOfCyclingStates !== cyclingStates.length ||
    info.NrOfImpChannels !== impedanceChannels.length ||
    header.BaseFS === 0
  )
    throw new E("metadata");
  for (const rows of [channels, references, impedanceChannels])
    if (new Set(rows.map((r) => r.ChanIdx)).size !== rows.length)
      throw new E("metadata");
  if (
    new Set(cyclingStates.map((r) => r.CyclingIdx)).size !==
    cyclingStates.length
  )
    throw new E("metadata");
  for (const c of channels)
    for (const field of ["ChanDivider", "ImpDivider"] as const)
      if (c[field] < -1 || c[field] > 31) throw new E("metadata");
  return {
    info,
    configuration,
    header,
    channels,
    cyclingStates,
    references,
    impedanceChannels,
  };
}
export function apexMetadata(
  input: TmsiApexMetadata,
  expected?: TmsiApexMetadata["source"],
): TmsiApexMetadata {
  const m = sdkObject(input, ["profile", "source", "mode", "descriptor"]);
  if (
    m.profile !== "tmsi-apex-python-interface-5.3.0.0-c" ||
    !["signal", "impedance"].includes(m.mode as string)
  )
    throw new E("metadata");
  const source = sdkSource(m.source);
  if (expected) sdkSameSource(source, expected);
  return {
    profile: m.profile,
    source,
    mode: m.mode,
    descriptor: validateTmsiApexDescriptor(m.descriptor as TmsiApexDescriptor),
  } as TmsiApexMetadata;
}
function copyFrame(
  input: TmsiApexChunk,
  m: TmsiApexMetadata,
  limits: TmsiSdkLimits,
  previous?: number,
): TmsiApexChunk {
  const l = sdkLimits(limits),
    signal = m.mode === "signal",
    v = sdkObject(input, [
      "source",
      "sequence",
      "receivedTimeNs",
      "sampleCount",
      "mode",
      ...(signal
        ? ["dataType", "samples"]
        : ["recordsPerSet", "packedRecords"]),
    ]),
    source = sdkSource(v.source);
  sdkSameSource(source, m.source);
  const sequence = sdkInteger(v.sequence, 0, Number.MAX_SAFE_INTEGER),
    sampleCount = sdkInteger(v.sampleCount, 1, l.maxSamples),
    width = signal
      ? m.descriptor.channels.length
      : m.descriptor.impedanceChannels.length,
    values = sdkInteger(width * sampleCount, 1, l.maxValues);
  if (
    previous !== undefined &&
    sequence <= sdkInteger(previous, 0, Number.MAX_SAFE_INTEGER)
  )
    throw new E("sequence");
  if (
    v.mode !== m.mode ||
    typeof v.receivedTimeNs !== "bigint" ||
    v.receivedTimeNs < 0n ||
    v.receivedTimeNs > 18446744073709551615n
  )
    throw new E("format");
  const base = {
    source,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount,
  };
  if (signal) {
    if (v.dataType !== 1) throw new E("format");
    nativeArray(v.samples, Float32Array.prototype, values, l.maxRetainedBytes);
    if (values * 8 > l.maxRetainedBytes) throw new E("capacity");
    const samples = new Float32Array(values);
    Float32Array.prototype.set.call(samples, v.samples as Float32Array);
    return { ...base, mode: "signal", dataType: 1, samples };
  }
  if (v.recordsPerSet !== width) throw new E("format");
  nativeArray(
    v.packedRecords,
    Uint8Array.prototype,
    values * 6,
    l.maxRetainedBytes,
  );
  if (values * 13 > l.maxRetainedBytes) throw new E("capacity");
  const packedRecords = new Uint8Array(values * 6);
  Uint8Array.prototype.set.call(packedRecords, v.packedRecords as Uint8Array);
  return { ...base, mode: "impedance", recordsPerSet: width, packedRecords };
}
export function snapshotTmsiApexNativeChunk(
  input: TmsiApexChunk,
  metadata: TmsiApexMetadata,
  limits: TmsiSdkLimits = {},
  previous?: number,
) {
  return copyFrame(input, apexMetadata(metadata), limits, previous);
}
export function snapshotTmsiApexChunk(
  input: TmsiApexChunk,
  metadata: TmsiApexMetadata,
  limits: TmsiSdkLimits = {},
  previous?: number,
): TmsiApexReading {
  const m = apexMetadata(metadata),
    r = copyFrame(input, m, limits, previous);
  if (r.mode === "signal") {
    const width = m.descriptor.channels.length,
      rows = Array.from(
        { length: width },
        () => new Float32Array(r.sampleCount),
      ),
      words = rows.map((row) => new Uint32Array(row.buffer)),
      source = new Uint32Array(r.samples.buffer);
    for (let i = 0, k = 0; i < r.sampleCount; i++)
      for (let j = 0; j < width; j++, k++) words[j][i] = source[k];
    return { ...r, metadata: m, rows, words };
  }
  const n = r.sampleCount * r.recordsPerSet,
    channelIndices = new Uint16Array(n),
    real = new Int16Array(n),
    imaginary = new Int16Array(n),
    knownMetadata = new Uint8Array(n),
    known = new Set(m.descriptor.impedanceChannels.map((c) => c.ChanIdx)),
    view = new DataView(r.packedRecords.buffer);
  for (let i = 0; i < n; i++) {
    const k = i * 6;
    channelIndices[i] = view.getUint16(k, true);
    real[i] = view.getInt16(k + 2, true);
    imaginary[i] = view.getInt16(k + 4, true);
    knownMetadata[i] = Number(known.has(channelIndices[i]));
  }
  return {
    ...r,
    metadata: m,
    records: { channelIndices, real, imaginary, knownMetadata },
  };
}
