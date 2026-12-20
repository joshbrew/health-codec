/** Native SDK1.3.9 doae.dofn header shared by BP3 pressure and OxyII PPG files.
 * Values are source metadata,not a channel map or calibration contract. */
export interface ViatomNativeWordConfig {
    readonly configSizeRaw: number;
    readonly sampleRateRaw: number;
    readonly sampleSizeRaw: number;
    readonly leadSizeRaw: number;
    readonly leadConfig: readonly [number, number, number, number];
    readonly waveConfig: readonly [number, number, number, number];
    readonly accuracyRaw: number;
    readonly maxValueRaw: number;
    readonly baselineRaw: number;
    readonly deviceTypeRaw: number;
    /** Trailing NULs removed;invalid UTF-8 yields null. Complete source bytes remain in header. */
    readonly serial: string | null;
    readonly layout: "sdk139-wide-v3" | "sdk139-u16";
    readonly wordBytes: 1 | 2 | 3 | 4;
    readonly sampleOrganization: "flat-native-words";
}
export interface ViatomNativeWordBlock {
    readonly values: Uint32Array;
    /** Zero-copy Java signed32 view for four-byte words;otherwise null. */
    readonly sdkSignedValues: Int32Array | null;
    readonly raw: Uint8Array;
    readonly unit: "native-count";
    readonly startWord: number;
    readonly clockBasis: "flat-word-index";
    readonly validity: "not-specified";
}
export declare function viatomNativeWordWidth(b: Uint8Array): 1 | 2 | 3 | 4;
export declare function decodeViatomNativeWordConfig(b: Uint8Array): ViatomNativeWordConfig;
/** Caller owns a bounded snapshot and validates alignment before this block conversion. */
export declare function readViatomNativeWords(raw: Uint8Array, wordBytes: 1 | 2 | 3 | 4, startWord: number): ViatomNativeWordBlock;
