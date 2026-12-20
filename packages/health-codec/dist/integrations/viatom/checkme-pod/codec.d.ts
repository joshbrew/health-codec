import type { ViatomCheckmePodLive } from "./types.js";
/** Strict20-byte parameters + u16 sample count + signed16LE pulse waveform. No silent count repair,padding,scaling or frame sniffing. */
export declare function decodeViatomCheckmePodLive(input: Uint8Array, options: {
    readonly profile: "checkme-pod-param20-i16-v1";
}): ViatomCheckmePodLive;
