import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createGoDirect } from "./client.js";
import { goDirectMask, goDirectInteger } from "./codec.js";
import {
  GoDirectError,
  type GoDirectOptions,
  type GoDirectConnection,
  type GoDirectReading,
  type GoDirectSensorInfo,
} from "./types.js";
export type GoDirectMetric =
  | "ecg"
  | "emg"
  | "ppg"
  | "heartRate"
  | "eda"
  | "respiration"
  | "temperature"
  | "pressure"
  | "accelerometer"
  | "gyroscope"
  | "magnetometer"
  | "activity"
  | "power"
  | "speed";
export type GoDirectMapping = {
  readonly [K in GoDirectMetric]?: number | readonly number[];
} & { readonly events?: true };
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Channel<T> = T extends readonly (infer N)[]
  ? Extract<N, number>
  : Extract<T, number>;
/** Selected native channels with source units,full descriptors and exact wire samples;requested period is not an asserted acquisition clock. */
export interface GoDirectSignal<N extends number = number> {
  readonly channels: readonly {
    readonly channel: N;
    readonly sensor: GoDirectSensorInfo;
    readonly values: Float32Array | Int32Array;
  }[];
  readonly rowCount: number;
  readonly measurementType: 6 | 7 | 8 | 9 | 10 | 11;
  readonly requestedPeriodUs: number;
  readonly clock: { readonly kind: "unspecified" };
}
export type GoDirectRoutes<M extends GoDirectMapping> = {
  readonly [K in Keys<M>]: PullRoute<GoDirectConnection, GoDirectReading> & {
    select(
      r: GoDirectReading,
      c: GoDirectConnection,
    ): K extends "events"
      ? HealthEventBatch<GoDirectReading> | undefined
      : GoDirectSignal<Channel<M[K]>> | undefined;
  };
};
/** Host maps verified channel numbers to familiar getters. Setup discovers,validates,sets one explicit period and starts the union once. Native tools remain .api.connection(). */
export function goDirectDevice<const M extends GoDirectMapping>(
  mapping: M,
  input: Omit<GoDirectOptions, "acquisition" | "signal"> & {
    readonly periodUs: number;
  },
): PullDeviceDefinition<
  Record<string, never>,
  GoDirectConnection,
  GoDirectReading,
  GoDirectRoutes<M>
> {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new GoDirectError("input");
  const metrics: GoDirectMetric[] = [
    "ecg",
    "emg",
    "ppg",
    "heartRate",
    "eda",
    "respiration",
    "temperature",
    "pressure",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
    "speed",
  ];
  const entries = Object.entries(mapping).map(([metric, value]) => {
    if (metric === "events") {
      if (value !== true) throw new GoDirectError("input");
      return [metric, []] as const;
    }
    if (!metrics.includes(metric as GoDirectMetric))
      throw new GoDirectError("input");
    const selected =
      typeof value === "number"
        ? [value]
        : Array.isArray(value)
          ? [...value]
          : [];
    goDirectMask(selected);
    return [metric, selected] as const;
  });
  const channels = [...new Set(entries.flatMap(([, s]) => s))].sort(
    (a, b) => a - b,
  );
  goDirectMask(channels);
  const periodUs = goDirectInteger(input.periodUs, 1),
    options = {
      ...input,
      source: createSource(input.source),
      acquisition: { channels, periodUs },
    },
    metadata = new WeakMap<
      GoDirectConnection,
      Map<number, GoDirectSensorInfo>
    >();
  const routes = Object.fromEntries(
    entries.map(([metric, numbers]) => {
      const selected = new Set(numbers);
      return [
        metric,
        {
          read: (c: GoDirectConnection) => c.next(),
          select: (r: GoDirectReading, c: GoDirectConnection) => {
            const p = r.packet;
            if (metric === "events")
              return p.kind === "measurements"
                ? undefined
                : { data: { events: [] }, raw: [r], done: false };
            if (p.kind !== "measurements") return;
            const values = p.channels.filter((ch) => selected.has(ch.channel));
            if (!values.length) return;
            const sensors = metadata.get(c)!;
            return {
              channels: values.map((ch) => ({
                channel: ch.channel,
                values: ch.values,
                sensor: { ...sensors.get(ch.channel)! },
              })),
              rowCount: p.rowCount,
              measurementType: p.measurementType,
              requestedPeriodUs: periodUs,
              clock: p.clock,
            };
          },
        },
      ];
    }),
  ) as unknown as GoDirectRoutes<M>;
  return pullDevice({
    id: "vernier:go-direct",
    transport: options.source.transport,
    connect: (_input, signal) => createGoDirect({ ...options, signal }),
    validate: (c) => {
      metadata.set(
        c,
        new Map(c.metadata().sensors.map((s) => [s.data.channel, s.data])),
      );
    },
    routes,
  });
}
