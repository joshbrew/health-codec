/** Native SBEM primitive values. Exact 64-bit integers remain bigint; NaN/Infinity remain visible. */
export type MovesenseLogValue = number | bigint | boolean | string;
/** Unedited descriptor text and ordered children. Paths are metadata, never evaluated or assigned as object keys. */
export interface MovesenseLogDescriptor {
    readonly id: number;
    readonly text: string;
    readonly path?: string;
    readonly format?: string;
    readonly modifier?: string;
    readonly nullValue?: string;
    readonly children?: readonly number[];
}
export interface MovesenseLogField {
    readonly descriptor: MovesenseLogDescriptor;
    /** Exact field position within this native payload, including zero-width array markers. */
    readonly offset: number;
    readonly byteLength: number;
    readonly kind: "value" | "array-begin" | "array-end";
    readonly rawValue?: MovesenseLogValue;
    /** Missing for array markers or unsupported conversion. Native null/nonfinite values are explicit. */
    readonly value?: MovesenseLogValue | null;
    readonly validity: "valid" | "native-null" | "nonfinite" | "unsupported-conversion" | "marker";
}
export interface MovesenseLogRaw {
    /** Offset in the uncompressed native stream, including the eight-byte file header. */
    readonly offset: number;
    readonly origin: "data" | "descriptors";
    readonly version: "SBEM0103" | "SBEM0112";
    /** Owned copies. Changing these cannot affect the reader or its descriptor table. */
    readonly header: Uint8Array;
    readonly payload: Uint8Array;
}
export type MovesenseLogEntry = {
    readonly kind: "descriptor";
    readonly data: MovesenseLogDescriptor;
    readonly raw: MovesenseLogRaw;
} | {
    readonly kind: "data";
    readonly data: {
        readonly id: number;
        readonly status: "decoded" | "unknown-descriptor" | "unsupported-format";
        /** Serialized order, including array markers and repeated IDs. No guessed sampling rates or UTC mapping. */
        readonly fields: readonly MovesenseLogField[];
    };
    readonly raw: MovesenseLogRaw;
};
export interface MovesenseLogOptions {
    /** Exact matching firmware/log descriptor file, when descriptors are absent from the data. Includes its own SBEM header. */
    readonly descriptors?: Uint8Array;
    /** Combined input budget: default 16 MiB, maximum 256 MiB. */
    readonly maxInputBytes?: number;
    /** Per native chunk payload: default 1 MiB, maximum 16 MiB. */
    readonly maxChunkBytes?: number;
    /** Combined data/descriptor chunk budget: default 1,000,000, maximum 4,000,000. */
    readonly maxChunks?: number;
    /** Default 4096, maximum 65535 unique descriptor IDs. */
    readonly maxDescriptors?: number;
    /** Aggregate unique descriptor payload budget: default 2 MiB, maximum 16 MiB. */
    readonly maxDescriptorBytes?: number;
    /** Maximum expanded fields in one group: default 4096, maximum 65536; nesting depth is bounded at 32. */
    readonly maxFields?: number;
    readonly signal?: AbortSignal;
}
/**
 * Demand-driven reader for uncompressed native SBEM0103/0112 logs, including separate descriptors.
 * Iterate one chunk at a time; no decoded recording or background task is retained. Input buffers are borrowed
 * until iteration ends: keep them unchanged. Each yielded raw payload/header is owned; metadata is frozen.
 * Unknown IDs/formats yield explicit raw-only data. Malformed/truncated payloads, conflicting descriptors,
 * cycles, size overruns and unknown descriptor grammar throw. Stopping early does not validate the unread tail.
 * Call in a worker for large logs. No BLE/MDS access, disk/network I/O, sensor writes or timestamp inference.
 */
export declare function readMovesenseLog(bytes: Uint8Array, options?: MovesenseLogOptions): Generator<MovesenseLogEntry, void, unknown>;
