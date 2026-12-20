import type {
  ViatomOptions,
  ViatomConnection,
  ViatomMetadata,
} from "../types.js";
import type { viatomOxy2ModelProfiles } from "./profiles.js";
export type ViatomOxy2Model = keyof typeof viatomOxy2ModelProfiles;
/** Selected demand A5/E8FB session. File preparation remains an explicit native/host-selected workflow,not inferred from model label. */
export interface ViatomOxy2ModelOptions<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends Omit<
  ViatomOptions,
  | "family"
  | "expectedSerial"
  | "expectedInfo"
  | "expectedInfoPayload"
  | "waveform"
  | "hid"
> {
  readonly profile: "oxy2-models-sdk139";
  /** Exact registry label;SDK model ID does not substitute for native identity. */
  readonly model: M;
  /** Independently known full native E1 INFO payload. Stable hardware,version,branch,file/device/protocol and serial fields are checked;calendar/packet/reserved fields may change. */
  readonly expectedInfoPayload: Uint8Array;
}
export type ViatomOxy2ModelDeviceOptions<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> = Omit<ViatomOxy2ModelOptions<M>, "signal">;
export interface ViatomOxy2ModelMetadata<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends ViatomMetadata<"oxy2"> {
  readonly profile: "oxy2-models-sdk139";
  readonly model: M;
  readonly sdkModelId: (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"];
  readonly radio: "e8fb";
  readonly identity: "selected-link-and-stable-binary-info";
}
/** Familiar native demand/config/battery/raw-optical/file tools plus literal selected model hints. */
export interface ViatomOxy2ModelConnection<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends ViatomConnection<"oxy2"> {
  metadata(): ViatomOxy2ModelMetadata<M>;
}
