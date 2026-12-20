import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBp2NativeOptions, ViatomBp2Connection, ViatomBp2Reading, ViatomBp2Metadata } from "./native-types.js";
import type { ViatomBp2Wave, ViatomBp2Parameter } from "./types.js";
export interface ViatomBp2Mapping {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly bloodPressure?: true;
    readonly events?: true;
    readonly profile?: true;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export interface ViatomBp2HeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "ecg" | "pulse";
    /** No undocumented zero/FFFF invalid mask or HRV interval is invented. */
    readonly validity: "not-specified";
    readonly clockBasis: "host-receipt";
}
export type ViatomBp2BloodPressure = Extract<ViatomBp2Parameter, {
    kind: "bp-result";
}>;
type Reading = ViatomBp2Reading | {
    kind: "bp2-profile";
    profile: ViatomBp2Metadata;
};
type Data<K> = K extends "ecg" ? ViatomBp2Wave : K extends "heartRate" ? ViatomBp2HeartRate : K extends "bloodPressure" ? ViatomBp2BloodPressure : K extends "events" ? HealthEventBatch<ViatomBp2Reading> : ViatomBp2Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomBp2Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Selected familiar getters plus full native .api.connection(). All live getters consume one shared exclusive demand cursor.
 * BP getter yields type1 result only;ECG getter yields nonempty type2/3 waveform only. Profile consumes no command.
 */
export declare function viatomBp2Device<const M extends ViatomBp2Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomBp2Mapping>, never>, input: Omit<ViatomBp2NativeOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp2Connection, Reading, Routes<M>>;
export {};
