import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { MindrayAseriesConnection, MindrayAseriesMetricBatch } from "./feed-types.js";
type Reading<C extends MindrayAseriesConnection> = Awaited<ReturnType<C["read"]>>;
type Route<C extends MindrayAseriesConnection, D> = PullRoute<C, Reading<C>> & {
    readonly select: (reading: Reading<C>) => D;
};
export type MindrayAseriesDefinition<Input, C extends MindrayAseriesConnection = MindrayAseriesConnection> = PullDeviceDefinition<Input, C, Reading<C>, {
    readonly events: Route<C, Reading<C>>;
    readonly respiration: Route<C, MindrayAseriesMetricBatch>;
    readonly pressure: Route<C, MindrayAseriesMetricBatch>;
    readonly weight: Route<C, MindrayAseriesMetricBatch>;
}>;
/** Common setup/getEvents/getRespiration/getPressure/getWeight/stream/disconnect on one owned cursor.
 * Each getter consumes exactly one report (possibly an alert-only report/EOF);use getEvents plus selectMindrayAseriesMetrics to aggregate.
 * Awaited callbacks via consumeHealthStream impose backpressure. api.connection retains the exact concrete native connection type.
 * Normal getter completion/stream return keeps the connection;abort/fault/disconnect closes it and retains its original close receipt.
 * Host connect/read/close must be bounded;the optional Node adapter supplies this over the existing managed HL7 transport. */
export declare function mindrayAseriesDevice<Input, C extends MindrayAseriesConnection>(options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}): MindrayAseriesDefinition<Input, C>;
export {};
