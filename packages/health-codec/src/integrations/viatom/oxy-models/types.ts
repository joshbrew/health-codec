import type {
  ViatomOptions,
  ViatomMetadata,
  ViatomConnection,
  ViatomClassicIdentity,
} from "../types.js";
import type { viatomOxyModelProfiles } from "./profiles.js";
export type ViatomOxyModel = keyof typeof viatomOxyModelProfiles;
/** Select a reviewed classic model plus independently known stable native identity.
 * Family/GATT are fixed by this classic profile;newer A5/FE60/encrypted editions are not auto-selected.
 */
export interface ViatomOxyModelOptions<
  M extends ViatomOxyModel = ViatomOxyModel,
> extends Omit<
  ViatomOptions,
  "family" | "expectedSerial" | "expectedInfo" | "hid" | "fileAccess"
> {
  readonly profile: "oxy-classic-models-sdk139";
  readonly model: M;
  readonly expectedInfo: ViatomClassicIdentity;
}
export type ViatomOxyModelDeviceOptions<
  M extends ViatomOxyModel = ViatomOxyModel,
> = Omit<ViatomOxyModelOptions<M>, "signal">;
export interface ViatomOxyModelMetadata<
  M extends ViatomOxyModel = ViatomOxyModel,
> extends ViatomMetadata<"oxy"> {
  readonly profile: "oxy-classic-models-sdk139";
  readonly model: M;
  readonly sdkModelId: (typeof viatomOxyModelProfiles)[M]["sdkModelId"];
  readonly expectedInfo: ViatomClassicIdentity;
  readonly identity: "selected-link-and-stable-native-info";
}
/** Same canonical classic Oxy native methods and raw data,with concrete selected-model metadata. */
export interface ViatomOxyModelConnection<
  M extends ViatomOxyModel = ViatomOxyModel,
> extends ViatomConnection<"oxy"> {
  metadata(): ViatomOxyModelMetadata<M>;
}
