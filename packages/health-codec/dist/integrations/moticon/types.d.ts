import type { SourceIdentity } from "../../core/index.js";
import type { BinaryFileSource } from "../../files/binary.js";
import type { DatagramFeedOptions, DatagramFeed, DatagramErrorCode } from "../../local/datagrams.js";
export declare class MoticonError extends Error {
    readonly code: DatagramErrorCode;
    readonly line: number;
    constructor(code: DatagramErrorCode, line?: number);
}
export declare const moticonMetrics: readonly ["pressure", "force", "accelerometer", "gyroscope", "activity", "events", "profile"];
export type MoticonMetric = (typeof moticonMetrics)[number];
export type MoticonMapping = Partial<Record<MoticonMetric, true>>;
/** Sensor meaning is exact-label checked for files, explicitly host-declared for UDP. COP and unknown channels stay in activity. */
export type MoticonChannelKind = "pressure" | "force" | "accelerometer" | "gyroscope" | "centerOfPressure" | "other" | "time" | "eventLabel" | "eventValue";
export interface MoticonColumn {
    readonly index: number;
    readonly label: string;
    readonly unit: string;
    readonly kind: MoticonChannelKind;
    readonly side?: "left" | "right";
}
export interface MoticonHeader {
    readonly profile: "opengo-text-export" | "opengo-desktop-udp-text";
    readonly columns: readonly MoticonColumn[];
    /** Original header lines in order, including duplicates/unknown comments. May contain participant information; never logged automatically. */
    readonly rawLines: readonly string[];
    readonly metadata: readonly {
        readonly key: string;
        readonly value: string;
    }[];
    /** Native time is recording-relative seconds for text. UDP unit must be declared from the installed sender's preview/documentation. No UTC conversion. */
    readonly clock: {
        readonly kind: "device";
        readonly unit: string;
        readonly clockId: string;
    };
    readonly eventPairs: readonly {
        readonly labelColumn: number;
        readonly valueColumn: number;
        readonly group: string;
    }[];
}
export interface MoticonEvent {
    readonly rowIndex: number;
    readonly time: number;
    readonly group: string;
    readonly label: string;
    readonly value: number;
}
export interface MoticonNumericChannel {
    readonly column: MoticonColumn;
    readonly values: Float64Array;
    /** Empty cells and textual NaN both project to NaN; present distinguishes empty from supplied cells. */
    readonly present: Uint8Array;
    readonly finite: Uint8Array;
}
export interface MoticonBatch {
    readonly header: MoticonHeader;
    readonly rowStart: number;
    readonly rows: number;
    readonly times: Float64Array;
    readonly channels: readonly MoticonNumericChannel[];
    readonly events: readonly MoticonEvent[];
    /** Exact row content excluding line terminators; no trimming/filling/reordering of sensor samples. */
    readonly rawRows: readonly string[];
    readonly done: boolean;
    /** UDP packet bytes, including original whitespace, are copied. Files use rawRows + rawLines. */
    readonly rawDatagram?: Uint8Array;
}
export interface MoticonReading {
    readonly source: SourceIdentity;
    readonly batch: MoticonBatch;
    readonly receivedTimeMs?: number;
    readonly receivedDatagramIndex?: number;
    readonly peer?: {
        readonly address: string;
        readonly port: number;
    };
}
export interface MoticonSignal {
    readonly times: Float64Array;
    readonly clock: MoticonHeader["clock"];
    readonly channels: readonly MoticonNumericChannel[];
    readonly rowStart: number;
    readonly rows: number;
    readonly done: boolean;
}
export type MoticonTextInput = Uint8Array | Blob | BinaryFileSource;
export interface MoticonTextOptions {
    readonly source: SourceIdentity;
    readonly signal?: AbortSignal;
    /** Defaults: 256MiB file,64KiB line/header,512 columns,128 rows/batch,64KiB read chunk. */
    readonly maxBytes?: number;
    readonly maxLineBytes?: number;
    readonly maxHeaderBytes?: number;
    readonly maxColumns?: number;
    readonly batchRows?: number;
    readonly chunkBytes?: number;
    /** Per host range-read deadline, default15s,max300s. Host read receives an abort signal; it must honor cancellation. */
    readonly timeoutMs?: number;
}
export interface MoticonTextConnection {
    readonly closed: boolean;
    metadata(): MoticonHeader;
    read(): Promise<MoticonReading>;
    /** Stops this reader; the host retains ownership of a custom BinaryFileSource and any external file handle. */
    close(): Promise<{
        readonly forced: false;
        readonly hostSourceClosed: false;
    }>;
}
export interface MoticonUdpLayout {
    readonly profile: "opengo-desktop-udp-text";
    /** Exact full sender preview order, including timestamp at index0. No labels/units are transmitted on the wire. */
    readonly columns: readonly {
        readonly label: string;
        readonly unit: string;
        readonly kind: Exclude<MoticonChannelKind, "eventLabel" | "eventValue">;
        readonly side?: "left" | "right";
    }[];
    readonly clock: {
        readonly unit: string;
        readonly clockId: string;
    };
}
export interface MoticonUdpOptions extends DatagramFeedOptions {
    readonly layout: MoticonUdpLayout;
}
export interface MoticonUdpConnection extends DatagramFeed<MoticonReading> {
    metadata(): MoticonHeader;
}
