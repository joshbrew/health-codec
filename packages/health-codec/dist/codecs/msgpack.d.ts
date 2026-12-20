/** Independent MessagePack codec. String-key maps use null-prototype objects; integer64 values outside the safe Number range use bigint.
 * Extension values remain opaque, including timestamp(-1); original message bytes belong to the calling protocol envelope. */
export type MessagePackValue = null | boolean | number | bigint | string | Uint8Array | MessagePackExtension | readonly MessagePackValue[] | {
    readonly [key: string]: MessagePackValue;
};
declare const extensionBrand: unique symbol;
export interface MessagePackExtension {
    readonly extensionType: number;
    readonly extensionData: Uint8Array;
    readonly [extensionBrand]: true;
}
export declare function messagePackExtension(type: number, data: Uint8Array): MessagePackExtension;
export interface MessagePackLimits {
    readonly maxBytes?: number;
    readonly maxNodes?: number;
    readonly maxDepth?: number;
}
export declare class MessagePackError extends Error {
    readonly code: 'input' | 'format' | 'capacity' | 'unsupported';
    constructor(code: 'input' | 'format' | 'capacity' | 'unsupported');
}
export declare function decodeMessagePack(input: Uint8Array, options?: MessagePackLimits): MessagePackValue;
/** Encodes owned bytes, without executing accessors/toJSON or accepting unsafe integer Numbers. Float64 preserves NaN,infinity and -0. */
export declare function encodeMessagePack(input: MessagePackValue, options?: MessagePackLimits): Uint8Array<ArrayBuffer>;
export {};
