export type Hl7V2ErrorCode = "input" | "format" | "capacity" | "unsupported" | "truncated" | "failed";
export declare class Hl7V2Error extends Error {
    readonly code: Hl7V2ErrorCode;
    constructor(code: Hl7V2ErrorCode);
}
export interface Hl7Delimiters {
    readonly field: string;
    readonly component: string;
    readonly repetition: string;
    readonly escape: string;
    readonly subcomponent: string;
    readonly truncation: string | null;
}
export interface Hl7Segment {
    readonly name: string;
    readonly raw: string;
    /** fields[0] is HL7 field1. MSH explicitly includes its field separator as field1 and encoding characters as field2. Trailing empties survive. */
    readonly fields: readonly string[];
}
/** One canonical host-selected encoding name. Native MSH-18 spelling is retained separately. */
export type Hl7Encoding = "ascii" | "utf-8" | "iso-8859-1";
export interface Hl7Message {
    readonly raw: Uint8Array;
    readonly text: string;
    readonly encoding: Hl7Encoding;
    readonly delimiters: Hl7Delimiters;
    readonly segments: readonly Hl7Segment[];
    readonly header: {
        readonly sendingApplication: string;
        readonly sendingFacility: string;
        readonly receivingApplication: string;
        readonly receivingFacility: string;
        readonly timestamp: string;
        readonly messageType: string;
        readonly controlId: string;
        readonly processingId: string;
        readonly version: string;
        readonly characterSet: string;
        readonly acceptAckType: string;
        readonly applicationAckType: string;
    };
}
export interface Hl7ParseOptions {
    /** Strict ASCII by default. Explicit UTF-8 accepts blank/UNICODE UTF-8 MSH-18;
     * explicit ISO-8859-1 accepts blank/8859/1/ISO8859_1. Exact byte-to-codepoint
     * mapping, including C1; never WHATWG Windows-1252 substitution or auto-detection. */
    readonly encoding?: Hl7Encoding;
    /** Default 1 MiB; inclusive range 16 bytes–16 MiB. Input is copied once to retain original wire bytes. */
    readonly maxMessageBytes?: number;
    /** Default 4096; inclusive range 1–16384. */
    readonly maxSegments?: number;
    /** Total fields, including MSH-1/2. Default 65536; inclusive range 12–1048576. */
    readonly maxFields?: number;
    /** Default 1024; inclusive range 12–4096. Empty and trailing fields count toward the limit. */
    readonly maxFieldsPerSegment?: number;
}
/** Internal output encoder shared by ACK generation. Rejects unrepresentable
 * single-byte characters rather than truncating or changing the wire encoding. */
export declare function encodeHl7Text(text: string, encoding: Hl7Encoding): Uint8Array;
export declare function hl7Bytes(bytes: Uint8Array, max: number): Uint8Array<ArrayBufferLike>;
/** Lossless bounded ER7 structural parser. One MSH message with CR segment terminators; no message-group schema, patient matching, value coercion or ACK is inferred.
 * @throws Hl7V2Error with a fixed, data-free message and typed code. No input or patient data is embedded in the error.
 * @returns Frozen structural objects with owned, mutable raw bytes. Version/header fields remain source strings; this is not message-profile conformance validation.
 */
export declare function parseHl7V2(input: Uint8Array, options?: Hl7ParseOptions): Hl7Message;
export type Hl7FieldValue = {
    readonly presence: "absent";
    readonly raw: undefined;
} | {
    readonly presence: "empty" | "null" | "value";
    readonly raw: string;
};
export interface Hl7FieldAddress {
    readonly segment: string;
    readonly occurrence?: number;
    readonly field: number;
    readonly repetition?: number;
    readonly component?: number;
    readonly subcomponent?: number;
}
/** Explicit zero-based segment occurrence/repetition and one-based field/component/subcomponent. No escape/value/numeric/date normalization.
 * A component/subcomponent selects repetition 0 by default; a subcomponent selects component 1 by default. With no nested address, the entire field is returned.
 * Read MSH-1/2 directly as literal field values; do not split the encoding-character declaration into components. Nested splits are bounded to 1024 entries per level.
 * Missing, empty, explicit null (two quote characters), and populated values remain distinct.
 */
export declare function hl7Field(message: Hl7Message, address: Hl7FieldAddress): Hl7FieldValue;
export type Hl7EscapeToken = {
    readonly kind: "text";
    readonly raw: string;
} | {
    readonly kind: "escape";
    readonly raw: string;
    readonly code: string;
    readonly delimiter: string | undefined;
};
/** Tokenize without executing formatting/local escapes or silently decoding hex/alternate character sets. Raw reconstruction is exact. */
export declare function hl7EscapeTokens(value: string, delimiters: Hl7Delimiters): readonly Hl7EscapeToken[];
