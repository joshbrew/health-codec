import type { ViatomPc80Frame, ViatomPc80DecodeOptions, ViatomPc80Packet } from "./types.js";
/** PC-family reflected CRC8,poly8C/init0. Distinct from Oxy/ER CRC;input excludes the CRC byte. */
export declare function viatomPc80Crc8(bytes: Uint8Array): number;
/** Pure native A5/command/u8-length/payload/CRC encoder. No I/O or automatic ACK/control policy. */
export declare function encodeViatomPc80Request(command: number, payload?: Uint8Array): Uint8Array;
/** Strict bounded fragment decoder. No resync/discard/retry after corruption;reset is explicit. */
export declare function createViatomPc80Decoder(options?: {
    readonly maxChunkBytes?: number;
    readonly maxFramesPerPush?: number;
}): {
    push(input: Uint8Array): readonly ViatomPc80Frame[];
    finish(): {
        frames: number;
    };
    stats(): {
        frames: number;
        pendingBytes: number;
        failed: boolean;
        ended: boolean;
    };
    reset(): void;
};
/** Decode an explicitly framed PC80 payload. AA needs a known transfer mode;unknown commands/structures remain opaque raw data. */
export declare function decodeViatomPc80Packet(frame: ViatomPc80Frame, options?: ViatomPc80DecodeOptions): ViatomPc80Packet;
