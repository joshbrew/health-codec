import {
  viatomNativeWordWidth,
  decodeViatomNativeWordConfig,
  readViatomNativeWords,
} from "../native-word-file.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  bp2DecodePolicy,
  decodeViatomBp2Info,
  decodeViatomBp2Live,
  decodeViatomBp2Status,
} from "../bp2/codec.js";
import { decodeViatomLpBp2wConfig } from "../lpbp2w/codec.js";
import {
  decodeViatomCuffUser,
  decodeViatomCuffBpRow,
  decodeViatomCuffEcgRow,
} from "../cuff-records.js";
import type { ViatomLpBp2wIndexKind } from "../lpbp2w/types.js";
import type {
  ViatomBp3DecodeOptions,
  ViatomBp3Live,
  ViatomBp3Info,
  ViatomBp3Combined,
  ViatomBp3FilePolicy,
  ViatomBp3IndexOptions,
  ViatomBp3Index,
  ViatomBp3BloodPressure,
  ViatomBp3EcgRecord,
  ViatomBp3User,
  ViatomBp3RecordingOptions,
  ViatomBp3RecordingKind,
  ViatomBp3Recording,
  ViatomBp3StoredMetadata,
  ViatomBp3PressureConfig,
} from "./types.js";
const view = (b: Uint8Array) =>
    new DataView(b.buffer, b.byteOffset, b.byteLength),
  utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function text(b: Uint8Array) {
  let end = b.length;
  while (end && b[end - 1] === 0) end--;
  try {
    return utf8.decode(b.subarray(0, end));
  } catch {
    return null;
  }
}
export function bp3Policy(o: ViatomBp3DecodeOptions) {
  if (!o || o.profile !== "bp3-sdk139-rt") throw new ViatomError("input");
  return bp2DecodePolicy({ ...o, profile: "bp2-sdk139-rt" });
}
export function decodeViatomBp3Info(bytes: Uint8Array): ViatomBp3Info {
  return {
    ...decodeViatomBp2Info(bytes),
    family: "bp3",
    headerProfile: "bp3-sdk139-info38",
  };
}
export function decodeViatomBp3Status(
  bytes: Uint8Array,
  o: ViatomBp3DecodeOptions,
) {
  bp3Policy(o);
  return decodeViatomBp2Status(bytes, { ...o, profile: "bp2-sdk139-rt" });
}
export const decodeViatomBp3Config = decodeViatomLpBp2wConfig;
/** Exact shared doae.doag/doai native layout;BP3 documents125Hz and adds combined parameter type4.
 * No SDK filtering,marker replacement or interpolation is applied. */
