import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { connectDatagramFeed } from "../../local/datagrams.js";
import { moticonUdpHeader, decodeMoticonUdpBatch } from "./codec.js";
import { openMoticonText } from "./text.js";
import {
  MoticonError,
  moticonMetrics,
  type MoticonMapping,
  type MoticonReading,
  type MoticonSignal,
  type MoticonBatch,
  type MoticonHeader,
  type MoticonTextOptions,
  type MoticonTextInput,
  type MoticonTextConnection,
  type MoticonUdpOptions,
  type MoticonUdpConnection,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MoticonData<K> = K extends "activity"
  ? MoticonBatch
  : K extends "profile"
    ? MoticonHeader
    : K extends "events"
      ? HealthEventBatch<MoticonReading>
      : MoticonSignal;
export type MoticonRoutes<M, C> = {
  readonly [K in Keys<M>]: PullRoute<C, MoticonReading> & {
    select(r: MoticonReading): MoticonData<K>;
  };
};
type Connection = MoticonTextConnection | MoticonUdpConnection;
function routes<const M extends MoticonMapping, C extends Connection>(
  mapping: M,
) {
  if (
    !mapping ||
    typeof mapping !== "object" ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !moticonMetrics.includes(k as never) || v !== true,
    )
  )
    throw new MoticonError("input");
  return Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c: C) =>
          k === "profile"
            ? {
                source: profileSources.get(c)!,
                batch: {
                  header: c.metadata(),
                  rowStart: 0,
                  rows: 0,
                  times: new Float64Array(0),
                  channels: [],
                  events: [],
                  rawRows: [],
                  done: false,
                },
              }
            : c.read(),
        select: (r: MoticonReading) => {
          const b = r.batch;
          if (k === "profile") return b.header;
          if (k === "activity") return b;
          if (k === "events")
            return {
              data: {
                events: b.events.map((e) => ({
                  clock: { ...b.header.clock, value: e.time },
                  code: { system: `moticon/event/${e.group}`, value: e.label },
                  channel: e.group,
                })),
              },
              raw: [r],
              done: b.done,
            };
          return {
            times: b.times,
            clock: b.header.clock,
            channels: b.channels.filter((c) => c.column.kind === k),
            rowStart: b.rowStart,
            rows: b.rows,
            done: b.done,
          };
        },
      },
    ]),
  ) as MoticonRoutes<M, C>;
}
const profileSources = new WeakMap<Connection, MoticonReading["source"]>();
function validate(
  c: Connection,
  mapping: MoticonMapping,
  source: MoticonReading["source"],
) {
  profileSources.set(c, source);
  const h = c.metadata();
  for (const k of Object.keys(mapping))
    if (
      !["activity", "events", "profile"].includes(k) &&
      !h.columns.some((c) => c.kind === k)
    )
      throw new MoticonError("input");
}
export interface MoticonTextDeviceOptions extends Omit<
  MoticonTextOptions,
  "signal"
> {
  /** Host grants an input; remote setup cannot supply a path. Custom BinaryFileSource external handles remain host-owned. */
  readonly open: (
    signal: AbortSignal,
  ) => MoticonTextInput | Promise<MoticonTextInput>;
}
/** File export rows share one common cursor; getActivity contains all channels/COP/events. getProfile does not advance it. */
export function moticonTextDevice<const M extends MoticonMapping>(
  mapping: M,
  input: MoticonTextDeviceOptions,
) {
  const o = { ...input },
    source = createSource(o.source),
    selected = { ...mapping };
  if (typeof o.open !== "function") throw new MoticonError("input");
  return pullDevice({
    id: "moticon:text",
    transport: source.transport,
    routes: routes<M, MoticonTextConnection>(selected as M),
    connect: async (_input: Record<string, never>, signal: AbortSignal) =>
      openMoticonText(await o.open(signal), { ...o, source, signal }),
    validate: (c) => validate(c, selected, source),
    isDone: (r: MoticonReading) => r.batch.done,
  });
}
/** Open one passive desktop UDP feed. Config changes with an equal-width layout cannot be detected; pin/recheck the sender preview. */
export async function connectMoticonUdp(
  input: MoticonUdpOptions,
): Promise<MoticonUdpConnection> {
  const layout = structuredClone(input.layout),
    header = moticonUdpHeader(layout);
  const feed = await connectDatagramFeed(input, MoticonError, (d, c) => {
    const batch = decodeMoticonUdpBatch(d.bytes, header);
    return {
      packetCount: 1,
      batch: {
        source: c.source,
        batch: { ...batch, rowStart: c.index },
        receivedTimeMs: d.receivedTimeMs,
        receivedDatagramIndex: c.index,
        peer: d.peer ? Object.freeze({ ...d.peer }) : undefined,
      },
    };
  });
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    metadata: () => header,
  });
}
/** Same selected getters and native .api connection as recorded files; no direct BLE,device control or private protobuf SDK is claimed. */
export function moticonUdpDevice<const M extends MoticonMapping>(
  mapping: M,
  input: Omit<MoticonUdpOptions, "signal">,
) {
  const o = { ...input, layout: structuredClone(input.layout) },
    source = createSource(o.source),
    selected = { ...mapping };
  moticonUdpHeader(o.layout);
  return pullDevice<
    Record<string, never>,
    MoticonUdpConnection,
    MoticonReading,
    MoticonRoutes<M, MoticonUdpConnection>
  >({
    id: "moticon:udp",
    transport: source.transport,
    routes: routes<M, MoticonUdpConnection>(selected as M),
    connect: (_input: Record<string, never>, signal: AbortSignal) =>
      connectMoticonUdp({ ...o, source, signal }),
    validate: (c) => validate(c, selected, source),
  });
}
