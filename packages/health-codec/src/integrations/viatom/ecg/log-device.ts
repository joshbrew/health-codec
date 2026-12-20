import { createSource, type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { openViatomEcgLog } from "./logs.js";
import type { ViatomEcgLog, ViatomEcgLogProfile, ViatomEcgLogOptions,
  ViatomEcgLogReading, ViatomEcgLogHeader, ViatomEcgLogBlock } from "./log-types.js";

export type ViatomEcgLogDeviceOptions<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> =
  ViatomEcgLogOptions<P> & {
    readonly source: SourceIdentity;
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    /** Default256,max4096 rows per demand read. */
    readonly batchRecords?: number;
  };
export interface ViatomEcgLogConnection<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> extends ViatomEcgLog<P> {
  read(): Promise<ViatomEcgLogReading<P>>;
}
export type ViatomEcgLogMapping<P extends ViatomEcgLogProfile = ViatomEcgLogProfile> = {
  readonly heartRate?: true; readonly events?: true; readonly profile?: true;
} & (P extends "er1-hr-3byte-v1" ? { readonly activity?: true } : { readonly activity?: never });
export interface ViatomEcgLogHeartRate {
  /** Native HR byte (ER1) or summary word (ER2),not a recomputed rate. */
  readonly values: Uint8Array | Uint16Array;
  readonly unit: "bpm";
  readonly validity: "not-specified";
  readonly clockBasis: "record-index";
  readonly recordIndices: Uint32Array;
}
type Keys<M> = { [K in keyof M]-?: undefined extends M[K] ? never : K }[keyof M];
type Data<K, P extends ViatomEcgLogProfile> = K extends "heartRate"
  ? Omit<ViatomEcgLogHeartRate, "values"> & { readonly values: P extends "er1-hr-3byte-v1" ? Uint8Array : Uint16Array }
  : K extends "events" ? HealthEventBatch<ViatomEcgLogReading<P>>
  : K extends "profile" ? ViatomEcgLogHeader<P> : ViatomEcgLogBlock<P>;
type Routes<M, P extends ViatomEcgLogProfile> = {
  readonly [K in Keys<M>]: PullRoute<ViatomEcgLogConnection<P>, ViatomEcgLogReading<P>> & {
    select(r: ViatomEcgLogReading<P>): Data<K, P> | undefined;
  };
};
/** Finite native HR/activity/analysis logs using canonical common getters,events and .api.connection().
 * Every row keeps source order and exact record-index clock;no inferred physiological validity or UTC.
 */
export function viatomEcgLogDevice<const M extends ViatomEcgLogMapping<P>, const P extends ViatomEcgLogProfile>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcgLogMapping<P>>, never>,
  input: ViatomEcgLogDeviceOptions<P> & { readonly profile: P },
) {
  const hr = input?.profile === "er1-hr-3byte-v1";
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(([k, v]) =>
    !["heartRate", "events", "profile", ...(hr ? ["activity"] : [])].includes(k) || v !== true) || !input || typeof input.open !== "function")
    throw new ViatomError("input");
  const o = { ...input, source: createSource(input.source) }, batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(Object.keys(mapping).map(k => [k, {
    read: async (c: ViatomEcgLogConnection<P>): Promise<ViatomEcgLogReading<P>> => k === "profile"
      ? { kind: "ecg-log-profile", source: o.source, metadata: c.metadata() } : c.read(),
    select: (r: ViatomEcgLogReading<P>): unknown => {
      if (k === "profile") return r.metadata;
      if (r.kind !== "ecg-log") return;
      if (k === "events") return {
        data: { events: r.block.records.map((row, i) => ({
          clock: { kind: "device", value: r.block.start + i, unit: "record-index", clockId: `viatom-ecg-log:${o.source.connectionId}` },
          code: { system: `viatom/${o.profile}`, value: row.profile === "er1-hr-3byte-v1" ? row.flagsRaw : row.result },
          channel: hr ? "heart-rate" : "ecg-analysis",
        })) }, raw: [r], done: r.block.done,
      };
      if (!r.block.count) return;
      if (k === "activity") return r.block;
      return { values: hr ? Uint8Array.from(r.block.records, row => row.heartRate) : Uint16Array.from(r.block.records, row => row.heartRate),
        unit: "bpm", validity: "not-specified", clockBasis: "record-index",
        recordIndices: Uint32Array.from({ length: r.block.count }, (_, i) => r.block.start + i) };
    },
  }])) as Routes<M, P>;
  return pullDevice<Record<string, never>, ViatomEcgLogConnection<P>, ViatomEcgLogReading<P>, Routes<M, P>>({
    id: `viatom:ecg-log:${o.profile}`, transport: o.source.transport, routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const reader = openViatomEcgLog<P>(bytes, o);
      return { get closed() { return reader.closed; }, metadata: () => reader.metadata(), bytes: () => reader.bytes(),
        readBlock: (count?: number) => reader.readBlock(count), close: () => reader.close(),
        read: async () => ({ kind: "ecg-log", source: o.source, metadata: reader.metadata(), block: reader.readBlock(batch) }),
      };
    },
    isDone: r => r.kind === "ecg-log" && r.block.done,
  });
}
