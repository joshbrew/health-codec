import { type ViatomNativeWordConfig, type ViatomNativeWordBlock } from "../native-word-file.js";
export type { ViatomNativeWordConfig, ViatomNativeWordBlock, } from "../native-word-file.js";
export interface ViatomOxy2PpgRecordOptions {
    readonly profile: "oxy2-sdk139-ppg138";
    /** Exact source version and file type must be independently selected;no filename/model inference. */
    readonly expectedVersion: number;
    readonly expectedType: number;
    /** Default4MiB,hard64MiB;checked before copying. */
    readonly maxBytes?: number;
    /** Default2M,hard8M flat native words,not multichannel sample frames. */
    readonly maxWords?: number;
}
export interface ViatomOxy2PpgRecordHeader {
    readonly profile: "oxy2-sdk139-ppg138";
    readonly version: number;
    readonly fileType: number;
    readonly bytes: number;
    readonly words: number;
    /** Full138 bytes including reserved data;declared configSize does not move the body. */
    readonly header: Uint8Array;
    readonly config: ViatomNativeWordConfig;
    /** Unadjusted LE32 word at12;no host timezone subtraction or UTC assertion. */
    readonly timeRawSeconds: number;
    readonly clockBasis: "native-seconds-unresolved";
    /** Header rate is preserved as config.sampleRateRaw;flat-word timing/channel cadence is unestablished. */
    readonly sampleRateHz: null;
    readonly durationSeconds: null;
    readonly integrity: "unverified";
}
export interface ViatomOxy2PpgRecordBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly ppg: ViatomNativeWordBlock;
}
export interface ViatomOxy2PpgRecording {
    readonly closed: boolean;
    /** Defensive snapshots;neither headers nor returned blocks can change the retained file. */
    metadata(): ViatomOxy2PpgRecordHeader;
    bytes(): Uint8Array;
    /** Advance one exclusive finite cursor by1..4096 words,default256. EOF returns an empty done block. */
    readBlock(words?: number): ViatomOxy2PpgRecordBlock;
    close(): void;
}
export declare function oxy2PpgRecordPolicy(o: ViatomOxy2PpgRecordOptions): {
    profile: "oxy2-sdk139-ppg138";
    expectedVersion: number;
    expectedType: number;
    maxBytes: number;
    maxWords: number;
};
/** Selected SDK1.3.9 OxyII PpgFile/doae.dofn layout. Strict complete-word reader;no SDK backend.
 * Version3 uses accuracy masks for1/2/3/4-byte words;other explicitly selected versions use u16.
 * No interpolation,channel naming,baseline subtraction,calibration,checksum or time conversion is invented. */
export declare function openViatomOxy2PpgRecording(input: Uint8Array, options: ViatomOxy2PpgRecordOptions): ViatomOxy2PpgRecording;
