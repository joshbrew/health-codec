import type { SnirfBackend, SnirfOptions, SnirfRecording } from "./types.js";
export declare class SnirfError extends Error {
    readonly code: "input" | "schema" | "bounds" | "version" | "ambiguous-time" | "closed" | "busy" | "aborted" | "backend" | "ownership";
    constructor(code: "input" | "schema" | "bounds" | "version" | "ambiguous-time" | "closed" | "busy" | "aborted" | "backend" | "ownership");
}
/** Open an owned, random-access HDF5 source. Metadata is bounded/cached; waveform and event reads are sliced on demand.
 * This is a data reader, not a complete HDF5/SNIRF conformance validator. Failure closes the owned backend. */
export declare function openSnirf(backend: SnirfBackend, options?: SnirfOptions): Promise<SnirfRecording>;
