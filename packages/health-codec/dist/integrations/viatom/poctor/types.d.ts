import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
export interface ViatomPoctorFrame {
    readonly family: "poctor-m3102";
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly integrity: "crlf-only-no-checksum";
    readonly receivedTimeMs?: number;
}
export type ViatomPoctorField = "type" | "year" | "month" | "day" | "hour" | "minute" | "result";
/** Independent SDK view,never used to manufacture canonical readings. Source regex is ASCII[0-9]+ and parseInt is signed32-bit. */
export type ViatomPoctorSdkView = {
    readonly state: "produced";
    readonly type: number;
    readonly normal: boolean;
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly result: number;
    readonly fallbackFields: readonly ViatomPoctorField[];
} | {
    readonly state: "would-throw";
    readonly reason: "int32-overflow";
    readonly fields: readonly ViatomPoctorField[];
};
export interface ViatomPoctorCivil {
    /** Full source field1,without a century offset. Invalid numeric syntax/overflow stays null. */
    readonly year: number | null;
    readonly month: number | null;
    readonly day: number | null;
    readonly hour: number | null;
    readonly minute: number | null;
    /** Gregorian field-range check only;does not establish timezone,century intent or device accuracy. */
    readonly valid: boolean;
    readonly basis: "device-civil-minute";
}
interface MeasurementBase {
    readonly kind: "measurement";
    readonly raw: Uint8Array;
    /** Exact strict UTF8 record,including CRLF;field strings exclude framing only,no whitespace trimming. */ readonly text: string;
    readonly fields: readonly string[];
    /** Source nine-field layout is not a clinical-normality assertion. Every other >=2-field row is the SDK's limit layout. */ readonly layout: "nine-field" | "limit-record";
    /** Source field0:0 glucose,1 uric acid,3 ketone;other parsed codes remain available without a guessed analyte. */
    readonly typeRaw: number | null;
    /** Source field6 for nine-field rows,field1 for limit rows. ASCII unsigned decimal through2147483647;invalid syntax/overflow is null. */
    readonly resultRaw: number | null;
    /** Value is null for limits,invalid numbers or unknown analytes;no native zero/Hi defaults are substituted. */ readonly value: number | null;
    /** Only limit-layout codes0/1 mean Lo/Hi. No fabricated numeric low/high threshold. */
    readonly limit: "low" | "high" | null;
    /** Source fields1..5 only in nine-field records;no seconds/UTC supplied. */
    readonly clock: ViatomPoctorCivil | null;
    readonly invalidFields: readonly ViatomPoctorField[];
    readonly sdk: ViatomPoctorSdkView;
}
export type ViatomPoctorMeasurement = MeasurementBase & ({
    readonly analyte: "glucose";
    readonly unit: "mmol/L";
    readonly divisor: 10;
} | {
    readonly analyte: "ketone";
    readonly unit: "mmol/L";
    readonly divisor: 10;
} | {
    readonly analyte: "uric-acid";
    readonly unit: "µmol/L";
    readonly divisor: 1;
} | {
    readonly analyte: null;
    readonly unit: null;
    readonly divisor: null;
});
export type ViatomPoctorGlucose = Extract<ViatomPoctorMeasurement, {
    analyte: "glucose";
}>;
export type ViatomPoctorData = ViatomPoctorMeasurement | {
    readonly kind: "opaque-record";
    readonly raw: Uint8Array;
    readonly text: string | null;
    readonly reason: "invalid-utf8" | "too-few-fields" | "too-many-fields";
};
export interface ViatomPoctorOptions {
    readonly profile: "poctor-m3102-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Includes CRLF,default2048/hard65536. Fixed scratch,no unbounded append strings. */ readonly maxRecordBytes?: number;
    /** Default32/hard4096 retained records. */ readonly maxBufferedFrames?: number;
    /** Default256KiB/hard64MiB;array backing bytes plus conservative UTF16 code-unit charges. Field/slot counts separately bounded. */ readonly maxBufferedBytes?: number;
}
export type ViatomPoctorDeviceOptions = Omit<ViatomPoctorOptions, "signal">;
export interface ViatomPoctorMetadata {
    readonly profile: "poctor-m3102-sdk139";
    readonly model: "PoctorM3102";
    readonly sdkModelId: 79;
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-identity";
    readonly mode: "passive-zero-write";
    readonly integrity: "crlf-only-no-checksum";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly continuity: "not-established";
    readonly maxRecordBytes: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomPoctorReading {
    readonly kind: "poctor-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomPoctorData;
    readonly frame: ViatomPoctorFrame;
    /** Receipt time is independent of any device minute-civil fields. */ readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomPoctorConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomPoctorMetadata;
    /** Nonblocking shared passive FIFO for all analytes/opaque rows. No setup,history,measurement or clock command exists in this selected source. */ read(): Promise<ViatomPoctorReading | null>;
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
export {};
