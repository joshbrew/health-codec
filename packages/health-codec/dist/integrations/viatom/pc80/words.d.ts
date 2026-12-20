/** Internal canonical raw16/low12 projection for live and fixed SCP samples. No display gain multiplication. */
export declare function pc80Words(input: Uint8Array, scale: number | null, divisor?: number): {
    rawWords: Uint16Array<ArrayBuffer>;
    values: Uint16Array<ArrayBuffer>;
    millivolts: Float64Array<ArrayBuffer> | null;
    raw: Uint8Array<ArrayBufferLike>;
};
