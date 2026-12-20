import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createMovisens } from "./client.js";
import { movisensSpec } from "./codec.js";
import {
  MovisensError,
  type MovisensMapping,
  type MovisensMetricKeys,
  type MovisensOptions,
  type MovisensConnection,
  type MovisensReading,
  type MovisensKey,
  type MovisensDecoded,
  type MovisensStreamKey,
} from "./types.js";
type Keys<M extends MovisensMapping> = {
  [K in keyof M & keyof MovisensMetricKeys]-?: undefined extends M[K]
    ? never
    : K;
}[keyof M & keyof MovisensMetricKeys];
type Selected<T> = T extends readonly (infer K)[]
  ? Extract<K, MovisensKey>
  : Extract<T, MovisensKey>;
export type MovisensRoutes<M extends MovisensMapping, C> = {
  readonly [K in Keys<M>]: PullRoute<C, MovisensReading> & {
    select(
      r: MovisensReading,
    ): K extends "events"
      ? HealthEventBatch<MovisensReading<"tapMarker">> | undefined
      : MovisensDecoded<Selected<M[K]>> | undefined;
  };
};
const allowed = {
  heartRate: ["hrMean", "hrMeanBuffered"],
  hrv: ["rmssd", "rmssdBuffered", "hrvIsValid", "hrvIsValidBuffered"],
  eda: ["edaSclMean", "edaSclMeanBuffered", "edaLola"],
  temperature: [
    "skinTemperature",
    "skinTemperatureBuffered",
    "skinTemperature1sBuffered",
    "sensorTemperature",
    "sensorTemperatureBuffered",
  ],
  steps: ["steps", "stepsBuffered"],
  activity: [
    "bodyPosition",
    "bodyPositionBuffered",
    "inclination",
    "inclinationBuffered",
    "movementAcceleration",
    "movementAccelerationBuffered",
    "met",
    "metBuffered",
    "metLevel",
    "metLevelBuffered",
    "light",
    "lightBuffered",
    "lightRgb",
    "lightRgbBuffered",
  ],
  respiration: ["respiratoryMovement"],
  events: ["tapMarker"],
} as const;
/** Fixed union of native subscriptions for the entire session. Familiar getters share one queue;native tools stay on .api.connection(). */
export function movisensDevice<
  const M extends MovisensMapping,
  const W extends boolean = false,
>(
  mapping: M,
  options: Omit<MovisensOptions<W>, "subscriptions" | "signal">,
): PullDeviceDefinition<
  Record<string, never>,
  MovisensConnection<W>,
  MovisensReading,
  MovisensRoutes<M, MovisensConnection<W>>
> {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new MovisensError("input");
  const entries = Object.entries(mapping).map(([metric, value]) => {
    if (!Object.hasOwn(allowed, metric)) throw new MovisensError("input");
    const keys =
      typeof value === "string"
        ? [value]
        : Array.isArray(value)
          ? [...value]
          : [];
    if (
      !keys.length ||
      keys.some(
        (k) =>
          !(
            allowed[metric as keyof typeof allowed] as readonly string[]
          ).includes(k),
      ) ||
      new Set(keys).size !== keys.length
    )
      throw new MovisensError("input");
    for (const k of keys) movisensSpec(k as MovisensKey, options.protocol);
    return [metric, new Set(keys)] as const;
  });
  if (!entries.length) throw new MovisensError("input");
  const subscriptions = [
      ...new Set(entries.flatMap(([, s]) => [...s])),
    ].sort() as MovisensStreamKey[],
    pinned = {
      ...options,
      source: createSource(options.source),
      subscriptions,
    };
  const routes = Object.fromEntries(
    entries.map(([metric, selected]) => [
      metric,
      {
        read: (c: MovisensConnection<W>) => c.next(),
        select: (r: MovisensReading) =>
          !selected.has(r.key)
            ? undefined
            : metric === "events"
              ? { data: { events: [] }, raw: [r], done: false }
              : r.decoded,
      },
    ]),
  ) as unknown as MovisensRoutes<M, MovisensConnection<W>>;
  return pullDevice({
    id: "movisens:ble-attributes",
    transport: options.source.transport,
    connect: (_input, signal) => createMovisens({ ...pinned, signal }),
    routes,
  });
}
