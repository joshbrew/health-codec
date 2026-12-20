import type { ViatomNativeWordConfig, ViatomNativeWordBlock } from "../native-word-file.js";
import type { ViatomBp2DecodeOptions, ViatomBp2Live, ViatomBp2Parameter, ViatomBp2Wave } from "../bp2/types.js";
import type { ViatomBp2NativeOptions, ViatomBp2Info, ViatomBp2Metadata, ViatomBp2Reading } from "../bp2/native-types.js";
import type { ViatomLpBp2wConfig, ViatomLpBp2wUser, ViatomLpBp2wBloodPressure, ViatomLpBp2wEcgRecord, ViatomLpBp2wIndexKind } from "../lpbp2w/types.js";
import type { ViatomFrame, ViatomBattery } from "../types.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
export type ViatomBp3Model = "BP3A" | "BP3B" | "BP3C" | "BP3D" | "BP3E" | "BP3F" | "BP3G" | "BP3H" | "BP3K" | "BP3L" | "BP3Z";
/** Manufacturer groups these labels under one reviewed API;select a model AND exact INFO pins,no name-based auto detection. */
export interface ViatomBp3DecodeOptions extends Omit<ViatomBp2DecodeOptions, "profile"> {
    readonly profile: "bp3-sdk139-rt";
}
export interface ViatomBp3Combined {
    readonly kind: "bp-ecg-measuring";
    readonly type: 4;
    readonly raw: Uint8Array;
    readonly deflateCode: number;
    readonly deflate: boolean;
    readonly pressureRaw: number;
    /** SDK interprets this two-byte pressure as signed16 before integer division by100. Raw unsigned word remains available. */
    readonly sdkPressure: number;
    readonly pressureUnit: "native";
    readonly pulseCode: number;
    readonly pulse: boolean;
    readonly pulseRate: number;
    readonly durationRaw: number;
    readonly sdkDuration: number;
    readonly flagsRaw: number;
    readonly unknownFlags: number;
    readonly poorSignal: boolean;
    readonly leadOff: boolean;
    readonly heartRate: number;
}
export interface ViatomBp3Wave extends Omit<ViatomBp2Wave, "documentedSampleRateHz"> {
    readonly documentedSampleRateHz: 125 | null;
}
export interface ViatomBp3Live extends Omit<ViatomBp2Live, "profile" | "parameter" | "wave"> {
    readonly profile: "bp3-sdk139-rt";
    readonly parameter: ViatomBp2Parameter | ViatomBp3Combined;
    readonly wave: ViatomBp3Wave;
}
export interface ViatomBp3Info extends Omit<ViatomBp2Info, "family" | "headerProfile"> {
    readonly family: "bp3";
    readonly headerProfile: "bp3-sdk139-info38";
}
export interface ViatomBp3NativeOptions extends Omit<ViatomBp2NativeOptions, "profile"> {
    readonly profile: "bp3-sdk139-rt";
    readonly model: ViatomBp3Model;
}
export interface ViatomBp3Metadata extends Omit<ViatomBp2Metadata, "profile" | "info" | "documentedLiveEcgRateHz"> {
    readonly profile: "bp3-sdk139-rt";
    readonly model: ViatomBp3Model;
    readonly info: ViatomBp3Info;
    readonly documentedLiveEcgRateHz: 125;
}
export interface ViatomBp3Reading extends Omit<ViatomBp2Reading, "kind" | "data"> {
    readonly kind: "bp3-live";
    readonly data: ViatomBp3Live;
}
export interface ViatomBp3FilePolicy {
    readonly profile: "bp3-sdk139-stored";
    readonly expectedVersion: number;
    readonly expectedType: number;
    /** Default4MiB,hard64MiB,checked before snapshots. */ readonly maxBytes?: number;
}
export interface ViatomBp3IndexOptions<K extends ViatomLpBp2wIndexKind = ViatomLpBp2wIndexKind> extends ViatomBp3FilePolicy {
    readonly kind: K;
    readonly maxRecords?: number;
}
/** Same audited doae.doen user record as LP-BP2W;device IDs are not host account permissions. */
export type ViatomBp3User = ViatomLpBp2wUser;
export interface ViatomBp3BloodPressure extends Omit<ViatomLpBp2wBloodPressure, "code21Raw"> {
    readonly levelRaw: number;
    readonly durationRaw: number;
    readonly pulseOffsetRaw: number;
    readonly waveFlagCodeRaw: number;
    readonly hasWave: boolean;
}
export interface ViatomBp3EcgRecord extends Omit<ViatomLpBp2wEcgRecord, "codeRaw"> {
    readonly measureModeRaw: number;
    readonly aiAnalysisRaw: number;
    readonly aiAnalysisCode: string | null;
    readonly aiAnalysisCodeRaw: Uint8Array;
    readonly offsetRaw: number;
}
export type ViatomBp3IndexRecord<K> = K extends "users" ? ViatomBp3User : K extends "blood-pressure" ? ViatomBp3BloodPressure : ViatomBp3EcgRecord;
export interface ViatomBp3Index<K extends ViatomLpBp2wIndexKind = ViatomLpBp2wIndexKind> {
    readonly profile: "bp3-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: number;
    readonly header: Uint8Array;
    readonly raw: Uint8Array;
    readonly integrity: "unverified";
    readonly records: readonly ViatomBp3IndexRecord<K>[];
}
export interface ViatomBp3Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomBp3Metadata;
    getInfo(): Promise<ViatomBp3Info>;
    /** Explicit demand08;no automatic polling,clock sync or measurement start. */ read(): Promise<ViatomBp3Reading>;
    getStatus(): Promise<{
        readonly kind: "bp3-status";
        readonly source: ViatomBp2Reading["source"];
        readonly data: ViatomBp3Live["status"];
        readonly frame: ViatomFrame;
        readonly clock: ViatomBp2Reading["clock"];
        readonly clockBasis: "host-receipt";
    }>;
    getConfig(): Promise<{
        readonly data: ViatomLpBp2wConfig;
        readonly frame: ViatomFrame;
    }>;
    getBattery(): Promise<{
        readonly data: ViatomBattery;
        readonly frame: ViatomFrame;
    }>;
    /** Known files user.list,bp.list,ecg.list via bounded F2/F3/F4;ALL native users retained,no host-user association. */
    readIndex<const K extends ViatomLpBp2wIndexKind>(options: ViatomBp3IndexOptions<K> & {
        readonly download?: ViatomA5FileOptions<"bp3">;
    }): Promise<{
        readonly data: ViatomBp3Index<K>;
        readonly download: ViatomA5FileDownload<"bp3">;
    }>;
    readFile(name: string, options?: ViatomA5FileOptions<"bp3">): Promise<ViatomA5FileDownload<"bp3">>;
    stats(): {
        readonly frames: number;
        readonly polls: number;
        readonly statusReads: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly nativeAcquisitionStopped: false;
        readonly fileReadClosed: boolean | null;
    }>;
}
export type ViatomBp3RecordingKind = "ecg" | "pressure";
export interface ViatomBp3RecordingOptions<K extends ViatomBp3RecordingKind = ViatomBp3RecordingKind> extends ViatomBp3FilePolicy {
    readonly kind: K;
    /** Default2M,hard8M flat waveform words. */ readonly maxSamples?: number;
    readonly calibration?: "native-counts" | "sdk-0.003098";
    /** A UID is absent from these recording headers. Caller supplies authorized list association;only time is verified against the body. */
    readonly context: {
        readonly uid: number;
        readonly timeRawSeconds: number;
    };
}
export interface ViatomBp3EcgWave {
    readonly values: Int16Array;
    readonly raw: Uint8Array;
    readonly millivolts: Float64Array | null;
    readonly sampleRateHz: 125;
    readonly unit: "native-count";
    readonly startSample: number;
    readonly clockBasis: "sample-index";
    readonly validity: "not-specified";
}
export interface ViatomBp3PressureWave extends ViatomNativeWordBlock {
}
export interface ViatomBp3PressureConfig extends ViatomNativeWordConfig {
}
export interface ViatomBp3StoredMetadata<K extends ViatomBp3RecordingKind = ViatomBp3RecordingKind> {
    readonly profile: "bp3-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: number;
    readonly bytes: number;
    readonly samples: number;
    readonly header: Uint8Array;
    readonly timeRawSeconds: number;
    readonly clockBasis: "native-seconds-unresolved";
    readonly context: {
        readonly uid: number;
        readonly timeRawSeconds: number;
    };
    readonly association: "caller-index-context-time-matched";
    readonly integrity: "unverified";
    readonly config: K extends "pressure" ? ViatomBp3PressureConfig : null;
    readonly sampleRateHz: K extends "ecg" ? 125 : null;
    readonly durationSeconds: K extends "ecg" ? number : null;
    /** SDK truncates ECG tail bytes/250;fractional duration is retained separately. No pressure duration is invented. */
    readonly sdkTruncatedDurationSeconds: K extends "ecg" ? number : null;
}
export interface ViatomBp3Recording<K extends ViatomBp3RecordingKind = ViatomBp3RecordingKind> {
    readonly closed: boolean;
    metadata(): ViatomBp3StoredMetadata<K>;
    bytes(): Uint8Array;
    readBlock(words?: number): {
        readonly start: number;
        readonly count: number;
        readonly done: boolean;
        readonly data: K extends "ecg" ? ViatomBp3EcgWave : ViatomBp3PressureWave;
    };
    close(): void;
}
