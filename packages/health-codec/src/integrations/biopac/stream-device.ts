import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import { BiopacError } from "./types.js";
import {
  validateBiopacMapping,
  type BiopacMapping,
  type BiopacMetric,
  type BiopacSnapshotRoutes,
} from "./device.js";
import type {
  BiopacBinaryConnection,
  BiopacBinaryReading,
  BiopacBinarySegment,
} from "./binary.js";
export interface BiopacWaveform<M extends BiopacMetric = BiopacMetric> {
  readonly kind: "waveform";
  readonly metric: M;
  readonly source: BiopacBinaryReading["source"];
  readonly streamId: string;
  readonly transport: "tcp" | "udp";
  readonly continuity: BiopacBinaryReading["packet"]["continuity"];
  /** Each segment retains its explicit connection clock/index basis and per-channel rate. No UTC/sample repair. */
  readonly segments: readonly {
    readonly indexBasis: BiopacBinarySegment["layout"]["indexBasis"];
    readonly frameIndices: Float64Array;
    readonly channels: BiopacBinarySegment["channels"];
  }[];
}
export type BiopacStreamRoutes<
  M extends BiopacMapping,
  C extends BiopacBinaryConnection,
> = {
  readonly [
    K in keyof BiopacSnapshotRoutes<M, false> & BiopacMetric
  ]: PullRoute<C, BiopacBinaryReading> & {
    select(reading: BiopacBinaryReading): BiopacWaveform<K> | undefined;
  };
};
const claimed = new WeakSet<object>();
/** One shared exclusive consumer across all selected metrics/connections. Each read returns the selected values in that packet;
 * multiple connections retain independent clocks and are never merged/aligned. Unrelated packets are counted/discarded by pullDevice.
 * Receiver keeps draining in its own bounded worker while getters are idle. Closing never controls AcqKnowledge acquisition/outputs. */
export function biopacStreamDevice<
  const M extends BiopacMapping,
  Input,
  C extends BiopacBinaryConnection,
>(
  mapping: M,
  options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
  },
): PullDeviceDefinition<
  Input,
  C,
  BiopacBinaryReading,
  BiopacStreamRoutes<M, C>
> {
  const selections = validateBiopacMapping(mapping),
    connect = options?.connect;
  if (typeof connect !== "function") throw new BiopacError("input");
  const routes = Object.fromEntries(
    selections.map(([metric, channels]) => {
      const chosen = new Map(channels.map((c) => [`${c.type}:${c.index}`, c]));
      return [
        metric,
        {
          read: (c: C) => c.read(),
          select: (r: BiopacBinaryReading): BiopacWaveform | undefined => {
            const segments = r.packet.segments
              .map((s) => ({
                indexBasis: s.layout.indexBasis,
                frameIndices: s.frameIndices,
                channels: s.channels
                  .filter((c) =>
                    chosen.has(
                      `${c.config.channel.type}:${c.config.channel.index}`,
                    ),
                  )
                  .map((c) => {
                    const selection = chosen.get(
                      `${c.config.channel.type}:${c.config.channel.index}`,
                    )!;
                    return {
                      ...c,
                      config: {
                        ...c.config,
                        ...(selection.label === undefined
                          ? {}
                          : { label: selection.label }),
                        ...(selection.unit === undefined
                          ? {}
                          : { unit: selection.unit }),
                      },
                    };
                  }),
              }))
              .filter((s) => s.channels.some((c) => c.values.length));
            return segments.length
              ? {
                  kind: "waveform",
                  metric: metric as BiopacMetric,
                  source: r.source,
                  streamId: r.streamId,
                  transport: r.packet.transport,
                  continuity: r.packet.continuity,
                  segments,
                }
              : undefined;
          },
        },
      ];
    }),
  ) as BiopacStreamRoutes<M, C>;
  return pullDevice({
    id: "biopac:ndt-waveform",
    transport: "biopac-ndt",
    routes,
    connect: async (input, signal) => {
      const c = await connect(input, signal);
      if (
        !c ||
        typeof c.read !== "function" ||
        typeof c.close !== "function" ||
        typeof c.closed !== "boolean"
      )
        throw new BiopacError("input");
      if (claimed.has(c)) throw new BiopacError("ownership");
      if (c.closed) throw new BiopacError("closed");
      claimed.add(c);
      return c;
    },
  });
}
