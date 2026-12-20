/** Internal owned-body projection shared by classic PC and PF10AW1 protocols. Rate/validity remain device policy. */
export declare function projectViatomByteWave(raw: Uint8Array, count?: number): {
    sourceSamples: Uint8Array<ArrayBuffer>;
    samples: Uint8Array<ArrayBuffer>;
    highBits: Uint8Array<ArrayBuffer>;
    extensions: Uint8Array<ArrayBuffer>;
};
/** Fixed classic prefix;bytes beyond five remain extensions,not additional samples. */
export declare function projectViatomFiveByteWave(raw: Uint8Array): {
    sourceSamples: Uint8Array<ArrayBuffer>;
    samples: Uint8Array<ArrayBuffer>;
    highBits: Uint8Array<ArrayBuffer>;
    extensions: Uint8Array<ArrayBuffer>;
};
