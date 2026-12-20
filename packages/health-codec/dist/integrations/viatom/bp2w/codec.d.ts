import type { ViatomBp2StoredKind } from "../bp2/recording-types.js";
import type { ViatomBp2wDecodeOptions, ViatomBp2wConfig, ViatomBp2wInfo, ViatomBp2wLive, ViatomBp2wRecordingOptions, ViatomBp2wRecording } from "./types.js";
/** Model selector is strict;only shared binary primitives are reused,not a guessed device alias. */
export declare function bp2wPolicy(options: ViatomBp2wDecodeOptions): {
    calibration: "native-counts" | "sdk-0.003098";
    max: number;
};
export declare function decodeViatomBp2wLive(bytes: Uint8Array, options: ViatomBp2wDecodeOptions): ViatomBp2wLive;
export declare function decodeViatomBp2wStatus(bytes: Uint8Array, options: ViatomBp2wDecodeOptions): import("../bp2/types.js").ViatomBp2Status;
export declare function decodeViatomBp2wInfo(bytes: Uint8Array): ViatomBp2wInfo;
/** SDK shared config class reads bytes through35;reject truncated payloads before field access. No setting/time write. */
export declare function decodeViatomBp2wConfig(bytes: Uint8Array): ViatomBp2wConfig;
export declare function bp2wStoredPolicy<K extends ViatomBp2StoredKind>(options: ViatomBp2wRecordingOptions<K>): {
    kind: K;
    checksum: "preserve";
    expectedVersion: number;
    calibration: "native-counts" | "sdk-0.003098";
    maxBytes: number;
    maxSamples: number;
    profile: "bp2w-sdk139-stored";
};
/** SDK BP2W constructors use the same doae.doaj BP19 and doae.dobd ECG48 layouts as BP2.
 * One canonical decoder/cursor;explicit version,unmodified timestamps and preserve-only integrity policy.
 */
export declare function openViatomBp2wRecording<const K extends ViatomBp2StoredKind>(bytes: Uint8Array, options: ViatomBp2wRecordingOptions<K>): ViatomBp2wRecording<K>;
