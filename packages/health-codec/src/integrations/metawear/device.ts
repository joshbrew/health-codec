import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createSource } from "../../core/index.js";
import { createMetaWear } from "./client.js";
import { snapshotMetaWearAcquisition } from "./plan.js";
import {
  MetaWearError,
  type MetaWearOptions,
  type MetaWearConnection,
  type MetaWearReading,
  type MetaWearVector,
  type MetaWearFusion,
  type MetaWearTemperature,
} from "./types.js";
export interface MetaWearMapping {
  readonly accelerometer?: true;
  readonly gyroscope?: true;
  readonly magnetometer?: true;
  readonly activity?: true;
  readonly events?: true;
  readonly temperature?: number;
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MetaWearData<K> = K extends "events"
  ? HealthEventBatch<MetaWearReading>
  : K extends "activity"
    ? MetaWearFusion
    : K extends "temperature"
      ? MetaWearTemperature
      : K extends "accelerometer" | "gyroscope" | "magnetometer"
        ? MetaWearVector & {
            readonly sensor: K;
            readonly unit: K extends "accelerometer"
              ? "g"
              : K extends "gyroscope"
                ? "deg/s"
                : "uT";
          }
        : never;
export type MetaWearRoutes<M extends MetaWearMapping> = {
  readonly [K in Keys<M>]: PullRoute<MetaWearConnection, MetaWearReading> & {
    select(
      r: MetaWearReading,
      c: MetaWearConnection,
    ): MetaWearData<K> | undefined;
  };
};
/** Configured streaming getters and explicit channel-temperature transactions. One common consumer;raw acquisition and firmware fusion are separate plans. Battery/native controls stay on .api.connection(). */
export function metaWearDevice<const M extends MetaWearMapping>(
  mapping: M,
  input: Omit<MetaWearOptions, "signal">,
): PullDeviceDefinition<
  Record<string, never>,
  MetaWearConnection,
  MetaWearReading,
  MetaWearRoutes<M>
> {
  if (
    !mapping ||
    typeof mapping !== "object" ||
    Array.isArray(mapping) ||
    !Object.keys(mapping).length
  )
    throw new MetaWearError("input");
  const options = {
      ...input,
      source: createSource(input.source),
      acquisition: snapshotMetaWearAcquisition(input.acquisition),
    },
    selected = { ...mapping };
  for (const [key, value] of Object.entries(selected)) {
    if (
      ![
        "accelerometer",
        "gyroscope",
        "magnetometer",
        "activity",
        "events",
        "temperature",
      ].includes(key) ||
      (key === "temperature"
        ? !Number.isInteger(value) || Number(value) < 0 || Number(value) > 15
        : value !== true)
    )
      throw new MetaWearError("input");
    if (
      ["accelerometer", "gyroscope", "magnetometer"].includes(key) &&
      !options.acquisition[
        key as "accelerometer" | "gyroscope" | "magnetometer"
      ]
    )
      throw new MetaWearError("input");
    if (
      (key === "activity" && !options.acquisition.fusion) ||
      (key === "events" && !options.acquisition.switch)
    )
      throw new MetaWearError("input");
  }
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: (c: MetaWearConnection) =>
          key === "temperature" ? c.readTemperature(Number(value)) : c.next(),
        select: (r: MetaWearReading) => {
          const p = r.packet;
          if (key === "events")
            return p.kind === "switch"
              ? {
                  data: {
                    events: [
                      {
                        clock: { kind: "utc-ms", timeMs: r.receivedTimeMs },
                        code: { system: "metawear/switch", value: p.value },
                      },
                    ],
                  },
                  raw: [r],
                  done: false,
                }
              : undefined;
          if (key === "activity") return p.kind === "fusion" ? p : undefined;
          if (key === "temperature")
            return p.kind === "scalar" &&
              p.sensor === "temperature" &&
              p.channel === value
              ? p
              : undefined;
          return p.kind === "vector" && p.sensor === key ? p : undefined;
        },
      },
    ]),
  ) as unknown as MetaWearRoutes<M>;
  return pullDevice({
    id: "metawear:metawear-1",
    transport: options.source.transport,
    routes,
    connect: (_input, signal) => createMetaWear({ ...options, signal }),
    validate: (c) => {
      const metadata = c.metadata();
      if (
        selected.temperature !== undefined &&
        (!metadata.context.temperatureDrivers ||
          selected.temperature >= metadata.context.temperatureDrivers.length)
      )
        throw new MetaWearError("unsupported");
    },
  });
}
