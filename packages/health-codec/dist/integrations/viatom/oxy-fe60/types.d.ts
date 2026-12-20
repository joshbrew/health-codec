import type { ViatomClassicBindingOptions } from "../classic-binding.js";
import type { ViatomConnection, ViatomMetadata, ViatomClassicIdentity } from "../types.js";
import type { ViatomOxyModel } from "../oxy-models/types.js";
import type { viatomOxyModelProfiles } from "../oxy-models/profiles.js";
import type { viatomFe60Gatt } from "./native.js";
/** Explicit classic AA/55 FE60 route. The model label/UUID does not infer a shipping firmware's protocol edition. See docs/home-health/viatom/oximetry/VIATOM-OXY-FE60.md. */
export interface ViatomFe60Options<M extends ViatomOxyModel = ViatomOxyModel> extends ViatomClassicBindingOptions {
    /** Fixes classic INFO14/parameters17/wave1B/raw-optical1C and files03..05 over FE60/61/62; no A5 or service fallback. */
    readonly profile: "oxy-classic-fe60-sdk139";
    /** Exact SDK registry label from the shared classic model table, not an inferred native INFO Model value. Firmware compatibility must be established independently. */
    readonly model: M;
}
export type ViatomFe60DeviceOptions<M extends ViatomOxyModel = ViatomOxyModel> = Omit<ViatomFe60Options<M>, "signal">;
export interface ViatomFe60Metadata<M extends ViatomOxyModel = ViatomOxyModel> extends ViatomMetadata<"oxy"> {
    readonly profile: "oxy-classic-fe60-sdk139";
    readonly model: M;
    readonly sdkModelId: (typeof viatomOxyModelProfiles)[M]["sdkModelId"];
    readonly radio: "fe60";
    readonly sdkTransportType: 1;
    readonly gatt: typeof viatomFe60Gatt;
    readonly expectedInfo: ViatomClassicIdentity;
    readonly identity: "selected-link-and-stable-native-info";
}
/** All canonical classic INFO/parameter/wave/raw-PPG/native-file tools, with exact selected radio/model hints. Raw bytes, invalid flags and host-receipt clocks retain their canonical meanings. */
export interface ViatomFe60Connection<M extends ViatomOxyModel = ViatomOxyModel> extends ViatomConnection<"oxy"> {
    metadata(): ViatomFe60Metadata<M>;
}
