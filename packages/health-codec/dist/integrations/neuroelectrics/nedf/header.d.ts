import type { NeuroelectricsNedfHeader } from "./types.js";
export declare const NEDF_HEADER_BYTES = 10240;
/** Strict pinned1.2/1.4 native framing facts;no default version,XML repair,calibration or timestamp synthesis. */
export declare function readNeuroelectricsNedfHeader(input: Uint8Array, options?: {
    readonly maxSamples?: number;
    readonly signal?: AbortSignal;
}): Promise<Readonly<NeuroelectricsNedfHeader>>;