export function decodeViatomBp3Live(
  bytes: Uint8Array,
  o: ViatomBp3DecodeOptions,
): ViatomBp3Live {
  const p = bp3Policy(o),
    base = decodeViatomBp2Live(bytes, { ...o, profile: "bp2-sdk139-rt" }),
    raw = base.parameter.raw,
    d = view(raw),
    type = base.parameter.type,
    ecg = [2, 3, 4].includes(type);
  const parameter =
    type !== 4
      ? base.parameter
      : ({
          kind: "bp-ecg-measuring",
          type: 4,
          raw,
          deflateCode: raw[0],
          deflate: raw[0] === 1,
          pressureRaw: d.getUint16(1, true),
          sdkPressure: (d.getInt16(1, true) / 100) | 0,
          pressureUnit: "native",
          pulseCode: raw[3],
          pulse: raw[3] === 1,
          pulseRate: d.getUint16(4, true),
          durationRaw: d.getUint32(6, true),
          sdkDuration: d.getInt32(6, true),
          flagsRaw: d.getUint32(10, true),
          unknownFlags: (d.getUint32(10, true) & 0xfffffffc) >>> 0,
          poorSignal: !!(raw[10] & 1),
          leadOff: !!(raw[10] & 2),
          heartRate: d.getUint16(14, true),
        } satisfies ViatomBp3Combined);
  return {
    ...base,
    profile: o.profile,
    parameter,
    wave: {
      ...base.wave,
      documentedSampleRateHz: ecg ? 125 : null,
      millivolts:
        type === 4 && p.calibration === "sdk-0.003098"
          ? Float64Array.from(base.wave.values, (n) => n * 0.003098)
          : base.wave.millivolts,
    },
  };
}
export function bp3FilePolicy(o: ViatomBp3FilePolicy) {
  if (!o || o.profile !== "bp3-sdk139-stored") throw new ViatomError("input");
  return {
    ...o,
    expectedVersion: viatomBound(o.expectedVersion, 0, 255),
    expectedType: viatomBound(o.expectedType, 0, 255),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 10, 67108864),
  };
}
export function bp3IndexPolicy<K extends ViatomLpBp2wIndexKind>(
  o: ViatomBp3IndexOptions<K>,
) {
  const p = bp3FilePolicy(o);
  if (!["users", "blood-pressure", "ecg"].includes(o.kind))
    throw new ViatomError("input");
  return {
    ...p,
    kind: o.kind,
    maxRecords: viatomBound(o.maxRecords ?? 8192, 0, 65536),
  };
}
function snapshot(
  b: Uint8Array,
  p: ReturnType<typeof bp3FilePolicy>,
  min: number,
) {
  if (!(b instanceof Uint8Array)) throw new ViatomError("input");
  if (b.length < min) throw new ViatomError("format");
  const raw = viatomBytes(b, min, p.maxBytes);
  if (raw[0] !== p.expectedVersion || raw[1] !== p.expectedType)
    throw new ViatomError("format");
  return raw;
}
/** Ten-byte header;38-byte BP,46-byte ECG or shared variable-length user rows. Native clock/UIDs are preserved. */
export function decodeViatomBp3Index<const K extends ViatomLpBp2wIndexKind>(
  b: Uint8Array,
  o: ViatomBp3IndexOptions<K>,
): ViatomBp3Index<K> {
  const p = bp3IndexPolicy(o),
    raw = snapshot(b, p, 10),
    width = p.kind === "blood-pressure" ? 38 : p.kind === "ecg" ? 46 : null,
    records: (ViatomBp3BloodPressure | ViatomBp3EcgRecord | ViatomBp3User)[] =
      [];
  if (width && (raw.length - 10) % width) throw new ViatomError("format");
  if (width && (raw.length - 10) / width > p.maxRecords)
    throw new ViatomError("capacity");
  for (let at = 10; at < raw.length;) {
    if (records.length >= p.maxRecords) throw new ViatomError("capacity");
    if (raw.length - at < 2) throw new ViatomError("format");
    const n = width ?? view(raw).getUint16(at, true);
    if ((!width && n < 94) || at + n > raw.length)
      throw new ViatomError("format");
    const r = raw.slice(at, at + n),
      d = view(r);
    if (p.kind === "users") records.push(decodeViatomCuffUser(r));
    else if (p.kind === "blood-pressure") {
      const { code21Raw, ...base } = decodeViatomCuffBpRow(r);
      records.push({
        ...base,
        levelRaw: code21Raw,
        durationRaw: d.getUint16(22, true),
        pulseOffsetRaw: d.getUint32(24, true),
        waveFlagCodeRaw: r[37],
        hasWave: r[37] === 1,
      });
    } else {
      const { codeRaw, ...base } = decodeViatomCuffEcgRow(r);
      records.push({
        ...base,
        measureModeRaw: codeRaw,
        aiAnalysisRaw: r[26],
        aiAnalysisCode: text(r.subarray(27, 37)),
        aiAnalysisCodeRaw: r.slice(27, 37),
        offsetRaw: d.getUint32(37, true),
      });
    }
    at += n;
  }
  return {
    profile: p.profile,
    kind: p.kind,
    version: raw[0],
    fileType: raw[1],
    header: raw.slice(0, 10),
    raw,
    integrity: "unverified",
    records,
  } as unknown as ViatomBp3Index<K>;
}
export function bp3RecordingPolicy<K extends ViatomBp3RecordingKind>(
  o: ViatomBp3RecordingOptions<K>,
) {
  const p = bp3FilePolicy(o);
  if (
    !["ecg", "pressure"].includes(o.kind) ||
    !o.context ||
    !["native-counts", "sdk-0.003098"].includes(
      o.calibration ?? "native-counts",
    ) ||
    (o.kind === "pressure" && o.calibration === "sdk-0.003098")
  )
    throw new ViatomError("input");
  return {
    ...p,
    kind: o.kind,
    maxSamples: viatomBound(o.maxSamples ?? 2000000, 0, 8000000),
    calibration: o.calibration ?? "native-counts",
    context: {
      uid: viatomBound(o.context.uid, 0, 0xffffffff),
      timeRawSeconds: viatomBound(o.context.timeRawSeconds, 0, 0xffffffff),
    },
  };
}
/** BP3 ECG10/125Hz or pressure138 native files. Headers have NO UID;caller context is time matched,not invented body identity.
 * Pressure v3 selects1/2/3/4-byte words from the native accuracy mask;other explicitly pinned versions use SDK u16 layout.
 */
