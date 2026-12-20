import { type SenselContext, type SenselGrid, type SenselFrame } from "./types.js";
export declare const senselBound: (n: number, min: number, max: number) => number;
export declare function senselContext(input: SenselContext): Readonly<SenselContext>;
export declare function senselGrid(bytes: Uint8Array): SenselGrid;
/** Native request builders;fixed payload checksum excludes the command header. No variable writes/firmware controls. */
export declare function senselReadCommand(address: number, size: number): Uint8Array;
export declare function senselWriteCommand(address: number, payload: Uint8Array): Uint8Array;
/** Exact fixed/variable read reply including checksum. Native NACK/other response types are explicit errors. */
export declare function decodeSenselReply(bytes: Uint8Array, address: number, size: number): Uint8Array;
/** Original bounded decoder. Low-resolution counts/labels stay native;no grid fallback,interpolation,thresholding or firmware-ellipse replacement. */
export declare function decodeSenselFrame(bytes: Uint8Array, input: SenselContext): SenselFrame;
export declare function decodeSenselFrameChecked(bytes: Uint8Array, context: Readonly<SenselContext>): SenselFrame;
