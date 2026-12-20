import type { ViatomCheckmeStreamParameters, ViatomCheckmeStreamPortOptions, ViatomCheckmeStreamClose } from "../checkme/stream-types.js";
import type { SourceIdentity } from "../../../core/index.js";
import type { ViatomError } from "../types.js";
export type ViatomCheckmeMonitorCalibration = "native-counts" | "documented-0.0097683451362458" | "sdk-4033/393204*1.05";
export interface ViatomCheckmeMonitorDecodeOptions {
    readonly profile: "checkme-monitor-a55a43-v1";
    /** Explicit preservation of the uninterpreted fourth header byte,or an exact captured byte pin. Not treated as sequence/identity. */
    readonly headerByte3: "preserve" | number;
    /** Default native counts. SDK/README scales differ;no implicit choice. */ readonly calibration?: ViatomCheckmeMonitorCalibration;
}
export interface ViatomCheckmeMonitorData {
    readonly profile: "checkme-monitor-a55a43-v1";
    readonly headerByte3: number;
    /** No checksum field/validation is established for this fixed43-byte stream. */ readonly integrity: "not-established";
    readonly parameters: ViatomCheckmeStreamParameters;
    readonly ecg: {
        readonly values: Int16Array;
        readonly millivolts: Float64Array | null;
        readonly calibration: ViatomCheckmeMonitorCalibration;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly sampleRateHz: 25;
        readonly clockBasis: "sample-index-within-frame";
    };
    readonly ppg: {
        readonly values: Uint16Array;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly sampleRateHz: 25;
        readonly clockBasis: "sample-index-within-frame";
    };
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeMonitorDecoderOptions extends Omit<ViatomCheckmeMonitorDecodeOptions, "calibration"> {
    /** Default16384,hard65536 notification/input bytes. */ readonly maxChunkBytes?: number;
    /** Default64,hard1024 complete frames returned per push. */ readonly maxFramesPerPush?: number;
}
export interface ViatomCheckmeMonitorOptions extends ViatomCheckmeMonitorDecodeOptions, ViatomCheckmeStreamPortOptions {
    /** Explicit Monitor-only optional01 write;transport receipt only. */
    readonly startup: "passive" | "request-byte01";
}
export interface ViatomCheckmeMonitorReading {
    readonly kind: "checkme-monitor-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly receivedTimeMs: number;
    readonly data: ViatomCheckmeMonitorData;
}
export interface ViatomCheckmeMonitorMetadata {
    readonly profile: "checkme-monitor-a55a43-v1";
    readonly deviceId: string;
    readonly source: SourceIdentity;
    readonly headerByte3: "preserve" | number;
    readonly calibration: ViatomCheckmeMonitorCalibration;
    readonly identity: "selected-device-only";
    readonly frameIntegrity: "not-established";
    readonly documentedSampleRateHz: 25;
    readonly startup: "passive" | "request-byte01";
    readonly readyScope: "subscribed" | "request-byte01-written";
    readonly failureCode: ViatomError["code"] | null;
}
export interface ViatomCheckmeMonitorConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Nonblocking pull from the bounded native ring;null means no complete frame yet. */ read(): Promise<ViatomCheckmeMonitorReading | null>;
    /** Explicit one-byte01 write;no INFO/serial/measurement-start acknowledgement is invented. */ requestStream(): Promise<{
        readonly raw: Uint8Array;
        readonly acknowledgement: "transport-write-only";
    }>;
    metadata(): ViatomCheckmeMonitorMetadata;
    stats(): {
        readonly receivedFrames: number;
        readonly deliveredFrames: number;
        readonly bufferedFrames: number;
        readonly pendingBytes: number;
        readonly requestWrites: number;
        readonly discardedFrames: number;
        readonly discardedPartialBytes: number;
    };
    close(): Promise<ViatomCheckmeStreamClose>;
}
