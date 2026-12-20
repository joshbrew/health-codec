import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import { selectMindrayAseriesMetrics } from "./select.js";
import type {
  MindrayAseriesConnection,
  MindrayAseriesReading,
  MindrayAseriesMetricBatch,
} from "./feed-types.js";
type Reading<C extends MindrayAseriesConnection> = Awaited<
  ReturnType<C["read"]>
>;
type Route<C extends MindrayAseriesConnection, D> = PullRoute<C, Reading<C>> & {
  readonly select: (reading: Reading<C>) => D;
};
export type MindrayAseriesDefinition<
  Input,
  C extends MindrayAseriesConnection = MindrayAseriesConnection,
> = PullDeviceDefinition<
  Input,
  C,
  Reading<C>,
  {
    readonly events: Route<C, Reading<C>>;
    readonly respiration: Route<C, MindrayAseriesMetricBatch>;
    readonly pressure: Route<C, MindrayAseriesMetricBatch>;
    readonly weight: Route<C, MindrayAseriesMetricBatch>;
  }
>;
/** Common setup/getEvents/getRespiration/getPressure/getWeight/stream/disconnect on one owned cursor.
 * Each getter consumes exactly one report (possibly an alert-only report/EOF);use getEvents plus selectMindrayAseriesMetrics to aggregate.
 * Awaited callbacks via consumeHealthStream impose backpressure. api.connection retains the exact concrete native connection type.
 * Normal getter completion/stream return keeps the connection;abort/fault/disconnect closes it and retains its original close receipt.
 * Host connect/read/close must be bounded;the optional Node adapter supplies this over the existing managed HL7 transport. */
export function mindrayAseriesDevice<
  Input,
  C extends MindrayAseriesConnection,
>(options: {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}): MindrayAseriesDefinition<Input, C> {
  const read = (c: C) => c.read() as Promise<Reading<C>>;
  return pullDevice<
    Input,
    C,
    Reading<C>,
    {
      events: Route<C, Reading<C>>;
      respiration: Route<C, MindrayAseriesMetricBatch>;
      pressure: Route<C, MindrayAseriesMetricBatch>;
      weight: Route<C, MindrayAseriesMetricBatch>;
    }
  >({
    id: "mindray-a-series",
    transport: "native",
    connect: options.connect,
    isDone: (r: Reading<C>) => r.done,
    routes: {
      events: { read, select: (r: Reading<C>) => r },
      respiration: {
        read,
        select: (r: Reading<C>) =>
          Object.freeze({
            done: r.done,
            ...selectMindrayAseriesMetrics(r, ["respiration"]).respiration,
          }),
      },
      pressure: {
        read,
        select: (r: Reading<C>) =>
          Object.freeze({
            done: r.done,
            ...selectMindrayAseriesMetrics(r, ["pressure"]).pressure,
          }),
      },
      weight: {
        read,
        select: (r: Reading<C>) =>
          Object.freeze({
            done: r.done,
            ...selectMindrayAseriesMetrics(r, ["weight"]).weight,
          }),
      },
    },
  });
}
