import type * as Shared from "../pc-oximetry/types.js";
/** Explicit manufacturer model selections;not physical acceptance claims. */
export type ViatomOxySmartModel = "OxySmart";
export type ViatomOxySmartInfo = Shared.PcOximetryInfo;
export type ViatomOxySmartParameters = Shared.PcOximetryParameters;
export type ViatomOxySmartWave = Shared.PcOximetryWave;
export type ViatomOxySmartWorkingStatus = Shared.PcOximetryWorkingStatus;
export type ViatomOxySmartOpticalFrequency = Shared.PcOximetryOpticalFrequency;
export type ViatomOxySmartData = Shared.PcOximetryData;
export type ViatomOxySmartClose = Shared.PcOximetryClose;
export type ViatomOxySmartFrame = Shared.PcOximetryFrame<"oxysmart">;
export type ViatomOxySmartReading = Shared.PcOximetryReading<"oxysmart">;
export type ViatomOxySmartMetadata = Shared.PcOximetryMetadata<
  "oxysmart-sdk139",
  ViatomOxySmartModel,
  "oxysmart"
>;
export type ViatomOxySmartReply<
  D extends ViatomOxySmartData = ViatomOxySmartData,
> = Shared.PcOximetryReply<D, "oxysmart">;
export type ViatomOxySmartConnection = Shared.PcOximetryConnection<
  "oxysmart-sdk139",
  ViatomOxySmartModel,
  "oxysmart"
>;
/** Selected OxySmart model14 uses F0 INFO plus native serial reply,both exact full-body pins required. */
export type ViatomOxySmartOptions = Shared.PcOximetryOptions<
  "oxysmart-sdk139",
  ViatomOxySmartModel
> & { readonly expectedSerialPayload: Uint8Array };
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type ViatomOxySmartDeviceOptions = WithoutSignal<ViatomOxySmartOptions>;
