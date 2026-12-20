import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomVentilatorModel, ViatomVentilatorConnection, ViatomVentilatorDeviceOptions, ViatomVentilatorReading, ViatomVentilatorParameters, ViatomVentilatorMetadata } from "./types.js";
export interface ViatomVentilatorMapping {
    /** Explicit readonly parameter query. */ readonly respiration?: true;
    /** Query returns native HR,not PR;full correlated parameters retained. */ readonly heartRate?: true;
    readonly oxygenSaturation?: true;
    /** Passive reports/errors/raw waveform/event records. */ readonly events?: true;
    /** Static selected source/limits,no native info/serial query. */ readonly profile?: true;
}
export interface ViatomVentilatorHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly sourceField: "hr";
    readonly parameters: ViatomVentilatorParameters;
}
export interface ViatomVentilatorOxygen {
    readonly values: Uint16Array;
    readonly unit: "%";
    readonly parameters: ViatomVentilatorParameters;
}
type Reading<M extends ViatomVentilatorModel> = ViatomVentilatorReading | {
    readonly kind: "ventilator-profile";
    readonly profile: ViatomVentilatorMetadata<M>;
};
type Data<K, M extends ViatomVentilatorModel> = K extends "respiration" ? ViatomVentilatorParameters : K extends "heartRate" ? ViatomVentilatorHeartRate : K extends "oxygenSaturation" ? ViatomVentilatorOxygen : K extends "events" ? HealthEventBatch<ViatomVentilatorReading> : ViatomVentilatorMetadata<M>;
type Routes<S, M extends ViatomVentilatorModel> = {
    readonly [K in keyof S]: PullRoute<ViatomVentilatorConnection<M>, Reading<M>> & {
        select(r: Reading<M>): Data<K, M> | undefined;
    };
};
/** Familiar readonly getters with exact selected model/SDK hints. No feed/ventilation control or implicit polling. */
export declare function viatomVentilatorDevice<const S extends ViatomVentilatorMapping, const M extends ViatomVentilatorModel>(mapping: S & Record<Exclude<keyof S, keyof ViatomVentilatorMapping>, never>, input: ViatomVentilatorDeviceOptions<M>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomVentilatorConnection<M>, Reading<M>, Routes<S, M>>;
export {};
