import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
export declare const viatomPulsebitModels: Readonly<{
    readonly Pulsebit: Readonly<{
        sdkModelId: 9;
    }>;
    readonly HHM4: Readonly<{
        sdkModelId: 76;
    }>;
}>;
export type ViatomPulsebitModel = keyof typeof viatomPulsebitModels;
export type ViatomPulsebitWaveform = "source" | "sdk-linear-2x";
export type ViatomPulsebitCalibration = "native-counts" | "sdk-ratio";
export interface ViatomPulsebitFileOptions<N extends ViatomPulsebitModel = ViatomPulsebitModel> {
    readonly model: N;
    /** Explicit acknowledgement;no verified whole-file integrity contract. */
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB;validated before copying. */
    readonly maxBytes?: number;
}
export interface ViatomPulsebitIndexOptions<N extends ViatomPulsebitModel = ViatomPulsebitModel> extends ViatomPulsebitFileOptions<N> {
    readonly profile: "pulsebit-sdk139-index17";
    /** Default100,000,hard1,000,000 complete17-byte rows;no partial-tail repair. */
    readonly maxRecords?: number;
}
export interface ViatomPulsebitIndexRecord {
    readonly calendar: ViatomCheckmeCalendar;
    /** Civil SDK filename,or null for invalid fields. Does not prove uniqueness,file existence or owner. */
    readonly recordingName: string | null;
    readonly heartRate: number;
    /** Native0..2 user slot;unknown bytes preserved. Not source.targetUserId. */
    readonly userSlot: number;
    readonly userSlotKnown: boolean;
    readonly reserved: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPulsebitIndexMetadata<N extends ViatomPulsebitModel = ViatomPulsebitModel> {
    readonly profile: "pulsebit-sdk139-index17";
    readonly model: N;
    readonly sdkModelId: (typeof viatomPulsebitModels)[N]["sdkModelId"];
    readonly records: number;
    readonly bytes: number;
    readonly stride: 17;
    readonly nativeListFile: "1dlc.dat";
    readonly integrity: "unverified";
    readonly clockBasis: "record-index";
}
export interface ViatomPulsebitIndexBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomPulsebitIndexRecord[];
    readonly raw: Uint8Array;
}
export interface ViatomPulsebitIndex<N extends ViatomPulsebitModel = ViatomPulsebitModel> {
    readonly closed: boolean;
    metadata(): ViatomPulsebitIndexMetadata<N>;
    bytes(): Uint8Array;
    readBlock(count?: number): ViatomPulsebitIndexBlock;
    close(): void;
}
export interface ViatomPulsebitRecordingOptions<N extends ViatomPulsebitModel = ViatomPulsebitModel> extends ViatomPulsebitFileOptions<N> {
    readonly profile: "pulsebit-sdk139-ecg44";
    /** Default1,000,000,hard8,000,000 stored ECG words and HR rows;display expansion is decoded in bounded batches. */
    readonly maxSamples?: number;
    /** Defaultsource. sdk-linear-2x explicitly reproduces the SDK's interpolated display and final zero padding. */
    readonly waveform?: ViatomPulsebitWaveform;
    /** Defaultnative-counts;SDK ratio is4033/3145632 mV/count. */
    readonly calibration?: ViatomPulsebitCalibration;
    /** Optional caller-associated exact17-byte index row. Body has no embedded calendar/user slot;association is not independently verified. */
    readonly indexRow?: Uint8Array;
}
export interface ViatomPulsebitDiagnosis {
    readonly raw: number;
    readonly status: "regular" | "poor-signal" | "flags";
    readonly isRegular: boolean;
    readonly isPoorSignal: boolean;
    readonly isFastHr: boolean;
    readonly isSlowHr: boolean;
    readonly isIrregular: boolean;
    readonly isPvcs: boolean;
    readonly isHeartPause: boolean;
    readonly isFibrillation: boolean;
    readonly isWideQrs: boolean;
    readonly isProlongedQtc: boolean;
    readonly isShortQtc: boolean;
    readonly isStElevation: boolean;
    readonly isStDepression: boolean;
    readonly unknownBits: number;
}
export interface ViatomPulsebitRecordingMetadata<N extends ViatomPulsebitModel = ViatomPulsebitModel> {
    readonly profile: "pulsebit-sdk139-ecg44";
    readonly model: N;
    readonly sdkModelId: (typeof viatomPulsebitModels)[N]["sdkModelId"];
    readonly bytes: number;
    readonly header: Uint8Array;
    readonly reserved: Uint8Array;
    readonly heartRateBytes: number;
    readonly waveBytes: number;
    readonly heartRateSamples: number;
    readonly sourceWords: number;
    readonly samples: number;
    /** SDK derives this from HR byte count/2,not from a validated clock. */
    readonly sdkRecordingSeconds: number;
    readonly waveform: ViatomPulsebitWaveform;
    readonly calibration: ViatomPulsebitCalibration;
    readonly scaleMillivoltsPerCount: number | null;
    readonly sourceSampleRateHz: null;
    readonly documentedSdkDisplayRateHz: 500;
    readonly integrity: "unverified";
    readonly index: ViatomPulsebitIndexRecord | null;
    readonly indexAssociation: "caller-supplied-unverified" | "absent";
    readonly summary: {
        readonly heartRate: number;
        readonly heartRateInvalid: boolean;
        readonly stRaw: number;
        readonly sdkStValue: number;
        readonly qrsRaw: number;
        readonly pvcsRaw: number;
        readonly qtcRaw: number;
        readonly qtRaw: number;
        readonly measureMode: number;
        readonly filterMode: number;
        readonly diagnosis: ViatomPulsebitDiagnosis;
    };
}
export interface ViatomPulsebitWave {
    readonly values: Int16Array;
    readonly millivolts: Float64Array | null;
    /** 0=stored word,1=interpolated midpoint,2=SDK final padding;none is a physiological validity flag. */
    readonly provenance: Uint8Array;
    /** Stored word index,or0xffffffff for final padding. Midpoint points to its right-hand source word. */
    readonly sourceIndices: Uint32Array;
    readonly unit: "native-count";
    readonly validity: "not-specified";
    readonly startIndex: number;
    readonly clockBasis: "source-word-index" | "sdk-display-index";
    readonly waveform: ViatomPulsebitWaveform;
    readonly sourceSampleRateHz: null;
    readonly documentedSdkDisplayRateHz: 500;
    readonly scaleMillivoltsPerCount: number | null;
    /** Exact covering source-word range,including left context for a midpoint;never interpolated bytes. */
    readonly raw: Uint8Array;
    readonly sourceStartWord: number;
}
export interface ViatomPulsebitHeartRate {
    readonly values: Uint16Array;
    readonly invalid: null;
    readonly validity: "not-specified";
    readonly unit: "bpm";
    readonly startIndex: number;
    readonly clockBasis: "heart-rate-record-index";
    readonly sampleRateHz: null;
    readonly raw: Uint8Array;
}
export interface ViatomPulsebitBlock<T> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly data: T;
}
export interface ViatomPulsebitRecording<N extends ViatomPulsebitModel = ViatomPulsebitModel> {
    readonly closed: boolean;
    metadata(): ViatomPulsebitRecordingMetadata<N>;
    bytes(): Uint8Array;
    /** Independent finite waveform cursor;default256,max4096 output samples. */
    readBlock(count?: number): ViatomPulsebitBlock<ViatomPulsebitWave>;
    /** Independent finite unsigned HR cursor;no duration-based ECG/HR resampling. */
    readHeartRateBlock(count?: number): ViatomPulsebitBlock<ViatomPulsebitHeartRate>;
    close(): void;
}
