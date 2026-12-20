import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import {
  bp2DecodePolicy,
  decodeViatomBp2Info,
  decodeViatomBp2Live,
  decodeViatomBp2Status,
} from "../bp2/codec.js";
import {
  decodeViatomCuffUser,
  decodeViatomCuffEcgRow,
  decodeViatomCuffBpRow,
} from "../cuff-records.js";
import { decodeViatomBp2wConfig } from "../bp2w/codec.js";
import type {
  ViatomLpBp2wDecodeOptions,
  ViatomLpBp2wLive,
  ViatomLpBp2wInfo,
  ViatomLpBp2wConfig,
  ViatomLpBp2wFilePolicy,
  ViatomLpBp2wIndexKind,
  ViatomLpBp2wIndexOptions,
  ViatomLpBp2wIndex,
  ViatomLpBp2wUser,
  ViatomLpBp2wBloodPressure,
  ViatomLpBp2wEcgRecord,
  ViatomLpBp2wRecordingOptions,
  ViatomLpBp2wRecording,
} from "./types.js";

export function lpBp2wPolicy(o: ViatomLpBp2wDecodeOptions) {
  if (!o || o.profile !== "lpbp2w-sdk139-rt") throw new ViatomError("input");
  return bp2DecodePolicy({ ...o, profile: "bp2-sdk139-rt" });
}
export function decodeViatomLpBp2wLive(
  bytes: Uint8Array,
  o: ViatomLpBp2wDecodeOptions,
): ViatomLpBp2wLive {
  lpBp2wPolicy(o);
  return {
    ...decodeViatomBp2Live(bytes, { ...o, profile: "bp2-sdk139-rt" }),
    profile: "lpbp2w-sdk139-rt",
  };
}
export function decodeViatomLpBp2wStatus(
  bytes: Uint8Array,
  o: ViatomLpBp2wDecodeOptions,
) {
  lpBp2wPolicy(o);
  return decodeViatomBp2Status(bytes, { ...o, profile: "bp2-sdk139-rt" });
}
export function decodeViatomLpBp2wInfo(bytes: Uint8Array): ViatomLpBp2wInfo {
  return {
    ...decodeViatomBp2Info(bytes),
    family: "lpbp2w",
    headerProfile: "lpbp2w-sdk139-info38",
  };
}
export function decodeViatomLpBp2wConfig(
  bytes: Uint8Array,
): ViatomLpBp2wConfig {
  const c = decodeViatomBp2wConfig(bytes),
    n = c.raw[26];
  return { ...c, volumeRaw: n, volume: n <= 3 ? (n as 0 | 1 | 2 | 3) : null };
}
export function lpBp2wFilePolicy(o: ViatomLpBp2wFilePolicy) {
  if (!o || o.profile !== "lpbp2w-sdk139-stored")
    throw new ViatomError("input");
  return {
    ...o,
    expectedVersion: viatomBound(o.expectedVersion, 0, 255),
    expectedType: viatomBound(o.expectedType, 0, 255),
    maxBytes: viatomBound(o.maxBytes ?? 4194304, 10, 67108864),
  };
}
export function lpBp2wIndexPolicy<K extends ViatomLpBp2wIndexKind>(
  o: ViatomLpBp2wIndexOptions<K>,
) {
  const p = lpBp2wFilePolicy(o);
  if (!["users", "blood-pressure", "ecg"].includes(o.kind))
    throw new ViatomError("input");
  return {
    ...p,
    kind: o.kind,
    maxRecords: viatomBound(o.maxRecords ?? 8192, 0, 65536),
  };
}
function snapshot(
  input: Uint8Array,
  o: ReturnType<typeof lpBp2wFilePolicy>,
  min: number,
) {
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length < min) throw new ViatomError("format");
  const raw = viatomBytes(input, min, o.maxBytes);
  if (raw[0] !== o.expectedVersion || raw[1] !== o.expectedType)
    throw new ViatomError("format");
  return raw;
}
const view = (raw: Uint8Array) =>
  new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
/** Ten-byte native index headers,37-byte BP rows,46-byte ECG rows,or length-prefixed user rows.
 * Rejects truncated tails/nonadvancing lengths instead of SDK truncation or unsafe loops. Returns all users without association.
 */
