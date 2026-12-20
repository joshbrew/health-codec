import { type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { openViatomCheckmeProLog, snapshotProSelection } from "./logs.js";
import { viatomCheckmeProLogName } from "./logs.js";
import { prepareClassicAcquisition } from "../checkme/acquire.js";
import type { ViatomCheckmeProSourceOptions, ViatomCheckmeProAcquisition } from "./native-types.js";
import type { ViatomCheckmeProLogKind, ViatomCheckmeProLogOptions, ViatomCheckmeProLog, ViatomCheckmeProLogHeader, ViatomCheckmeProLogBlock } from "./types.js";

export type ViatomCheckmeProLogDeviceOptions<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = ViatomCheckmeProLogOptions<K> & ViatomCheckmeProSourceOptions & {
  /** Default256,max4096 complete rows per shared cursor. */
  readonly batchRecords?: number;
};
type Metrics<K> = K extends "oximetry" | "daily-check" ? "heartRate" | "oxygenSaturation"
  : K extends "temperature" ? "temperature" : K extends "glucose" ? "glucose"
  : K extends "blood-pressure" ? "bloodPressure" | "heartRate"
  : K extends "pedometer" ? "steps" | "activity" : K extends "sleep" ? "sleep" : never;
export type ViatomCheckmeProLogMapping<K extends ViatomCheckmeProLogKind> = { readonly [R in "profile" | "events" | Metrics<K>]?: true };
export type ViatomCheckmeProLogReading<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> = {
  readonly kind: "checkme-pro-log"; readonly source: SourceIdentity;
  readonly metadata: ViatomCheckmeProLogHeader<K>; readonly block: ViatomCheckmeProLogBlock<K>;
} | { readonly kind: "checkme-pro-log-profile"; readonly source: SourceIdentity; readonly metadata: ViatomCheckmeProLogHeader<K> };
export interface ViatomCheckmeProLogConnection<K extends ViatomCheckmeProLogKind = ViatomCheckmeProLogKind> extends ViatomCheckmeProLog<K> {
  /** Null for a host-loaded file;native route includes checked INFO,END and close receipts without a duplicate file copy. */
  acquisition(): ViatomCheckmeProAcquisition | null;
  read(): Promise<ViatomCheckmeProLogReading<K>>;
}
/** Common metric carries exact typed native rows and record clocks;no lossy universal schema or invented validity/units. */
export interface ViatomCheckmeProLogMetric<K extends ViatomCheckmeProLogKind, R> {
  readonly metric: R;
  readonly records: ViatomCheckmeProLogBlock<K>["records"];
  readonly recordIndices: Uint32Array;
  readonly clockBasis: "record-index";
  readonly validity: "not-specified";
}
type Keys<M> = { [K in keyof M]-?: undefined extends M[K] ? never : K }[keyof M];
type ProRoutes<M, K extends ViatomCheckmeProLogKind> = { readonly [R in Keys<M>]: PullRoute<ViatomCheckmeProLogConnection<K>, ViatomCheckmeProLogReading<K>> & {
  select(r: ViatomCheckmeProLogReading<K>): (R extends "profile" ? ViatomCheckmeProLogHeader<K> : R extends "events" ? HealthEventBatch<ViatomCheckmeProLogReading<K>> : ViatomCheckmeProLogMetric<K, R>) | undefined;
} };
const metrics = { users: [], ecg: [], oximetry: ["heartRate", "oxygenSaturation"], "daily-check": ["heartRate", "oxygenSaturation"], temperature: ["temperature"], sleep: ["sleep"], "blood-pressure": ["bloodPressure", "heartRate"], pedometer: ["steps", "activity"], glucose: ["glucose"] } as const;
/** Finite selected Pro list with familiar getters and native .api.connection() tools.
 * All non-profile routes share ONE exclusive cursor:use a stream/raw rows for multiple fields together,or a separate handle for independent passes.
 * getSleep returns summaries,not stages/point files;ECG indices expose events,not waveforms. App source.targetUserId never selects a device user.
 */
export function viatomCheckmeProLogDevice<const K extends ViatomCheckmeProLogKind, const M extends ViatomCheckmeProLogMapping<K>>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomCheckmeProLogMapping<K>>, never>, input: ViatomCheckmeProLogDeviceOptions<K>,
) {
  if (!input || input.profile !== "checkme-pro-fixed-records-v1" || input.checksum !== "preserve") throw new ViatomError("input");
  const selection = snapshotProSelection<K>(input.selection), allowed: readonly string[] = ["profile", "events", ...metrics[selection.kind]];
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(([k, v]) => !allowed.includes(k) || v !== true)) throw new ViatomError("input");
  const acquire = prepareClassicAcquisition(input, input.maxBytes, viatomCheckmeProLogName<K>(selection), "checkme-pro-classic-v1");
  const o = { ...input, selection, source: acquire.source },
    batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  viatomBound(o.maxBytes ?? 4194304, 0, 67108864); viatomBound(o.maxRecords ?? 1000000, 0, 8000000);
  const routes = Object.fromEntries(Object.keys(mapping).map((k) => [k, {
    read: async (c: ViatomCheckmeProLogConnection<K>): Promise<ViatomCheckmeProLogReading<K>> => k === "profile" ? { kind: "checkme-pro-log-profile", source: o.source, metadata: c.metadata() } : c.read(),
    select: (r: ViatomCheckmeProLogReading<K>): unknown => {
      if (k === "profile") return r.metadata;
      if (r.kind !== "checkme-pro-log") return;
      if (k === "events") return { data: { events: r.block.records.map((row, i) => ({ clock: { kind: "device", value: r.block.start + i, unit: "record-index", clockId: `viatom-checkme-pro:${o.source.connectionId}` }, code: { system: `viatom/checkme-pro/${selection.kind}`, value: "resultCode" in row ? row.resultCode : row.kind }, channel: row.kind })) }, raw: [r], done: r.block.done };
      if (!r.block.count) return;
      return { metric: k, records: r.block.records, recordIndices: Uint32Array.from({ length: r.block.count }, (_, i) => r.block.start + i), clockBasis: "record-index", validity: "not-specified" };
    },
  }])) as ProRoutes<M, K>;
  return pullDevice<Record<string, never>, ViatomCheckmeProLogConnection<K>, ViatomCheckmeProLogReading<K>, ProRoutes<M, K>>({
    id: `viatom:checkme-pro-log:${selection.kind}`, transport: o.source.transport, routes,
    connect: async (_input, signal) => {
      if (signal.aborted) throw new ViatomError("aborted");
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomCheckmeProLog<K>(bytes, o);
      return { get closed() { return r.closed; }, metadata: () => r.metadata(), acquisition: () => receipt ? structuredClone(receipt) : null, bytes: () => r.bytes(), readBlock: (n) => r.readBlock(n), close: () => r.close(), read: async () => ({ kind: "checkme-pro-log", source: o.source, metadata: r.metadata(), block: r.readBlock(batch) }) };
    },
    isDone: (r) => r.kind === "checkme-pro-log" && r.block.done,
  });
}
