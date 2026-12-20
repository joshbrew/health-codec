import type { ViatomPc68Frame, ViatomPc68Info, ViatomPc68Data, ViatomPc68Calendar } from "./types.js";
export type ViatomPc68Request = "info" | "serial" | "parameters" | "wave" | "time" | "config" | "heartbeat" | "files";
/** Read-only query/transfer and explicit stream/heartbeat vocabulary. No delete,clock/config write or generic register access. */
export declare function encodeViatomPc68Request(operation: ViatomPc68Request, value?: boolean | number): Uint8Array<ArrayBufferLike>;
export declare function createViatomPc68Decoder(): {
    push(input: Uint8Array): readonly import("../pc-oximetry/types.js").PcOximetryFrame<"pc68">[];
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
};
/** Exact PC68 F0 INFO uses hexadecimal nibble text,unlike PC60's decimal nibble view. */
export declare function decodeViatomPc68Info(input: Uint8Array): ViatomPc68Info;
/** PC68 native calendar uses a full BE16 year;no UTC/timezone conversion. */
export declare function decodeViatomPc68Calendar(input: Uint8Array): ViatomPc68Calendar;
export declare function decodeViatomPc68Data(frame: ViatomPc68Frame): ViatomPc68Data;
