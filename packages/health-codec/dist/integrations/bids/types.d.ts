import type { BinaryFileSource } from "../../files/binary.js";
import type { BidsDatasetDescription, BidsEntities, BidsJsonValue, BidsMetadata } from "./model.js";
export * from "./model.js";
export declare class BidsError extends Error {
    readonly code: "input" | "path" | "collision" | "missing" | "boundary" | "ambiguous" | "json" | "schema" | "bounds" | "busy" | "closed" | "aborted" | "timeout" | "io";
    constructor(code: "input" | "path" | "collision" | "missing" | "boundary" | "ambiguous" | "json" | "schema" | "bounds" | "busy" | "closed" | "aborted" | "timeout" | "io");
}
/** Paths are relative to exactly one selected dataset root. Sources are caller-owned, cooperative range readers. */
export interface BidsFile {
    readonly path: string;
    readonly source: BinaryFileSource;
}
export interface BidsOptions {
    /** Default 10000, maximum 100000. Indexing never reads image/recording payloads. */ readonly maxFiles?: number;
    /** Default 4 MiB, maximum 32 MiB of inventory path UTF-8 bytes (before prefix indexing). */ readonly maxPathBytes?: number;
    /** Default 1 MiB, maximum 16 MiB per JSON document. */ readonly maxJsonBytes?: number;
    /** Default 8 MiB, maximum 64 MiB of JSON input per metadata resolution. */ readonly maxTotalJsonBytes?: number;
    /** Default 100000, maximum 1000000 JSON values/keys per document. */ readonly maxValues?: number;
    /** Default 32, maximum 64. */ readonly maxDepth?: number;
    /** Default 30000, maximum 120000 ms for an entire resolution, excluding consumer idle time. Abort/timeout closes this logical dataset to fence noncooperative readers. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface BidsName {
    readonly path: string;
    readonly directory: string;
    readonly suffix: string;
    readonly extension: string;
    readonly entities: BidsEntities;
}
export interface BidsJsonDocument<T> {
    readonly path: string;
    /** Owned exact UTF-8 bytes. Parsed values do not alias these mutable bytes. */ readonly raw: Uint8Array;
    readonly data: T;
    /** Unrecognized top-level keys are preserved, never silently dropped. */ readonly unknownFields: readonly string[];
}
export interface BidsMetadataResult extends BidsName {
    readonly dataset: BidsJsonDocument<BidsDatasetDescription>;
    /** Root to leaf, at most one applicable JSON per folder level. */ readonly sidecars: readonly BidsJsonDocument<BidsMetadata>[];
    /** Shallow top-level inheritance; nested values are replaced, never recursively merged. */ readonly data: BidsMetadata;
    /** Each final key's source and the earlier source paths it replaced. */ readonly origins: Readonly<Record<string, {
        readonly path: string;
        readonly overridden: readonly string[];
    }>>;
}
export type BidsReference = {
    readonly kind: "local";
    readonly dataset: "";
    readonly path: string;
    readonly exists: boolean;
} | {
    readonly kind: "linked";
    readonly dataset: string;
    readonly base: string;
    readonly path: string;
};
export interface BidsDataset {
    readonly description: BidsJsonDocument<BidsDatasetDescription>;
    readonly paths: readonly string[];
    /** Files outside the filename/entity syntax profile; retained for explicit file access, excluded from inheritance. */ readonly unparsedPaths: readonly string[];
    readonly closed: boolean;
    /** Does not close caller-owned sources. Cancels active JSON reads and fences late completions. */ close(): Promise<void>;
    /** Explicit file access; no format guessing, image decoding or automatic decompression. */ file(path: string): BinaryFileSource;
    /** Same-suffix, same-entity-value subset matching, root-to-leaf JSON inheritance. One operation at a time. */ metadata(path: string, options?: {
        readonly signal?: AbortSignal;
    }): Promise<BidsMetadataResult>;
    /** For simple sidecars such as .bval/.bvec/.tsv: nearest applicable file only. Does not read its contents. */ associated(path: string, extension: string): string | undefined;
    /** Parses a BIDS URI against this dataset's explicit DatasetLinks. Never fetches, opens or authorizes external resources. */ reference(uri: string): BidsReference;
}
export interface BidsImagingRequest {
    readonly path: string;
}
/** Type guard/projection validation only; not the complete modality-specific BIDS rule engine. */
export type BidsObject = Readonly<Record<string, BidsJsonValue>>;
