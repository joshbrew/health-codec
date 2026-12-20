import { type BinaryFileSource } from './binary.js';
export interface XmlAttribute {
    readonly name: string;
    readonly localName: string;
    readonly namespaceURI: string;
    readonly value: string;
}
export type XmlEvent = {
    readonly kind: 'start' | 'end';
    readonly name: string;
    readonly localName: string;
    readonly namespaceURI: string;
    readonly depth: number;
    readonly attributes: readonly XmlAttribute[];
    readonly raw: string;
    readonly offset: number;
} | {
    readonly kind: 'text';
    readonly text: string;
    readonly raw: string;
    readonly depth: number;
    readonly offset: number;
} | {
    readonly kind: 'declaration' | 'comment' | 'instruction';
    readonly raw: string;
    readonly depth: number;
    readonly offset: number;
};
export interface XmlReadOptions {
    readonly maxBytes?: number;
    readonly maxTokenChars?: number;
    readonly maxDepth?: number;
    readonly maxAttributes?: number;
    readonly maxEvents?: number;
    /** Permit an internal grammar declaration, as used by Apple Health exports. Entities and external references are always rejected; DTD defaults are not applied. */
    readonly allowInternalDoctype?: boolean;
    readonly signal?: AbortSignal;
}
/** Incremental, namespace-aware UTF-8 XML events for health exports. ASCII element/attribute names are supported; diagnostics use character offsets. No DOM, entity fetching or schema execution. */
export declare function readXmlStream(input: AsyncIterable<Uint8Array>, options?: XmlReadOptions): AsyncGenerator<XmlEvent>;
/** Read an explicitly supplied source; at most one 32 KiB input range is outstanding. A string is encoded as UTF-8; external encodings are unsupported. */
export declare function readXml(input: BinaryFileSource | Uint8Array | Blob | string, options?: XmlReadOptions): AsyncGenerator<XmlEvent>;
/** Small metadata tree. Mixed text and child order are retained; namespace-qualified attributes remain an array. */
export interface XmlNode {
    readonly name: string;
    readonly localName: string;
    readonly namespaceURI: string;
    readonly attributes: readonly XmlAttribute[];
    readonly content: readonly (XmlNode | string)[];
}
export interface XmlRecord {
    readonly node: XmlNode;
    readonly rawXml: string;
    readonly offset: number;
}
export interface XmlRecordOptions {
    readonly maxRecordChars?: number;
    readonly maxRecordNodes?: number;
}
/** Select independent subtrees from SAX events without building the enclosing file tree. Nested selections belong to their selected parent. */
export declare function xmlRecords(events: AsyncIterable<XmlEvent>, select: (event: Extract<XmlEvent, {
    kind: 'start' | 'end';
}>) => boolean, options?: XmlRecordOptions): AsyncGenerator<XmlRecord>;
