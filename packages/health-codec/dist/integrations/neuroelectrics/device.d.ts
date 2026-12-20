import { healthGetters, type HealthMetric, type HealthOperationContext, type HealthPayload } from "../../api/types.js";
import { readNeuroelectricsEasy, neuroelectricsEeg, neuroelectricsMotion, neuroelectricsEvents } from "./easy.js";
import { readNeuroelectricsInfo } from "./info.js";
import { type NeuroelectricsInput, type NeuroelectricsLayout, type NeuroelectricsReadOptions, type NeuroelectricsBatch, type NeuroelectricsEeg, type NeuroelectricsMotion, type NeuroelectricsEvents } from "./types.js";
export interface NeuroelectricsSession {
    readonly closed: boolean;
}
type Metrics<L> = {
    readonly eeg: NeuroelectricsEeg;
    readonly events: NeuroelectricsEvents;
} & (L extends {
    readonly accelerometer: {
        readonly unit: string;
    };
} ? {
    readonly accelerometer: NeuroelectricsMotion;
} : {});
export type NeuroelectricsDevice<Input, L extends NeuroelectricsLayout> = {
    readonly id: "neuroelectrics-easy";
    readonly transport: "file";
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: "ready";
        readonly session: NeuroelectricsSession;
    }>;
    disconnect(context: HealthOperationContext<NeuroelectricsSession>): Promise<void>;
    readonly api: {
        readonly layout: NeuroelectricsLayout;
        readonly readEasy: typeof readNeuroelectricsEasy;
        readonly readInfo: typeof readNeuroelectricsInfo;
        readonly eeg: typeof neuroelectricsEeg;
        readonly motion: typeof neuroelectricsMotion;
        readonly events: typeof neuroelectricsEvents;
    };
    readonly streams: {
        readonly [K in keyof Metrics<L>]: (request: undefined, context: HealthOperationContext<NeuroelectricsSession>) => AsyncGenerator<HealthPayload<Metrics<L>[K], NeuroelectricsBatch>>;
    };
} & {
    readonly [K in keyof Metrics<L> as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: undefined, context: HealthOperationContext<NeuroelectricsSession>) => Promise<HealthPayload<Metrics<L>[K], NeuroelectricsBatch>>;
};
/** Finite, replayable common EEG/events/[motion] handle. Each getter reopens the source and returns its FIRST bounded batch; streams replay to EOF.
 * One operation at a time; no polling, hidden cursor, prefetch or background jobs. A source opened by the host must honor the supplied AbortSignal.
 * Use all .api projections on one returned raw batch when signals and markers must cover exactly the same interval. */
export declare function neuroelectricsDevice<Input, const L extends NeuroelectricsLayout>(layout: L, options: {
    readonly open: (input: Input, signal: AbortSignal) => NeuroelectricsInput | Promise<NeuroelectricsInput>;
    readonly read?: Omit<NeuroelectricsReadOptions, "signal">;
}): NeuroelectricsDevice<Input, L>;
export {};
