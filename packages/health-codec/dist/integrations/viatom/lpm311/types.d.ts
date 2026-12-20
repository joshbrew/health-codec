import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
export interface ViatomLpm311Frame {
    readonly family: "lpm311";
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly integrity: "size-only-no-header-or-checksum";
    readonly receivedTimeMs?: number;
}
export interface ViatomLpm311Date<T> {
    readonly year: T;
    readonly month: T;
    readonly day: T;
    readonly hour: T;
    readonly minute: T;
    readonly second: T;
}
export interface ViatomLpm311Analyte {
    /** Exact eight-character source token; not decimal text or IEEE float. */ readonly hex: string;
    /** Strict unsignedBE32 interpretation, null for malformed ASCII hex. */ readonly word: number | null;
    /** Exact signed Java32 view for valid hex, before unit scaling. */ readonly signedWord: number | null;
    /** Source treats only lowercase first'f' as missing, even when later characters are malformed. */ readonly sourceMissing: boolean;
    /** Source-scale signed value:unit0 /100,unit1 unchanged;null for invalid hex,missing or unknown unit. */ readonly value: number | null;
}
/** Structured source display semantics; not a locale-dependent recreation of Java Double.toString. */
export type ViatomLpm311Display = {
    readonly kind: "value";
    readonly value: number;
} | {
    readonly kind: "below" | "above";
    readonly threshold: number;
} | {
    readonly kind: "missing" | "unavailable";
};
export interface ViatomLpm311Data {
    readonly kind: "lipids";
    readonly raw: Uint8Array;
    readonly dateText: ViatomLpm311Date<string>;
    /** Unedited nullable source decimal fields and Gregorian validity;no timezone or UTC inferred. */ readonly calendar: ViatomLpm311Date<number | null> & {
        readonly valid: boolean;
        readonly clockBasis: "device-local-civil-unspecified-zone";
    };
    readonly reservedRaw: {
        readonly byte14: number;
        readonly byte39: number;
    };
    readonly unitText: string;
    readonly unitCode: number | null;
    readonly unit: "mmol/L" | "mg/dL" | null;
    readonly reported: {
        readonly cholesterol: ViatomLpm311Analyte;
        readonly hdl: ViatomLpm311Analyte;
        readonly triglycerides: ViatomLpm311Analyte;
    };
    readonly userRaw: Uint8Array;
    /** Strict UTF8 and Java <=U+0020 edge trim;null for malformed UTF8, raw preserved. */ readonly user: string | null;
    /** Vendor parser's separate fallback/permissive integer/derived/display view. Not additional measured analytes or clinical interpretation. */
    readonly sdk: {
        readonly calendar: ViatomLpm311Date<number>;
        readonly unitCode: number;
        readonly cholesterol: number | null;
        readonly hdl: number | null;
        readonly triglycerides: number | null;
        /** SDK zero-suppressed C-H-T/5 in mg/dL or C-H-T/2.2 in mmol/L;null only if unreviewed text cannot be emulated. */ readonly calculatedLdl: number | null;
        /** SDK C/H only for nonzero C/H within its stated display bounds,else0. */ readonly calculatedCholesterolHdlRatio: number | null;
        readonly display: {
            readonly cholesterol: ViatomLpm311Display;
            readonly hdl: ViatomLpm311Display;
            readonly triglycerides: ViatomLpm311Display;
            readonly calculatedLdl: ViatomLpm311Display;
            readonly calculatedCholesterolHdlRatio: ViatomLpm311Display;
        };
        readonly user: string;
    };
}
export interface ViatomLpm311Options {
    readonly profile: "lpm311-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default passive;explicit request-data sends one delayed source'connect' without ACK or completeness claim. */ readonly startup?: "passive" | "request-data";
    /** Source default1000ms;caller override0..30000. No recurring timer. */ readonly requestDelayMs?: number;
    /** Default128/hard4096 records. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB queued backing arrays + conservative dynamic UTF16 string budget. */ readonly maxBufferedBytes?: number;
}
export type ViatomLpm311DeviceOptions = Omit<ViatomLpm311Options, "signal">;
export interface ViatomLpm311Reading {
    readonly kind: "lpm311-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomLpm311Data;
    readonly frame: ViatomLpm311Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomLpm311RequestReceipt {
    readonly raw: Uint8Array;
    readonly command: "connect";
    readonly requestDelayMs: number;
    readonly acknowledgement: "not-provided";
    readonly acquisitionComplete: false;
}
export interface ViatomLpm311Metadata {
    readonly profile: "lpm311-sdk139";
    readonly model: "LPM311";
    readonly sdkModelId: 78;
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-identity";
    readonly integrity: "size-only-no-header-or-checksum";
    readonly startup: "passive" | "request-data";
    readonly requestDelayMs: number;
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly transferCompletion: "not-established";
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomLpm311Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** One delayed literal ASCII'connect',source getData command. Transport-write receipt only;does not consume/replay reports. */ requestData(): Promise<ViatomLpm311RequestReceipt>;
    /** Nonblocking one-cursor report FIFO;null when empty. */ read(): Promise<ViatomLpm311Reading | null>;
    /** Drain1..256/default64 retained reports;one readiness await,no wait for full batch. */ readBatch(limit?: number): Promise<readonly ViatomLpm311Reading[]>;
    metadata(): ViatomLpm311Metadata;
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
