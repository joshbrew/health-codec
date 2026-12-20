import { type FhirResourceMap, type FhirResourceType } from "../fhir/r4.js";
export interface FhirNdjsonOptions {
    /** Expected file resource type. Every row is checked; contained resources remain unmodified. */
    readonly resourceType?: FhirResourceType;
    /** Default 1 MiB per record, excluding LF/CRLF; range 16 bytes–16 MiB. */
    readonly maxLineBytes?: number;
    /** Default 256 MiB total received bytes; range 16 bytes–1 TiB. */
    readonly maxBytes?: number;
    /** Default 1 million records; range 1–100 million. No array of all records is retained. */
    readonly maxRecords?: number;
    /** Default 1 MiB per input chunk; range 1 byte–16 MiB. */
    readonly maxChunkBytes?: number;
    /** Default true. Set false only for an interface that permits a final JSON record without its newline. */
    readonly requireFinalNewline?: boolean;
}
export interface FhirNdjsonRow<K extends FhirResourceType = FhirResourceType> {
    readonly data: FhirResourceMap[K];
    /** Same complete parsed object as data, including native extensions/unknown fields. */
    readonly raw: FhirResourceMap[K];
    /** Exact JSON text without its line ending. JSON numeric precision is native JS; use this text for original decimal lexemes. */
    readonly rawText: string;
    /** Owned original bytes including the original LF/CRLF (or absent final terminator when explicitly allowed). */
    readonly rawBytes: Uint8Array;
    readonly lineEnding: "\n" | "\r\n" | "";
    readonly lineNumber: number;
}
/** Bound structure as well as bytes. This is envelope validation, not FHIR profile/terminology validation. */
export declare function bulkJson(text: string): Record<string, unknown>;
/** Demand-driven UTF-8 NDJSON reader. Holds one input chunk and a bounded partial record, yields one owned record at a time, and closes its source on break/error. Blank lines/BOM/invalid UTF-8 are rejected. */
export declare function readFhirNdjson<K extends FhirResourceType = FhirResourceType>(source: AsyncIterable<Uint8Array>, options?: FhirNdjsonOptions & {
    readonly resourceType?: K;
}): AsyncGenerator<FhirNdjsonRow<K>, void, unknown>;
