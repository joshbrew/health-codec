import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { TmsiSdkError as E, type TmsiSdkSelection } from "../sdk/types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
} from "../sdk/snapshot.js";
import { sagaMetadata, snapshotTmsiSagaChunk, sagaText } from "./snapshot.js";
import type {
  TmsiSagaMetadata,
  TmsiSagaReading,
  TmsiSagaSignal,
  TmsiSagaSourceOptions,
  TmsiSagaConnection,
} from "./types.js";
type Raw =
  | TmsiSagaReading
  | { readonly profile: TmsiSagaMetadata; readonly metadata: TmsiSagaMetadata };
type Routes<S, C extends TmsiSagaConnection> = {
  readonly [
    K in "profile" | Extract<keyof S, keyof TmsiSdkSelection>
  ]: PullRoute<C, Raw> & {
    select(
      r: Raw,
      c: C,
    ):
      | (K extends "profile"
          ? TmsiSagaMetadata
          : TmsiSagaSignal<Extract<K, keyof TmsiSdkSelection>>)
      | undefined;
  };
};
const claimed = new WeakSet<object>();
/** Inert SAGA C source. Generic signal projection retains native float words and declared-unit provenance;no Python scaling is silently applied. */
export function tmsiSagaSourceDevice<
  const Selection extends TmsiSdkSelection,
  C extends TmsiSagaConnection,
>(selection: Selection, input: TmsiSagaSourceOptions<C>) {
  const rawSelection = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]),
    s: Record<string, number[]> = {},
    used = new Set<number>();
  for (const [key, values] of Object.entries(rawSelection))
    s[key] = sdkArray(values, 1, 256).map((v) => {
      const n = sdkInteger(v, 0, 255);
      if (used.has(n)) throw new E("input");
      used.add(n);
      return n;
    });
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
    { metadata: TmsiSagaMetadata; sequence?: number }
  >();
  const state = (c: C) => {
    const st = states.get(c);
    if (!st) throw new E("metadata");
    return st;
  };
  const read = async (c: C): Promise<Raw | null> => {
    const chunk = await c.read();
    if (chunk === null) return null;
    const st = state(c),
      r = snapshotTmsiSagaChunk(chunk, st.metadata, limits, st.sequence);
    st.sequence = r.sequence;
    return r;
  };
  const routes: Record<string, PullRoute<C, Raw>> = {
    profile: {
      read: async (c) => {
        const m = structuredClone(state(c).metadata);
        return { profile: m, metadata: m };
      },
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
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc",
            unit: "device-native",
            channels: s[metric].map((channelIndex) => {
              const row = r.metadata.activeChannelIndices.indexOf(channelIndex),
                descriptor = r.metadata.descriptor.channels[channelIndex];
              return {
                channelIndex,
                name: sagaText(descriptor.AltChanName),
                declaredUnit: sagaText(descriptor.UnitName),
                sampleRateHz: Math.floor(
                  r.metadata.descriptor.configuration.BaseSampleRateHz /
                    2 ** descriptor.ChanDivider,
                ),
                descriptor,
                values: r.rows[row],
                words: r.words[row],
              };
            }),
          };
        },
      };
  return pullDevice<Record<string, never>, C, Raw, Routes<Selection, C>>({
    id: "tmsi:saga-c",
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
        metadata = sagaMetadata(ready.metadata as TmsiSagaMetadata, source);
      if (used.size && metadata.mode !== "signal") throw new E("metadata");
      for (const i of used) {
        const ch = metadata.descriptor.channels[i];
        if (
          !metadata.activeChannelIndices.includes(i) ||
          !ch ||
          ![1, 2].includes(ch.ChannelType)
        )
          throw new E("metadata");
      }
      states.set(c, { metadata });
    },
    routes: routes as Routes<Selection, C>,
  });
}
