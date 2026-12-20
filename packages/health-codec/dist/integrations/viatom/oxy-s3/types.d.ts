import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomFrame, ViatomOxy2Info } from "../types.js";
import type { ViatomRawPpgSamples } from "../oxy-models/raw-ppg.js";
export type ViatomS3Frame = ViatomFrame & {
    readonly family: "oxy-s3";
    readonly command: number;
};
/** Exact complete feed mask;no omitted fields silently disable another feed. */
export interface ViatomS3Streams {
    readonly parameters: boolean;
    readonly wave: boolean;
    readonly ppg: boolean;
    readonly accelerometer: boolean;
}
export interface ViatomS3Info extends Omit<ViatomOxy2Info, "family" | "projectId"> {
    readonly family: "oxy-s3";
    readonly headerProfile: "oxy-s3-info38-sdk139";
    readonly serialLengthRaw: number;
    readonly reserved18To19: Uint8Array;
    readonly reserved33To36: Uint8Array;
    readonly extensions: Uint8Array;
}
/** Native sleep-summary fields present only when the parameter body has at least80 bytes.
 * Original unsigned words are retained;timestamp epoch/timezone and duration units are unestablished.
 */
export interface ViatomS3Sleep {
    readonly startTimestampRaw: number;
    readonly endTimestampRaw: number;
    readonly awakeDurationRaw: number;
    readonly deepDurationRaw: number;
    readonly lightDurationRaw: number;
    readonly totalDurationRaw: number;
    readonly wakeCountRaw: number;
    readonly quietRaw: number;
    readonly sleepStateRaw: number;
    readonly clockBasis: "native-words";
    readonly interpretation: "vendor-summary";
}
export interface ViatomS3Parameters {
    readonly kind: "parameters";
    readonly durationRaw: number;
    readonly durationSdkSigned: number;
    readonly runStatus: number;
    readonly sensorState: number;
    readonly spo2: number;
    readonly pulseRate: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly flagsRaw: number;
    readonly flagBit0: 0 | 1;
    readonly motion: number;
    readonly batteryState: number;
    readonly batteryPercent: number;
    readonly intervalFlagsRaw: number;
    readonly invalidIvState: number;
    readonly spo2IvState: number;
    readonly hrIvState: number;
    readonly vectorIvState: number;
    /** Absent short bodies do not fabricate zero sleep values. */ readonly sleep: ViatomS3Sleep | null;
    readonly raw: Uint8Array;
}
export interface ViatomS3Wave {
    readonly kind: "wave";
    readonly sourceOffset: number;
    readonly offsetSdkSigned: number;
    readonly count: number;
    /** Unchanged original bytes,including156 and246;view into this payload's owned raw buffer. */ readonly values: Uint8Array;
    /** 1 for source156 recognized by this SDK display path;other native codes remain uninterpreted. */
    readonly marker: Uint8Array;
    /** SDK156-only neighbor projection,explicitly separate from raw values;127 minus that projection can be negative. */
    readonly sdkDisplayValues: Uint8Array;
    readonly sdkInvertedValues: Int16Array;
    readonly unit: "native-count";
    readonly sampleRateHz: null;
    readonly continuity: "not-established";
    readonly raw: Uint8Array;
}
export interface ViatomS3Ppg extends Omit<ViatomRawPpgSamples, "kind" | "profile" | "command" | "nominalSampleRateHz"> {
    readonly kind: "ppg";
    readonly nominalSampleRateHz: null;
}
export interface ViatomS3Accelerometer {
    readonly kind: "accelerometer";
    readonly count: number;
    readonly x: Int16Array;
    readonly y: Int16Array;
    readonly z: Int16Array;
    readonly unit: "native-count";
    readonly sampleRateHz: null;
    readonly calibration: "not-established";
    readonly raw: Uint8Array;
}
export type ViatomS3Data = ViatomS3Parameters | ViatomS3Wave | ViatomS3Ppg | ViatomS3Accelerometer;
export interface ViatomS3Reading {
    readonly kind: "oxy-s3";
    readonly source: SourceIdentity;
    readonly data: ViatomS3Data;
    readonly frame: ViatomS3Frame;
    readonly receivedTimeMs: number;
    readonly index: number;
    /** Counts received/retained rows for this feed only;not a native acquisition/loss clock. */ readonly startIndex: number;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomS3Options {
    readonly profile: "oxy-s3-sdk139-plaintext";
    readonly model: "BBSM S3";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Independently known complete selected INFO38 body. Stable hardware/version/branch/device/protocol/serial fields are pinned;
     * changing calendar,max-packet and reserved fields are excluded. Original expected bytes are snapshotted before I/O.
     */ readonly expectedInfoPayload: Uint8Array;
    /** Explicit native response-counter contract,not inferred from a product name. */ readonly responseCounter: "echo-request" | "preserve";
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Explicit full mask written after identity passes. Omit for INFO-only/passive setup. */ readonly streams?: ViatomS3Streams;
    /** Default128,max4096;overflow closes without silently evicting packets. */ readonly maxBufferedFrames?: number;
    /** Retained frame,payload and decoded allocation budget;default1MiB,max64MiB. */ readonly maxBufferedBytes?: number;
    /** Default8192,max65535. */ readonly maxPayloadBytes?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomS3Metadata {
    readonly family: "oxy-s3";
    readonly profile: "oxy-s3-sdk139-plaintext";
    readonly model: "BBSM S3";
    readonly sdkModelId: 199;
    readonly source: SourceIdentity;
    readonly info: ViatomS3Info;
    readonly infoResponse: ViatomS3Frame;
    readonly identity: "stable-info-fields";
    readonly lastAcknowledgedMask: number | null;
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly nativeContinuity: "not-established";
}
export interface ViatomS3Close {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly discardedFrames: number;
    readonly partialBytes: number;
}
export interface ViatomS3Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomS3Metadata;
    /** Refresh E1 identity,including stable serial/firmware pins;raw fields and original frame retained. */
    getInfo(): Promise<{
        readonly data: ViatomS3Info;
        readonly frame: ViatomS3Frame;
    }>;
    /** Writes command10/all four mask bits and awaits status1 ACK. Does not attest future samples or physical acquisition stop. */
    setStreaming(streams: ViatomS3Streams): Promise<{
        readonly mask: number;
        readonly streams: ViatomS3Streams;
        readonly frame: ViatomS3Frame;
    }>;
    /** Nonblocking one-FIFO pull;null when empty. No polling/heartbeat/replay. */ read(): Promise<ViatomS3Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly retainedBytes: number;
        readonly receivedPushFrames: number;
        readonly deliveredPushFrames: number;
        readonly pendingBytes: number;
        /** Present only for an explicitly composed asynchronous cipher stage;includes in-flight work. */
        readonly pendingTransformFrames?: number;
        readonly pendingTransformBytes?: number;
    };
    close(): Promise<ViatomS3Close>;
}
