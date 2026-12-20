import { pullDevice, type PullRoute } from "../../../api/pull.js";
import {
  DsiSdkError as E,
  type DsiSdkSelection,
  type DsiSdkConnection,
  type DsiSdkSourceOptions,
  type DsiSdkMetadata,
  type DsiSdkReading,
  type DsiSdkSignal,
} from "./types.js";
import {
  object,
  list,
  integer,
  source,
  same,
  limits,
  validateDsiSdkMetadata,
  snapshotDsiSdkChunk,
} from "./snapshot.js";
type Raw =
  | DsiSdkReading
  | {
      readonly profile: Readonly<DsiSdkMetadata>;
      readonly metadata: Readonly<DsiSdkMetadata>;
    };
type Routes<S, C extends DsiSdkConnection> = {
  readonly [
    K in "profile" | Extract<keyof S, keyof DsiSdkSelection>
  ]: PullRoute<C, Raw> & {
    read(
      c: C,
    ): Promise<
      | (K extends "profile"
          ? Extract<Raw, { profile: unknown }>
          : DsiSdkReading)
      | null
    >;
    select(
      r: Raw,
      c: C,
    ):
      | (K extends "profile"
          ? Readonly<DsiSdkMetadata>
          : DsiSdkSignal<Extract<K, keyof DsiSdkSelection>>)
      | undefined;
  };
};
const claimed = new WeakSet<object>();
/** Inert common registration, one demand cursor, no extra sample queue. Native C retains its concrete tools at .api.connection(). */
export function dsiSdkSourceDevice<
  const S extends DsiSdkSelection,
  C extends DsiSdkConnection,
>(selection: S, input: DsiSdkSourceOptions<C>) {
  const selected = object(selection, ["eeg", "emg", "ecg", "eog"]),
    assigned = new Set<number>(),
    s: Record<string, readonly number[]> = Object.create(null);
  for (const [k, v] of Object.entries(selected))
    s[k] = Object.freeze(
      list(v, 1, 256).map((v) => {
        const id = integer(v, 0, 255);
        if (assigned.has(id)) throw new E("input");
        assigned.add(id);
        return id;
      }),
    );
  const o = object(input, [
      "source",
      "connect",
      "emptyPollMs",
      "maxEmptyPollMs",
      "maxSamples",
      "maxValues",
      "maxRetainedBytes",
    ]),
    identity = source(o.source),
    connect = o.connect;
  if (typeof connect !== "function") throw new E("input");
  const bound = limits(
    Object.fromEntries(
      Object.entries(o).filter(([k]) =>
        ["maxSamples", "maxValues", "maxRetainedBytes"].includes(k),
      ),
    ),
  );
  const states = new WeakMap<
    C,
    { metadata: Readonly<DsiSdkMetadata>; sequence?: number }
  >();
  const state = (c: C) => {
    const s = states.get(c);
    if (!s) throw new E("metadata");
    return s;
  };
  const read = async (c: C): Promise<Raw | null> => {
    const r = await c.read();
    if (r === null) return null;
    const s = state(c),
      v = snapshotDsiSdkChunk(r, s.metadata, bound, s.sequence);
    s.sequence = v.sequence;
    return v;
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
        select: (r) => {
          if ("profile" in r) return undefined;
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleCount,
            sampleRateHz: r.metadata.sampleRateHz,
            packetTimes: r.packetTimes,
            receivedTimeNs: r.receivedTimeNs,
            clock: r.metadata.clock,
            unit: "device-native" as const,
            channels: s[metric].map((i) => ({
              ...r.metadata.channels[i],
              values: r.channelRows[i],
            })),
          };
        },
      };
  return pullDevice<Record<string, never>, C, Raw, Routes<S, C>>({
    id: "dsi:c-api-1.13.1-source",
    transport: "native",
    emptyPollMs: input.emptyPollMs,
    maxEmptyPollMs: input.maxEmptyPollMs,
    connect: async (setup, signal) => {
      object(setup, []);
      const c = (await connect(signal)) as C;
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
      same(source(c.source), identity);
      const ready = object(await c.ready, ["metadata"]),
        metadata = validateDsiSdkMetadata(
          ready.metadata as DsiSdkMetadata,
          identity,
        );
      if (
        assigned.size &&
        (!Number.isFinite(metadata.sampleRateHz) ||
          metadata.sampleRateHz <= 0 ||
          metadata.sampleRateHz > 1000000)
      )
        throw new E("metadata");
      for (const i of assigned)
        if (!metadata.channels[i] || metadata.channels[i].isTrigger !== 0)
          throw new E("metadata");
      states.set(c, { metadata });
    },
    routes: routes as Routes<S, C>,
  });
}
