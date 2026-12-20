import { pcOximetryDevice } from "../pc-oximetry/device.js";
import type {
  PcOximetryMapping,
  PcOximetrySignal,
  PcOximetryPpg,
} from "../pc-oximetry/device.js";
import { oxySmartConfiguration, snapshotOxySmart } from "./native.js";
import type { ViatomOxySmartDeviceOptions } from "./types.js";
export type ViatomOxySmartMapping = PcOximetryMapping;
export type ViatomOxySmartSignal<K extends "oxygenSaturation" | "heartRate"> =
  PcOximetrySignal<K>;
export type ViatomOxySmartPpg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export function viatomOxySmartDevice<const M extends ViatomOxySmartMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxySmartMapping>, never>,
  input: ViatomOxySmartDeviceOptions,
) {
  return pcOximetryDevice(
    mapping,
    snapshotOxySmart(input),
    oxySmartConfiguration,
  );
}
