import type { SourceIdentity } from "../../core/index.js";
import type { BinaryFileSource, ImportErrorCode } from "../../files/binary.js";
export type KistlerErrorCode = Exclude<ImportErrorCode, "worker"> | "busy" | "closed" | "transport";
/** Sanitized code/byte offset only; no recording text, paths or sensor values. */
export declare class KistlerError extends Error {
    readonly code: KistlerErrorCode;
    readonly offset: number;
    constructor(code: KistlerErrorCode, offset?: number);
}
export type KistlerDatInput = Uint8Array | Blob | BinaryFileSource;
/** Explicit observed DLL1 layout, not a universal BioWare version detector. */
export interface KistlerDatOptions {
    readonly profile: "observed-dll1-planar-f32-le";
    readonly source: SourceIdentity;
    readonly signal?: AbortSignal;
    readonly batchRows?: number;
    readonly maxRows?: number;
    readonly maxFileBytes?: number;
    readonly maxMemoryBytes?: number;
    readonly maxBatchBytes?: number;
    /** Whole setup/read deadline, including all native channel ranges. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
/** Every selected native byte remains available in raw. Names ending Word,
 * Words or Values deliberately do not infer undocumented calibration meaning. */
export interface KistlerDatHeader {
    readonly profile: "observed-dll1-planar-f32-le";
    readonly marker: 2;
    readonly tableDimensions: readonly [1, 3];
    readonly prefixWords: readonly number[];
    readonly tableValues: readonly number[];
    readonly channels: 8;
    readonly sampleCount: number;
    readonly sampleRate: number;
    readonly resolutionWord: number;
    readonly generalWord8: number;
    readonly generalWords24: readonly number[];
    readonly generalWord52: number;
    readonly generalText: string;
    readonly deviceOffset: number;
    readonly device: {
        readonly fixedWords: readonly number[];
        readonly strings: readonly [string, string, string];
        readonly contactStart: number;
        readonly contactEnd: number;
        readonly valueAfterContact: number;
        readonly wordAfterContact: number;
        readonly geometryValues: readonly [number, number, number, number];
        readonly zValues: readonly [number, number];
        readonly amplifierStrings: readonly [string, string, string];
        readonly outputValue: number;
        /** All16 entries, including unused slots. No conversion applied. */
        readonly scaleValues: readonly number[];
        readonly rangeValues: readonly number[];
        readonly raw: Uint8Array;
    };
    readonly dataOffset: number;
    readonly layout: "channel-major";
    /** Complete owned prefix/table/general/device header, including reserved bytes. */
    readonly raw: Uint8Array;
}
export interface KistlerDatRange {
    readonly channel: number;
    readonly fileOffset: number;
    readonly length: number;
    readonly batchByteOffset: number;
}
/** All8 original channels. values[channel*rows+row] retains native polarity,
 * with no force label/unit/calibration or timestamp synthesis. */
export interface KistlerDatBatch {
    readonly source: Readonly<SourceIdentity>;
    readonly header: KistlerDatHeader;
    readonly rowStart: number;
    readonly rows: number;
    readonly layout: "channel-major";
    readonly shape: readonly [8, number];
    readonly values: Float32Array;
    readonly finite: Uint8Array;
    /** Concatenated exact native channel ranges; preserves IEEE payload bits. */
    readonly raw: Uint8Array;
    readonly ranges: readonly KistlerDatRange[];
    readonly done: boolean;
}
export interface KistlerDatFile {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    /** No data read. Source identity is host-authorized, never derived from text. */
    metadata(): KistlerDatHeader;
    /** One exclusive cursor. Null at finite EOF. No polling or sample history. */
    read(): Promise<KistlerDatBatch | null>;
    /** External BinaryFileSources remain host-owned. */
    close(): Promise<{
        readonly forced: boolean;
        readonly hostSourceClosed: false;
    }>;
}
