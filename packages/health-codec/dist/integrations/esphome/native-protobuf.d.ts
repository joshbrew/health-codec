import type { EsphomeNativeMessageName, EsphomeNativeMessage } from "./native-messages.js";
export interface EsphomeProtobufLimits {
    /** Default64KiB,max8MiB. */ readonly maxBytes?: number;
    /** Default16,384,max131,072;counts fields and packed elements recursively. */ readonly maxFields?: number;
    /** Default16,max32;includes unknown group nesting. */ readonly maxDepth?: number;
}
export interface EsphomeProtobufField {
    readonly number: number;
    readonly wireType: number;
    /** Exact complete TLV span over the owned top-level raw bytes;includes duplicate/unknown fields. */ readonly bytes: Uint8Array;
    readonly start: number;
    readonly end: number;
    readonly known: boolean;
    readonly name: string | undefined;
}
export interface EsphomeDecodedProtobuf<N extends EsphomeNativeMessageName> {
    readonly name: N;
    readonly data: EsphomeNativeMessage<N>;
    readonly raw: {
        readonly bytes: Uint8Array;
        /** Top-level wire records,including duplicate fields;embedded unknown fields remain in original bytes. */ readonly fields: readonly EsphomeProtobufField[];
    };
    readonly retainedBytes: number;
}
export declare const nativeInteger: (v: unknown, min: number, max: number) => number;
/** Independently decode the pinned native protobuf shape. Missing fields stay absent;wire zero/false/empty/NaN and original TLVs remain distinct. No JSON conversion,login or network operation occurs. */
export declare function decodeEsphomeProtobuf<N extends EsphomeNativeMessageName>(name: N, input: Uint8Array, options?: EsphomeProtobufLimits): EsphomeDecodedProtobuf<N>;
/** Encode wire-present fields only. Explicit zero/false/empty values are emitted;unknown keys/accessors/range errors reject. Native 64-bit fields require bigint;floats retain IEEE754 NaN/Infinity. */
export declare function encodeEsphomeProtobuf<N extends EsphomeNativeMessageName>(name: N, data: EsphomeNativeMessage<N>, options?: EsphomeProtobufLimits): Uint8Array;
