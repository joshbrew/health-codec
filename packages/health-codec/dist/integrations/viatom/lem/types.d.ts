import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** Source 55AA/reserved3/command/u8-payload-length/payload/opaque2-byte trailer. */
export interface ViatomLemFrame {
    readonly family: "lem1";
    readonly command: number;
    readonly payloadLengthRaw: number;
    readonly headerReservedRaw: Uint8Array;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly trailerRaw: Uint8Array;
    readonly integrity: "header-length-only-no-trailer-validation";
    readonly receivedTimeMs?: number;
}
export type ViatomLemMassageMode = "vitality" | "dynamic" | "hammering" | "soothing" | "automatic";
export interface ViatomLemInfo {
    readonly kind: "info";
    readonly raw: Uint8Array;
    /** Source ignores payload0; retained without inventing a device ID or switch state. */
    readonly reservedRaw: number;
    /** Full unsigned byte1; advertised1..100 percent, not clamped. */
    readonly batteryRaw: number;
    readonly batteryOutsideDocumentedRange: boolean;
    readonly heatModeRaw: number;
    /** SDK boolean: exactly1 is true; other values false, with original byte retained. */
    readonly heatMode: boolean;
    readonly heatModeOutsideDocumentedRange: boolean;
    readonly massageModeRaw: number;
    readonly massageMode: ViatomLemMassageMode | null;
    readonly massageLevelRaw: number;
    readonly massageLevelOutsideDocumentedRange: boolean;
    readonly massageTimeRaw: number;
    /** Configured duration code0/1/2 ->15/10/5 minutes; not elapsed or remaining time. */
    readonly configuredMinutes: 15 | 10 | 5 | null;
    readonly extensions: Uint8Array;
}
export interface ViatomLemBattery {
    readonly kind: "battery";
    readonly raw: Uint8Array;
    readonly batteryRaw: number;
    readonly outsideDocumentedRange: boolean;
    readonly extensions: Uint8Array;
}
/** Observed setting response only; no setter or claim that this receiver initiated/acknowledged actuation. */
export type ViatomLemSetting = {
    readonly kind: "setting";
    readonly raw: Uint8Array;
    readonly valueRaw: number;
    readonly extensions: Uint8Array;
} & ({
    readonly field: "heatMode";
    readonly value: boolean;
    readonly outsideDocumentedRange: boolean;
} | {
    readonly field: "massageMode";
    readonly value: ViatomLemMassageMode | null;
} | {
    readonly field: "massageLevel";
    readonly value: number;
    readonly outsideDocumentedRange: boolean;
} | {
    readonly field: "massageTime";
    readonly value: 15 | 10 | 5 | null;
});
export type ViatomLemData = ViatomLemInfo | ViatomLemBattery | ViatomLemSetting | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly reason: "short-info" | "short-scalar" | "device-switch-unparsed" | "unknown-command";
};
export interface ViatomLemOptions {
    readonly profile: "lem1-sdk139-readonly";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default/hard264 full frame bytes, minimum9. */ readonly maxFrameBytes?: number;
    /** Default128/hard4096 queued unsolicited records. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB retained queued-array budget; scratch/active query separately bounded. */ readonly maxBufferedBytes?: number;
}
export type ViatomLemDeviceOptions = Omit<ViatomLemOptions, "signal">;
export interface ViatomLemReading<D extends ViatomLemData = ViatomLemData> {
    readonly kind: "lem1-data";
    readonly source: SourceIdentity;
    /** Host delivery index across queried and unsolicited records; not a source counter. */ readonly index: number;
    readonly data: D;
    readonly frame: ViatomLemFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomLemMetadata {
    readonly profile: "lem1-sdk139-readonly";
    readonly model: "LEM1";
    readonly sdkModelId: 27;
    readonly deviceId: string;
    readonly mode: "readonly-passive-setup";
    readonly identity: "selected-link-no-native-identity";
    readonly integrity: "header-length-only-no-trailer-validation";
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly nativeSensorWaveforms: false;
    readonly maxFrameBytes: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomLemConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Explicit readonly source80 ->81 status query; returns full source record. No therapy change. */
    getInfo(): Promise<ViatomLemReading<ViatomLemInfo>>;
    /** Explicit source02/00 ->02 battery query. No continuous poll or setting write. */
    getBattery(): Promise<ViatomLemReading<ViatomLemBattery>>;
    /** Nonblocking unsolicited FIFO; queried responses go to their query caller, not this queue. */
    read(): Promise<ViatomLemReading | null>;
    /** Same unsolicited cursor,1..256/default64 currently retained records; never waits for a full batch. */
    readBatch(limit?: number): Promise<readonly ViatomLemReading[]>;
    metadata(): ViatomLemMetadata;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly pendingBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
