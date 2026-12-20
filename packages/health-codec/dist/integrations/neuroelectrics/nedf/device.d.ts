import { type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import type { NeuroelectricsNedfDeviceOptions, NeuroelectricsNedfConnection, NeuroelectricsNedfReading, NeuroelectricsNedfEeg, NeuroelectricsNedfMotion, NeuroelectricsNedfCalibration } from "./types.js";
/** Preserves ADC counts. Physical values,when explicitly requested,are additional Float64 arrays with their caller-supplied calibration. */
export declare function neuroelectricsNedfEeg(r: NeuroelectricsNedfReading, input?: NeuroelectricsNedfCalibration, maxBytes?: number): NeuroelectricsNedfEeg;
/** Every nonzero unsigned source marker word becomes an event,including held values. Source sample index is used;header start time is never expanded into alleged stored timestamps. */
export declare function neuroelectricsNedfEvents(r: NeuroelectricsNedfReading, maxEvents?: number): readonly HealthEvent[];
export declare function neuroelectricsNedfMotion(r: NeuroelectricsNedfReading): NeuroelectricsNedfMotion;
/** One owned finite cursor using the canonical deadline/abort/late-open file lifecycle. Readiness reads only the header and checks exact declared file length. */
export declare function connectNeuroelectricsNedf<Input>(input: Input, settings: NeuroelectricsNedfDeviceOptions<Input, boolean>, signal: AbortSignal): NeuroelectricsNedfConnection;
type Route<D> = PullRoute<NeuroelectricsNedfConnection, NeuroelectricsNedfReading> & {
    select(r: NeuroelectricsNedfReading): D;
};
export type NeuroelectricsNedfRoutes<M extends boolean> = {
    readonly eeg: Route<NeuroelectricsNedfEeg>;
    readonly events: Route<readonly HealthEvent[]>;
} & (M extends true ? {
    readonly accelerometer: Route<NeuroelectricsNedfMotion>;
} : {});
/** Finite common EEG/events and explicitly selected motion;all getters/streams advance one shared cursor. Raw stimulation logs and every native word remain available regardless of selected getters. */
export declare function neuroelectricsNedfDevice<Input, const M extends boolean = false>(settings: NeuroelectricsNedfDeviceOptions<Input, M> & {
    readonly maxEvents?: number;
}): import("../../../api/pull.js").PullDeviceDefinition<Input, NeuroelectricsNedfConnection, NeuroelectricsNedfReading, NeuroelectricsNedfRoutes<M>>;
export {};
