import { createSource } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import {
  claimLslProfile,
  snapshotLslBatch,
} from "../../../bridges/lsl-profile.js";
import type { LslDescriptor, BridgeBatch } from "../../../bridges/types.js";
import {
  validateNeuroelectricsLslConfig,
  readNeuroelectricsLslMetadata,
  neLslInteger,
} from "./metadata.js";
import {
  NeuroelectricsLslError as E,
  type NeuroelectricsLslConfig,
  type NeuroelectricsLslConnection,
  type NeuroelectricsLslOptions,
  type NeuroelectricsLslReading,
  type NeuroelectricsLslSignal,
  type NeuroelectricsLslMotion,
  type NeuroelectricsLslMetadata,
} from "./types.js";
type Route<C, K extends NeuroelectricsLslConfig["kind"], D> = PullRoute<
  C,
  NeuroelectricsLslReading<K>
> & { select(r: NeuroelectricsLslReading<K>): D };
export type NeuroelectricsLslRoutes<
  Config extends NeuroelectricsLslConfig,
  C,
> = Config extends { readonly kind: "eeg" }
  ? { readonly eeg: Route<C, "eeg", NeuroelectricsLslSignal<"eeg">> }
  : Config extends { readonly kind: "accelerometer" }
    ? {
        readonly accelerometer: Route<
          C,
          "accelerometer",
          NeuroelectricsLslMotion
        >;
      }
    : Config extends { readonly kind: "events" }
      ? { readonly events: Route<C, "events", readonly HealthEvent[]> }
      : {
          readonly profile: Route<
            C,
            "quality",
            NeuroelectricsLslSignal<"quality">
          >;
        };
/** Canonical markers use original LSL sample timestamps, including zero and held values. No filtering, edge detection or code translation. */
export function neuroelectricsLslEvents(
  r: NeuroelectricsLslReading<"events">,
): readonly HealthEvent[] {
  const b = r?.batch,
    values = b?.channels?.[0]?.values;
  if (
    !b ||
    r.neuroelectrics?.kind !== "events" ||
    b.channels.length !== 1 ||
    !(values instanceof Int32Array) ||
    !(values.buffer instanceof ArrayBuffer) ||
    !(b.timestamps instanceof Float64Array) ||
    !(b.timestamps.buffer instanceof ArrayBuffer) ||
    values.length !== b.timestamps.length ||
    values.length > 65536 ||
    typeof b.clockId !== "string" ||
    !b.clockId.length
  )
    throw new E("format");
  return Array.from(values, (code, i) => {
    if (!Number.isFinite(b.timestamps[i])) throw new E("format");
    return {
      clock: {
        kind: "device" as const,
        value: b.timestamps[i],
        unit: "s",
        clockId: b.clockId,
      },
      code: { system: "neuroelectrics-nic-marker", value: code },
    };
  });
}
function signal(r: NeuroelectricsLslReading): NeuroelectricsLslSignal {
  const b = r.batch;
  return {
    source: b.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: b.timestamps,
    unit: r.neuroelectrics.unit,
    channels: b.channels,
    neuroelectrics: r.neuroelectrics,
  };
}
/** One explicitly selected NIC outlet. Multiple outlet definitions can share wearer attribution, but retain independent clocks/cursors; no joining/resampling. Native inlet methods stay on .api.connection(). */
export function neuroelectricsLslSourceDevice<
  const Config extends NeuroelectricsLslConfig,
  Input,
  C extends NeuroelectricsLslConnection,
>(input: Config, options: NeuroelectricsLslOptions<Input, C>) {
  const config = validateNeuroelectricsLslConfig(input) as NeuroelectricsLslConfig,
    connect = options.connect,
    maxSamples = neLslInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = neLslInteger(options.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes = neLslInteger(
      options.maxRetainedBytes ?? 8388608,
      1024,
      67108864,
    ),
    states = new WeakMap<
      C,
      {
        source: ReturnType<typeof createSource>;
        metadata: NeuroelectricsLslMetadata;
        sequence?: number;
      }
    >();
  if (typeof connect !== "function") throw new E("input");
  const read = async (c: C): Promise<NeuroelectricsLslReading | null> => {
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
      config.kind === "events"
        ? snapshotLslBatch(
            b,
            { ...expected, format: "int32" },
            (code) => new E(code),
          )
        : snapshotLslBatch(b, expected, (code) => new E(code));
    state.sequence = b.sequence;
    return { batch, neuroelectrics: state.metadata };
  };
  let key: "eeg" | "accelerometer" | "events" | "profile" =
    config.kind === "quality" ? "profile" : config.kind;
  const select = (r: NeuroelectricsLslReading) => {
    if (config.kind === "events")
      return neuroelectricsLslEvents(r as NeuroelectricsLslReading<"events">);
    const s = signal(r);
    if (config.kind === "accelerometer") {
      const row = (key: string) =>
        r.batch.channels.find((c) => c.key === key)!.values as Float32Array;
      const { channels, ...rest } = s;
      return {
        ...rest,
        x: row(config.axes.x),
        y: row(config.axes.y),
        z: row(config.axes.z),
      };
    }
    return s;
  };
  const routes = {
    [key]: { read, select },
  } as unknown as NeuroelectricsLslRoutes<Config, C>;
  return pullDevice<
    Input,
    C,
    NeuroelectricsLslReading,
    NeuroelectricsLslRoutes<Config, C>
  >({
    id: `neuroelectrics:nic-lsl:${config.kind}`,
    transport: "lsl",
    routes,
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
      const metadata = await readNeuroelectricsLslMetadata(
        ready.descriptors[0] as LslDescriptor,
        config,
      );
      states.set(c, { source, metadata });
    },
  });
}
