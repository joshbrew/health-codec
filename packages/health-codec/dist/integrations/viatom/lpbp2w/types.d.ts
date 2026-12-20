import type { ViatomBp2DecodeOptions, ViatomBp2Live } from "../bp2/types.js";
import type { ViatomBp2NativeOptions, ViatomBp2Info, ViatomBp2Metadata, ViatomBp2Reading, ViatomBp2Connection } from "../bp2/native-types.js";
import type { ViatomBp2wConfig } from "../bp2w/types.js";
import type { ViatomFrame } from "../types.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
import type { ViatomBp2Diagnosis, ViatomBp2StoredWave, ViatomBp2StoredHeartRate } from "../bp2/recording-types.js";
/** LP-BP2W plaintext SDK1.3.9 branch;not a BP2W marketing alias. */
export interface ViatomLpBp2wDecodeOptions extends Omit<ViatomBp2DecodeOptions, "profile"> {
    readonly profile: "lpbp2w-sdk139-rt";
}
export interface ViatomLpBp2wLive extends Omit<ViatomBp2Live, "profile"> {
    readonly profile: "lpbp2w-sdk139-rt";
}
export interface ViatomLpBp2wNativeOptions extends Omit<ViatomBp2NativeOptions, "profile"> {
    readonly profile: "lpbp2w-sdk139-rt";
}
export interface ViatomLpBp2wInfo extends Omit<ViatomBp2Info, "family" | "headerProfile"> {
    readonly family: "lpbp2w";
    readonly headerProfile: "lpbp2w-sdk139-info38";
}
export interface ViatomLpBp2wMetadata extends Omit<ViatomBp2Metadata, "profile" | "info"> {
    readonly profile: "lpbp2w-sdk139-rt";
    readonly info: ViatomLpBp2wInfo;
}
export interface ViatomLpBp2wReading extends Omit<ViatomBp2Reading, "kind" | "data"> {
    readonly kind: "lpbp2w-live";
    readonly data: ViatomLpBp2wLive;
}
export interface ViatomLpBp2wConfig extends ViatomBp2wConfig {
    /** SDK config byte26. Unknown values remain raw and have no supported volume view. */
    readonly volumeRaw: number;
    readonly volume: 0 | 1 | 2 | 3 | null;
}
export type ViatomLpBp2wIndexKind = "users" | "blood-pressure" | "ecg";
export interface ViatomLpBp2wFilePolicy {
    readonly profile: "lpbp2w-sdk139-stored";
    /** Exact native file header pins selected by the application for its firmware;no version guessing. */
    readonly expectedVersion: number;
    readonly expectedType: number;
    /** Default4MiB,hard64MiB. Applied before copying or allocating records. */
    readonly maxBytes?: number;
}
export interface ViatomLpBp2wIndexOptions<K extends ViatomLpBp2wIndexKind = ViatomLpBp2wIndexKind> extends ViatomLpBp2wFilePolicy {
    readonly kind: K;
    /** Default8192,hard65536;variable user records must advance by their full u16 length. */
    readonly maxRecords?: number;
}
export interface ViatomLpBp2wUser {
    readonly raw: Uint8Array;
    readonly recordBytes: number;
    /** Device account/user numbers,not Google/cloud permissions or a host targetUserId. */
    readonly aid: number;
    readonly uid: number;
    /** UTF8 fixed32-byte fields with trailing NULs removed;null if encoding is invalid. Original fields stay in raw. */
    readonly firstName: string | null;
    readonly lastName: string | null;
    readonly birthdayRaw: number;
    /** Eight-digit decimal YYYYMMDD only when valid Gregorian civil fields;no timezone. */
    readonly birthday: string | null;
    readonly heightRaw: number;
    readonly weightRaw: number;
    /** SDK divides these by10;the audited class does not establish physical units. */
    readonly heightSdkScaled: number;
    readonly weightSdkScaled: number;
    readonly genderRaw: number;
    /** Bytes94..end,opaque native icon encoding. No image renderer or speculative bitmap conversion. */
    readonly iconRaw: Uint8Array;
}
export interface ViatomLpBp2wRecordIdentity {
    readonly raw: Uint8Array;
    readonly uid: number;
    readonly timeRawSeconds: number;
    readonly sdkSignedTimeSeconds: number;
    /** The SDK applies host timezone correction;this API preserves the native counter without asserting UTC. */
    readonly clockBasis: "native-seconds-unresolved";
    readonly uploadCodeRaw: number;
    readonly uploaded: boolean;
}
export interface ViatomLpBp2wBloodPressure extends ViatomLpBp2wRecordIdentity {
    readonly kind: "blood-pressure";
    readonly measureModeRaw: number;
    readonly intervalRaw: number;
    readonly statusCodeRaw: number;
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly meanRaw: number;
    readonly pulseRate: number;
    readonly resultFlagsRaw: number;
    readonly irregular: boolean;
    readonly movement: boolean;
    readonly code21Raw: number;
    readonly pressureUnit: "native";
}
export interface ViatomLpBp2wEcgRecord extends ViatomLpBp2wRecordIdentity {
    readonly kind: "ecg";
    readonly codeRaw: number;
    readonly recordingSecondsRaw: number;
    readonly sdkRecordingSeconds: number;
    readonly resultRaw: number;
    readonly diagnosis: ViatomBp2Diagnosis;
    readonly heartRate: number;
    readonly qrsRaw: number;
    readonly pvcsRaw: number;
    readonly qtcRaw: number;
}
export type ViatomLpBp2wIndexRecord<K> = K extends "users" ? ViatomLpBp2wUser : K extends "blood-pressure" ? ViatomLpBp2wBloodPressure : ViatomLpBp2wEcgRecord;
export interface ViatomLpBp2wIndex<K extends ViatomLpBp2wIndexKind = ViatomLpBp2wIndexKind> {
    readonly profile: "lpbp2w-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: number;
    readonly integrity: "unverified";
    readonly header: Uint8Array;
    readonly raw: Uint8Array;
    readonly records: readonly ViatomLpBp2wIndexRecord<K>[];
}
export interface ViatomLpBp2wIndexRequest<K extends ViatomLpBp2wIndexKind = ViatomLpBp2wIndexKind> extends ViatomLpBp2wIndexOptions<K> {
    readonly download?: ViatomA5FileOptions<"lpbp2w">;
}
export interface ViatomLpBp2wIndexDownload<K extends ViatomLpBp2wIndexKind> {
    readonly data: ViatomLpBp2wIndex<K>;
    readonly download: ViatomA5FileDownload<"lpbp2w">;
}
export interface ViatomLpBp2wConnection extends Omit<ViatomBp2Connection, "metadata" | "read" | "getInfo" | "getStatus" | "getConfig" | "listFiles" | "readFile"> {
    metadata(): ViatomLpBp2wMetadata;
    getInfo(): Promise<ViatomLpBp2wInfo>;
    read(): Promise<ViatomLpBp2wReading>;
    getStatus(): Promise<{
        readonly kind: "lpbp2w-status";
        readonly source: ViatomBp2Reading["source"];
        readonly data: import("../bp2/types.js").ViatomBp2Status;
        readonly frame: ViatomFrame;
        readonly clock: ViatomBp2Reading["clock"];
        readonly clockBasis: "host-receipt";
    }>;
    getConfig(): Promise<{
        readonly data: ViatomLpBp2wConfig;
        readonly frame: ViatomFrame;
    }>;
    /** Native F2/F3/F4 files:user.list,bp2nibp.list,bp2ecg.list. Returns ALL device users;no host account association. No F1 guess. */
    readIndex<const K extends ViatomLpBp2wIndexKind>(options: ViatomLpBp2wIndexRequest<K>): Promise<ViatomLpBp2wIndexDownload<K>>;
    /** Explicit native filename,including ECG waveforms. Never guess from host timezone. */
    readFile(name: string, options?: ViatomA5FileOptions<"lpbp2w">): Promise<ViatomA5FileDownload<"lpbp2w">>;
}
export interface ViatomLpBp2wRecordingOptions extends ViatomLpBp2wFilePolicy {
    /** Explicit device UID;checked before any waveform is exposed. Not inferred from the connected host account. */
    readonly expectedUid: number;
    readonly calibration?: "native-counts" | "sdk-0.003098";
    /** Default2M,hard8M. Signed LE16 samples after the complete56-byte header. */
    readonly maxSamples?: number;
}
export interface ViatomLpBp2wStoredMetadata {
    readonly profile: "lpbp2w-sdk139-stored";
    readonly kind: "ecg";
    readonly version: number;
    readonly fileType: number;
    readonly bytes: number;
    readonly samples: number;
    readonly sampleRateHz: 125;
    readonly integrity: "unverified";
    readonly header: Uint8Array;
    readonly summary: ViatomLpBp2wEcgRecord;
}
export interface ViatomLpBp2wRecording {
    readonly closed: boolean;
    metadata(): ViatomLpBp2wStoredMetadata;
    bytes(): Uint8Array;
    /** Bounded sequential1..4096 samples;summary HR has an independent cursor. */
    readBlock(samples?: number): {
        readonly start: number;
        readonly count: number;
        readonly done: boolean;
        readonly data: ViatomBp2StoredWave;
    };
    readHeartRateBlock(): {
        readonly start: number;
        readonly count: number;
        readonly done: true;
        readonly data: ViatomBp2StoredHeartRate;
    };
    close(): void;
}
