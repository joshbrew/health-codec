import type { ViatomCheckmeEcgDiagnosis } from "../checkme/ecg-types.js";
import type { ViatomCheckmeProSourceOptions, ViatomCheckmeProNativeSource } from "./native-types.js";
export type ViatomCheckmeProRecordingCalibration = "native-counts" | "documented-0.0012820952991323" | "sdk-4033/3145632";
export interface ViatomCheckmeProRecordingOptions {
    readonly profile: "checkme-pro-ecg-21-v1";
    /** Whole-file checksum is not established;strict native sizes still apply. */ readonly checksum: "preserve";
    readonly calibration?: ViatomCheckmeProRecordingCalibration;
    /** Default4MiB,hard64MiB;minimum21-byte header. */ readonly maxBytes?: number;
    /** Default1000000,hard8000000 stored ECG samples. HR words are separately bounded by the native u16 byte length. */ readonly maxSamples?: number;
}
export interface ViatomCheckmeProRecordingHeader {
    readonly profile: "checkme-pro-ecg-21-v1";
    readonly bytes: number;
    readonly header: Uint8Array;
    readonly integrity: "unverified";
    readonly heartRateBytes: number;
    readonly waveBytes: number;
    readonly heartRateSamples: number;
    readonly samples: number;
    /** SDK computes this from HR byte count/2. No independent unit/duration/HR cadence is asserted. */ readonly sdkRecordingTime: number;
    readonly documentedSampleRateHz: 500;
    readonly heartRateSampleRateHz: null;
    readonly clockBasis: "sample-index";
    readonly calibration: ViatomCheckmeProRecordingCalibration;
    readonly summary: {
        readonly heartRate: number;
        readonly stRaw: number;
        /** Native signed ST/100 projection;unit is not independently established here. */ readonly stScaled: number;
        readonly qrsRaw: number;
        readonly pvcsRaw: number;
        readonly qtcRaw: number;
        readonly qtRaw: number;
        readonly measureMode: number;
        readonly filterMode: number;
        readonly diagnosis: ViatomCheckmeEcgDiagnosis;
    };
}
export interface ViatomCheckmeProRecordedEcg {
    readonly values: Int16Array;
    readonly millivolts: Float64Array | null;
    readonly raw: Uint8Array;
    readonly unit: "native-count";
    readonly sampleRateHz: 500;
    readonly clockBasis: "sample-index";
}
export interface ViatomCheckmeProRecordedHeartRate {
    readonly values: Uint16Array;
    readonly raw: Uint8Array;
    readonly unit: "bpm";
    /** Pro source does not establish the LE rate/zero-invalid mask. */ readonly sampleRateHz: null;
    readonly validity: "not-specified";
    readonly clockBasis: "sample-index";
}
export interface ViatomCheckmeProSampleBlock<T> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly data: T;
}
export interface ViatomCheckmeProRecording {
    readonly closed: boolean;
    metadata(): ViatomCheckmeProRecordingHeader;
    bytes(): Uint8Array;
    /** Independent finite stored ECG cursor,default256/max4096. No SDK display interpolation,compression guess,padding or truncation. */
    readBlock(count?: number): ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedEcg>;
    readHeartRateBlock(count?: number): ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedHeartRate>;
    close(): {
        readonly forced: false;
    };
}
export interface ViatomCheckmeProSleepOptions {
    readonly profile: "checkme-pro-sleep-2byte-v1";
    readonly checksum: "preserve";
    /** Default4MiB,hard64MiB. No file header is established. */ readonly maxBytes?: number;
    /** Default1000000,hard8000000 complete two-byte points. */ readonly maxPoints?: number;
}
export interface ViatomCheckmeProSleepHeader {
    readonly profile: "checkme-pro-sleep-2byte-v1";
    readonly bytes: number;
    readonly points: number;
    readonly stride: 2;
    readonly integrity: "unverified";
    readonly pointIntervalSeconds: 2;
    readonly sampleRateHz: 0.5;
    readonly clockBasis: "point-index";
}
export interface ViatomCheckmeProSleepPoints {
    readonly oxygenSaturation: Uint8Array;
    readonly pulseRate: Uint8Array;
    readonly raw: Uint8Array;
    readonly startPoint: number;
    readonly pointIntervalSeconds: 2;
    readonly sampleRateHz: 0.5;
    readonly clockBasis: "point-index";
    readonly validity: "not-specified";
}
export interface ViatomCheckmeProSleep {
    readonly closed: boolean;
    metadata(): ViatomCheckmeProSleepHeader;
    bytes(): Uint8Array;
    /** One finite paired-point cursor. Default256,max4096. Sleep points are oxygen/pulse,not sleep stages or apnea diagnosis. */
    readBlock(count?: number): ViatomCheckmeProSampleBlock<ViatomCheckmeProSleepPoints>;
    close(): {
        readonly forced: false;
    };
}
/** Same loader/native workflow as lists;native recordings require an explicit selected filename.
 * ECG/daily-check/sleep list rows expose recordingName when their civil calendar is valid;no UTC inference/automatic selection.
 */
export type ViatomCheckmeProRecordingSourceOptions = {
    readonly source: ViatomCheckmeProSourceOptions["source"];
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly native: ViatomCheckmeProNativeSource & {
        readonly fileName: string;
    };
    readonly open?: never;
});
