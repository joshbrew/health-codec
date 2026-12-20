import type * as Shared from "../pc-oximetry/types.js";
/** Explicit manufacturer model selections;not physical acceptance claims. */
export type ViatomPfPodModel =
  | "POD-2B"
  | "POD-1"
  | "PF-10"
  | "PF-20"
  | "S5W"
  | "S6W"
  | "S7W"
  | "S7BW"
  | "S6W1"
  | "PF-10AW"
  | "PF-10AW1"
  | "PF-10BW"
  | "PF-10BW1"
  | "PF-20AW"
  | "PF-20B"
  | "POD-1W-WU"
  | "S5W-VU";
export type ViatomPfPodInfo = Shared.PcOximetryInfo;
export type ViatomPfPodParameters = Shared.PcOximetryParameters;
export type ViatomPfPodWave = Shared.PcOximetryWave;
export type ViatomPfPodWorkingStatus = Shared.PcOximetryWorkingStatus;
export type ViatomPfPodOpticalFrequency = Shared.PcOximetryOpticalFrequency;
export type ViatomPfPodData = Shared.PcOximetryData;
export type ViatomPfPodClose = Shared.PcOximetryClose;
export type ViatomPfPodFrame = Shared.PcOximetryFrame<"pf-pod">;
export type ViatomPfPodReading = Shared.PcOximetryReading<"pf-pod">;
export type ViatomPfPodMetadata = Shared.PcOximetryMetadata<
  "pf-pod-sdk139",
  ViatomPfPodModel,
  "pf-pod"
>;
export type ViatomPfPodReply<D extends ViatomPfPodData = ViatomPfPodData> =
  Shared.PcOximetryReply<D, "pf-pod">;
export type ViatomPfPodConnection = Shared.PcOximetryConnection<
  "pf-pod-sdk139",
  ViatomPfPodModel,
  "pf-pod"
>;
/** All selected classic PF/POD policies use F0 INFO plus native serial reply,both exact full-body pins required. */
export type ViatomPfPodOptions = Shared.PcOximetryOptions<
  "pf-pod-sdk139",
  ViatomPfPodModel
> & { readonly expectedSerialPayload: Uint8Array };
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type ViatomPfPodDeviceOptions = WithoutSignal<ViatomPfPodOptions>;
