import { type ViatomOptions, type ViatomClassicIdentity } from "./types.js";
/** Internal selected classic binding contract shared by model and explicitly selected radio facades. */
export interface ViatomClassicBindingOptions extends Omit<ViatomOptions, "family" | "expectedSerial" | "expectedInfo" | "hid" | "fileAccess" | "expectedInfoPayload"> {
    readonly expectedInfo: ViatomClassicIdentity;
}
export declare function snapshotViatomClassicBinding(input: ViatomClassicBindingOptions): ViatomClassicBindingOptions;
