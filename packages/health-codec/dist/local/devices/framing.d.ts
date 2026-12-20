/** Fixed-capacity streaming parser. Packet lengths, not unescaped payload markers, delimit binary frames. */
export interface FrameSpec {
    header: readonly number[];
    maxFrameBytes: number;
    /** Undefined until enough prefix bytes are present; must return the complete wire length. */
    frameLength(prefix: Uint8Array): number | undefined;
    valid?(frame: Uint8Array): boolean;
    payload?(frame: Uint8Array): Uint8Array;
}
export declare function createBinaryFramer(spec: FrameSpec): {
    readonly bufferedBytes: number;
    readonly discardedBytes: number;
    reset(): void;
    push(chunk: Uint8Array, emit: (frame: Uint8Array) => void, onDiscard?: (bytes: Uint8Array) => void): void;
    finish(): void;
};
export declare function createLineFramer(maxBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    push(chunk: Uint8Array, emit: (line: Uint8Array) => void): void;
    finish(emit: (line: Uint8Array) => void): void;
};
export declare const cytonFraming: FrameSpec;
export declare function freeEegFraming(channels: 16 | 32 | 128): FrameSpec;
export declare function nrfFraming(environment?: 'bmp280' | 'bme280'): FrameSpec;
