import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomBiolandDeviceOptions, ViatomBiolandConnection, ViatomBiolandReading, ViatomBiolandGlucose, ViatomBiolandData, ViatomBiolandMetadata } from "./types.js";
export interface ViatomBiolandMapping {
    readonly glucose?: true;
    readonly events?: true;
    readonly profile?: true;
}
/** A source no-data report remains a typed variant;never a zero or missing glucose value. */
export type ViatomBiolandGlucoseResult = ViatomBiolandGlucose | Extract<ViatomBiolandData, {
    kind: "no-data";
}>;
type Reading = ViatomBiolandReading | {
    readonly kind: "bioland-profile";
    readonly source: ViatomBiolandDeviceOptions["source"];
    readonly profile: ViatomBiolandMetadata;
};
type Data<K> = K extends "glucose" ? ViatomBiolandGlucoseResult : K extends "events" ? HealthEventBatch<ViatomBiolandReading> : ViatomBiolandMetadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomBiolandConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar selected passive getGlucose/events/profile with full native .api.connection() tools. One FIFO;getters never generate a clock or command. */
export declare function viatomBiolandDevice<const M extends ViatomBiolandMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomBiolandMapping>, never>, input: ViatomBiolandDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBiolandConnection, Reading, Routes<M>>;
export {};
