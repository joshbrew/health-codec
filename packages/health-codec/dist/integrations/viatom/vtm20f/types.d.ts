import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** FE,total-u8-length,command,payload,unparsed trailer. Source SDK checks header/length only. */
export interface ViatomVtm20fFrame {
    readonly family: "vtm20f";
    readonly command: number;
    readonly declaredLengthRaw: number;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly trailerRaw: Uint8Array;
    readonly integrity: "header-length-only-no-checksum";
    readonly receivedTimeMs?: number;
}
export interface ViatomVtm20fParameters {
    readonly kind: "parameters";
    readonly raw: Uint8Array;
    /** Complete unsignedBE16 source word,no9-bit masking;documented0..511bpm. */ readonly pulseRateRaw: number;
    /** Source payload2,documented0..100%,zero invalid. */ readonly spo2Raw: number;
    /** UnsignedBE16 payload3..4,source scaling/1000. */ readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    /** Exact SDK float32 division projection beside the full raw word/double view. */ readonly sdkPerfusionIndexPercent: number;
    readonly sequenceRaw: number;
    readonly invalid: {
        readonly pulse: boolean;
        readonly oxygen: boolean;
        readonly perfusionIndex: boolean;
    };
    readonly outsideDocumentedRange: {
        readonly pulse: boolean;
        readonly oxygen: boolean;
        readonly perfusionIndex: boolean;
    };
    readonly documentedNominalRateHz: 1;
    readonly extensions: Uint8Array;
}
export interface ViatomVtm20fWave {
    readonly kind: "wave";
    readonly raw: Uint8Array;
    /** Full source byte0 is published by SDK. No low7 masking or unpublished100-wave inversion. */ readonly waveRaw: number;
    readonly flagsRaw: number;
    readonly unknownFlagsRaw: number;
    readonly pulseSound: boolean;
    readonly sensorOff: boolean;
    readonly disturb: boolean;
    readonly lowPi: boolean;
    readonly barChartRaw: number;
    readonly sequenceRaw: number;
    readonly extensions: Uint8Array;
    readonly unit: "native-count";
    readonly documentedNominalRateHz: 50;
}
export type ViatomVtm20fData = ViatomVtm20fParameters | ViatomVtm20fWave | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly reason: "short-parameters" | "short-wave" | "unknown-command";
};
export interface ViatomVtm20fOptions {
    readonly profile: "vtm20f-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Full frame bytes,default/hard255,minimum4. */ readonly maxFrameBytes?: number;
    /** Default128/hard4096 retained records. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB array backing-byte budget. */ readonly maxBufferedBytes?: number;
}
export type ViatomVtm20fDeviceOptions = Omit<ViatomVtm20fOptions, "signal">;
export interface ViatomVtm20fReading {
    readonly kind: "vtm20f-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomVtm20fData;
    readonly frame: ViatomVtm20fFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Host retained PPG point index,not native time/sequence/loss inference. */ readonly waveStartIndex?: number;
}
export interface ViatomVtm20fMetadata {
    readonly profile: "vtm20f-sdk139";
    readonly model: "VTM 20F";
    readonly sdkModelId: 15;
    readonly deviceId: string;
    readonly mode: "passive-zero-write";
    readonly identity: "selected-link-no-native-identity";
    readonly integrity: "header-length-only-no-checksum";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly continuity: "not-established";
    readonly parameterDocumentedRateHz: 1;
    readonly ppgDocumentedRateHz: 50;
    readonly maxFrameBytes: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomVtm20fConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomVtm20fMetadata;
    /** Nonblocking shared passive FIFO. No source query/poll is sent. */ read(): Promise<ViatomVtm20fReading | null>;
    /** Drain at most1..256 currently buffered records(default64),one readiness await/no per-record read promise. Same cursor as common getters;does not wait for a full batch. */ readBatch(limit?: number): Promise<readonly ViatomVtm20fReading[]>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
        readonly pendingBytes: number;
        readonly retainedWavePoints: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
