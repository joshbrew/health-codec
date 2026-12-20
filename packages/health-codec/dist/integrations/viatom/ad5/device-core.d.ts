import { type PullRoute, type PullDeviceDefinition } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomAd5Connection, ViatomAd5Data, ViatomAd5SessionOptions, ViatomAd5SessionProfile, ViatomAd5ProfileMetadata, ViatomAd5Reading } from "./types.js";
export interface ViatomAd5Mapping {
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomAd5HeartRate {
    /** Two correlated channel bytes,not two time samples. No interpolation/filtering/channel-role guess. */
    readonly values: Uint8Array;
    readonly channels: readonly ["hr1", "hr2"];
    readonly unit: "native-hr-byte";
    readonly parameters: ViatomAd5Data;
    readonly clockBasis: "host-receipt";
    readonly continuity: "not-established";
}
type Reading<P extends ViatomAd5SessionProfile> = ViatomAd5Reading | {
    readonly kind: "ad5-profile";
    readonly profile: ViatomAd5ProfileMetadata<P>;
};
type Data<K, P extends ViatomAd5SessionProfile> = K extends "heartRate" ? ViatomAd5HeartRate : K extends "events" ? HealthEventBatch<ViatomAd5Reading> : ViatomAd5ProfileMetadata<P>;
type Routes<M, P extends ViatomAd5SessionProfile> = {
    readonly [K in keyof M]: PullRoute<ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>, Reading<P>> & {
        select(r: Reading<P>): Data<K, P> | undefined;
    };
};
/** Named return contract keeps the selected profile parameter in public wrapper declarations. */
export type ViatomAd5DeviceDefinition<M extends ViatomAd5Mapping, P extends ViatomAd5SessionProfile> = PullDeviceDefinition<Record<string, never>, ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>, Reading<P>, Routes<M, P>>;
/** Familiar HR/events/profile over one cursor. Native .api.connection() provides full reports and deliberate stream controls. */
export declare function createAd5Device<const M extends ViatomAd5Mapping, const P extends ViatomAd5SessionProfile>(mapping: M & Record<Exclude<keyof M, keyof ViatomAd5Mapping>, never>, input: Omit<ViatomAd5SessionOptions, "signal"> & {
    readonly profile: P["profile"];
}, policy: P): ViatomAd5DeviceDefinition<M, P>;
export {};
