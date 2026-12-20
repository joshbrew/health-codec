import { type NatNetDecodeOptions, type NatNetPacket } from "./types.js";
export declare function natNetBound(n: number, min: number, max: number): number;
/** Original bounded little-endian4.2 parser. Exact count/size scopes,one owned byte snapshot,no SDK or version heuristic. */
export declare function decodeNatNetDatagram(input: Uint8Array, options: NatNetDecodeOptions): NatNetPacket;
