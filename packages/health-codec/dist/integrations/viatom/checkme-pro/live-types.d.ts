import type { SourceIdentity } from "../../../core/index.js";
import type { ViatomError } from "../types.js";
import type { ViatomCheckmeStreamParameters, ViatomCheckmeStreamPortOptions, ViatomCheckmeStreamClose, ViatomCheckmeStreamFramingOptions } from "../checkme/stream-types.js";
export type ViatomCheckmeProLiveCalibration = "native-counts" | "documented-0.010769600512711" | "sdk-4033/393204*1.05";
export interface ViatomCheckmeProLiveDecodeOptions {
    readonly profile: "checkme-pro-live-a55a43-v1";
    /** Explicit raw preservation or exact pin. The fourth byte is not established as sequence/type/identity/checksum. */
    readonly headerByte3: "preserve" | number;
    /** Default counts. Scales are opt-in Float64 projections,not bit-exact SDK Float32 intermediates. */
    readonly calibration?: ViatomCheckmeProLiveCalibration;
}
export interface ViatomCheckmeProLiveData {
    readonly profile: "checkme-pro-live-a55a43-v1";
    readonly headerByte3: number;
    readonly integrity: "not-established";
    readonly parameters: ViatomCheckmeStreamParameters;
    readonly ecg: {
        readonly values: Int16Array;
        readonly raw: Uint8Array;
        readonly millivolts: Float64Array | null;
        readonly calibration: ViatomCheckmeProLiveCalibration;
        readonly unit: "native-count";
        /** Manufacturer documents125Hz ECG;not a measured cadence or cross-frame continuity counter. */
        readonly sampleRateHz: 125;
        readonly clockBasis: "sample-index-within-frame";
    };
    readonly ppg: {
        readonly values: Uint16Array;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        /** Five pulse words per shared frame;independent PPG sampling rate is not established by the ECG-rate note. */
        readonly sampleRateHz: null;
        readonly clockBasis: "sample-index-within-frame";
    };
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeProLiveDecoderOptions extends ViatomCheckmeProLiveDecodeOptions, ViatomCheckmeStreamFramingOptions {
}
export interface ViatomCheckmeProLiveOptions extends ViatomCheckmeProLiveDecodeOptions, ViatomCheckmeStreamPortOptions {
    /** Reviewed SDK parses unsolicited live packets but its getRtData method is a stub. No guessed start/stop/control writes. */
    readonly startup: "passive";
}
export interface ViatomCheckmeProLiveReading {
    readonly kind: "checkme-pro-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly receivedTimeMs: number;
    readonly data: ViatomCheckmeProLiveData;
}
export interface ViatomCheckmeProLiveMetadata {
    readonly profile: "checkme-pro-live-a55a43-v1";
    readonly deviceId: string;
    readonly source: SourceIdentity;
    readonly headerByte3: "preserve" | number;
    readonly calibration: ViatomCheckmeProLiveCalibration;
    readonly identity: "selected-device-only";
    readonly frameIntegrity: "not-established";
    /** Documented ECG rate only. */ readonly documentedSampleRateHz: 125;
    readonly startup: "passive";
    readonly readyScope: "subscribed";
    readonly controls: "not-established";
    readonly failureCode: ViatomError["code"] | null;
}
export interface ViatomCheckmeProLiveConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Nonblocking bounded-ring pull;null means no complete native frame yet. Decode runs only on demand. */
    read(): Promise<ViatomCheckmeProLiveReading | null>;
    metadata(): ViatomCheckmeProLiveMetadata;
    stats(): {
        readonly receivedFrames: number;
        readonly deliveredFrames: number;
        readonly bufferedFrames: number;
        readonly pendingBytes: number;
        readonly requestWrites: number;
        readonly discardedFrames: number;
        readonly discardedPartialBytes: number;
    };
    /** Transport close only;never claims an unverified measurement-stop command. */
    close(): Promise<ViatomCheckmeStreamClose>;
}
