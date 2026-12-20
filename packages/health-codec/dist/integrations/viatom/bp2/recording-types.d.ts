export type ViatomBp2StoredKind = "ecg" | "blood-pressure";
export interface ViatomBp2RecordingOptions<K extends ViatomBp2StoredKind = ViatomBp2StoredKind> {
    readonly profile: "bp2-sdk139-stored";
    readonly kind: K;
    /** Exact caller-reviewed native file byte0;no guessed version fallback. */ readonly expectedVersion: number;
    /** File integrity algorithm is not established;transport CRC does not verify stored-file content. */ readonly checksum: "preserve";
    readonly calibration?: "native-counts" | "sdk-0.003098";
    /** Default4MiB/hard64MiB,checked before snapshot. */ readonly maxBytes?: number;
    /** ECG only:default2,000,000/hard8,000,000,checked before snapshot. */ readonly maxSamples?: number;
}
export interface ViatomBp2Diagnosis {
    readonly raw: number;
    readonly sdkSignedCode: number;
    readonly status: "regular" | "poor-signal" | "lead-off" | "flags";
    readonly fastHeartRate: boolean;
    readonly slowHeartRate: boolean;
    readonly irregular: boolean;
    readonly pvcs: boolean;
    readonly heartPause: boolean;
    readonly fibrillation: boolean;
    readonly wideQrs: boolean;
    readonly prolongedQtc: boolean;
    readonly shortQtc: boolean;
    readonly unknownBits: number;
}
export interface ViatomBp2StoredBloodPressure {
    readonly measureModeRaw: number;
    readonly measureIntervalRaw: number;
    readonly uploadFlagsRaw: number;
    readonly uploaded: boolean;
    readonly taskId: number;
    readonly statusCodeRaw: number;
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly meanRaw: number;
    readonly pulseRate: number;
    readonly resultCodeRaw: number;
    /** SDK Boolean is resultCode==1,not a recomputed diagnosis. */ readonly sdkArrhythmia: boolean;
    readonly pressureUnit: "native";
    readonly raw: Uint8Array;
}
export interface ViatomBp2StoredEcgSummary {
    readonly uploadFlagsRaw: number;
    readonly uploaded: boolean;
    readonly recordingSecondsRaw: number;
    readonly sdkRecordingSeconds: number;
    readonly resultRaw: number;
    readonly diagnosis: ViatomBp2Diagnosis;
    readonly heartRate: number;
    readonly qrsRaw: number;
    readonly pvcsRaw: number;
    readonly qtcRaw: number;
    readonly cableCodeRaw: number;
    readonly connectedCable: boolean;
}
export interface ViatomBp2StoredMetadata<K extends ViatomBp2StoredKind = ViatomBp2StoredKind> {
    readonly profile: "bp2-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: K extends "ecg" ? 2 : 1;
    /** Original u32 seconds. SDK subtracts the host timezone offset;this implementation never applies host timezone/UTC guesses. */
    readonly measurementTimeRawSeconds: number;
    readonly clockBasis: "device-local-seconds";
    readonly integrity: "unverified";
    readonly bytes: number;
    readonly samples: number;
    readonly sampleRateHz: K extends "ecg" ? 125 : null;
    readonly header: Uint8Array;
    /** BP bytes after the audited19-byte prefix remain available in bytes(),without a guessed extension schema. */ readonly unparsedBytes: number;
    readonly summary: K extends "ecg" ? ViatomBp2StoredEcgSummary : ViatomBp2StoredBloodPressure;
}
export interface ViatomBp2StoredWave {
    readonly values: Int16Array;
    readonly unit: "native-count";
    readonly sampleRateHz: 125;
    readonly startSample: number;
    readonly millivolts: Float64Array | null;
    readonly calibration: "native-counts" | "sdk-0.003098";
    /** File parser does not replace32767 or establish a validity mask. */ readonly validity: "not-specified";
    readonly clockBasis: "sample-index";
    readonly raw: Uint8Array;
}
export interface ViatomBp2StoredHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly sampleRateHz: null;
    readonly origin: "recording-summary";
    readonly validity: "not-specified";
    readonly clockBasis: "record-index";
}
export interface ViatomBp2StoredBlock<T> {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly data: T;
}
export interface ViatomBp2Recording<K extends ViatomBp2StoredKind = ViatomBp2StoredKind> {
    readonly closed: boolean;
    metadata(): ViatomBp2StoredMetadata<K>;
    bytes(): Uint8Array;
    /** Sequential ECG batches1..4096;BP has one finite summary. */
    readBlock(samples?: number): ViatomBp2StoredBlock<K extends "ecg" ? ViatomBp2StoredWave : ViatomBp2StoredBloodPressure>;
    /** One native recording-summary HR value,independent of waveform/BP cursor. No interval/cadence is inferred. */
    readHeartRateBlock(): ViatomBp2StoredBlock<ViatomBp2StoredHeartRate>;
    close(): void;
}
