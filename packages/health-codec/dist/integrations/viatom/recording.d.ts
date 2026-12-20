import { type ViatomRecordOptions, type ViatomRecording } from "./types.js";
/** Exact native stored oximetry. No duplicate merging,time-zone conversion,sample clipping or score recomputation. */
export declare function openViatomRecording(input: Uint8Array, options: ViatomRecordOptions): ViatomRecording;
