import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import { LocalDeviceError } from "../../api/callback.js";
import type {
  HealthEvent,
  HealthPayload,
  HealthEventBatch,
} from "../../api/types.js";
import {
  LabChartError,
  type LabChartMapping,
  type LabChartMetric,
  type LabChartConnection,
  type LabChartReading,
  type LabChartEventReading,
  type LabChartNativeEvent,
  type LabChartChannelSelection,
} from "./types.js";
const metrics: readonly LabChartMetric[] = [
  "eeg",
  "ecg",
  "eog",
  "emg",
  "ppg",
  "eda",
  "temperature",
  "pressure",
  "bloodPressure",
  "respiration",
  "heartRate",
  "hrv",
  "oxygenSaturation",
  "nirs",
  "accelerometer",
];
export const labChartInteger = (n: number, min = 0, max = 2147483647) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new LabChartError("input");
  return n;
};
/** Immutable host metric selections; no channel-name/unit inference. */
export function validateLabChartMapping(mapping: LabChartMapping) {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new LabChartError("input");
  const entries = Object.entries(mapping).map(([metric, channels]) => {
    if (
      !metrics.includes(metric as LabChartMetric) ||
      !Array.isArray(channels) ||
      !channels.length ||
      channels.length > 64
    )
      throw new LabChartError("input");
    const seen = new Set<number>();
    return [
      metric,
      channels.map((c: LabChartChannelSelection) => {
        labChartInteger(c?.channelNumber, 1, 1024);
        if (seen.has(c.channelNumber)) throw new LabChartError("input");
        seen.add(c.channelNumber);
        for (const t of [c.label, c.unit])
          if (
            t !== undefined &&
            (typeof t !== "string" ||
              !t.length ||
              t.length > 256 ||
              /[\x00-\x1f]/.test(t))
          )
            throw new LabChartError("input");
        return Object.freeze({ ...c });
      }),
    ] as const;
  });
  if (!entries.length) throw new LabChartError("input");
  return entries;
}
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
} & ([E] extends [true]
  ? { readonly events: Route<C, HealthEventBatch<LabChartNativeEvent>> }
  : {});
type NativeResult<F, R> = F extends (
  ...args: infer A
) => Promise<HealthPayload<infer D, unknown, infer S>>
  ? (...args: A) => Promise<HealthPayload<D, R, S>>
  : F extends (
        ...args: infer A
      ) => AsyncGenerator<HealthPayload<infer D, unknown, infer S>>
    ? (...args: A) => AsyncGenerator<HealthPayload<D, R, S>>
    : F;
type NativeDefinition<T> = {
  readonly [K in keyof T]: K extends "streams"
    ? {
        readonly [M in keyof T[K]]: NativeResult<
          T[K][M],
          M extends "events" ? LabChartEventReading : LabChartReading
        >;
      }
    : NativeResult<
        T[K],
        K extends "getEvents" ? LabChartEventReading : LabChartReading
      >;
};
/** Routes guard kind before delivery, so each getter/stream retains its exact native raw type. */
export type LabChartDeviceDefinition<
  M extends LabChartMapping,
  E extends boolean,
  Input,
  C extends LabChartConnection,
> = NativeDefinition<
  PullDeviceDefinition<Input, C, Reading, LabChartRoutes<M, E, C>>
>;
/** Comment callbacks alone carry a documented native block/tick. Other callbacks retain raw args without an invented clock. */
export function labChartEvents(
  reading: LabChartEventReading,
): readonly HealthEvent[] {
  const events: HealthEvent[] = [];
  for (const e of reading.events) {
    if (e.name !== "OnCommentAdded" || e.args.length !== 4) continue;
    const [, channel, record, tick] = e.args;
    if (
      typeof channel !== "number" ||
      !Number.isSafeInteger(channel) ||
      typeof record !== "number" ||
      !Number.isSafeInteger(record) ||
      typeof tick !== "number" ||
      !Number.isSafeInteger(tick) ||
      tick < 0
    )
      continue;
    events.push({
      clock: {
        kind: "device",
        value: tick,
        unit: "labchart-record-tick",
        clockId: `labchart-native-block:${JSON.stringify([reading.source.targetUserId, reading.source.connectionId, reading.source.deviceId, record])}`,
      },
      code: { system: "adinstruments:labchart-event", value: e.name },
      channel,
    });
  }
  return events;
}
const claimed = new WeakSet<object>();
/** Common typed getters share an owned, read-only document cursor. Requested tick ranges and original COM values stay distinct.
 * Optional event capture adds getEvents only for explicit true; native tools remain on .api.connection(). No source control calls. */
export function labChartSourceDevice<
  const M extends LabChartMapping,
  Input,
  C extends LabChartConnection,
  const E extends boolean = false,
>(
  mapping: M,
  options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly events?: E;
  },
): LabChartDeviceDefinition<M, E, Input, C> {
  const selections = validateLabChartMapping(mapping),
    connect = options?.connect;
  if (
    typeof connect !== "function" ||
    (options.events !== undefined && typeof options.events !== "boolean")
  )
    throw new LabChartError("input");
  const read = async (c: C) => {
    try {
      return await c.read();
    } catch (e) {
      if (e instanceof LabChartError && e.code === "closed")
        throw new LocalDeviceError("closed");
      throw e;
    }
  };
  const routes = Object.fromEntries(
    selections.map(([metric, selection]) => [
      metric,
      {
        read,
        select: (r: Reading): LabChartWaveform | undefined => {
          if (r.kind !== "waveform") return;
          const source = createSource(r.source);
          let total = 0;
          const channels = selection.map((s) => {
            const c = r.channels.find(
              (c) => c.channelNumber === s.channelNumber,
            );
            if (
              !c ||
              !(c.values instanceof Float64Array) ||
              !(c.values.buffer instanceof ArrayBuffer) ||
              (total += c.values.length) > 262144
            )
              throw new LabChartError("format");
            return { ...s, values: c.values };
          });
          return {
            metric: metric as LabChartMetric,
            source,
            recordNumber: r.recordNumber,
            requestedTickRange: {
              startTick: r.startTick,
              tickCount: r.tickCount,
            },
            secondsPerTick: r.secondsPerTick,
            valueGrid: "native-COM-return-order",
            acquisitionTime: "not-provided",
            done: r.done,
            channels,
          };
        },
      },
    ]),
  ) as Record<string, unknown>;
  if (options.events === true)
    routes.events = {
      read: (c: C) => c.getEvents(),
      select: (r: Reading) =>
        r.kind === "events"
          ? ({
              data: { events: labChartEvents(r) },
              raw: r.events,
              done: false,
            } satisfies HealthEventBatch<LabChartNativeEvent>)
          : undefined,
    };
  return pullDevice({
    id: "powerlab:labchart8-com",
    transport: "labchart-com",
    routes: routes as LabChartRoutes<M, E, C>,
    connect: async (input: Input, signal: AbortSignal) => {
      const c = await connect(input, signal);
      if (
        !c ||
        typeof c.read !== "function" ||
        typeof c.getEvents !== "function" ||
        typeof c.close !== "function"
      )
        throw new LabChartError("input");
      if (claimed.has(c)) throw new LabChartError("ownership");
      if (c.closed) throw new LabChartError("closed");
      claimed.add(c);
      return c;
    },
  }) as unknown as LabChartDeviceDefinition<M, E, Input, C>;
}
