import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomAirBpOptions, ViatomAirBpConnection, ViatomAirBpReading, ViatomAirBpMetadata, ViatomAirBpPressure, ViatomAirBpResult } from "./types.js";
export interface ViatomAirBpMapping {
    readonly pressure?: true;
    readonly bloodPressure?: true;
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomAirBpHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "measurement-result";
    readonly validity: "not-specified";
    readonly clockBasis: "device-civil";
    readonly calendar: ViatomAirBpResult["calendar"];
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomAirBpReading | {
    kind: "airbp-profile";
    profile: ViatomAirBpMetadata;
};
type Data<K> = K extends "pressure" ? ViatomAirBpPressure : K extends "bloodPressure" ? ViatomAirBpResult : K extends "heartRate" ? ViatomAirBpHeartRate : K extends "events" ? HealthEventBatch<ViatomAirBpReading> : ViatomAirBpMetadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomAirBpConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected pressure/BP/result-pulse/events/profile getters on one passive device cursor.
 * getBloodPressure waits for a NEW native result,never starts a measurement or substitutes current cuff pressure.
 * Other packet types skipped by one getter are counted;use events/native read to retain every message.
 */
export declare function viatomAirBpDevice<const M extends ViatomAirBpMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomAirBpMapping>, never>, input: Omit<ViatomAirBpOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomAirBpConnection, Reading, Routes<M>>;
export {};
