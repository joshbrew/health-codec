import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  createViatomBpm188,
  snapshotBpm188,
  bpm188HistoryPolicy,
} from "./native.js";
import type {
  ViatomBpm188Options,
  ViatomBpm188HistoryOptions,
  ViatomBpm188History,
  ViatomBpm188HistoryReading,
  ViatomBpm188Metadata,
  ViatomBpm188Record,
  ViatomBpm188Close,
} from "./types.js";
export type ViatomBpm188HistoryDeviceOptions = Omit<
  ViatomBpm188Options,
  "signal"
> & {
  readonly deviceUserId: 0 | 1;
  readonly history?: Omit<ViatomBpm188HistoryOptions, "signal">;
  readonly batchRecords?: number;
};
export interface ViatomBpm188HistoryProfile {
  readonly native: ViatomBpm188Metadata;
  readonly selectedDeviceUserId: 0 | 1;
  readonly selectedRecords: number;
  readonly complete: true;
  readonly completion: "both-native-bank-terminals";
  readonly integrity: "frame-xor-only";
}
export interface ViatomBpm188HistoryAcquisition {
  readonly requestRaw: Uint8Array;
  readonly receivedBytes: number;
  readonly bankTerminals: readonly [0, 1];
  readonly close: ViatomBpm188Close;
}
export interface ViatomBpm188HistoryConnection {
  readonly closed: boolean;
  profile(): ViatomBpm188HistoryProfile;
  readBlock(records?: number): {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly records: readonly ViatomBpm188HistoryReading[];
  };
  /** Full native two-user download,local administrative access. Common results/raw blocks are selected-user-only. */ history(): ViatomBpm188History;
  acquisition(): ViatomBpm188HistoryAcquisition;
  close(): void;
}
export interface ViatomBpm188HistoryHeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "history-record";
  readonly validity: "not-specified";
  readonly clockBasis: "record-index";
  readonly calendars: readonly ViatomBpm188Record["calendar"][];
}
type Mapping = {
  readonly bloodPressure?: true;
  readonly heartRate?: true;
  readonly profile?: true;
};
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = {
  readonly source: ViatomBpm188Options["source"];
  readonly metadata: ViatomBpm188HistoryProfile;
} & (
  | { readonly kind: "profile"; readonly done: true }
  | {
      readonly kind: "records";
      readonly block: ReturnType<ViatomBpm188HistoryConnection["readBlock"]>;
      readonly done: boolean;
    }
);
type Data<K> = K extends "profile"
  ? ViatomBpm188HistoryProfile
  : K extends "bloodPressure"
    ? { readonly records: readonly ViatomBpm188Record[] }
    : ViatomBpm188HistoryHeartRate;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomBpm188HistoryConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Compact finite native history workflow:INFO,bounded two-bank transfer,clean link close,then selected-user BP/pulse getters.
 * Bank terminal record packets remain records;no undocumented empty-record heuristic or user mapping is invented.
 */
export function viatomBpm188HistoryDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomBpm188HistoryDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["bloodPressure", "heartRate", "profile"].includes(k) || v !== true,
    ) ||
    ![0, 1].includes(input.deviceUserId)
  )
    throw new ViatomError("input");
  const o = snapshotBpm188(input),
    uid = input.deviceUserId,
    p = bpm188HistoryPolicy(input.history),
    batch = viatomBound(input.batchRecords ?? 64, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "profile" ? "profile" : "records",
        read: async (c: ViatomBpm188HistoryConnection): Promise<Reading> => {
          const metadata = c.profile();
          if (key === "profile")
            return { source: o.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: o.source,
            metadata,
            kind: "records",
            block,
            done: block.done,
          };
        },
        select: (r: Reading): unknown => {
          if (r.kind === "profile") return r.metadata;
          if (!r.block.count) return;
          const rows = r.block.records.map((row) => row.data.record);
          return key === "bloodPressure"
            ? { records: rows }
            : {
                values: Uint16Array.from(rows, (row) => row.pulseRate),
                unit: "bpm",
                origin: "history-record",
                validity: "not-specified",
                clockBasis: "record-index",
                calendars: rows.map((row) => row.calendar),
              };
        },
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomBpm188HistoryConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:bpm188-history",
    transport: o.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const c = createViatomBpm188({ ...o, signal });
      let history: ViatomBpm188History | undefined,
        metadata: ViatomBpm188Metadata | undefined,
        failed = false,
        error: unknown;
      try {
        await c.ready;
        history = await c.readHistory({ ...p, signal });
        metadata = c.metadata();
      } catch (e) {
        failed = true;
        error = e;
      }
      const close = await c.close();
      if (failed) throw error;
      if (signal.aborted) throw new ViatomError("aborted");
      if (close.forced || !close.linkClosed) throw new ViatomError("transport");
      const nativeHistory = history!,
        rows = nativeHistory.records.filter(
          (row) => row.data.record.deviceUserIdRaw === uid,
        );
      let position = 0,
        closed = false;
      const profile: ViatomBpm188HistoryProfile = {
          native: metadata!,
          selectedDeviceUserId: uid,
          selectedRecords: rows.length,
          complete: true,
          completion: nativeHistory.completion,
          integrity: nativeHistory.integrity,
        },
        acquisition: ViatomBpm188HistoryAcquisition = {
          requestRaw: nativeHistory.requestRaw,
          receivedBytes: nativeHistory.receivedBytes,
          bankTerminals: [0, 1],
          close,
        };
      const check = () => {
        if (closed) throw new ViatomError("closed");
      };
      return {
        get closed() {
          return closed;
        },
        profile() {
          check();
          return structuredClone(profile);
        },
        readBlock(requested = batch) {
          check();
          const n = viatomBound(requested, 1, 4096),
            start = position,
            count = Math.min(n, rows.length - position);
          position += count;
          return {
            start,
            count,
            done: position === rows.length,
            records: structuredClone(rows.slice(start, start + count)),
          };
        },
        history() {
          check();
          return structuredClone(nativeHistory);
        },
        acquisition: () => structuredClone(acquisition),
        close() {
          closed = true;
        },
      };
    },
  });
}
