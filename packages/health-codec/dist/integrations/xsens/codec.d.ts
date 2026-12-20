import { type MvnDecodeOptions, type MvnPacket } from "./types.js";
export declare function mvnBound(value: number, min: number, max: number): number;
/** Decode exactly one modern MXTP datagram. Bounded linear scan,one owned byte copy,no dependency or implicit frame assembly. */
export declare function decodeMvnDatagram(input: Uint8Array, options: MvnDecodeOptions): MvnPacket;
