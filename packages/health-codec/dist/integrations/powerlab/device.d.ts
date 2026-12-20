import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { HealthEvent, HealthPayload, HealthEventBatch } from "../../api/types.js";
import { type LabChartMapping, type LabChartMetric, type LabChartConnection, type LabChartReading, type LabChartEventReading, type LabChartNativeEvent } from "./types.js";
export declare const labChartInteger: (n: number, min?: number, max?: number) => number;
/** Immutable host metric selections; no channel-name/unit inference. */
export declare function validateLabChartMapping(mapping: LabChartMapping): (readonly [string, Readonly<{
    channelNumber: number;
    label?: string;
    unit?: string;
}>[]])[];
export interface LabChartWaveform<M extends LabChartMetric = LabChartMetric> {
    readonly metric: M;
    readonly source: LabChartReading["source"];
    readonly recordNumber: number;
    readonly requestedTickRange: {
        readonly startTick: number;
        readonly tickCount: number;
    };
    readonly secondsPerTick: number;
    readonly valueGrid: "native-COM-return-order";
    readonly acquisitionTime: "not-provided";
    readonly done: boolean;
    readonly channels: readonly {
        readonly channelNumber: number;
        readonly values: Float64Array;
        readonly label?: string;
        readonly unit?: string;
    }[];
}
type Keys<M extends LabChartMapping> = {
    [K in keyof M & LabChartMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & LabChartMetric];
type Reading = LabChartReading | LabChartEventReading;
type Route<C, D> = PullRoute<C, Reading> & {
    select(r: Reading): D | undefined;
};
export type LabChartRoutes<M extends LabChartMapping, E extends boolean, C> = {
    readonly [K in Keys<M>]: Route<C, LabChartWaveform<K>>;
} & ([E] extends [true] ? {
    readonly events: Route<C, HealthEventBatch<LabChartNativeEvent>>;
} : {});
type NativeResult<F, R> = F extends (...args: infer A) => Promise<HealthPayload<infer D, unknown, infer S>> ? (...args: A) => Promise<HealthPayload<D, R, S>> : F extends (...args: infer A) => AsyncGenerator<HealthPayload<infer D, unknown, infer S>> ? (...args: A) => AsyncGenerator<HealthPayload<D, R, S>> : F;
type NativeDefinition<T> = {
    readonly [K in keyof T]: K extends "streams" ? {
        readonly [M in keyof T[K]]: NativeResult<T[K][M], M extends "events" ? LabChartEventReading : LabChartReading>;
    } : NativeResult<T[K], K extends "getEvents" ? LabChartEventReading : LabChartReading>;
};
/** Routes guard kind before delivery, so each getter/stream retains its exact native raw type. */
export type LabChartDeviceDefinition<M extends LabChartMapping, E extends boolean, Input, C extends LabChartConnection> = NativeDefinition<PullDeviceDefinition<Input, C, Reading, LabChartRoutes<M, E, C>>>;
/** Comment callbacks alone carry a documented native block/tick. Other callbacks retain raw args without an invented clock. */
export declare function labChartEvents(reading: LabChartEventReading): readonly HealthEvent[];
/** Common typed getters share an owned, read-only document cursor. Requested tick ranges and original COM values stay distinct.
 * Optional event capture adds getEvents only for explicit true; native tools remain on .api.connection(). No source control calls. */
export declare function labChartSourceDevice<const M extends LabChartMapping, Input, C extends LabChartConnection, const E extends boolean = false>(mapping: M, options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly events?: E;
}): LabChartDeviceDefinition<M, E, Input, C>;
export {};
