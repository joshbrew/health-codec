/** Internal bounded fixed-size framer. An empty header is an explicit size-only policy (LPM311); other families pin their exact header. No discovery,resync or integrity algorithm is inferred. */
export declare function createViatomFixedFrameDecoder<F>(size: number, header: readonly number[], map: (raw: Uint8Array) => F): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly F[];
};
