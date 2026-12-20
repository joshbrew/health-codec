import type { SourceIdentity } from "../../core/index.js";
import type { TextFileInput, TextFileOptions, TextFileErrorCode } from "../../files/text-lines.js";
export declare class NovelError extends Error {
    readonly code: TextFileErrorCode;
    readonly line: number;
    constructor(code: TextFileErrorCode, line?: number);
}
export type NovelProfile = "pedar-asc-99" | "loadsol-ios-ascii";
export type NovelInput = TextFileInput;
export interface NovelColumn {
    readonly index: number;
    readonly label: string;
    readonly unit: string;
    readonly kind: "time" | "pressure" | "force" | "accelerometer" | "other";
    /** Independent native timestamp column for this signal. No row alignment or clock conversion is inferred. */
    readonly clockColumn?: number;
    readonly side?: "left" | "right";
    readonly sensorId?: number;
    readonly axis?: string;
}
export interface NovelPedarHeader {
    readonly profile: "pedar-asc-99";
    readonly rawLines: readonly string[];
    readonly columns: readonly NovelColumn[];
    readonly pressureUnit: "kPa";
    readonly geometry: "not-present";
    /** Original file metadata strings; never parsed into subject identity,UTC,duration or authoritative sample timing. */
    readonly native: {
        readonly fileLine: string;
        readonly sensorLine: string;
        readonly timingLine: string;
        readonly masks: readonly string[];
    };
}
export interface NovelLoadsolHeader {
    readonly profile: "loadsol-ios-ascii";
    readonly rawLines: readonly string[];
    readonly columns: readonly NovelColumn[];
    readonly layoutProvenance: "host-declared";
    readonly native: {
        readonly fileLine: string;
        readonly commentLine: string;
        readonly sensorLine: string;
        readonly unitsLine: string;
    };
}
export type NovelHeader<P extends NovelProfile = NovelProfile> = P extends "pedar-asc-99" ? NovelPedarHeader : NovelLoadsolHeader;
export interface NovelNumericChannel {
    readonly column: NovelColumn;
    readonly values: Float64Array;
    readonly finite: Uint8Array;
}
export interface NovelBatch<P extends NovelProfile = NovelProfile> {
    readonly header: NovelHeader<P>;
    readonly rowStart: number;
    readonly rows: number;
    readonly columns: readonly NovelNumericChannel[];
    /** Original row contents,excluding line terminators/BOM only. No trim,fill,reordering or native-pressure censoring. */
    readonly rawRows: readonly string[];
    readonly done: boolean;
}
export interface NovelReading<P extends NovelProfile = NovelProfile> {
    readonly source: SourceIdentity;
    readonly batch: NovelBatch<P>;
}
export interface NovelSignal {
    readonly rowStart: number;
    readonly rows: number;
    readonly done: boolean;
    /** Each signal has its own referenced native timeline;separate time columns stay independent even on the same exported row. */
    readonly channels: readonly (NovelNumericChannel & {
        readonly times: Float64Array;
        readonly clock: {
            readonly kind: "device";
            readonly unit: "s";
            readonly clockId: string;
        };
    })[];
}
export type NovelMapping<P extends NovelProfile> = Partial<Record<"activity" | "profile" | (P extends "pedar-asc-99" ? "pressure" : "force" | "accelerometer"), true>>;
export interface NovelLimits extends TextFileOptions {
    readonly source: SourceIdentity;
    readonly maxHeaderBytes?: number;
    readonly batchRows?: number;
}
/** Exact installed loadsol export order,including every time column. Header3/4 whitespace is ambiguous,so no automatic splitting or sensor/unit inference occurs. */
export interface NovelLoadsolColumn {
    readonly label: string;
    readonly kind: "time" | "force" | "accelerometer" | "other";
    readonly unit: string;
    readonly clockColumn?: number;
    readonly side?: "left" | "right";
    readonly axis?: string;
}
export type NovelOptions<P extends NovelProfile> = NovelLimits & (P extends "pedar-asc-99" ? {
    readonly columns?: never;
} : {
    readonly columns: readonly NovelLoadsolColumn[];
});
export interface NovelConnection<P extends NovelProfile = NovelProfile> {
    readonly closed: boolean;
    metadata(): NovelHeader<P>;
    read(): Promise<NovelReading<P>>;
    /** Host retains any external custom BinaryFileSource handle. */
    close(): Promise<{
        readonly forced: false;
        readonly hostSourceClosed: false;
    }>;
}
