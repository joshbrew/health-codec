import { type ViatomFamily, type ViatomWireFamily, type ViatomFrame, type ViatomLive, type ViatomInfo, type ViatomConfig, type ViatomBattery } from "./types.js";
export declare const viatomBound: (n: number, min: number, max: number) => number;
export declare function viatomBytes(input: Uint8Array, min?: number, max?: number): Uint8Array;
export declare function viatomCrc8(bytes: Uint8Array): number;
export declare function encodeViatomRequest(family: ViatomWireFamily, command: number, sequence?: number, payload?: Uint8Array): Uint8Array;
/** Fixed-capacity fragmented reply decoder. Corrupt bytes fail closed;no speculative resync or silent discard. */
export declare function createViatomDecoder<const F extends ViatomWireFamily>(family: F, maxPayloadBytes?: number): {
    /** Nonzero means a partial native frame remains;never discard it to assume a no-reply handshake succeeded. */
    readonly bufferedBytes: number;
    reset(): void;
    push(input: Uint8Array): readonly (ViatomFrame & {
        readonly family: F;
    })[];
};
export declare function decodeViatomLive(family: ViatomFamily, command: number, input: Uint8Array): ViatomLive;
/** Only known INFO keys are typed;unknown JSON fields are preserved without merging them into implementation objects. */
export declare function decodeViatomInfo(family: ViatomFamily, input: Uint8Array): ViatomInfo;
export declare function decodeViatomConfig(input: Uint8Array): ViatomConfig;
export declare function decodeViatomBattery(input: Uint8Array): ViatomBattery;
