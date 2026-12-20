export interface DicomMultipartOptions {
    /** Default 64 MiB per complete part, maximum 1 GiB. A single owned part is yielded at a time. */
    readonly maxPartBytes?: number;
    /** Default 256 MiB total wire body, maximum 1 TiB. */
    readonly maxBytes?: number;
    /** Default 1024 parts, maximum 100000. */
    readonly maxParts?: number;
    /** Default 16 KiB per header block, maximum 64 KiB. */
    readonly maxHeaderBytes?: number;
    /** Default 1 MiB per source chunk, maximum 16 MiB. */
    readonly maxChunkBytes?: number;
    /** Default 1024 bytes each for preamble and epilogue, maximum 64 KiB. */
    readonly maxEnvelopeBytes?: number;
}
export interface DicomMultipartPart {
    readonly index: number;
    /** Owned exact binary payload, excluding MIME delimiters and their CRLF. Never transcoded or interpreted as pixels. */
    readonly body: Uint8Array;
    /** Lowercase header names; original header octets remain available separately. Duplicates and folded headers are rejected. */
    readonly headers: Readonly<Record<string, string>>;
    readonly rawHeaderBytes: Uint8Array;
}
export interface DicomMediaType {
    readonly type: string;
    readonly parameters: Readonly<Record<string, string>>;
}
/** Bounded MIME token/quoted-string parser; rejects duplicate parameters, CR/LF injection and malformed quotes. */
export declare function dicomMediaType(value: string): DicomMediaType;
export declare function dicomMultipartLimits(options?: DicomMultipartOptions): {
    maxPart: number;
    maxTotal: number;
    maxParts: number;
    maxHeader: number;
    maxChunk: number;
    envelope: number;
};
/** Incremental binary-safe multipart/related reader. KMP boundary matching scans each byte once; false boundary prefixes remain payload. No MIME transfer decoding, nested MIME or content-location navigation. */
export declare function readDicomMultipart(source: AsyncIterable<Uint8Array>, contentType: string, options?: DicomMultipartOptions): AsyncGenerator<DicomMultipartPart, void, unknown>;
