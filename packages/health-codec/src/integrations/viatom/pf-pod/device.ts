import { pcOximetryDevice } from "../pc-oximetry/device.js";
import type {
  PcOximetryMapping,
  PcOximetrySignal,
  PcOximetryPpg,
} from "../pc-oximetry/device.js";
import { pfPodConfiguration, snapshotPfPod } from "./native.js";
import type { ViatomPfPodDeviceOptions } from "./types.js";
export type ViatomPfPodMapping = PcOximetryMapping;
export type ViatomPfPodSignal<K extends "oxygenSaturation" | "heartRate"> =
  PcOximetrySignal<K>;
export type ViatomPfPodPpg = PcOximetryPpg;
/** Selected SpO2,pulse,PPG,event/profile methods,full correlated native data and .api tools. */
export function viatomPfPodDevice<const M extends ViatomPfPodMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPfPodMapping>, never>,
  input: ViatomPfPodDeviceOptions,
) {
  return pcOximetryDevice(mapping, snapshotPfPod(input), pfPodConfiguration);
}
