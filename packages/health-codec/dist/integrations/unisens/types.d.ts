import type { BinaryFileSource } from "../../files/binary.js";
import type { XmlAttribute, XmlNode } from "../../files/xml.js";
export declare class UnisensError extends Error {
    readonly code: "input" | "format" | "capacity" | "truncated" | "unsupported" | "aborted" | "deadline" | "closed" | "busy" | "ownership" | "transport";
    constructor(code: "input" | "format" | "capacity" | "truncated" | "unsupported" | "aborted" | "deadline" | "closed" | "busy" | "ownership" | "transport");
}
export type UnisensInput = Uint8Array | Blob | BinaryFileSource;
export type UnisensDataType = "int8" | "uint8" | "int16" | "uint16" | "int32" | "uint32" | "float" | "double" | "int64" | "uint64";
export interface UnisensArrays {
    int8: Int8Array;
    uint8: Uint8Array;
    int16: Int16Array;
    uint16: Uint16Array;
    int32: Int32Array;
    uint32: Uint32Array;
    float: Float32Array;
    double: Float64Array;
    int64: BigInt64Array;
    uint64: BigUint64Array;
}
export interface UnisensFormat {
    readonly kind: "binary" | "csv" | "xml" | "custom";
    readonly endian: "LITTLE" | "BIG";
    readonly separator: string;
    readonly decimalSeparator: string;
    readonly attributes: readonly XmlAttribute[];
}
export interface UnisensEntry {
    readonly kind: "signal" | "values" | "event" | "custom";
    readonly id: string;
    readonly name?: string;
    readonly contentClass?: string;
    readonly source?: string;
    readonly sourceId?: string;
    readonly comment?: string;
    readonly sampleRate?: number;
    readonly dataType?: UnisensDataType;
    readonly baseline?: number;
    readonly lsbValue?: number;
    readonly adcZero?: number;
    readonly adcResolution?: number;
    readonly unit?: string;
    readonly typeLength?: number;
    readonly commentLength?: number;
    readonly channels: readonly string[];
    readonly format: UnisensFormat;
    /** Original namespace-aware node,including extensions,custom attributes and native spellings. */ readonly node: XmlNode;
}
export interface UnisensHeader {
    readonly version: "2.0";
    readonly measurementId: string;
    readonly timestampStart: string;
    readonly duration?: number;
    readonly comment?: string;
    readonly entries: readonly UnisensEntry[];
    readonly groups: readonly {
        readonly id: string;
        readonly refs: readonly string[];
        readonly comment?: string;
        readonly node: XmlNode;
    }[];
    readonly customAttributes: readonly {
        readonly key?: string;
        readonly value?: string;
    }[];
    readonly node: XmlNode;
    readonly raw: Uint8Array;
}
export interface UnisensOptions {
    /** Concurrent native read/setup operations,default8,1–64;excess calls reject busy. */ readonly maxConcurrentReads?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Default4MiB,max16MiB;header is bounded and read once. */ readonly maxHeaderBytes?: number;
    /** Default1024,max4096. */ readonly maxEntries?: number;
    /** Default256,max4096. */ readonly maxChannels?: number;
    /** Maximum native read/output block,default1MiB,max16MiB. */ readonly maxReadBytes?: number;
    /** Default1024,max65536;does not merge independent entry clocks. */ readonly rowsPerBlock?: number;
    /** Per-file stream bound,default8GiB;no full-file allocation is implied. */ readonly maxFileBytes?: number;
    /** Maximum CSV row/XML selected record,default1MiB,max16MiB. */ readonly maxTextRecordChars?: number;
    /** No physical projection by default. Explicit calibration required;unsafe64-bit narrowing fails. */ readonly physical?: boolean;
    /** Native binary event strings use platform-dependent bytes in the reference writer. Decode only on explicit host choice. */ readonly eventTextEncoding?: "utf-8" | "latin1";
}
export interface UnisensSource {
    readonly closed?: boolean;
    readonly header: UnisensInput;
    /** Resolve only a validated manifest filename. No URL/schema/context is fetched automatically. */
    openEntry(id: string, signal: AbortSignal): UnisensInput | Promise<UnisensInput>;
    /** Dataset-level ownership;called once after all outstanding reads settle. */ close?(): unknown | Promise<unknown>;
}
export interface UnisensRawRow {
    readonly kind: "csv" | "xml";
    readonly cells?: readonly string[];
    readonly lineStart?: number;
    readonly lineEnd?: number;
    readonly rawXml?: string;
    readonly node?: XmlNode;
}
interface Block {
    readonly entry: UnisensEntry;
    readonly firstRow: number;
    readonly rowCount: number;
    readonly done: boolean;
    readonly raw: Uint8Array | readonly UnisensRawRow[];
}
export type UnisensNumericBlock<T extends UnisensDataType = UnisensDataType> = T extends UnisensDataType ? Block & {
    readonly kind: "signal" | "values";
    readonly dataType: T;
    readonly channels: readonly {
        readonly name: string;
        readonly digital: UnisensArrays[T];
        readonly physical?: Float64Array;
    }[];
    /** Binary stamps retain signed64 integers. Textual double stamps preserve original lexemes in raw rows. Signals use firstRow and their own sampleRate. */
    readonly sampleStamps?: BigInt64Array | readonly (bigint | number)[];
} : never;
export interface UnisensEvent {
    readonly sampleStamp: bigint | number;
    readonly sampleStampText?: string;
    readonly type?: string;
    readonly comment?: string;
    readonly typeBytes?: Uint8Array;
    readonly commentBytes?: Uint8Array;
}
export interface UnisensEventBlock extends Block {
    readonly kind: "event";
    readonly events: readonly UnisensEvent[];
}
export type UnisensBlock = UnisensNumericBlock | UnisensEventBlock;
export interface UnisensRecording {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): UnisensHeader;
    /** Independent finite entry iterator. Same entry is exclusive;different entries never share a synthetic cursor or clock. */
    blocks(id: string, options?: {
        readonly fromRow?: number;
        readonly toRow?: number;
    }): AsyncGenerator<UnisensBlock>;
    /** Exact bounded original file bytes,including custom files/CSV quoting/XML prologue. */
    readRaw(id: string, offset: number, length: number): Promise<Uint8Array>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export {};
