import type { SnirfBackend } from "./types.js";
/** Structural subset of h5wasm. Supply an initialized module; no HDF5 code is imported by health-codec. */
export interface SnirfHdf5Module {
    readonly File: new (path: string, mode: "r") => SnirfHdf5Group & {
        close(): void;
    };
    readonly Group: {
        readonly prototype: object;
        [Symbol.hasInstance](value: unknown): boolean;
    };
    readonly Dataset: {
        readonly prototype: object;
        [Symbol.hasInstance](value: unknown): boolean;
    };
    readonly Module: {
        readonly H5G_GROUP: number;
        readonly H5G_DATASET: number;
    };
}
export interface SnirfHdf5Group {
    keys(): string[];
    get(path: string): unknown;
    get_type(path: string): number;
    get_link(path: string): string | null;
}
/** Browser WORKERFS or Node random-access backend. File is owned and read-only.
 * External/symbolic links, references, compound types and custom filters are not emulated. */
export declare function createSnirfHdf5Backend(h5: SnirfHdf5Module, path: string): SnirfBackend;
