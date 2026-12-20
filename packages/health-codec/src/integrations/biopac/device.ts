import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import {
  BiopacError,
  type BiopacChannel,
  type BiopacClient,
  type BiopacLatestValue,
  type BiopacReply,
} from "./types.js";
import { encodeBiopacCall } from "./methods.js";

/** Host-declared sensor meaning. NDT channel numbers do not identify a sensor or physiological metric. */
export type BiopacMetric =
  | "eeg"
  | "ecg"
  | "emg"
  | "eog"
  | "ppg"
  | "eda"
  | "respiration"
  | "heartRate"
  | "hrv"
  | "temperature"
  | "pressure"
  | "bloodPressure"
  | "oxygenSaturation";
export interface BiopacMappedChannel extends BiopacChannel {
  readonly label?: string;
  readonly unit?: string;
}
export type BiopacMapping = Partial<
  Record<BiopacMetric, readonly BiopacMappedChannel[]>
>;
/** Latest native values, not waveform samples. No source clock, sample age or graph identity is supplied by this RPC. */
export interface BiopacSnapshot<Metric extends BiopacMetric = BiopacMetric> {
  readonly kind: "latest-values";
  readonly metric: Metric;
  readonly clock: "not-provided";
  readonly graphIdentity: "not-provided";
  readonly channels: readonly (BiopacLatestValue & {
    readonly label?: string;
    readonly unit?: string;
  })[];
}
type Reply = BiopacReply<readonly BiopacLatestValue[]>;
/** Optional/dynamic mappings cannot promise a getter that may be absent at runtime. */
type MappedMetric<M extends BiopacMapping> = {
  [K in keyof M & BiopacMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & BiopacMetric];
export type BiopacSnapshotRoutes<M extends BiopacMapping, W extends boolean> = {
  readonly [K in MappedMetric<M>]: PullRoute<BiopacClient<W>, Reply> & {
    select(reply: Reply): BiopacSnapshot<K>;
  };
};
const claimed = new WeakSet<object>();
const metrics: readonly BiopacMetric[] = [
  "eeg",
  "ecg",
  "emg",
  "eog",
  "ppg",
  "eda",
  "respiration",
  "heartRate",
  "hrv",
  "temperature",
  "pressure",
  "bloodPressure",
  "oxygenSaturation",
];
/** Common getters and .api.connection() share one exclusively owned client. Every read makes one aggregate RPC, paced by the client.
 * Host must configure channel tracking and acquisition in AcqKnowledge. Setup/disconnect never load templates, change settings,
 * toggle acquisition or set physical outputs. Closing this handle only closes its HTTP client. No idle/background polling.
 */
export function biopacSnapshotDevice<
  const M extends BiopacMapping,
  Input,
  const W extends boolean = false,
>(
  mapping: M,
  options: {
    readonly connect: (
      input: Input,
      signal: AbortSignal,
    ) => BiopacClient<W> | Promise<BiopacClient<W>>;
  },
): PullDeviceDefinition<
  Input,
  BiopacClient<W>,
  Reply,
  BiopacSnapshotRoutes<M, W>
> {
  if (
    !mapping ||
    typeof mapping !== "object" ||
    !options ||
    typeof options.connect !== "function"
  )
    throw new BiopacError("input");
  const connect = options.connect;
  const selections = validateBiopacMapping(mapping);
  const routes = Object.fromEntries(
    selections.map(([metric, channels]) => [
      metric,
      {
        read: (c: BiopacClient<W>) => c.getMostRecentSampleValueArray(),
        select: (reply: Reply): BiopacSnapshot => {
          const values = new Map(
            reply.data.map((v) => [`${v.channel.type}:${v.channel.index}`, v]),
          );
          return {
            kind: "latest-values",
            metric: metric as BiopacMetric,
            clock: "not-provided",
            graphIdentity: "not-provided",
            channels: channels.map((c) => {
              const v = values.get(`${c.type}:${c.index}`);
              if (!v) throw new BiopacError("format", { raw: reply.raw });
              return {
                ...v,
                ...(c.label === undefined ? {} : { label: c.label }),
                ...(c.unit === undefined ? {} : { unit: c.unit }),
              };
            }),
          };
        },
      },
    ]),
  ) as BiopacSnapshotRoutes<M, W>;
  return pullDevice({
    id: "biopac:ndt-latest-values",
    transport: "http",
    routes,
    connect: async (input, signal) => {
      const client = await connect(input, signal);
      if (
        !client ||
        typeof client.getMostRecentSampleValueArray !== "function" ||
        typeof client.close !== "function" ||
        typeof client.stats !== "function"
      )
        throw new BiopacError("input");
      if (claimed.has(client)) throw new BiopacError("ownership");
      if (client.closed || client.stats().pending)
        throw new BiopacError("closed");
      claimed.add(client);
      return client;
    },
  });
}

/** Snapshots explicit host metric/channel selections;shared by snapshot and continuous handles. */
export function validateBiopacMapping(mapping: BiopacMapping) {
  if (!mapping || typeof mapping !== "object") throw new BiopacError("input");
  const selections = Object.entries(mapping).map(([metric, channels]) => {
    if (
      !metrics.includes(metric as BiopacMetric) ||
      !Array.isArray(channels) ||
      !channels.length ||
      channels.length > 4096
    )
      throw new BiopacError("input");
    const seen = new Set<string>();
    return [
      metric,
      channels.map((c: BiopacMappedChannel) => {
        encodeBiopacCall("getMostRecentSampleValue", [c]);
        for (const text of [c.label, c.unit])
          if (
            text !== undefined &&
            (typeof text !== "string" ||
              !text.length ||
              text.length > 256 ||
              /[\x00-\x1f]/.test(text))
          )
            throw new BiopacError("input");
        const key = `${c.type}:${c.index}`;
        if (seen.has(key)) throw new BiopacError("input");
        seen.add(key);
        return Object.freeze({
          type: c.type,
          index: c.index,
          ...(c.label === undefined ? {} : { label: c.label }),
          ...(c.unit === undefined ? {} : { unit: c.unit }),
        });
      }),
    ] as const;
  });
  if (!selections.length) throw new BiopacError("input");
  return selections;
}
