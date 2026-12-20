import { decodeViatomLpBp2wConfig } from "../lpbp2w/codec.js";
import type { ViatomLpBp2wIndexKind } from "../lpbp2w/types.js";
import type { ViatomBp3DecodeOptions, ViatomBp3Live, ViatomBp3Info, ViatomBp3FilePolicy, ViatomBp3IndexOptions, ViatomBp3Index, ViatomBp3RecordingOptions, ViatomBp3RecordingKind, ViatomBp3Recording } from "./types.js";
export declare function bp3Policy(o: ViatomBp3DecodeOptions): {
    calibration: "native-counts" | "sdk-0.003098";
    max: number;
};
export declare function decodeViatomBp3Info(bytes: Uint8Array): ViatomBp3Info;
export declare function decodeViatomBp3Status(bytes: Uint8Array, o: ViatomBp3DecodeOptions): import("../bp2/types.js").ViatomBp2Status;
export declare const decodeViatomBp3Config: typeof decodeViatomLpBp2wConfig;
/** Exact shared doae.doag/doai native layout;BP3 documents125Hz and adds combined parameter type4.
 * No SDK filtering,marker replacement or interpolation is applied. */
export declare function decodeViatomBp3Live(bytes: Uint8Array, o: ViatomBp3DecodeOptions): ViatomBp3Live;
export declare function bp3FilePolicy(o: ViatomBp3FilePolicy): {
    profile: "bp3-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
};
export declare function bp3IndexPolicy<K extends ViatomLpBp2wIndexKind>(o: ViatomBp3IndexOptions<K>): {
    profile: "bp3-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
    kind: K;
    maxRecords: number;
};
/** Ten-byte header;38-byte BP,46-byte ECG or shared variable-length user rows. Native clock/UIDs are preserved. */
export declare function decodeViatomBp3Index<const K extends ViatomLpBp2wIndexKind>(b: Uint8Array, o: ViatomBp3IndexOptions<K>): ViatomBp3Index<K>;
export declare function bp3RecordingPolicy<K extends ViatomBp3RecordingKind>(o: ViatomBp3RecordingOptions<K>): {
    profile: "bp3-sdk139-stored";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
    kind: K;
    maxSamples: number;
    calibration: "native-counts" | "sdk-0.003098";
    context: {
        uid: number;
        timeRawSeconds: number;
    };
};
/** BP3 ECG10/125Hz or pressure138 native files. Headers have NO UID;caller context is time matched,not invented body identity.
 * Pressure v3 selects1/2/3/4-byte words from the native accuracy mask;other explicitly pinned versions use SDK u16 layout.
 */
export declare function openViatomBp3Recording<const K extends ViatomBp3RecordingKind>(b: Uint8Array, o: ViatomBp3RecordingOptions<K>): ViatomBp3Recording<K>;
