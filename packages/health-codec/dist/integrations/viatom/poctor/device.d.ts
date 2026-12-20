import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPoctorDeviceOptions, ViatomPoctorConnection, ViatomPoctorReading, ViatomPoctorGlucose, ViatomPoctorMetadata } from "./types.js";
export interface ViatomPoctorMapping {
    readonly glucose?: true;
    readonly events?: true;
    readonly profile?: true;
}
type Reading = ViatomPoctorReading | {
    readonly kind: "poctor-profile";
    readonly source: ViatomPoctorDeviceOptions["source"];
    readonly profile: ViatomPoctorMetadata;
};
type Data<K> = K extends "glucose" ? ViatomPoctorGlucose : K extends "events" ? HealthEventBatch<ViatomPoctorReading> : ViatomPoctorMetadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomPoctorConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar passive glucose/events/profile getters. Native .api.connection().read() retains all analytes and opaque records on the same FIFO. */
export declare function viatomPoctorDevice<const M extends ViatomPoctorMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPoctorMapping>, never>, input: ViatomPoctorDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPoctorConnection, Reading, Routes<M>>;
export {};
