import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBs1DeviceOptions, ViatomBs1Connection, ViatomBs1Reading, ViatomBs1Realtime, ViatomBs1Metadata } from "./types.js";
export interface ViatomBs1Mapping {
    /** Explicit one-shot live0x02 query; full correlated posture/flags/battery/source counters retained. */ readonly respiration?: true;
    /** Same0x02 query, Celsius projection plus complete original data. */ readonly temperature?: true;
    /** Passive complete native responses, errors and unknown reports; no polling. */ readonly events?: true;
    /** Selected link/profile/limits only; no serial query or authenticated identity claim. */ readonly profile?: true;
}
export interface ViatomBs1Temperature {
    readonly values: Float64Array;
    readonly unit: "Cel";
    readonly realtime: ViatomBs1Realtime;
}
type Reading = ViatomBs1Reading | {
    readonly kind: "bbsm-bs1-profile";
    readonly profile: ViatomBs1Metadata;
};
type Data<K> = K extends "respiration" ? ViatomBs1Realtime : K extends "temperature" ? ViatomBs1Temperature : K extends "events" ? HealthEventBatch<ViatomBs1Reading> : ViatomBs1Metadata;
type Routes<S> = {
    readonly [K in keyof S]: PullRoute<ViatomBs1Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected getters and complete native tools at .api.connection(); no implicit polling or clock writes. */
export declare function viatomBs1Device<const S extends ViatomBs1Mapping>(mapping: S & Record<Exclude<keyof S, keyof ViatomBs1Mapping>, never>, input: ViatomBs1DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBs1Connection, Reading, Routes<S>>;
export {};
