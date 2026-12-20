import type * as Shared from "../pc-oximetry/types.js";
/** Explicit manufacturer model selections;not physical acceptance claims. */
export type ViatomPc60Model =
  | "PC-60FW"
  | "PC-60NW-1"
  | "PC-60NW_SN"
  | "PC-60NW"
  | "PC-60NW_BLE"
  | "PC-60NW-WPS";
export type ViatomPc60Info = Shared.PcOximetryInfo;
export type ViatomPc60Parameters = Shared.PcOximetryParameters;
export type ViatomPc60Wave = Shared.PcOximetryWave;
export type ViatomPc60WorkingStatus = Shared.PcOximetryWorkingStatus;
export type ViatomPc60OpticalFrequency = Shared.PcOximetryOpticalFrequency;
export type ViatomPc60Data = Shared.PcOximetryData;
export type ViatomPc60Close = Shared.PcOximetryClose;
export type ViatomPc60Frame = Shared.PcOximetryFrame<"pc60">;
export type ViatomPc60Reading = Shared.PcOximetryReading<"pc60">;
export type ViatomPc60Metadata = Shared.PcOximetryMetadata<
  "pc60-sdk139",
  ViatomPc60Model,
  "pc60"
>;
export type ViatomPc60Reply<D extends ViatomPc60Data = ViatomPc60Data> =
  Shared.PcOximetryReply<D, "pc60">;
export type ViatomPc60Connection = Shared.PcOximetryConnection<
  "pc60-sdk139",
  ViatomPc60Model,
  "pc60"
>;
/** Full INFO pin always required;F0 FW/NW-1 also require native serial bytes. */
export type ViatomPc60Options = Shared.PcOximetryOptions<
  "pc60-sdk139",
  ViatomPc60Model
> &
  (
    | {
        readonly model: "PC-60FW" | "PC-60NW-1";
        readonly expectedSerialPayload: Uint8Array;
      }
    | {
        readonly model: Exclude<ViatomPc60Model, "PC-60FW" | "PC-60NW-1">;
        readonly expectedSerialPayload?: never;
      }
  );
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type ViatomPc60DeviceOptions = WithoutSignal<ViatomPc60Options>;
