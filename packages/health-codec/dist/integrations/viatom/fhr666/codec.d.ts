import type { ViatomFhr666Frame, ViatomFhr666Data } from "./types.js";
/** Selected source length15 quirk is explicit;header/length only,no inferred checksum/trailer semantics or resync scan. */
export declare function createViatomFhr666Decoder(maxFrameBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomFhr666Frame[];
};
/** Full source status/audio/opaque payloads;truncated status reports stay opaque instead of source default values. */
export declare function decodeViatomFhr666Data(frame: ViatomFhr666Frame): ViatomFhr666Data;
