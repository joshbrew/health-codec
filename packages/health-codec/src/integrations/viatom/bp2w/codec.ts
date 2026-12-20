import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import {
  bp2DecodePolicy,
  decodeViatomBp2Info,
  decodeViatomBp2Live,
  decodeViatomBp2Status,
} from "../bp2/codec.js";
import { bp2StoredPolicy, openViatomBp2Recording } from "../bp2/recording.js";
import type { ViatomBp2StoredKind } from "../bp2/recording-types.js";
import type {
  ViatomBp2wDecodeOptions,
  ViatomBp2wConfig,
  ViatomBp2wInfo,
  ViatomBp2wLive,
  ViatomBp2wRecordingOptions,
  ViatomBp2wRecording,
} from "./types.js";
/** Model selector is strict;only shared binary primitives are reused,not a guessed device alias. */
export function bp2wPolicy(options: ViatomBp2wDecodeOptions) {
  if (!options || options.profile !== "bp2w-sdk139-rt")
    throw new ViatomError("input");
  return bp2DecodePolicy({ ...options, profile: "bp2-sdk139-rt" });
}
export function decodeViatomBp2wLive(
  bytes: Uint8Array,
  options: ViatomBp2wDecodeOptions,
): ViatomBp2wLive {
  bp2wPolicy(options);
  return {
    ...decodeViatomBp2Live(bytes, { ...options, profile: "bp2-sdk139-rt" }),
    profile: "bp2w-sdk139-rt",
  };
}
export function decodeViatomBp2wStatus(
  bytes: Uint8Array,
  options: ViatomBp2wDecodeOptions,
) {
  bp2wPolicy(options);
  return decodeViatomBp2Status(bytes, { ...options, profile: "bp2-sdk139-rt" });
}
export function decodeViatomBp2wInfo(bytes: Uint8Array): ViatomBp2wInfo {
  return {
    ...decodeViatomBp2Info(bytes),
    family: "bp2w",
    headerProfile: "bp2w-sdk139-info38",
  };
}
/** SDK shared config class reads bytes through35;reject truncated payloads before field access. No setting/time write. */
export function decodeViatomBp2wConfig(bytes: Uint8Array): ViatomBp2wConfig {
  if (!(bytes instanceof Uint8Array) || bytes.length < 36)
    throw new ViatomError("format");
  const raw = viatomBytes(bytes, 36),
    averageModeRaw = raw[25],
    averageMode =
      averageModeRaw === 0
        ? "single"
        : averageModeRaw <= 4
          ? "average-3"
          : null;
  return {
    raw,
    soundFlagsRaw: raw[24],
    soundOn: !!(raw[24] & 1),
    averageModeRaw,
    averageMode,
    averageIntervalSeconds:
      ([null, 30, 60, 90, 120] as const)[averageModeRaw] ?? null,
  };
}
export function bp2wStoredPolicy<K extends ViatomBp2StoredKind>(
  options: ViatomBp2wRecordingOptions<K>,
) {
  if (!options || options.profile !== "bp2w-sdk139-stored")
    throw new ViatomError("input");
  const p = bp2StoredPolicy({ ...options, profile: "bp2-sdk139-stored" });
  return { ...p, profile: "bp2w-sdk139-stored" as const };
}
/** SDK BP2W constructors use the same doae.doaj BP19 and doae.dobd ECG48 layouts as BP2.
 * One canonical decoder/cursor;explicit version,unmodified timestamps and preserve-only integrity policy.
 */
export function openViatomBp2wRecording<const K extends ViatomBp2StoredKind>(
  bytes: Uint8Array,
  options: ViatomBp2wRecordingOptions<K>,
): ViatomBp2wRecording<K> {
  bp2wStoredPolicy(options);
  const reader = openViatomBp2Recording(bytes, {
    ...options,
    profile: "bp2-sdk139-stored",
  });
  return {
    get closed() {
      return reader.closed;
    },
    metadata: () => ({ ...reader.metadata(), profile: "bp2w-sdk139-stored" }),
    bytes: reader.bytes,
    readBlock: reader.readBlock,
    readHeartRateBlock: reader.readHeartRateBlock,
    close: reader.close,
  };
}
