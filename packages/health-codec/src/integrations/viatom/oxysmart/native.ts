import { createPcOximetry, snapshotPcOximetry } from "../pc-oximetry/native.js";
import { pcOximetryNusGatt } from "../pc-oximetry/gatt.js";
import type {
  ViatomOxySmartOptions,
  ViatomOxySmartConnection,
} from "./types.js";
/** Exact SDK1.3.9 model14/NUS/F0 selection. The model ID is registry evidence,not a reported device identity.
 * No name/UUID autodetection,firmware fallback or classic/A5 aliasing.
 */
export const viatomOxySmartProfiles = Object.freeze({
  OxySmart: Object.freeze({
    sdkModelId: 14,
    gatt: pcOximetryNusGatt,
    info: "f0",
    serial: true,
  }),
} as const);
export const oxySmartConfiguration = Object.freeze({
  profile: "oxysmart-sdk139",
  family: "oxysmart",
  profiles: viatomOxySmartProfiles,
} as const);
export function snapshotOxySmart(
  input: ViatomOxySmartOptions,
): ViatomOxySmartOptions {
  return snapshotPcOximetry(
    input,
    oxySmartConfiguration,
  ) as ViatomOxySmartOptions;
}
/** Subscribe and pin complete native serial+F0 INFO before explicitly requested streams.
 * Accepts one granted browser/Capacitor-compatible device or injected host BLE link;no chooser or backend install.
 * Returns the shared bounded live queue,typed native queries/controls and owned optional heartbeat/cleanup.
 */
export function createViatomOxySmart(
  input: ViatomOxySmartOptions,
): ViatomOxySmartConnection {
  return createPcOximetry(input, oxySmartConfiguration);
}
