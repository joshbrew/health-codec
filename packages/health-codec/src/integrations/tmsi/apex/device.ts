import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { nativeText } from "../native-structure.js";
import { TmsiSdkError as E, type TmsiSdkSelection } from "../sdk/types.js";
import {
  sdkObject,
  sdkArray,
  sdkInteger,
  sdkSource,
  sdkSameSource,
  sdkLimits,
} from "../sdk/snapshot.js";
import { apexMetadata, snapshotTmsiApexChunk } from "./snapshot.js";
import type {
  TmsiApexMetadata,
  TmsiApexReading,
  TmsiApexSignal,
  TmsiApexSourceOptions,
  TmsiApexConnection,
} from "./types.js";
type Raw =
  | TmsiApexReading
  | { readonly profile: TmsiApexMetadata; readonly metadata: TmsiApexMetadata };
type Routes<S, C extends TmsiApexConnection> = {
  readonly [
    K in "profile" | Extract<keyof S, keyof TmsiSdkSelection>
  ]: PullRoute<C, Raw> & {
    select(
      r: Raw,
      c: C,
    ):
      | (K extends "profile"
          ? TmsiApexMetadata
          : TmsiApexSignal<Extract<K, string>>)
      | undefined;
  };
};
const claimed = new WeakSet<object>();
export function tmsiApexSourceDevice<
  const Selection extends TmsiSdkSelection,
  C extends TmsiApexConnection,
>(selection: Selection, input: TmsiApexSourceOptions<C>) {
  const selected = sdkObject(selection, ["eeg", "emg", "ecg", "eog"]),
    s: Record<string, number[]> = {},
    used = new Set<number>();
  for (const [k, v] of Object.entries(selected))
    s[k] = sdkArray(v, 1, 256).map((n) => {
      const id = sdkInteger(n, 0, 65535);
      if (used.has(id)) throw new E("input");
      used.add(id);
      return id;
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
    ),
    states = new WeakMap<
      C,
      { metadata: TmsiApexMetadata; sequence?: number }
    >(),
    state = (c: C) => {
      const st = states.get(c);
      if (!st) throw new E("metadata");
      return st;
    };
  const read = async (c: C): Promise<Raw | null> => {
    const chunk = await c.read();
    if (chunk === null) return null;
    const st = state(c),
      r = snapshotTmsiApexChunk(chunk, st.metadata, limits, st.sequence);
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
          if ("profile" in r || r.mode !== "signal") return undefined;
          return {
            metric,
            source: r.source,
            sequence: r.sequence,
            sampleCount: r.sampleCount,
            receivedTimeNs: r.receivedTimeNs,
            clock: "host-monotonic-receipt-no-utc",
            unit: "device-native",
            channels: s[metric].map((channelIndex) => {
              const i = r.metadata.descriptor.channels.findIndex(
                  (c) => c.ChanIdx === channelIndex,
                ),
                d = r.metadata.descriptor.channels[i];
              return {
                channelIndex,
                name: nativeText(d.AltChanName),
                declaredUnit: nativeText(d.UnitName),
                sampleRateHz: Math.floor(
                  r.metadata.descriptor.header.BaseFS / 2 ** d.ChanDivider,
                ),
                descriptor: d,
                values: r.rows[i],
                words: r.words[i],
              };
            }),
          };
        },
      };
  return pullDevice<Record<string, never>, C, Raw, Routes<Selection, C>>({
    id: "tmsi:apex-c",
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
      const r = sdkObject(await c.ready, ["metadata"]),
        m = apexMetadata(r.metadata as TmsiApexMetadata, source);
      if (used.size && m.mode !== "signal") throw new E("metadata");
      for (const id of used) {
        const ch = m.descriptor.channels.find((c) => c.ChanIdx === id);
        if (!ch || ch.ChanDivider < 0 || ![1, 2].includes(ch.ChannelType))
          throw new E("metadata");
      }
      states.set(c, { metadata: m });
    },
    routes: routes as Routes<Selection, C>,
  });
}
