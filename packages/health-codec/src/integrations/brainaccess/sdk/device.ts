import { pullDevice, type PullRoute } from "../../../api/pull.js";
import {
  BrainAccessSdkError as E,
  type BrainAccessSdkSelection,
  type BrainAccessSdkSourceOptions,
  type BrainAccessSdkConnection,
  type BrainAccessSdkMetadata,
  type BrainAccessSdkReading,
  type BrainAccessSdkSignal,
  type BrainAccessSdkMotion,
} from "./types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
  validateBrainAccessSdkMetadata,
  snapshotBrainAccessSdkChunk,
} from "./snapshot.js";

type Metric<S> =
  | "profile"
  | Extract<keyof S, "eeg" | "emg" | "ecg" | "eog">
  | (S extends { readonly accelerometer: true } ? "accelerometer" : never)
  | (S extends { readonly gyroscope: true } ? "gyroscope" : never);
type Raw =
  | BrainAccessSdkReading
  | {
      readonly profile: Readonly<BrainAccessSdkMetadata>;
      readonly metadata: Readonly<BrainAccessSdkMetadata>;
    };
type Data<K> = K extends "profile"
  ? Readonly<BrainAccessSdkMetadata>
  : K extends "accelerometer" | "gyroscope"
    ? BrainAccessSdkMotion
    : BrainAccessSdkSignal;
export type BrainAccessSdkRoutes<S, C extends BrainAccessSdkConnection> = {
  readonly [K in Metric<S>]: PullRoute<C, Raw> & {
    select(raw: Raw): Data<K> | undefined;
  };
};
const claimed = new WeakSet<object>();
/** Selected generic getters over a newly owned3.6.1 SDK callback source. No native SDK,scan,BLE,Python or filesystem access on registration.
 * One demand-driven cursor,all original rows in raw,common arrays share owned raw rows. Exact C methods survive at .api.connection(). */
export function brainAccessSdkSourceDevice<
  const S extends BrainAccessSdkSelection,
  C extends BrainAccessSdkConnection,
>(selection: S, input: BrainAccessSdkSourceOptions<C>) {
  const s = sdkObject(selection, [
    "eeg",
    "emg",
    "ecg",
    "eog",
    "accelerometer",
    "gyroscope",
  ]);
  for (const k of ["accelerometer", "gyroscope"])
    if (s[k] !== undefined && s[k] !== true) throw new E("input");
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k] !== undefined) {
      const a = sdkArray(s[k], 1, 64).map((v) => sdkInteger(v, 1, 512));
      if (new Set(a).size !== a.length) throw new E("input");
      s[k] = Object.freeze(a);
    }
  const o = sdkObject(input, [
      "source",
      "connect",
      "maxSamples",
      "maxValues",
      "maxRetainedBytes",
      "emptyPollMs",
      "maxEmptyPollMs",
    ]),
    source = sdkSource(o.source),
    limits = sdkLimits(
      Object.fromEntries(
        ["maxSamples", "maxValues", "maxRetainedBytes"]
          .filter((k) => Object.hasOwn(o, k))
          .map((k) => [k, o[k]]),
      ),
    ),
    connect = input.connect;
  if (typeof connect !== "function") throw new E("input");
  const states = new WeakMap<
    C,
    {
      metadata: Readonly<BrainAccessSdkMetadata>;
      sequence?: number;
      indices: Map<number, number>;
    }
  >();
  const state = (c: C) => {
    const x = states.get(c);
    if (!x) throw new E("metadata");
    return x;
  };
  const read = async (c: C): Promise<Raw | null> => {
    const r = await c.read();
    if (r === null) return null;
    const st = state(c),
      value = snapshotBrainAccessSdkChunk(r, st.metadata, limits, st.sequence);
    st.sequence = value.sequence;
    return value;
  };
  const fields = (r: BrainAccessSdkReading) => ({
    source: r.source,
    sequence: r.sequence,
    sampleCount: r.sampleCount,
    sampleRateHz: r.metadata.sampleRateHz,
    receivedTimeNs: r.receivedTimeNs,
    clock: "host-monotonic-receipt-no-utc" as const,
  });
  const routes: Record<string, PullRoute<C, Raw>> = {
    profile: {
      read: async (c) => ({
        profile: state(c).metadata,
        metadata: state(c).metadata,
      }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
  };
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k])
      routes[k] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return undefined;
          const index = state(c).indices;
          return {
            ...fields(r),
            measurementMode: r.metadata.measurementMode,
            unit: "microvolt",
            channels: (s[k] as number[]).map((id) => ({
              channelId: id,
              label: r.metadata.channels[index.get(id)!].label,
              values: r.rows[index.get(id)!],
            })),
            sampleNumbers: index.has(0) ? r.rows[index.get(0)!] : null,
            streaming: index.has(2625) ? r.rows[index.get(2625)!] : null,
          };
        },
      };
  for (const [k, base] of [
    ["accelerometer", 2561],
    ["gyroscope", 2497],
  ] as const)
    if (s[k])
      routes[k] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return undefined;
          const index = state(c).indices;
          return {
            ...fields(r),
            unit: "device-native",
            x: r.rows[index.get(base)!],
            y: r.rows[index.get(base + 1)!],
            z: r.rows[index.get(base + 2)!],
          };
        },
      };
  return pullDevice<Record<string, never>, C, Raw, BrainAccessSdkRoutes<S, C>>({
    id: "brainaccess:python-3.6.1-sdk-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      if (Object.keys(sdkObject(setup, [])).length) throw new E("ownership");
      const c = await connect(signal);
      if (
        !c ||
        typeof c !== "object" ||
        c.closed ||
        claimed.has(c) ||
        typeof c.read !== "function" ||
        typeof c.close !== "function" ||
        !c.ready ||
        typeof c.ready.then !== "function"
      )
        throw new E("ownership");
      claimed.add(c);
      return c;
    },
    validate: async (c) => {
      sdkSameSource(sdkSource(c.source), source);
      const ready = sdkObject(await c.ready, ["metadata"]),
        metadata = validateBrainAccessSdkMetadata(
          ready.metadata as BrainAccessSdkMetadata,
          source,
        ),
        indices = new Map(metadata.channels.map((c) => [c.channelId, c.index]));
      const floats = (id: number) => {
        const i = indices.get(id);
        if (
          i === undefined ||
          !["float32", "float64"].includes(metadata.channels[i].dtype)
        )
          throw new E("metadata");
      };
      for (const k of ["eeg", "emg", "ecg", "eog"])
        if (s[k]) {
          if (!["voltage", "test-signal"].includes(metadata.measurementMode))
            throw new E("metadata");
          for (const id of s[k] as number[]) {
            if (id > metadata.features.electrodeCount) throw new E("metadata");
            floats(id);
          }
        }
      for (const [k, base] of [
        ["accelerometer", 2561],
        ["gyroscope", 2497],
      ] as const)
        if (s[k]) {
          if (!metadata.features[k]) throw new E("metadata");
          for (let i = 0; i < 3; i++) floats(base + i);
        }
      const counter = indices.get(0);
      if (
        counter !== undefined &&
        metadata.channels[counter].dtype !== "size_t"
      )
        throw new E("metadata");
      states.set(c, { metadata, indices });
    },
    routes: routes as BrainAccessSdkRoutes<S, C>,
  });
}
