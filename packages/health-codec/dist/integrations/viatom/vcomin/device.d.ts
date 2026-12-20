import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomVcominConnection, ViatomVcominDeviceOptions, ViatomVcominReading, ViatomVcominData, ViatomVcominMetadata } from "./types.js";
export interface ViatomVcominMapping {
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomVcominHeartRate {
    /** SDK publishes byte4 only;hr1Raw stays in parameters/raw,not combined or promoted to another subject/sample. */ readonly values: Uint8Array;
    readonly sourceField: "hr2Raw";
    readonly unit: "native-hr-byte";
    readonly parameters: ViatomVcominData;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: null;
}
type Reading = ViatomVcominReading | {
    readonly kind: "vcomin-profile";
    readonly profile: ViatomVcominMetadata;
};
type Data<K> = K extends "heartRate" ? ViatomVcominHeartRate : K extends "events" ? HealthEventBatch<ViatomVcominReading> : ViatomVcominMetadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomVcominConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar passive HR/events/profile;native .api.connection() retains both raw source HR bytes. */
export declare function viatomVcominDevice<const M extends ViatomVcominMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomVcominMapping>, never>, input: ViatomVcominDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomVcominConnection, Reading, Routes<M>>;
export {};
