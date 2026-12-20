import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import {
  claimLslProfile,
  snapshotLslBatch,
} from "../../bridges/lsl-profile.js";
import type {
  LslDescriptor,
  LslFloat32Batch,
  LslStringBatch,
} from "../../bridges/types.js";
import {
  MentalabError,
  type MentalabConfig,
  type MentalabExgConfig,
  type MentalabOrientationConfig,
  type MentalabMarkersConfig,
  type MentalabDeviceOptions,
  type MentalabLslConnection,
  type MentalabReading,
  type MentalabMetadata,
  type MentalabSignal,
  type MentalabMotion,
  type MentalabMarkerRaw,
} from "./types.js";
import {
  mentalabInteger,
  mentalabMetrics,
  validateMentalabConfig,
  readMentalabMetadata,
} from "./metadata.js";
type Route<C, R, Data> = PullRoute<C, R> & { select(reading: R): Data };
export type MentalabRoutes<
  Config extends MentalabConfig,
  C,
> = Config extends MentalabMarkersConfig
  ? {
      readonly events: Route<
        C,
        MentalabReading<Config>,
        HealthEventBatch<MentalabMarkerRaw>
      >;
    }
  : Config extends MentalabOrientationConfig
    ? {
        readonly accelerometer: Route<
          C,
          MentalabReading<Config>,
          MentalabMotion<"accelerometer", Config["channelCount"]>
        >;
        readonly gyroscope: Route<
          C,
          MentalabReading<Config>,
          MentalabMotion<"gyroscope", Config["channelCount"]>
        >;
        readonly magnetometer: Route<
          C,
          MentalabReading<Config>,
          MentalabMotion<"magnetometer", Config["channelCount"]>
        >;
      }
    : Config extends MentalabExgConfig
      ? {
          readonly [
            M in (typeof mentalabMetrics)[number] as Config extends Record<
              M,
              readonly number[]
            >
              ? M
              : never
          ]: Route<C, MentalabReading<Config>, MentalabSignal<M>>;
        }
      : never;
/** One exact outlet per handle. Getters share one exclusive demand-driven cursor; raw always retains every native row.
 * ExG assignment is host-owned. Motion units remain mg/mdps/mgauss; all publisher marker strings are preserved, including repeats.
 * Existing liblsl/gateway backend only. No native dependency import, clock correction, sample fusion or publisher lifecycle is hidden here. */
export function mentalabLslDevice<
  const Config extends MentalabConfig,
  Input,
  C extends MentalabLslConnection,
>(
  input: Config,
  options: MentalabDeviceOptions<Input, C>,
): PullDeviceDefinition<
  Input,
  C,
  MentalabReading<Config>,
  MentalabRoutes<Config, C>
> {
  const config: MentalabConfig = validateMentalabConfig(
      input,
    ) as MentalabConfig,
    connect = options.connect,
    maxSamples = mentalabInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = mentalabInteger(options.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes = mentalabInteger(
      options.maxRetainedBytes ?? 8388608,
      1024,
      67108864,
    ),
    states = new WeakMap<
      C,
      {
        source: ReturnType<typeof createSource>;
        metadata: MentalabMetadata;
        sequence?: number;
      }
    >();
  if (typeof connect !== "function") throw new MentalabError("input");
  const read = async (c: C): Promise<MentalabReading<Config> | null> => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new MentalabError("metadata");
    const limits = {
        source: state.source,
        descriptor: state.metadata.descriptor,
        sequence: state.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes,
      },
      error = (code: ConstructorParameters<typeof MentalabError>[0]) =>
        new MentalabError(code),
      batch =
        config.kind === "markers"
          ? snapshotLslBatch(b, { ...limits, format: "string" }, error)
          : snapshotLslBatch(b, limits, error);
    state.sequence = batch.sequence;
    return { batch, mentalab: state.metadata } as MentalabReading<Config>;
  };
  const shared = (r: MentalabReading<Config>) => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.batch.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps,
  });
  const routes: Record<string, PullRoute<C, MentalabReading<Config>>> = {};
  if (config.kind === "markers")
    routes.events = {
      read,
      select: (r) => {
        const b = r.batch as LslStringBatch,
          raw: MentalabMarkerRaw[] = b.channels[0].values.map((value, i) => ({
            value,
            timestamp: b.timestamps[i],
            clockId: b.clockId,
            channel: "channel:0",
          }));
        return {
          data: {
            events: raw.map((v) => ({
              clock: {
                kind: "device" as const,
                value: v.timestamp,
                unit: "s",
                clockId: v.clockId,
              },
              code: { system: "Mentalab-explorepy-marker", value: v.value },
              channel: v.channel,
            })),
          },
          raw,
          done: false,
        } satisfies HealthEventBatch<MentalabMarkerRaw>;
      },
    };
  else if (config.kind === "exg")
    for (const metric of mentalabMetrics)
      if (config[metric])
        routes[metric] = {
          read,
          select: (r) => ({
            ...shared(r),
            metric,
            mentalab: r.mentalab,
            channels: config[metric]!.map((i) => ({
              key: r.batch.channels[i].key,
              label: config.channelNames[i],
              index: i,
              unit: "uV",
              values: r.batch.channels[i].values,
            })),
          }),
        };
  if (config.kind === "orientation")
    for (const [kind, start, unit] of [
      ["accelerometer", 0, "mg"],
      ["gyroscope", 3, "mdps"],
      ["magnetometer", 6, "mgauss"],
    ] as const)
      routes[kind] = {
        read,
        select: (r) => {
          const b = r.batch as LslFloat32Batch;
          return {
            ...shared(r),
            kind,
            unit,
            x: b.channels[start].values,
            y: b.channels[start + 1].values,
            z: b.channels[start + 2].values,
            quaternion:
              config.channelCount === 13
                ? {
                    unit: "1",
                    w: b.channels[9].values,
                    x: b.channels[10].values,
                    y: b.channels[11].values,
                    z: b.channels[12].values,
                  }
                : undefined,
            mentalab: r.mentalab,
          };
        },
      };
  return pullDevice({
    id: `mentalab:explorepy:${config.kind}`,
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value: Input, signal: AbortSignal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new MentalabError(code));
      return c;
    },
    validate: async (c: C) => {
      const ready = await c.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new MentalabError("metadata");
      const metadata = await readMentalabMetadata(
        ready.descriptors[0] as LslDescriptor,
        config,
      );
      states.set(c, { source: createSource(c.source), metadata });
    },
    routes: routes as MentalabRoutes<Config, C>,
  });
}
