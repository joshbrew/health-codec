import { type PullRoute } from "../../../api/pull.js";
import type { ViatomEr1Axis, ViatomEr1AxisReading } from "./axis.js";
import type { ViatomMonitorFamily, ViatomMonitorWave } from "./monitor-types.js";
import type { ViatomEcgFamily, ViatomEcgOptions, ViatomEcgConnection, ViatomEcgReading, ViatomEcgProfileReading, ViatomEcgWave, ViatomEcgMetadata } from "./types.js";
interface ViatomEcgMappingBase {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly activity?: true;
    readonly profile?: true;
}
export type ViatomEcgMapping<F extends ViatomEcgFamily = ViatomEcgFamily> = ViatomEcgMappingBase & (F extends ViatomMonitorFamily ? {
    readonly oxygenSaturation?: true;
    readonly temperature?: true;
    readonly respiration?: true;
} : Record<never, never>) & (F extends "er1" ? {
    readonly accelerometer?: true;
} : Record<never, never>);
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<F extends ViatomEcgFamily, P extends ViatomEcgMetadata<F>> = ViatomEcgReading<F> | ViatomEcgProfileReading<F, P> | (F extends "er1" ? ViatomEr1AxisReading : never);
export type ViatomEcgData<K, F extends ViatomEcgFamily, P extends ViatomEcgMetadata<F> = ViatomEcgMetadata<F>> = K extends "accelerometer" ? ViatomEr1Axis : K extends "ecg" ? F extends ViatomMonitorFamily ? ViatomMonitorWave : ViatomEcgWave : K extends "heartRate" ? {
    readonly values: Uint16Array;
    readonly invalid: Uint8Array;
    readonly unit: "bpm";
    readonly clockBasis: "host-receipt";
} : K extends "oxygenSaturation" ? {
    readonly values: Uint8Array;
    readonly unit: "%";
    readonly sensorStatus: number;
    readonly clockBasis: "host-receipt";
} : K extends "temperature" ? {
    readonly values: Float64Array;
    readonly rawValues: Uint16Array;
    readonly unit: "degC";
    readonly present: boolean;
    readonly clockBasis: "host-receipt";
} : K extends "respiration" ? {
    readonly values: Uint16Array;
    readonly unit: "breaths/min";
    readonly clockBasis: "host-receipt";
} : K extends "profile" ? P : ViatomEcgReading<F>;
export type ViatomEcgRoutes<M, F extends ViatomEcgFamily, C extends ViatomEcgConnection<F> = ViatomEcgConnection<F>, P extends ViatomEcgMetadata<F> = ViatomEcgMetadata<F>> = {
    readonly [K in Keys<M>]: PullRoute<C, Reading<F, P>> & {
        select(r: Reading<F, P>): ViatomEcgData<K, F, P> | undefined;
    };
};
/** Familiar selected getters plus native .api.connection(). One exclusive demand cursor;monitor vitals and preserved/explicitly decoded ECG share the same native reading. */
export declare function viatomEcgLiveDevice<const M extends ViatomEcgMapping<F>, const F extends ViatomEcgFamily, C extends ViatomEcgConnection<F> & {
    metadata(): P;
}, P extends ViatomEcgMetadata<F>>(mapping: M & Record<Exclude<keyof M, keyof ViatomEcgMapping<F>>, never>, input: Omit<ViatomEcgOptions<F>, "signal"> & {
    readonly family: F;
}, connect: (prepared: Omit<ViatomEcgOptions<F>, "signal"> & {
    readonly family: F;
}, signal: AbortSignal) => C): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading<F, P>, ViatomEcgRoutes<M, F, C, P>>;
export {};
