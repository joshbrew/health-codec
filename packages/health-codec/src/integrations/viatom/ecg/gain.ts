import { ViatomError } from "../types.js";
import type { ViatomEcgCalibration } from "./types.js";
/** Internal canonical single-lead scale policy shared by live and recorded ECG. */
export function viatomEcgGain(calibration: ViatomEcgCalibration): number | null {
  if (calibration === "native-counts") return null;
  if (calibration === "documented-0.002467") return 0.002467;
  if (calibration === "sdk-analog-ratio") return (1.0035 * 1800) / (4096 * 178.74);
  throw new ViatomError("input");
}
