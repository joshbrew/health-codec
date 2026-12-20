import { createSource } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import {
  claimLslProfile,
  snapshotLslBatch,
} from "../../../bridges/lsl-profile.js";
import type { LslDescriptor } from "../../../bridges/types.js";
import {
  validateSmartingLslConfig,
  readSmartingLslMetadata,
  smartingInteger,
} from "./config.js";
import {
  SmartingLslError as E,
  type SmartingLslConfig,
  type SmartingLslOptions,
  type SmartingLslConnection,
  type SmartingLslReading,
  type SmartingLslMetadata,
  type SmartingLslProfile,
  type SmartingLslEeg,
  type SmartingLslMotion,
} from "./types.js";
type Route<C, R, D> = PullRoute<C, R> & { select(r: R): D };
export type SmartingLslRoutes<S extends SmartingLslConfig, C> = {
  readonly profile: Route<
    C,
    SmartingLslReading<S["format"]>,
    SmartingLslProfile<S["format"]>
  >;
} & (S extends { readonly eeg: object }
  ? {
      readonly eeg: Route<
        C,
        SmartingLslReading<S["format"]>,
        SmartingLslEeg<S["format"]>
      >;
    }
  : {}) &
  (S extends { readonly gyroscope: object }
    ? {
        readonly gyroscope: Route<
          C,
          SmartingLslReading<S["format"]>,
          SmartingLslMotion<S["format"]>
        >;
      }
    : {}) &
  (S extends { readonly accelerometer: object }
    ? {
        readonly accelerometer: Route<
          C,
          SmartingLslReading<S["format"]>,
          SmartingLslMotion<S["format"]>
        >;
      }
    : {}) &
  (S extends { readonly magnetometer: object }
    ? {
        readonly magnetometer: Route<
          C,
          SmartingLslReading<S["format"]>,
          SmartingLslMotion<S["format"]>
        >;
      }
    : {});
function profile(r: SmartingLslReading): SmartingLslProfile {
  const b = r.batch;
  return {
    source: b.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: b.timestamps,
    channels: b.channels,
    smarting: r.smarting,
  };
}
/** Mixed observed outlet with one shared cursor. Projections share owned native snapshots;unmapped rows remain in raw/getProfile. No vendor stream layout,calibration,ASR state or100Hz motion reconstruction is guessed. */
export function smartingLslSourceDevice<
  const S extends SmartingLslConfig,
  Input,
  C extends SmartingLslConnection,
>(input: S, options: SmartingLslOptions<Input, C>) {
  const config = validateSmartingLslConfig(input),
    connect = options.connect,
    maxSamples = smartingInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = smartingInteger(options.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes = smartingInteger(
      options.maxRetainedBytes ?? 8388608,
      1024,
      67108864,
    );
  if (typeof connect !== "function") throw new E("input");
  const states = new WeakMap<
    C,
    {
      source: ReturnType<typeof createSource>;
      metadata: SmartingLslMetadata;
      sequence?: number;
    }
  >();
  const read = async (c: C): Promise<SmartingLslReading | null> => {
    const b = await c.read();
    if (b === null) return null;
    const state = states.get(c);
    if (!state) throw new E("ownership");
    const expected = {
      source: state.source,
      descriptor: state.metadata.descriptor,
      sequence: state.sequence,
      maxSamples,
      maxValues,
      maxRetainedBytes,
    };
    const batch =
      config.format === "double64"
        ? snapshotLslBatch(
            b,
            { ...expected, format: "double64" },
            (code) => new E(code),
          )
        : snapshotLslBatch(b, expected, (code) => new E(code));
    state.sequence = b.sequence;
    return { batch, smarting: state.metadata };
  };
  const routes: Record<string, unknown> = {
    profile: { read, select: profile },
  };
  if (config.eeg) {
    const selection = config.eeg,
      indices = selection.rows.map((k) =>
        config.channels.findIndex((c) => c.key === k),
      );
    routes.eeg = {
      read,
      select: (r: SmartingLslReading) => ({
        ...profile(r),
        unit: selection.unit,
        channels: indices.map((i) => r.batch.channels[i]),
      }),
    };
  }
  for (const kind of ["gyroscope", "accelerometer", "magnetometer"] as const) {
    const selection = config[kind];
    if (selection) {
      const indices = [selection.x, selection.y, selection.z].map((k) =>
        config.channels.findIndex((c) => c.key === k),
      );
      routes[kind] = {
        read,
        select: (r: SmartingLslReading) => {
          const { channels, ...p } = profile(r);
          return {
            ...p,
            unit: selection.unit,
            x: channels[indices[0]].values,
            y: channels[indices[1]].values,
            z: channels[indices[2]].values,
          };
        },
      };
    }
  }
  return pullDevice<Input, C, SmartingLslReading, SmartingLslRoutes<S, C>>({
    id: "smarting:host-pinned-lsl",
    transport: "lsl",
    routes: routes as SmartingLslRoutes<S, C>,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal) => {
      const c = await connect(v, signal);
      claimLslProfile(c, (code) => new E(code));
      return c;
    },
    validate: async (c) => {
      const source = createSource(c.source),
        ready = await c.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new E("metadata");
      const metadata = await readSmartingLslMetadata(
        ready.descriptors[0] as LslDescriptor,
        config,
      );
      states.set(c, { source, metadata });
    },
  });
}
