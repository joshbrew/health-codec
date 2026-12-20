import type { ViatomEcgCalibration } from "./types.js";
/** Internal canonical single-lead scale policy shared by live and recorded ECG. */
export declare function viatomEcgGain(calibration: ViatomEcgCalibration): number | null;
