import type {
  ViatomAutomaticOptions,
  ViatomAutomaticConnection,
  ViatomAutomaticMetadata,
  ViatomAutomaticInfo,
  ViatomAutomaticReading,
  ViatomAutomaticFrame,
} from "../../oxy-auto/types.js";
import type { ViatomAutomaticMapping } from "../../oxy-auto/device.js";
import type { ViatomOxy2Model } from "../types.js";
import type { viatomOxy2ModelProfiles } from "../profiles.js";
/** Selected E8FB plaintext push workflow. Independent from demand/file preparation;no automatic auth,cipher or clock writes. */
export interface ViatomOxy2AutomaticOptions<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends ViatomAutomaticOptions<"oxy2-automatic-sdk139-plaintext", M> {}
export interface ViatomOxy2AutomaticMetadata<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends ViatomAutomaticMetadata<
  "oxy2-automatic-sdk139-plaintext",
  M,
  (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"],
  "oxy2"
> {}
/** Explicit full-mask control,stable INFO refresh and nonblocking bounded FIFO;read returns all typed/native/raw feed fields. */
export interface ViatomOxy2AutomaticConnection<
  M extends ViatomOxy2Model = ViatomOxy2Model,
> extends ViatomAutomaticConnection<
  "oxy2-automatic-sdk139-plaintext",
  M,
  (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"],
  "oxy2"
> {}
export interface ViatomOxy2AutomaticInfo extends ViatomAutomaticInfo<"oxy2"> {}
export interface ViatomOxy2AutomaticReading extends ViatomAutomaticReading<"oxy2"> {}
export type ViatomOxy2AutomaticFrame = ViatomAutomaticFrame<"oxy2">;
/** Only selected common getters appear. Feed enable remains an explicit full-mask choice;mapping alone never writes to the device. */
export interface ViatomOxy2AutomaticMapping extends ViatomAutomaticMapping {}
