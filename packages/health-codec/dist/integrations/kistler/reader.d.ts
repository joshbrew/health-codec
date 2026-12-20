import { type KistlerDatInput, type KistlerDatOptions, type KistlerDatFile } from "./types.js";
/** Bounded finite reader for the observed DLL1 single-device DAT layout.
 * Original channel-major Float32 values/polarity and all header bytes retained.
 * No SDK, worker, calibration, geometry transform or force-unit inference. */
export declare function openKistlerDat(input: KistlerDatInput, options: KistlerDatOptions): Promise<KistlerDatFile>;
