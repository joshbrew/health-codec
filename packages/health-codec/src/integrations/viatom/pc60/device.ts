import { pcOximetryDevice } from "../pc-oximetry/device.js";
import type {
  PcOximetryMapping,
  PcOximetrySignal,
  PcOximetryPpg,
} from "../pc-oximetry/device.js";
import { pc60Configuration, snapshotPc60 } from "./native.js";
import type { ViatomPc60DeviceOptions } from "./types.js";
export type ViatomPc60Mapping = PcOximetryMapping;
export type ViatomPc60Signal<K extends "oxygenSaturation" | "heartRate"> =
  PcOximetrySignal<K>;
export type ViatomPc60Ppg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export function viatomPc60Device<const M extends ViatomPc60Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPc60Mapping>, never>,
  input: ViatomPc60DeviceOptions,
) {
  return pcOximetryDevice(mapping, snapshotPc60(input), pc60Configuration);
}
