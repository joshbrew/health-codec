import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createPhidget, snapshotPhidgetOptions } from "./client.js";
import { scalarEvents } from "./events.js";
import {
  PhidgetError,
  type PhidgetKind,
  type PhidgetSdk,
  type PhidgetOptions,
  type PhidgetSession,
  type PhidgetMapping,
  type PhidgetBatch,
  type PhidgetScalarSignal,
  type PhidgetMotionSignal,
  type PhidgetMetadata,
  type PhidgetScalarBinding,
  type PhidgetVector3,
  type PhidgetEvent,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type PhidgetData<K> = K extends "profile"
  ? PhidgetMetadata
  : K extends "activity"
    ? PhidgetBatch
    : K extends "events"
      ? HealthEventBatch<PhidgetBatch>
      : K extends "accelerometer" | "gyroscope" | "magnetometer"
        ? PhidgetMotionSignal
        : PhidgetScalarSignal;
export type PhidgetRoutes<M, K extends PhidgetKind, S extends PhidgetSdk<K>> = {
  readonly [P in Keys<M>]: PullRoute<PhidgetSession<K, S>, PhidgetBatch> & {
    select(r: PhidgetBatch): PhidgetData<P> | undefined;
  };
};
const scalarMetrics = [
  "force",
  "torque",
  "weight",
  "temperature",
  "pressure",
  "ecg",
  "emg",
  "eeg",
  "ppg",
  "eda",
  "respiration",
  "power",
  "speed",
];
/** One canonical device factory for nine read-only sensor channel families. SDK/native API is preserved;electrical-to-physical assignments require explicit calibration. */
export function phidgetDevice<
  const K extends PhidgetKind,
  const M extends PhidgetMapping,
  S extends PhidgetSdk<K>,
>(
  kind: K,
  mapping: M,
  input: Omit<PhidgetOptions<K, S>, "signal">,
): PullDeviceDefinition<
  Record<string, never>,
  PhidgetSession<K, S>,
  PhidgetBatch,
  PhidgetRoutes<M, K, S>
> {
  const options = snapshotPhidgetOptions(kind, input),
    selected = structuredClone(mapping),
    available = scalarEvents(kind, options.configuration);
  if (
    !mapping ||
    typeof mapping !== "object" ||
    Array.isArray(mapping) ||
    !Object.keys(mapping).length
  )
    throw new PhidgetError("input");
  for (const [key, value] of Object.entries(selected)) {
    if (["activity", "profile", "events"].includes(key)) {
      if (value !== true) throw new PhidgetError("input");
      continue;
    }
    if (["accelerometer", "gyroscope", "magnetometer"].includes(key)) {
      if (value !== true || (kind !== "Spatial" && kind.toLowerCase() !== key))
        throw new PhidgetError("input");
      continue;
    }
    const binding = value as PhidgetScalarBinding;
    if (
      !scalarMetrics.includes(key) ||
      !binding ||
      typeof binding !== "object" ||
      Array.isArray(binding) ||
      Object.keys(binding).some(
        (k) => !["from", "unit", "calibration"].includes(k),
      ) ||
      !available.includes(binding.from) ||
      typeof binding.unit !== "string" ||
      !binding.unit.length ||
      binding.unit.length > 64
    )
      throw new PhidgetError("input");
    if (binding.calibration !== undefined) {
      const c = binding.calibration;
      if (
        !c ||
        typeof c !== "object" ||
        typeof c.zero !== "number" ||
        !Number.isFinite(c.zero) ||
        typeof c.scale !== "number" ||
        !Number.isFinite(c.scale) ||
        c.scale === 0 ||
        Object.keys(c).some((k) => !["zero", "scale"].includes(k))
      )
        throw new PhidgetError("input");
    }
    if (
      ["voltageRatio", "voltage", "current"].includes(binding.from) &&
      !binding.calibration
    )
      throw new PhidgetError("input");
  }
  const metadata = new WeakMap<PhidgetSession<K, S>, PhidgetMetadata>();
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: async (c: PhidgetSession<K, S>) =>
          key === "profile"
            ? ({ source: options.source, events: [] } as PhidgetBatch)
            : c.read(),
        select: (batch: PhidgetBatch, c: PhidgetSession<K, S>) => {
          if (key === "profile") return structuredClone(metadata.get(c)!);
          if (key === "activity") return batch;
          if (key === "events")
            return {
              data: {
                events: batch.events.map((e) => {
                  const timestamp =
                    e.event === "spatial"
                      ? e.args[3]
                      : [
                            "accelerometer",
                            "gyroscope",
                            "magnetometer",
                            "quaternion",
                          ].includes(e.event)
                        ? e.args[1]
                        : undefined;
                  return {
                    clock:
                      typeof timestamp === "number"
                        ? {
                            kind: "device",
                            value: timestamp,
                            unit: "source-native",
                            clockId: `${options.source.connectionId}:sdk-event-time`,
                          }
                        : { kind: "utc-ms", timeMs: e.receivedTimeMs },
                    code: { system: "phidget22/event", value: e.event },
                    channel: options.address.channel,
                  };
                }),
              },
              raw: [batch],
              done: false,
            };
          const entries = batch.events.map((event, index) => ({
            event,
            index,
          }));
          if (["accelerometer", "gyroscope", "magnetometer"].includes(key)) {
            const matched = entries.filter(
              ({ event }) => event.event === "spatial" || event.event === key,
            );
            if (!matched.length) return;
            const values = new Float64Array(matched.length * 3),
              finite = new Uint8Array(values.length),
              sourceIndexes = new Uint32Array(matched.length),
              nativeTimestamps = new Float64Array(matched.length);
            matched.forEach(({ event, index }, row) => {
              const v =
                event.event === "spatial"
                  ? (event.args[
                      ["accelerometer", "gyroscope", "magnetometer"].indexOf(
                        key,
                      )
                    ] as PhidgetVector3)
                  : (event.args[0] as PhidgetVector3);
              for (let axis = 0; axis < 3; axis++) {
                values[row * 3 + axis] = v[axis];
                finite[row * 3 + axis] = Number.isFinite(v[axis]) ? 1 : 0;
              }
              sourceIndexes[row] = index;
              nativeTimestamps[row] = (
                event.event === "spatial" ? event.args[3] : event.args[1]
              ) as number;
            });
            return {
              values,
              finite,
              sourceIndexes,
              nativeTimestamps,
              axes: ["x", "y", "z"],
              unit: "source-native",
              clock: {
                kind: "device",
                unit: "source-native",
                clockId: `${options.source.connectionId}:sdk-event-time`,
              },
            };
          }
          const binding = value as PhidgetScalarBinding,
            matched = entries.filter(
              ({ event }) => event.event === binding.from,
            );
          if (!matched.length) return;
          const values = new Float64Array(matched.length),
            nativeValues = new Float64Array(matched.length),
            finite = new Uint8Array(matched.length),
            sourceIndexes = new Uint32Array(matched.length),
            receivedTimeMs = new Float64Array(matched.length),
            nativeSensorUnits = [];
          for (let row = 0; row < matched.length; row++) {
            const { event, index } = matched[row],
              nativeValue = event.args[0] as number;
            nativeValues[row] = nativeValue;
            values[row] = binding.calibration
              ? (nativeValue - binding.calibration.zero) *
                binding.calibration.scale
              : nativeValue;
            finite[row] = Number.isFinite(values[row]) ? 1 : 0;
            sourceIndexes[row] = index;
            receivedTimeMs[row] = event.receivedTimeMs;
            nativeSensorUnits.push(
              event.event === "sensorValue" ? { ...event.args[1] } : undefined,
            );
          }
          return {
            values,
            nativeValues,
            finite,
            sourceIndexes,
            receivedTimeMs,
            nativeSensorUnits,
            unit: binding.unit,
            from: binding.from,
            calibration: binding.calibration
              ? { ...binding.calibration }
              : undefined,
            clock: { kind: "unspecified" },
          };
        },
      },
    ]),
  ) as unknown as PhidgetRoutes<M, K, S>;
  return pullDevice({
    id: `phidgets:${kind}`,
    transport: options.source.transport,
    routes,
    connect: (_input, signal) => createPhidget(kind, { ...options, signal }),
    validate: (c) => {
      metadata.set(c, c.metadata());
    },
  });
}
