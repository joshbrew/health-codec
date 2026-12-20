import { pullDevice, type PullRoute } from "../../../api/pull.js";
import {
  TmsiSdkError as E,
  type TmsiSdkSelection,
  type TmsiSdkConnection,
  type TmsiSdkSourceOptions,
  type TmsiSdkMetadata,
  type TmsiSdkReading,
  type TmsiSdkSignal,
  type TmsiSdkChannel,
} from "./types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
  validateTmsiSdkMetadata,
  snapshotTmsiSdkSampleData,
} from "./snapshot.js";
type Metric<S> = "profile" | Extract<keyof S, keyof TmsiSdkSelection>;
type Raw =
  | TmsiSdkReading
  | {
      readonly profile: Readonly<TmsiSdkMetadata>;
      readonly metadata: Readonly<TmsiSdkMetadata>;
    };
type Data<K> = K extends "profile"
  ? Readonly<TmsiSdkMetadata>
  : TmsiSdkSignal<Extract<K, keyof TmsiSdkSelection>>;
export type TmsiSdkRoutes<S, C extends TmsiSdkConnection> = {
  readonly [K in Metric<S>]: PullRoute<C, Raw> & {
    select(raw: Raw, connection: C): Data<K> | undefined;
  };
};
const claimed = new WeakSet<object>();
/** Inert typed SDK-source definition. Native tools retain concrete C at .api.connection().
 * One cursor;owned raw SampleData plus full deinterleaved rows;no additional queue/backend/polling service.
 */
export function tmsiSdkSourceDevice<
  const S extends TmsiSdkSelection,
  C extends TmsiSdkConnection,
>(selection: S, input: TmsiSdkSourceOptions<C>) {
  const selected = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]),
    assigned = new Set<number>(),
    s: Record<string, readonly number[]> = Object.create(null);
  for (const [metric, value] of Object.entries(selected))
    s[metric] = Object.freeze(
      sdkArray(value, 1, 256).map((v) => {
        const id = sdkInteger(v, 0, 65535);
        if (assigned.has(id)) throw new E("input");
        assigned.add(id);
        return id;
      }),
    );
  const o = sdkObject(input, [
      "source",
      "connect",
      "emptyPollMs",
      "maxEmptyPollMs",
      "maxSamples",
      "maxValues",
      "maxRetainedBytes",
    ]),
    source = sdkSource(o.source),
    connect = input.connect;
  if (typeof connect !== "function") throw new E("input");
  const limits = sdkLimits(
    Object.fromEntries(
      Object.entries(o).filter(([k]) =>
        ["maxSamples", "maxValues", "maxRetainedBytes"].includes(k),
      ),
    ),
  );
  const states = new WeakMap<
    C,
    {
      metadata: Readonly<TmsiSdkMetadata>;
      sequence?: number;
      indices: Map<number, number>;
    }
  >();
  const state = (c: C) => {
    const st = states.get(c);
    if (!st) throw new E("metadata");
    return st;
  };
  const read = async (c: C): Promise<Raw | null> => {
    const value = await c.read();
    if (value === null) return null;
    const st = state(c),
      r = snapshotTmsiSdkSampleData(value, st.metadata, limits, st.sequence);
    st.sequence = r.sequence;
    return r;
  };
  const routes: Record<string, PullRoute<C, Raw>> = {
    profile: {
      read: async (c) => ({
        profile: state(c).metadata,
        metadata: state(c).metadata,
      }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
  };
  for (const metric of ["eeg", "emg", "ecg", "eog"] as const)
    if (s[metric])
      routes[metric] = {
        read,
        select: (r, c) => {
          if ("profile" in r) return undefined;
          const st = state(c),
            channels = r.metadata.channels as readonly TmsiSdkChannel[];
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleData.num_sample_sets,
            sampleSetRateHz: r.metadata.sampleSetRateHz,
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc" as const,
            channels: s[metric].map((id) => {
              const i = st.indices.get(id)!;
              return { ...channels[i], values: r.rows[i] };
            }),
            stateRows: channels.flatMap((channel, i) =>
              [5, 6, 8].includes(channel.channelType)
                ? [{ ...channel, values: r.rows[i] }]
                : [],
            ),
          };
        },
      };
  return pullDevice<Record<string, never>, C, Raw, TmsiSdkRoutes<S, C>>({
    id: "tmsi:python-5.3.0.0-sdk-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      sdkObject(setup, []);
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
        metadata = validateTmsiSdkMetadata(
          ready.metadata as TmsiSdkMetadata,
          source,
        ),
        indices = new Map(
          metadata.channels.map((channel, i) => [channel.channelIndex, i]),
        );
      if (assigned.size) {
        if (metadata.mode !== "signal") throw new E("metadata");
        for (const id of assigned) {
          const index = indices.get(id);
          if (index === undefined) throw new E("metadata");
          const channel = metadata.channels[index] as TmsiSdkChannel;
          if (
            ![1, 2, 3, 4].includes(channel.channelType) ||
            channel.sampleRateHz <= 0 ||
            channel.channelDivider < 0
          )
            throw new E("metadata");
        }
      }
      states.set(c, { metadata, indices });
    },
    routes: routes as TmsiSdkRoutes<S, C>,
  });
}
