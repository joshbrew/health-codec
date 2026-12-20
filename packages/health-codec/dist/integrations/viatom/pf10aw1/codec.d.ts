import type { ViatomPf10Aw1Info, ViatomPf10Aw1Config, ViatomPf10Aw1Live, ViatomPf10Aw1FileList, ViatomPf10Aw1Frame } from "./types.js";
/** Canonical bounded A5/complement/u8-status/u8-counter/u16-length/CRC07 framing. */
export declare function createViatomPf10Aw1Decoder(maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    reset: () => void;
    push: (input: Uint8Array) => readonly ViatomPf10Aw1Frame[];
};
/** Finite data-access vocabulary. Clock/config/reset/factory/auth writes are deliberately not general commands. */
export type ViatomPf10Aw1Command = 0 | 2 | 3 | 225 | 228 | 241 | 242 | 243 | 244;
export declare function encodeViatomPf10Aw1Request(command: ViatomPf10Aw1Command, sequence?: number, payload?: Uint8Array): Uint8Array;
/** Shared38-byte INFO fields;PF fileVersion is byte17,18..19 remain reserved. Serial uses SDK UTF-8/cap18. */
export declare function decodeViatomPf10Aw1Info(input: Uint8Array): ViatomPf10Aw1Info;
/** Complete18-byte minimum config;unknown codes and byte17's signed SDK view survive. */
export declare function decodeViatomPf10Aw1Config(input: Uint8Array): ViatomPf10Aw1Config;
/** Commands04/05/06 are unsolicited parameters/wave/status;no classic cadence/invalid-value policy is borrowed. */
export declare function decodeViatomPf10Aw1Live(command: 4 | 5 | 6, input: Uint8Array): ViatomPf10Aw1Live;
/** All counted slots are retained,including UTF-8/unsafe names that the selected ASCII request path cannot send. */
export declare function decodeViatomPf10Aw1FileList(input: Uint8Array): ViatomPf10Aw1FileList;
