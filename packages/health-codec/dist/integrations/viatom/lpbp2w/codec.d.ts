import type { ViatomLpBp2wDecodeOptions, ViatomLpBp2wLive, ViatomLpBp2wInfo, ViatomLpBp2wConfig, ViatomLpBp2wFilePolicy, ViatomLpBp2wIndexKind, ViatomLpBp2wIndexOptions, ViatomLpBp2wIndex, ViatomLpBp2wRecordingOptions, ViatomLpBp2wRecording } from "./types.js";
export declare function lpBp2wPolicy(o: ViatomLpBp2wDecodeOptions): {
    calibration: "native-counts" | "sdk-0.003098";
    max: number;
};
export declare function decodeViatomLpBp2wLive(bytes: Uint8Array, o: ViatomLpBp2wDecodeOptions): ViatomLpBp2wLive;
export declare function decodeViatomLpBp2wStatus(bytes: Uint8Array, o: ViatomLpBp2wDecodeOptions): import("../bp2/types.js").ViatomBp2Status;
export declare function decodeViatomLpBp2wInfo(bytes: Uint8Array): ViatomLpBp2wInfo;
export declare function decodeViatomLpBp2wConfig(bytes: Uint8Array): ViatomLpBp2wConfig;
export declare function lpBp2wFilePolicy(o: ViatomLpBp2wFilePolicy): {
    profile: "lpbp2w-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
};
export declare function lpBp2wIndexPolicy<K extends ViatomLpBp2wIndexKind>(o: ViatomLpBp2wIndexOptions<K>): {
    profile: "lpbp2w-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
    kind: K;
    maxRecords: number;
};
/** Ten-byte native index headers,37-byte BP rows,46-byte ECG rows,or length-prefixed user rows.
 * Rejects truncated tails/nonadvancing lengths instead of SDK truncation or unsafe loops. Returns all users without association.
 */
export declare function decodeViatomLpBp2wIndex<const K extends ViatomLpBp2wIndexKind>(input: Uint8Array, options: ViatomLpBp2wIndexOptions<K>): ViatomLpBp2wIndex<K>;
export declare function lpBp2wRecordingPolicy(o: ViatomLpBp2wRecordingOptions): {
    profile: "lpbp2w-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
    expectedUid: number;
    calibration: "native-counts" | "sdk-0.003098";
    maxSamples: number;
};
/** Native LP56 ECG header and signed LE16 tail at125Hz. Full raw/header/diagnostic sentinels preserved.
 * No host timezone conversion,display-marker replacement or invented whole-file checksum.
 */
export declare function openViatomLpBp2wRecording(input: Uint8Array, options: ViatomLpBp2wRecordingOptions): ViatomLpBp2wRecording;
