import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import {
  NoraxonError,
  type NoraxonOpenOptions,
  type NoraxonConnection,
  type NoraxonReading,
  type NoraxonMapping,
  type NoraxonMetric,
  type NoraxonChannel,
  type NoraxonHeaders,
  type NoraxonResponse,
  type NoraxonClient,
  type NoraxonControlledClient,
  type NoraxonRequest,
} from "./types.js";
import {
  integer,
  noraxonChannels,
  sameNoraxonSchema,
  noraxonComponents,
} from "./codec.js";
import { createNoraxonClient } from "./client.js";
const freezeHeaders = (snapshot: NoraxonResponse<NoraxonHeaders>) => {
  const stack: object[] = [snapshot];
  while (stack.length) {
    const node = stack.pop()!;
    for (const v of Object.values(node))
      if (v && typeof v === "object" && !Object.isFrozen(v)) stack.push(v);
    Object.freeze(node);
  }
  return snapshot;
};
/** Attach to an existing MR v1 measurement. Setup reads headers and, only when explicitly selected, enables all stream channels.
 * One caller drives pulls, refreshes and pacing; no timer/ring remains while idle. Close aborts HTTP only; never disables channels/stops MR. */
export async function openNoraxon(
  options: NoraxonOpenOptions,
): Promise<NoraxonConnection> {
  const source = createSource(options.source),
    refresh = integer(options.refreshHeadersMs ?? 2000, 1, 300000),
    interval = integer(options.sampleIntervalMs ?? 8, 0, 60000);
  if (
    source.transport !== "http" ||
    !["external", "enable-all"].includes(options.channelControl) ||
    (options.allowControl !== undefined &&
      typeof options.allowControl !== "boolean")
  )
    throw new NoraxonError("input");
  const controlled =
      options.channelControl === "enable-all" || options.allowControl === true
        ? createNoraxonClient({ ...options, allowControl: true })
        : undefined,
    client =
      controlled ?? createNoraxonClient({ ...options, allowControl: false }),
    expected = new Map<number, number>();
  let headers: NoraxonResponse<NoraxonHeaders>,
    revision = 0,
    lastRefresh = performance.now(),
    lastPull = -Infinity,
    sequence = 0,
    reading = false,
    nativeBusy = false,
    closed = false,
    cancelWait: (() => void) | undefined;
  try {
    headers = freezeHeaders(
      await client.getHeaders({ signal: options.signal }),
    );
    if (options.channelControl === "enable-all")
      await controlled!.enableAll({ signal: options.signal });
  } catch (e) {
    await client.close();
    throw e;
  }
  const native = async <T>(operation: () => Promise<T>): Promise<T> => {
    if (closed || client.closed) throw new NoraxonError("closed");
    if (reading || nativeBusy) throw new NoraxonError("busy");
    nativeBusy = true;
    try {
      return await operation();
    } finally {
      nativeBusy = false;
    }
  };
  const tools: NoraxonClient | NoraxonControlledClient = {
    get closed() {
      return closed || client.closed;
    },
    getHeaders: (request) => native(() => client.getHeaders(request)),
    getSamples: (request) => native(() => client.getSamples(request)),
    stats: () => client.stats(),
    close: () => connection.close(),
    ...(controlled
      ? {
          enableAll: (request?: NoraxonRequest) =>
            native(() => controlled.enableAll(request)),
          disableAll: (request?: NoraxonRequest) =>
            native(() => controlled.disableAll(request)),
        }
      : {}),
  };
  const connection: NoraxonConnection = {
    source,
    client: tools,
    get closed() {
      return closed || client.closed;
    },
    metadata: () => structuredClone(headers),
    async read() {
      if (closed || client.closed) throw new NoraxonError("closed");
      if (reading || nativeBusy) throw new NoraxonError("busy");
      reading = true;
      try {
        const wait = lastPull + interval - performance.now();
        if (wait > 0)
          await new Promise<void>((resolve, reject) => {
            const t = setTimeout(() => {
              cancelWait = undefined;
              resolve();
            }, wait);
            cancelWait = () => {
              clearTimeout(t);
              cancelWait = undefined;
              reject(new NoraxonError("closed"));
            };
          });
        if (closed) throw new NoraxonError("closed");
        if (performance.now() - lastRefresh >= refresh) {
          const next = await client.getHeaders();
          const pinned = new Map(headers.data.headers.map((h) => [h.index, h]));
          if (
            next.data.headers.length !== pinned.size ||
            next.data.headers.some(
              (h) =>
                !pinned.has(h.index) ||
                !sameNoraxonSchema(pinned.get(h.index)!, h),
            )
          )
            throw new NoraxonError("descriptor");
          if (
            next.data.headers.some((h) => {
              const old = pinned.get(h.index)!;
              return (
                old.timestamp0_pc_us !== h.timestamp0_pc_us || old.ppm !== h.ppm
              );
            })
          )
            revision++;
          headers = freezeHeaders(next);
          lastRefresh = performance.now();
        }
        lastPull = performance.now();
        const samples = await client.getSamples(),
          base = { source, sequence, headers, samples },
          channels = noraxonChannels(base, expected, revision);
        if (!channels.length) return null;
        sequence++;
        return { ...base, channels };
      } catch (e) {
        closed = true;
        await client.close();
        throw e;
      } finally {
        reading = false;
      }
    },
    close() {
      closed = true;
      cancelWait?.();
      return client.close();
    },
  };
  // Metadata accessor copies; immutable snapshots are shared across reads until refresh to avoid per-batch header graph copies.
  return connection;
}
export interface NoraxonWaveform<M extends NoraxonMetric = NoraxonMetric> {
  readonly metric: M;
  readonly source: NoraxonReading["source"];
  readonly sequence: number;
  readonly channels: readonly NoraxonChannel[];
}
type Keys<M extends NoraxonMapping> = {
  [K in keyof M & NoraxonMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & NoraxonMetric];
export type NoraxonRoutes<M extends NoraxonMapping> = {
  readonly [K in Keys<M>]: PullRoute<NoraxonConnection, NoraxonReading> & {
    select(reading: NoraxonReading): NoraxonWaveform<K> | undefined;
  };
};
/** Host-pinned transport/ownership/schema. Remote setup cannot retarget MR, enable controls or change mappings.
 * Familiar getters are generated only for explicit metric keys; per-channel native units, vector order, indices and clocks remain visible. */
export function noraxonDevice<const M extends NoraxonMapping>(
  mapping: M,
  options: NoraxonOpenOptions,
): PullDeviceDefinition<
  Record<string, never>,
  NoraxonConnection,
  NoraxonReading,
  NoraxonRoutes<M>
> {
  const allowed: readonly NoraxonMetric[] = [
    "emg",
    "eeg",
    "ecg",
    "eog",
    "ppg",
    "eda",
    "temperature",
    "pressure",
    "bloodPressure",
    "respiration",
    "heartRate",
    "hrv",
    "oxygenSaturation",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
  ];
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new NoraxonError("input");
  const entries = Object.entries(mapping).map(([key, channels]) => {
    if (
      !allowed.includes(key as NoraxonMetric) ||
      !Array.isArray(channels) ||
      !channels.length ||
      channels.length > 1024
    )
      throw new NoraxonError("input");
    const seen = new Set<number>();
    return [
      key,
      channels.map((c) => {
        integer(c?.index);
        if (
          seen.has(c.index) ||
          typeof c.id !== "string" ||
          !c.id.length ||
          c.id.length > 4096 ||
          typeof c.type !== "string" ||
          !noraxonComponents(c.type)
        )
          throw new NoraxonError("input");
        seen.add(c.index);
        return Object.freeze({ index: c.index, id: c.id, type: c.type });
      }),
    ] as const;
  });
  if (!entries.length) throw new NoraxonError("input");
  // Capture all trusted options now, including ownership, rather than closing over a mutable registration object.
  const pinned = { ...options, source: createSource(options.source) },
    indices = new Map(
      entries.map(([key, selection]) => [
        key,
        new Set(selection.map((s) => s.index)),
      ]),
    ),
    routes = Object.fromEntries(
      entries.map(([key]) => [
        key,
        {
          read: (c: NoraxonConnection) => c.read(),
          select: (r: NoraxonReading) => {
            const channels = r.channels.filter((c) =>
              indices.get(key)!.has(c.header.index),
            );
            return channels.length
              ? {
                  metric: key,
                  source: r.source,
                  sequence: r.sequence,
                  channels,
                }
              : undefined;
          },
        },
      ]),
    ) as NoraxonRoutes<M>;
  return pullDevice({
    id: "noraxon:mr-http-v1",
    transport: "http",
    connect: async (_input, signal) => openNoraxon({ ...pinned, signal }),
    validate(c) {
      const headers = c.metadata().data.headers;
      for (const [, selection] of entries)
        for (const s of selection) {
          const h = headers.find((h) => h.index === s.index);
          if (!h || h.id !== s.id || h.type !== s.type)
            throw new NoraxonError("descriptor");
        }
    },
    routes,
  });
}
