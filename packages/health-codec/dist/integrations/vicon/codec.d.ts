import { type ViconOscDecodeOptions, type ViconOscPacket } from "./types.js";
export declare function viconBound(n: number, min: number, max: number): number;
/** Exact modern Tracker OSC data profile. One root bundle and one frame declaration;all native messages,timetags and bytes survive. */
export declare function decodeViconOscDatagram(input: Uint8Array, options: ViconOscDecodeOptions): ViconOscPacket;
