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
  BrainAccessError,
  type BrainAccessConfig,
  type BrainAccessMode,
  type BrainAccessLslConnection,
  type BrainAccessDeviceOptions,
  type BrainAccessReading,
  type BrainAccessMetadata,
  type BrainAccessEeg,
  type BrainAccessMotion,
} from "./types.js";
import {
  brainAccessInteger,
  validateBrainAccessConfig,
  readBrainAccessMetadata,
} from "./metadata.js";
type Route<C, R, Data> = PullRoute<C, R> & { select(reading: R): Data };
export type BrainAccessRoutes<Config extends BrainAccessConfig, C> = {
  readonly eeg: Route<
    C,
    BrainAccessReading<BrainAccessMode<Config>>,
    BrainAccessEeg<BrainAccessMode<Config>>
  >;
} & (Config extends { readonly accelerometer: true }
  ? {
      readonly accelerometer: Route<
        C,
        BrainAccessReading<BrainAccessMode<Config>>,
        BrainAccessMotion<"accelerometer">
      >;
    }
  : {}) &
  (Config extends { readonly gyroscope: true }
    ? {
        readonly gyroscope: Route<
          C,
          BrainAccessReading<BrainAccessMode<Config>>,
          BrainAccessMotion<"gyroscope">
        >;
      }
    : {});
/** One common exclusive source cursor. Native LSL rows/clocks survive in raw; each EEG row includes its paired contact state.
 * Normal mode is the default pin; a test-signal outlet requires explicit selection and remains tagged in data/raw.
 * No interpolation, contact gating, fabricated missing-sample flags or physical model/impedance inference. */
export function brainAccessLslDevice<
  const Config extends BrainAccessConfig,
  Input,
  C extends BrainAccessLslConnection,
>(
  input: Config,
  options: BrainAccessDeviceOptions<Input, C>,
): PullDeviceDefinition<
  Input,
  C,
  BrainAccessReading<BrainAccessMode<Config>>,
  BrainAccessRoutes<Config, C>
> {
  const config = validateBrainAccessConfig(input),
    connect = options.connect,
    maxSamples = brainAccessInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = brainAccessInteger(options.maxValues ?? 262144, 1, 1048576),
    maxBytes = brainAccessInteger(
      options.maxRetainedBytes ?? 8388608,
      1024,
      67108864,
    ),
    states = new WeakMap<
      C,
      {
        source: ReturnType<typeof createSource>;
        metadata: BrainAccessMetadata<BrainAccessMode<Config>>;
        sequence?: number;
      }
    >();
  if (typeof connect !== "function") throw new BrainAccessError("input");
  const read = async (
    c: C,
  ): Promise<BrainAccessReading<BrainAccessMode<Config>> | null> => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new BrainAccessError("metadata");
    const batch = snapshotLslBatch(
      b,
      {
        source: state.source,
        descriptor: state.metadata.descriptor,
        sequence: state.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes: maxBytes,
      },
      (code) => new BrainAccessError(code),
    );
    for (
      let row = state.metadata.contactStart;
      row < batch.channels.length;
      row++
    )
      for (const v of batch.channels[row].values)
        if (v !== 0 && v !== 1) throw new BrainAccessError("format");
    state.sequence = batch.sequence;
    return { batch, brainaccess: state.metadata };
  };
  const shared = (r: BrainAccessReading<BrainAccessMode<Config>>) => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.brainaccess.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps,
  });
  const eeg = (
    r: BrainAccessReading<BrainAccessMode<Config>>,
  ): BrainAccessEeg<BrainAccessMode<Config>> => ({
    ...shared(r),
    outputMode: r.brainaccess.outputMode,
    channels: config.eeg.map((label, i) => ({
      key: r.batch.channels[i].key,
      label,
      unit: "microvolt",
      values: r.batch.channels[i].values,
      contact: r.batch.channels[r.brainaccess.contactStart + i].values,
    })),
    brainaccess: r.brainaccess,
  });
  const motion = <K extends "accelerometer" | "gyroscope">(
    r: BrainAccessReading<BrainAccessMode<Config>>,
    kind: K,
  ): BrainAccessMotion<K> => {
    const start =
      kind === "accelerometer"
        ? r.brainaccess.accelerometerStart!
        : r.brainaccess.gyroscopeStart!;
    return {
      ...shared(r),
      kind,
      unit: (kind === "accelerometer"
        ? "m/s^2"
        : "deg/s") as BrainAccessMotion<K>["unit"],
      x: r.batch.channels[start].values,
      y: r.batch.channels[start + 1].values,
      z: r.batch.channels[start + 2].values,
    };
  };
  const routes = {
    eeg: { read, select: eeg },
    ...(config.accelerometer
      ? {
          accelerometer: {
            read,
            select: (r: BrainAccessReading<BrainAccessMode<Config>>) =>
              motion(r, "accelerometer"),
          },
        }
      : {}),
    ...(config.gyroscope
      ? {
          gyroscope: {
            read,
            select: (r: BrainAccessReading<BrainAccessMode<Config>>) =>
              motion(r, "gyroscope"),
          },
        }
      : {}),
  } as BrainAccessRoutes<Config, C>;
  return pullDevice({
    id: "brainaccess:mobile-1.0-kotlin-2.2-lsl",
    transport: "lsl",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (value: Input, signal: AbortSignal) => {
      const c = await connect(value, signal);
      claimLslProfile(c, (code) => new BrainAccessError(code));
      return c;
    },
    validate: async (c: C) => {
      const ready = await c.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new BrainAccessError("metadata");
      const metadata = await readBrainAccessMetadata(
        ready.descriptors[0] as LslDescriptor,
        config,
      );
      states.set(c, { source: createSource(c.source), metadata });
    },
    routes,
  });
}
