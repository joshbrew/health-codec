import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { connectNatNet } from "./client.js";
import {
  NatNetError,
  natNetSignalMetrics,
  type NatNetChannel,
  type NatNetChannels,
  type NatNetMetric,
  type NatNetAnyMetric,
  type NatNetOptions,
  type NatNetConnection,
  type NatNetReading,
  type NatNetFrame,
  type NatNetDescription,
} from "./types.js";
export interface NatNetSignalBatch {
  readonly frameNumber: number;
  readonly timestamp: number;
  readonly clockId: string;
  readonly channels: readonly {
    readonly kind: "force-plate" | "device";
    readonly id: number;
    readonly channel: number;
    readonly samples: Float32Array;
    readonly finite: Uint8Array;
    readonly unit: "native-unspecified";
  }[];
}
export type NatNetMetricData<M extends NatNetAnyMetric> = M extends "activity"
  ? NatNetFrame
  : M extends "profile"
    ? readonly NatNetDescription[]
    : M extends "events"
      ? HealthEventBatch<NatNetReading>
      : NatNetSignalBatch;
export type NatNetRoutes<M extends readonly NatNetAnyMetric[]> = {
  readonly [K in M[number]]: {
    read(c: NatNetConnection): Promise<NatNetReading>;
    select(r: NatNetReading): NatNetMetricData<K> | undefined;
  };
};
const key = (c: NatNetChannel) => {
  if (
    !c ||
    (c.kind !== "force-plate" && c.kind !== "device") ||
    !Number.isInteger(c.id) ||
    c.id < -2147483648 ||
    c.id > 2147483647 ||
    !Number.isInteger(c.channel) ||
    c.channel < 0 ||
    c.channel > 32767
  )
    throw new NatNetError("input");
  return `${c.kind}:${c.id}:${c.channel}`;
};
/** Typed selected motion/events and explicitly bound analog sensors. profile is opt-in and requires model-definition packets in the supplied feed.
 * Native .api.connection().read() exposes model descriptions,server metadata,logs,responses and unknown packets;no SDK or command transaction is implied.
 */
export function natNetDevice<
  const C extends NatNetChannels = {},
  const M extends readonly NatNetMetric<C>[] = readonly Exclude<
    NatNetMetric<C>,
    "profile"
  >[],
>(
  input: Omit<NatNetOptions, "signal"> & {
    readonly channels?: C;
    readonly metrics?: M;
  },
): PullDeviceDefinition<
  Record<string, never>,
  NatNetConnection,
  NatNetReading,
  NatNetRoutes<M>
> {
  const o = { ...input, source: { ...input.source } },
    channels = input.channels ?? {},
    bindings = new Map<string, Set<string>>();
  if (!channels || typeof channels !== "object" || Array.isArray(channels))
    throw new NatNetError("input");
  for (const [k, list] of Object.entries(channels)) {
    if (
      !natNetSignalMetrics.includes(
        k as (typeof natNetSignalMetrics)[number],
      ) ||
      !Array.isArray(list) ||
      !list.length ||
      list.length > 64
    )
      throw new NatNetError("input");
    const selected = new Set<string>(list.map(key));
    if (selected.size !== list.length) throw new NatNetError("input");
    bindings.set(k, selected);
  }
  const metrics = Array.from(
      input.metrics ?? ["activity", "events", ...bindings.keys()],
    ),
    routes: Record<string, unknown> = {};
  if (
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some(
      (m) => !["activity", "events", "profile"].includes(m) && !bindings.has(m),
    )
  )
    throw new NatNetError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c: NatNetConnection) => c.read(),
      select: (r: NatNetReading) => {
        const data = r.packet.data;
        if (metric === "profile")
          return data.kind === "model-definitions"
            ? data.descriptions
            : undefined;
        if (data.kind !== "frame") return;
        if (metric === "activity") return data;
        if (metric === "events")
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: data.frameNumber,
                    unit: "frame",
                    clockId: r.clockId + ":frame",
                  },
                  code: {
                    system: "OptiTrack-NatNet-frame",
                    value: data.frameNumber,
                  },
                },
              ],
            },
            raw: [r],
            done: false,
          } satisfies HealthEventBatch<NatNetReading>;
        const selected: NatNetSignalBatch["channels"][number][] = [];
        for (const [kind, devices] of [
          ["force-plate", data.forcePlates],
          ["device", data.devices],
        ] as const)
          for (const device of devices)
            for (const channel of device.channels)
              if (
                bindings
                  .get(metric)!
                  .has(key({ kind, id: device.id, channel: channel.index }))
              )
                selected.push(
                  Object.freeze({
                    kind,
                    id: device.id,
                    channel: channel.index,
                    samples: channel.samples,
                    finite: channel.finite,
                    unit: "native-unspecified",
                  }),
                );
        return selected.length
          ? ({
              frameNumber: data.frameNumber,
              timestamp: data.timestamp,
              clockId: r.clockId,
              channels: Object.freeze(selected),
            } satisfies NatNetSignalBatch)
          : undefined;
      },
    };
  return pullDevice({
    id: "optitrack:natnet",
    transport: "natnet-datagrams",
    routes: routes as NatNetRoutes<M>,
    connect(setup: Record<string, never>, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new NatNetError("ownership");
      return connectNatNet({ ...o, signal });
    },
  });
}