export function decodeViatomLpBp2wIndex<const K extends ViatomLpBp2wIndexKind>(
  input: Uint8Array,
  options: ViatomLpBp2wIndexOptions<K>,
): ViatomLpBp2wIndex<K> {
  const o = lpBp2wIndexPolicy(options),
    raw = snapshot(input, o, 10),
    records: (
      ViatomLpBp2wUser | ViatomLpBp2wBloodPressure | ViatomLpBp2wEcgRecord
    )[] = [];
  const width = o.kind === "blood-pressure" ? 37 : o.kind === "ecg" ? 46 : null;
  if (width && (raw.length - 10) % width) throw new ViatomError("format");
  if (width && (raw.length - 10) / width > o.maxRecords)
    throw new ViatomError("capacity");
  for (let at = 10; at < raw.length;) {
    if (records.length >= o.maxRecords) throw new ViatomError("capacity");
    if (raw.length - at < 2) throw new ViatomError("format");
    const n = width ?? view(raw).getUint16(at, true);
    if ((!width && n < 94) || at + n > raw.length)
      throw new ViatomError("format");
    const r = raw.slice(at, at + n);
    records.push(
      o.kind === "users"
        ? decodeViatomCuffUser(r)
        : o.kind === "ecg"
          ? decodeViatomCuffEcgRow(r)
          : decodeViatomCuffBpRow(r),
    );
    at += n;
  }
  return {
    profile: o.profile,
    kind: o.kind,
    version: raw[0],
    fileType: raw[1],
    integrity: "unverified",
    header: raw.slice(0, 10),
    raw,
    records,
  } as unknown as ViatomLpBp2wIndex<K>;
}
export function lpBp2wRecordingPolicy(o: ViatomLpBp2wRecordingOptions) {
  const p = lpBp2wFilePolicy(o);
  if (
    !["native-counts", "sdk-0.003098"].includes(
      o.calibration ?? "native-counts",
    )
  )
    throw new ViatomError("input");
  return {
    ...p,
    expectedUid: viatomBound(o.expectedUid, 0, 0xffffffff),
    calibration: o.calibration ?? "native-counts",
    maxSamples: viatomBound(o.maxSamples ?? 2000000, 0, 8000000),
  };
}
/** Native LP56 ECG header and signed LE16 tail at125Hz. Full raw/header/diagnostic sentinels preserved.
 * No host timezone conversion,display-marker replacement or invented whole-file checksum.
 */
export function openViatomLpBp2wRecording(
  input: Uint8Array,
  options: ViatomLpBp2wRecordingOptions,
): ViatomLpBp2wRecording {
  const o = lpBp2wRecordingPolicy(options);
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length < 56 || (input.length - 56) % 2)
    throw new ViatomError("format");
  const samples = (input.length - 56) / 2;
  if (samples > o.maxSamples) throw new ViatomError("capacity");
  const raw = snapshot(input, o, 56),
    summary = decodeViatomCuffEcgRow(raw.slice(0, 56), 10);
  if (summary.uid !== o.expectedUid) throw new ViatomError("ownership");
  const metadata = {
    profile: o.profile,
    kind: "ecg" as const,
    version: raw[0],
    fileType: raw[1],
    bytes: raw.length,
    samples,
    sampleRateHz: 125 as const,
    integrity: "unverified" as const,
    header: raw.slice(0, 56),
    summary,
  };
  let position = 0,
    hrRead = false,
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
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096),
        start = position,
        count = Math.min(n, samples - position);
      position += count;
      const bytes = raw.slice(56 + start * 2, 56 + (start + count) * 2),
        d = view(bytes),
        values = new Int16Array(count),
        millivolts =
          o.calibration === "sdk-0.003098" ? new Float64Array(count) : null;
      for (let i = 0; i < count; i++) {
        values[i] = d.getInt16(i * 2, true);
        if (millivolts) millivolts[i] = values[i] * 0.003098;
      }
      return {
        start,
        count,
        done: position === samples,
        data: {
          raw: bytes,
          values,
          unit: "native-count",
          sampleRateHz: 125,
          startSample: start,
          millivolts,
          calibration: o.calibration,
          validity: "not-specified",
          clockBasis: "sample-index",
        },
      };
    },
    readHeartRateBlock() {
      check();
      const start = hrRead ? 1 : 0,
        count = hrRead ? 0 : 1;
      hrRead = true;
      return {
        start,
        count,
        done: true,
        data: {
          values: count ? Uint16Array.of(summary.heartRate) : new Uint16Array(),
          unit: "bpm",
          sampleRateHz: null,
          origin: "recording-summary",
          validity: "not-specified",
          clockBasis: "record-index",
        },
      };
    },
    close() {
      closed = true;
    },
  };
}