export function openViatomBp3Recording<const K extends ViatomBp3RecordingKind>(
  b: Uint8Array,
  o: ViatomBp3RecordingOptions<K>,
): ViatomBp3Recording<K> {
  const p = bp3RecordingPolicy(o),
    ecg = p.kind === "ecg",
    header = ecg ? 10 : 138;
  if (!(b instanceof Uint8Array)) throw new ViatomError("input");
  if (b.length < header) throw new ViatomError("format");
  // Width is obtained from bounded header bytes before retaining/copying the full file.
  const wordBytes = ecg ? 2 : viatomNativeWordWidth(b);
  if ((b.length - header) % wordBytes) throw new ViatomError("format");
  const samples = (b.length - header) / wordBytes;
  if (samples > p.maxSamples) throw new ViatomError("capacity");
  const raw = snapshot(b, p, header),
    d = view(raw),
    timeRawSeconds = d.getUint32(ecg ? 2 : 12, true);
  if (timeRawSeconds !== p.context.timeRawSeconds)
    throw new ViatomError("ownership");
  const config: ViatomBp3PressureConfig | null = ecg
    ? null
    : decodeViatomNativeWordConfig(raw);
  const metadata = {
    profile: p.profile,
    kind: p.kind,
    version: raw[0],
    fileType: raw[1],
    bytes: raw.length,
    samples,
    header: raw.slice(0, header),
    timeRawSeconds,
    clockBasis: "native-seconds-unresolved",
    context: p.context,
    association: "caller-index-context-time-matched",
    integrity: "unverified",
    config,
    sampleRateHz: ecg ? 125 : null,
    durationSeconds: ecg ? samples / 125 : null,
    sdkTruncatedDurationSeconds: ecg ? Math.trunc(samples / 125) : null,
  } as ViatomBp3StoredMetadata<K>;
  let position = 0,
    closed = false;
  const check = () => {
    if (closed) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone(metadata);
    },
    bytes() {
      check();
      return raw.slice();
    },
    close() {
      closed = true;
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096),
        start = position,
        count = Math.min(n, samples - position);
      position += count;
      const bytes = raw.slice(
          header + start * wordBytes,
          header + (start + count) * wordBytes,
        ),
        v = view(bytes);
      if (ecg) {
        const values = new Int16Array(count),
          millivolts =
            p.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
        for (let i = 0; i < count; i++) {
          values[i] = v.getInt16(i * 2, true);
          if (millivolts) millivolts[i] = values[i] * 0.003098;
        }
        return {
          start,
          count,
          done: position === samples,
          data: {
            values,
            millivolts,
            raw: bytes,
            sampleRateHz: 125,
            unit: "native-count",
            startSample: start,
            clockBasis: "sample-index",
            validity: "not-specified",
          },
        } as ReturnType<ViatomBp3Recording<K>["readBlock"]>;
      }
      return {
        start,
        count,
        done: position === samples,
        data: readViatomNativeWords(bytes, wordBytes, start),
      } as ReturnType<ViatomBp3Recording<K>["readBlock"]>;
    },
  };
}
