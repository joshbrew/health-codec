import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPf10Aw1DeviceOptions, ViatomPf10Aw1Connection, ViatomPf10Aw1Reading, ViatomPf10Aw1Metadata, ViatomPf10Aw1Parameters, ViatomPf10Aw1Wave } from "./types.js";
export interface ViatomPf10Aw1Mapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomPf10Aw1Signal<K extends "oxygenSaturation" | "heartRate"> {
    readonly values: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly parameters: ViatomPf10Aw1Parameters;
    readonly validity: "not-specified";
    readonly clockBasis: "host-receipt";
    readonly sampleRateHz: null;
}
export interface ViatomPf10Aw1Ppg extends ViatomPf10Aw1Wave {
    readonly startIndex: number;
    readonly clockBasis: "host-retained-sample-index";
    readonly continuity: "not-established";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = ViatomPf10Aw1Reading | {
    readonly kind: "pf10aw1-profile";
    readonly profile: ViatomPf10Aw1Metadata;
};
type Data<K> = K extends "oxygenSaturation" | "heartRate" ? ViatomPf10Aw1Signal<K> : K extends "ppg" ? ViatomPf10Aw1Ppg : K extends "events" ? HealthEventBatch<ViatomPf10Aw1Reading> : ViatomPf10Aw1Metadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPf10Aw1Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Selected familiar getters over one passive queue. Read one correlated parameters object for simultaneous SpO2/pulse/PI.
 * Native tools are available through .api.connection();no duplicate cached getter queues or autonomous polling.
 */
export declare function viatomPf10Aw1Device<const M extends ViatomPf10Aw1Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomPf10Aw1Mapping>, never>, input: ViatomPf10Aw1DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPf10Aw1Connection, Reading, Routes<M>>;
export {};
