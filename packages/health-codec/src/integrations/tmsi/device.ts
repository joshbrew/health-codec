import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import {
  claimLslProfile,
  snapshotLslBatch,
} from "../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../bridges/types.js";
import {
  TmsiError,
  type TmsiConfig,
  type TmsiMetric,
  type TmsiDeviceOptions,
  type TmsiLslConnection,
  type TmsiReading,
  type TmsiSignal,
  type TmsiMetadata,
} from "./types.js";
import {
  validateTmsiConfig,
  readTmsiMetadata,
  tmsiInteger,
  tmsiMetrics,
} from "./metadata.js";
type Selected<C extends TmsiConfig> = {
  [K in TmsiMetric]: C[K] extends readonly unknown[] ? K : never;
}[TmsiMetric];
export type TmsiRoutes<Config extends TmsiConfig, C> = {
  readonly [K in Selected<Config>]: PullRoute<C, TmsiReading> & {
    select(reading: TmsiReading): TmsiSignal<K>;
  };
};
/** Exact publisher contract with explicit physiological row assignments. Full metadata and unmapped/status/counter rows remain in raw.
 * Getters share one demand-driven inlet cursor. No status-bit/trigger, physical model, live/replay, clock-offset or unit inference.
 * The host connection's concrete native methods remain available on .api.connection(). */
export function tmsiLslDevice<
  const Config extends TmsiConfig,
  Input,
  C extends TmsiLslConnection,
>(
  input: Config,
  options: TmsiDeviceOptions<Input, C>,
): PullDeviceDefinition<Input, C, TmsiReading, TmsiRoutes<Config, C>> {
  const config = validateTmsiConfig(input),
    connect = options.connect,
    maxSamples = tmsiInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = tmsiInteger(options.maxValues ?? 262144, 1, 1048576),
    maxBytes = tmsiInteger(options.maxRetainedBytes ?? 8388608, 1024, 67108864),
    states = new WeakMap<
      C,
      {
        source: ReturnType<typeof createSource>;
        metadata: TmsiMetadata;
        sequence?: number;
        indices: Partial<Record<TmsiMetric, readonly number[]>>;
      }
    >();
  if (typeof connect !== "function") throw new TmsiError("input");
  const read = async (c: C): Promise<TmsiReading | null> => {
    const b = await c.read();
    if (b === null) return null;
    const s = states.get(c);
    if (!s) throw new TmsiError("metadata");
    const batch = snapshotLslBatch(
      b,
      {
        source: s.source,
        descriptor: s.metadata.descriptor,
        sequence: s.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes: maxBytes,
      },
      (code) => new TmsiError(code),
    );
    s.sequence = batch.sequence;
    return { batch, tmsi: s.metadata };
  };
  const routes: Partial<Record<TmsiMetric, PullRoute<C, TmsiReading>>> = {};
  for (const metric of tmsiMetrics)
    if (config[metric])
      routes[metric] = {
        read,
        select: (r, c): TmsiSignal => {
          const s = states.get(c)!;
          return {
            metric,
            source: r.batch.source,
            streamId: r.batch.streamId,
            sequence: r.batch.sequence,
            sampleRateHz: r.batch.sampleRateHz,
            clockId: r.batch.clockId,
            timestamps: r.batch.timestamps,
            channels: s.indices[metric]!.map((i) => ({
              ...s.metadata.channels[i],
              values: r.batch.channels[i].values as Float32Array,
            })),
            tmsi: r.tmsi,
          };
        },
      };
  return pullDevice({
    id: "tmsi:python-5.3-lsl",
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value: Input, signal: AbortSignal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new TmsiError(code));
      return c;
    },
    validate: async (c: C) => {
      const ready = await c.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new TmsiError("metadata");
      const metadata = await readTmsiMetadata(
          ready.descriptors[0] as LslDescriptor,
          config,
        ),
        source = createSource(c.source),
        indices: Partial<Record<TmsiMetric, readonly number[]>> = {};
      for (const metric of tmsiMetrics)
        if (config[metric])
          indices[metric] = config[metric]!.map((s) =>
            metadata.channels.findIndex((c) => c.key === s.key),
          );
      states.set(c, { metadata, source, indices });
    },
    routes: routes as TmsiRoutes<Config, C>,
  });
}
