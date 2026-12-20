import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** SDK21 fixed5-byte55AA report. No source checksum/counter/native clock/identity fields. */
export interface ViatomVcominFrame {
    readonly family: "vcomin";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly integrity: "header-only-no-checksum";
    readonly receivedTimeMs?: number;
}
export interface ViatomVcominData {
    readonly kind: "heart-rate";
    readonly raw: Uint8Array;
    /** Source byte2,logged but not used to select a parser. All command codes preserved. */ readonly command: number;
    /** Source byte3,read/logged by SDK but omitted from its public Int HR event. Roles/units are unestablished. */ readonly hr1Raw: number;
    /** Source byte4;the SDK publishes this unsigned byte as its sole realtime HR Int. No16-bit combination/sentinel/range filter is inferred. */ readonly hr2Raw: number;
}
export interface ViatomVcominOptions {
    readonly profile: "vcomin-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default32/hard4096 frames. */ readonly maxBufferedFrames?: number;
    /** Default64KiB/hard64MiB of retained raw array backing bytes;each report charges13 bytes. */ readonly maxBufferedBytes?: number;
}
export type ViatomVcominDeviceOptions = Omit<ViatomVcominOptions, "signal">;
export interface ViatomVcominReading {
    readonly kind: "vcomin-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomVcominData;
    readonly frame: ViatomVcominFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomVcominMetadata {
    readonly profile: "vcomin-sdk139";
    readonly model: "VCOMIN";
    readonly sdkModelId: 21;
    readonly deviceId: string;
    readonly mode: "passive-zero-write";
    readonly identity: "selected-link-no-native-identity";
    readonly integrity: "header-only-no-checksum";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly continuity: "not-established";
    /** Reproduce the SDK's published HR field while keeping hr1Raw in native/raw data. */ readonly commonHeartRateSource: "hr2Raw";
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomVcominConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomVcominMetadata;
    /** Nonblocking shared passive FIFO. No SDK query/start/poll command exists. */ read(): Promise<ViatomVcominReading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
        readonly pendingBytes: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
