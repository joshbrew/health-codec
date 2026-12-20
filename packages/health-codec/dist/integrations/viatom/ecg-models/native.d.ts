import type { ViatomEcgModel, ViatomEcgModelOptions, ViatomEcgModelConnection } from "./types.js";
/** Shared product policy only. Commands,CRC/GATT,INFO pinning,file transfer and owned lifecycle stay in the canonical ECG engine. */
export declare function snapshotEcgModel<N extends ViatomEcgModel>(input: ViatomEcgModelOptions<N>): ViatomEcgModelOptions<N>;
/** INFO-only startup with exact serial/branch/firmware pins;read() polls once. No SDK install,clock write,background polling,measurement control or fallback. */
export declare function createViatomEcgModel<const N extends ViatomEcgModel>(input: ViatomEcgModelOptions<N> & {
    readonly model: N;
}): ViatomEcgModelConnection<N>;
