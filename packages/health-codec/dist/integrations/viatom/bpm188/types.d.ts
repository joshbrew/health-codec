import type { SourceIdentity } from "../../../core/index.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
export type ViatomBpm188Command = 3 | 4 | 23 | 24 | 25 | 26 | 27;
export interface ViatomBpm188Frame {
    readonly family: "bpm188";
    readonly command: ViatomBpm188Command;
    /** Original byte4. For pressure it is the high pressure byte,not a command/counter. */ readonly messageCodeRaw: number;
    readonly contentBytes: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
export interface ViatomBpm188Info {
    readonly profile: "bpm188-sdk139-info";
    readonly raw: Uint8Array;
    readonly mainVersionRaw: number;
    readonly secondVersionRaw: number;
    readonly sdkMainVersion: number;
    readonly sdkSecondVersion: number;
    readonly version: string;
    readonly sdkVersion: string;
    /** Unnormalized INFO bytes2..4;the inspected public SDK only exposes firmware,not serial identity. */
    readonly dateFields: {
        readonly yearByteRaw: number;
        readonly year: number;
        readonly sdkSignedYear: number;
        readonly month: number;
        readonly day: number;
        readonly valid: boolean;
    };
}
export interface ViatomBpm188Record {
    readonly raw: Uint8Array;
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly irregularHrFlagRaw: number;
    readonly irregularHr: boolean;
    readonly pulseRate: number;
    readonly deviceUserIdRaw: number;
    readonly storeId: number;
    readonly calendar: {
        readonly yearByteRaw: number;
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly hour: number;
        readonly minute: number;
        readonly valid: boolean;
        readonly precision: "minute";
    };
    readonly clockBasis: "device-civil";
    readonly pressureUnit: "native";
    readonly validity: "not-specified";
}
export type ViatomBpm188StateName = "time-setting" | "history" | "measuring" | "pressurizing" | "deflating-pulse-indication" | "measurement-end" | "standby";
export type ViatomBpm188ErrorName = "sensor-vibration" | "insufficient-heart-signal" | "abnormal-result" | "cuff-loose-or-air-leak" | "tube-blocked" | "pressure-fluctuation" | "pressure-over-limit" | "calibration-invalid";
export type ViatomBpm188Data = {
    readonly kind: "pressure";
    readonly pressureRaw: number;
    readonly unit: "native";
    readonly raw: Uint8Array;
} | {
    readonly kind: "state";
    readonly codeRaw: number;
    readonly state: ViatomBpm188StateName | null;
    readonly raw: Uint8Array;
} | {
    readonly kind: "measurement-error";
    readonly codeRaw: number;
    readonly error: ViatomBpm188ErrorName | null;
    readonly raw: Uint8Array;
} | {
    readonly kind: "result";
    readonly record: ViatomBpm188Record;
} | {
    readonly kind: "history-record";
    readonly record: ViatomBpm188Record;
    readonly bankTerminal: boolean;
};
export interface ViatomBpm188Reading<D extends ViatomBpm188Data = ViatomBpm188Data> {
    readonly kind: "bpm188-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: D;
    readonly frame: ViatomBpm188Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export type ViatomBpm188HistoryReading = ViatomBpm188Reading<Extract<ViatomBpm188Data, {
    kind: "history-record";
}>>;
export interface ViatomBpm188HistoryOptions {
    /** Default4096,hard65536,including complete record-shaped terminal packets. */ readonly maxRecords?: number;
    /** Cumulative wire-byte cap,default4MiB,hard64MiB. */ readonly maxBytes?: number;
    /** Whole two-bank transfer,default30s,hard1h;no idle-time completion heuristic. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomBpm188History {
    readonly source: SourceIdentity;
    readonly requestRaw: Uint8Array;
    readonly records: readonly ViatomBpm188HistoryReading[];
    readonly bankEnds: readonly [
        ViatomBpm188HistoryReading,
        ViatomBpm188HistoryReading
    ];
    readonly receivedBytes: number;
    readonly complete: true;
    readonly completion: "both-native-bank-terminals";
    readonly integrity: "frame-xor-only";
}
export interface ViatomBpm188Options {
    readonly profile: "bpm188-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Exact two native unsigned firmware bytes. INFO has no serial or other unique hardware identity. */
    readonly expectedVersion: readonly [number, number];
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default32,hard256 queued live frames;overflow fails instead of dropping a measurement. */ readonly maxBufferedFrames?: number;
}
export interface ViatomBpm188Metadata {
    readonly profile: "bpm188-sdk139";
    readonly deviceId: string;
    readonly info: ViatomBpm188Info;
    readonly infoResponse: ViatomBpm188Frame;
    readonly identity: "selected-link-and-firmware-only";
    readonly mode: "readonly-push-and-history";
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomBpm188Close {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly discardedFrames: number;
    readonly partialBytes: number;
}
export interface ViatomBpm188Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomBpm188Metadata;
    getInfo(): Promise<ViatomBpm188Info>;
    getState(): Promise<{
        readonly data: Extract<ViatomBpm188Data, {
            kind: "state";
        }>;
        readonly frame: ViatomBpm188Frame;
    }>;
    /** Explicit request23,all native users,requires record-shaped B3 terminal packets from slots0 AND1. No partial-success result. */
    readHistory(options?: ViatomBpm188HistoryOptions): Promise<ViatomBpm188History>;
    /** Nonblocking live FIFO;history is routed only to an active owned history transaction. */ read(): Promise<ViatomBpm188Reading | null>;
    stats(): {
        readonly frames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly queuedFrames: number;
        readonly pendingBytes: number;
        readonly historyActive: boolean;
    };
    close(): Promise<ViatomBpm188Close>;
}
