import { pcOximetryDevice } from "../pc-oximetry/device.js";
import type {
  PcOximetryMapping,
  PcOximetrySignal,
  PcOximetryPpg,
} from "../pc-oximetry/device.js";
import { pc66Configuration, snapshotPc66 } from "./native.js";
import type { ViatomPc66DeviceOptions } from "./types.js";
export type ViatomPc66Mapping = PcOximetryMapping;
export type ViatomPc66Signal<K extends "oxygenSaturation" | "heartRate"> =
  PcOximetrySignal<K>;
export type ViatomPc66Ppg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export function viatomPc66Device<const M extends ViatomPc66Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPc66Mapping>, never>,
  input: ViatomPc66DeviceOptions,
) {
  return pcOximetryDevice(mapping, snapshotPc66(input), pc66Configuration);
}
