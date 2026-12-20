export interface ViatomA5ReadonlyFrame<F extends string> {
    readonly family: F;
    readonly command: number;
    readonly packageTypeRaw: number;
    readonly counterRaw: number;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly receivedTimeMs?: number;
}
export declare function createViatomA5ReadonlyDecoder<const F extends string>(family: F, maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomA5ReadonlyFrame<F>[];
};
/** Independently revalidates native wire bytes; caller-supplied payload views cannot override the frame. */
export declare function readViatomA5ReadonlyBody<F extends string>(frame: ViatomA5ReadonlyFrame<F>, family: F): Uint8Array<ArrayBuffer>;
