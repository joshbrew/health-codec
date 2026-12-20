import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBpm188Options, ViatomBpm188Connection, ViatomBpm188Reading, ViatomBpm188Metadata, ViatomBpm188Record, ViatomBpm188Data } from "./types.js";
export interface ViatomBpm188Mapping {
    readonly pressure?: true;
    readonly bloodPressure?: true;
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomBpm188HeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "measurement-result";
    readonly validity: "not-specified";
    readonly clockBasis: "device-civil";
    readonly calendar: ViatomBpm188Record["calendar"];
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomBpm188Reading | {
    readonly kind: "bpm188-profile";
    readonly profile: ViatomBpm188Metadata & {
        readonly selectedDeviceUserId: 0 | 1;
    };
};
type Data<K> = K extends "pressure" ? Extract<ViatomBpm188Data, {
    kind: "pressure";
}> : K extends "bloodPressure" ? ViatomBpm188Record : K extends "heartRate" ? ViatomBpm188HeartRate : K extends "events" ? HealthEventBatch<ViatomBpm188Reading> : ViatomBpm188Metadata & {
    readonly selectedDeviceUserId: 0 | 1;
};
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomBpm188Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar live getters;results are explicitly filtered by native user bank in BOTH common data and raw output.
 * Pressure/state/error carry no user ID;the host must establish the active participant. One shared live cursor,no replay.
 */
export declare function viatomBpm188Device<const M extends ViatomBpm188Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomBpm188Mapping>, never>, input: Omit<ViatomBpm188Options, "signal"> & {
    readonly deviceUserId: 0 | 1;
}): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBpm188Connection, Reading, Routes<M>>;
export {};
