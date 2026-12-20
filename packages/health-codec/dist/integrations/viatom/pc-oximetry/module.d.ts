/** Canonical command/parameter view of the shared AA55 frame,for PC100/PC300 module protocols. */
export declare function createViatomModuleDecoder<const F extends string>(family: F): {
    readonly bufferedBytes: number;
    reset: () => void;
    finish: () => {
        frames: number;
    };
    push(bytes: Uint8Array): {
        family: F;
        command: number;
        parameterRaw: number;
        declaredLength: number;
        payload: Uint8Array<ArrayBufferLike>;
        raw: Uint8Array<ArrayBufferLike>;
    }[];
};
