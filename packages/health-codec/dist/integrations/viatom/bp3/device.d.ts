import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBp2Mapping, ViatomBp2HeartRate, ViatomBp2BloodPressure } from "../bp2/device.js";
import type { ViatomBp3Wave } from "./types.js";
import type { ViatomBp3NativeOptions, ViatomBp3Connection, ViatomBp3Reading, ViatomBp3Metadata } from "./types.js";
export interface ViatomBp3Mapping extends ViatomBp2Mapping {
    readonly pressure?: true;
}
export interface ViatomBp3Pressure {
    readonly pressureRaw: number;
    readonly sdkPressure: number;
    readonly pressureUnit: "native";
    readonly phase: "bp-measuring" | "bp-result" | "bp-ecg-measuring";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomBp3Reading | {
    kind: "bp3-profile";
    profile: ViatomBp3Metadata;
};
type Data<K> = K extends "pressure" ? ViatomBp3Pressure : K extends "ecg" ? ViatomBp3Wave : K extends "heartRate" ? ViatomBp2HeartRate : K extends "bloodPressure" ? ViatomBp2BloodPressure : K extends "events" ? HealthEventBatch<ViatomBp3Reading> : ViatomBp3Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomBp3Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected getters;all live families share one exclusive demand cursor. Full native commands/frames remain on .api.connection(). */
export declare function viatomBp3Device<const M extends ViatomBp3Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomBp3Mapping>, never>, input: Omit<ViatomBp3NativeOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp3Connection, Reading, Routes<M>>;
export {};
