import type * as Shared from "../pc-oximetry/types.js";
/** Explicit manufacturer model selections;not physical acceptance claims. */
export type ViatomPc66Model = "PC-66B" | "PC66B-VE";
export type ViatomPc66Info = Shared.PcOximetryInfo;
export type ViatomPc66Parameters = Shared.PcOximetryParameters;
export type ViatomPc66Wave = Shared.PcOximetryWave;
export type ViatomPc66WorkingStatus = Shared.PcOximetryWorkingStatus;
export type ViatomPc66OpticalFrequency = Shared.PcOximetryOpticalFrequency;
export type ViatomPc66Data = Shared.PcOximetryData;
export type ViatomPc66Close = Shared.PcOximetryClose;
export type ViatomPc66Frame = Shared.PcOximetryFrame<"pc66">;
export type ViatomPc66Reading = Shared.PcOximetryReading<"pc66">;
export type ViatomPc66Metadata = Shared.PcOximetryMetadata<
  "pc66-sdk139",
  ViatomPc66Model,
  "pc66"
>;
export type ViatomPc66Reply<D extends ViatomPc66Data = ViatomPc66Data> =
  Shared.PcOximetryReply<D, "pc66">;
export type ViatomPc66Connection = Shared.PcOximetryConnection<
  "pc66-sdk139",
  ViatomPc66Model,
  "pc66"
>;
/** PC-66B and PC66B-VE use F0 INFO plus native serial reply,both exact full-body pins required. */
export type ViatomPc66Options = Shared.PcOximetryOptions<
  "pc66-sdk139",
  ViatomPc66Model
> & { readonly expectedSerialPayload: Uint8Array };
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type ViatomPc66DeviceOptions = WithoutSignal<ViatomPc66Options>;
