import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBp2Mapping, ViatomBp2HeartRate, ViatomBp2BloodPressure } from "../bp2/device.js";
import type { ViatomBp2Wave } from "../bp2/types.js";
import type { ViatomBp2wNativeOptions, ViatomBp2wConnection, ViatomBp2wReading, ViatomBp2wMetadata } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomBp2wReading | {
    kind: "bp2w-profile";
    profile: ViatomBp2wMetadata;
};
type Data<K> = K extends "ecg" ? ViatomBp2Wave : K extends "heartRate" ? ViatomBp2HeartRate : K extends "bloodPressure" ? ViatomBp2BloodPressure : K extends "events" ? HealthEventBatch<ViatomBp2wReading> : ViatomBp2wMetadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomBp2wConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected getters;all live families share one exclusive demand cursor. Full native commands/frames remain on .api.connection(). */
export declare function viatomBp2wDevice<const M extends ViatomBp2Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomBp2Mapping>, never>, input: Omit<ViatomBp2wNativeOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp2wConnection, Reading, Routes<M>>;
export {};
