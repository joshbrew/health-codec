import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { connectViconOsc } from "./client.js";
import {
  ViconError,
  viconSignalMetrics,
  type ViconChannel,
  type ViconChannels,
  type ViconMetric,
  type ViconAnyMetric,
  type ViconOscOptions,
  type ViconConnection,
  type ViconReading,
  type ViconMotionRecord,
  type ViconDeviceSamples,
  type ViconFrame,
} from "./types.js";
export interface ViconActivity {
  readonly frame: ViconFrame;
  readonly records: readonly ViconMotionRecord[];
  readonly completeness: "datagram-only";
}
export interface ViconSignalBatch {
  readonly frame: ViconFrame;
  readonly channels: readonly ViconDeviceSamples[];
  readonly clockId: string;
  readonly completeness: "datagram-only";
}
export type ViconMetricData<M extends ViconAnyMetric> = M extends "activity"
  ? ViconActivity
  : M extends "events"
    ? HealthEventBatch<ViconReading>
    : ViconSignalBatch;
export type ViconRoutes<M extends readonly ViconAnyMetric[]> = {
  readonly [K in M[number]]: {
    read(c: ViconConnection): Promise<ViconReading>;
    select(r: ViconReading): ViconMetricData<K> | undefined;
  };
};
/** Build a literal native device address. No wildcard matching,URL decoding,case folding or sensor inference. */
export function viconDeviceAddress(c: ViconChannel): string {
  if (!c || typeof c !== "object") throw new ViconError("input");
  for (const s of [c.device, c.output, c.component])
    if (
      typeof s !== "string" ||
      !s.length ||
      s.length > 256 ||
      /[^\x20-\x7e]|\//.test(s)
    )
      throw new ViconError("input");
  return `/vicon/device/${c.device}/${c.output}/${c.component}`;
}
/** Few-line Tracker setup with exact channel bindings. Only selected getters exist;native tools live exclusively on .api.
 * activity contains native pose/marker/centroid records;other sensors require explicit device/output/component declarations. Raw retains the entire original bundle.
 */
export function viconOscDevice<
  const C extends ViconChannels = {},
  const M extends readonly ViconMetric<C>[] = readonly ViconMetric<C>[],
>(
  input: Omit<ViconOscOptions, "signal"> & {
    readonly channels?: C;
    readonly metrics?: M;
  },
): PullDeviceDefinition<
  Record<string, never>,
  ViconConnection,
  ViconReading,
  ViconRoutes<M>
> {
  const o = { ...input, source: { ...input.source } },
    channels = input.channels ?? {},
    bindings = new Map<string, Set<string>>();
  if (!channels || typeof channels !== "object" || Array.isArray(channels))
    throw new ViconError("input");
  for (const [key, list] of Object.entries(channels)) {
    if (
      !viconSignalMetrics.includes(
        key as (typeof viconSignalMetrics)[number],
      ) ||
      !Array.isArray(list) ||
      !list.length ||
      list.length > 64
    )
      throw new ViconError("input");
    const addresses = new Set<string>(list.map(viconDeviceAddress));
    if (addresses.size !== list.length) throw new ViconError("input");
    bindings.set(key, addresses);
  }
  const metrics = Array.from(
      input.metrics ?? ["activity", "events", ...bindings.keys()],
    ),
    routes: Record<string, unknown> = {};
  if (
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => m !== "activity" && m !== "events" && !bindings.has(m))
  )
    throw new ViconError("input");
  for (const metric of metrics)
    routes[metric] = {
      read: (c: ViconConnection) => c.read(),
      select: (r: ViconReading) => {
        const { frame, records } = r.packet;
        if (metric === "events")
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: frame.frameNumber,
                    unit: "frame",
                    clockId: r.clockId,
                  },
                  code: {
                    system: "Vicon-Tracker-frame",
                    value:
                      typeof frame.frameNumber === "bigint"
                        ? frame.frameNumber.toString()
                        : frame.frameNumber,
                  },
                },
              ],
            },
            raw: [r],
            done: false,
          } satisfies HealthEventBatch<ViconReading>;
        if (metric === "activity") {
          const motion = records.filter((x): x is ViconMotionRecord =>
            ["segment", "marker", "unlabeled", "centroids"].includes(x.kind),
          );
          return motion.length
            ? ({
                frame,
                records: Object.freeze(motion),
                completeness: "datagram-only",
              } satisfies ViconActivity)
            : undefined;
        }
        const selected = records.filter(
          (x): x is ViconDeviceSamples =>
            x.kind === "device" && bindings.get(metric)!.has(x.native.address),
        );
        return selected.length
          ? ({
              frame,
              channels: Object.freeze(selected),
              clockId: r.clockId,
              completeness: "datagram-only",
            } satisfies ViconSignalBatch)
          : undefined;
      },
    };
  return pullDevice({
    id: "vicon:tracker-osc",
    transport: "vicon-osc",
    routes: routes as ViconRoutes<M>,
    connect(setup: Record<string, never>, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new ViconError("ownership");
      return connectViconOsc({ ...o, signal });
    },
  });
}
