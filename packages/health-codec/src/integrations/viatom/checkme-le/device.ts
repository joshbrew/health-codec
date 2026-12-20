import { type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { openViatomCheckmeLeLog } from "./logs.js";
import { openViatomCheckmeLeRecording } from "./recording.js";
import {
  prepareCheckmeLeAcquisition,
  type ViatomCheckmeLeSourceOptions,
  type ViatomCheckmeLeRecordingSourceOptions,
  type ViatomCheckmeLeAcquisition,
} from "./acquire.js";
import { viatomCheckmeLeLogName } from "./native.js";
import type {
  ViatomCheckmeLeLogKind,
  ViatomCheckmeLeLogOptions,
  ViatomCheckmeLeLog,
  ViatomCheckmeLeLogHeader,
  ViatomCheckmeLeLogBlock,
  ViatomCheckmeLeCalendar,
  ViatomCheckmeLeRecordingOptions,
  ViatomCheckmeLeRecording,
  ViatomCheckmeLeRecordingHeader,
  ViatomCheckmeLeWave,
  ViatomCheckmeLeHeartRate,
  ViatomCheckmeLeSampleBlock,
} from "./types.js";
export type ViatomCheckmeLeLogDeviceOptions<
  K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind,
> = ViatomCheckmeLeLogOptions<K> &
  ViatomCheckmeLeSourceOptions & {
    /** Default256,max4096 complete rows. */ readonly batchRecords?: number;
  };
export type ViatomCheckmeLeLogMapping<K extends ViatomCheckmeLeLogKind> = {
  readonly events?: true;
  readonly profile?: true;
} & (K extends "oximetry" | "daily-check"
  ? { readonly heartRate?: true; readonly oxygenSaturation?: true }
  : K extends "temperature"
    ? { readonly temperature?: true }
    : Record<never, never>);
export type ViatomCheckmeLeLogReading<
  K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind,
> =
  | {
      readonly kind: "checkme-le-log";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmeLeLogHeader<K>;
      readonly block: ViatomCheckmeLeLogBlock<K>;
    }
  | {
      readonly kind: "checkme-le-log-profile";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmeLeLogHeader<K>;
    };
export interface ViatomCheckmeLeLogConnection<
  K extends ViatomCheckmeLeLogKind = ViatomCheckmeLeLogKind,
> extends ViatomCheckmeLeLog<K> {
  acquisition(): ViatomCheckmeLeAcquisition | null;
  read(): Promise<ViatomCheckmeLeLogReading<K>>;
}
export interface ViatomCheckmeLeLogMetric<K extends ViatomCheckmeLeLogKind, R> {
  readonly values: R extends "temperature"
    ? Float32Array
    : R extends "heartRate"
      ? K extends "oximetry"
        ? Uint8Array
        : Uint16Array
      : Uint8Array;
  readonly unit: R extends "temperature"
    ? "degC"
    : R extends "heartRate"
      ? "bpm"
      : "%";
  /** Only documented oximetry zero readings are marked invalid. Other record validity is not specified. */
  readonly invalid: Uint8Array | null;
  readonly validity: "zero-invalid" | "not-specified";
  readonly recordIndices: Uint32Array;
  readonly calendars: readonly ViatomCheckmeLeCalendar[];
  readonly clockBasis: "record-index";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type LogRoutes<M, K extends ViatomCheckmeLeLogKind> = {
  readonly [R in Keys<M>]: PullRoute<
    ViatomCheckmeLeLogConnection<K>,
    ViatomCheckmeLeLogReading<K>
  > & {
    select(
      r: ViatomCheckmeLeLogReading<K>,
    ):
      | (R extends "profile"
          ? ViatomCheckmeLeLogHeader<K>
          : R extends "events"
            ? HealthEventBatch<ViatomCheckmeLeLogReading<K>>
            : ViatomCheckmeLeLogMetric<K, R>)
      | undefined;
  };
};
/** Finite Checkme LE records. Selected kind constrains getter hints;ECG index rows do not invent waveform or HR. */
export function viatomCheckmeLeLogDevice<
  const K extends ViatomCheckmeLeLogKind,
  const M extends ViatomCheckmeLeLogMapping<K>,
>(
  mapping: M &
    Record<Exclude<keyof M, keyof ViatomCheckmeLeLogMapping<K>>, never>,
  input: ViatomCheckmeLeLogDeviceOptions<K>,
) {
  const metrics =
    input?.kind === "oximetry" || input?.kind === "daily-check"
      ? ["heartRate", "oxygenSaturation"]
      : input?.kind === "temperature"
        ? ["temperature"]
        : [];
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["profile", "events", ...metrics].includes(k) || v !== true,
    ) ||
    !input
  )
    throw new ViatomError("input");
  const acquire = prepareCheckmeLeAcquisition(
    input,
    input.maxBytes,
    viatomCheckmeLeLogName(input.kind),
  );
  const o = { ...input, source: acquire.source },
    batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (
          c: ViatomCheckmeLeLogConnection<K>,
        ): Promise<ViatomCheckmeLeLogReading<K>> =>
          k === "profile"
            ? {
                kind: "checkme-le-log-profile",
                source: o.source,
                metadata: c.metadata(),
              }
            : c.read(),
        select: (r: ViatomCheckmeLeLogReading<K>): unknown => {
          if (k === "profile") return r.metadata;
          if (r.kind !== "checkme-le-log") return;
          if (k === "events")
            return {
              data: {
                events: r.block.records.map((row, i) => ({
                  clock: {
                    kind: "device",
                    value: r.block.start + i,
                    unit: "record-index",
                    clockId: `viatom-checkme-le:${o.source.connectionId}`,
                  },
                  code: {
                    system: `viatom/checkme-le/${o.kind}`,
                    value:
                      row.kind === "daily-check"
                        ? row.ecgNormalCode
                        : row.kind === "temperature"
                          ? row.temperatureRawBits
                          : row.normalCode,
                  },
                  channel: row.kind,
                })),
              },
              raw: [r],
              done: r.block.done,
            };
          if (!r.block.count) return;
          const numbers = r.block.records.map((row) =>
            k === "temperature" && row.kind === "temperature"
              ? row.temperatureCelsius
              : row.kind === "oximetry" || row.kind === "daily-check"
                ? k === "heartRate"
                  ? row.heartRate
                  : row.oxygenSaturation
                : NaN,
          );
          const values =
            k === "temperature"
              ? Float32Array.from(numbers)
              : k === "heartRate" && o.kind === "daily-check"
                ? Uint16Array.from(numbers)
                : Uint8Array.from(numbers);
          return {
            values,
            unit:
              k === "temperature" ? "degC" : k === "heartRate" ? "bpm" : "%",
            invalid:
              o.kind === "oximetry"
                ? Uint8Array.from(numbers, (n) => (n === 0 ? 1 : 0))
                : null,
            validity: o.kind === "oximetry" ? "zero-invalid" : "not-specified",
            recordIndices: Uint32Array.from(
              { length: r.block.count },
              (_, i) => r.block.start + i,
            ),
            calendars: r.block.records.map((row) => row.calendar),
            clockBasis: "record-index",
          };
        },
      },
    ]),
  ) as LogRoutes<M, K>;
  return pullDevice<
    Record<string, never>,
    ViatomCheckmeLeLogConnection<K>,
    ViatomCheckmeLeLogReading<K>,
    LogRoutes<M, K>
  >({
    id: `viatom:checkme-le-log:${o.kind}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomCheckmeLeLog(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        acquisition: () => (receipt ? structuredClone(receipt) : null),
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        close: () => r.close(),
        read: async () => ({
          kind: "checkme-le-log",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch),
        }),
      };
    },
    isDone: (r) => r.kind === "checkme-le-log" && r.block.done,
  });
}
export type ViatomCheckmeLeRecordingDeviceOptions =
  ViatomCheckmeLeRecordingOptions &
    ViatomCheckmeLeRecordingSourceOptions & {
      /** Default256,max4096 per independent ECG/HR cursor. */ readonly batchSamples?: number;
    };
export type ViatomCheckmeLeRecordingReading =
  | {
      readonly kind: "checkme-le-ecg";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmeLeRecordingHeader;
      readonly block: ViatomCheckmeLeSampleBlock<ViatomCheckmeLeWave>;
    }
  | {
      readonly kind: "checkme-le-heart-rate";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmeLeRecordingHeader;
      readonly block: ViatomCheckmeLeSampleBlock<ViatomCheckmeLeHeartRate>;
    }
  | {
      readonly kind: "checkme-le-recording-profile";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmeLeRecordingHeader;
    };
export interface ViatomCheckmeLeRecordingConnection extends ViatomCheckmeLeRecording {
  acquisition(): ViatomCheckmeLeAcquisition | null;
  read(metric: "ecg" | "heartRate"): Promise<ViatomCheckmeLeRecordingReading>;
}
type RecordingMapping = {
  readonly ecg?: true;
  readonly heartRate?: true;
  readonly profile?: true;
};
type RecordingRoutes<M> = {
  readonly [R in Keys<M>]: PullRoute<
    ViatomCheckmeLeRecordingConnection,
    ViatomCheckmeLeRecordingReading
  > & {
    select(
      r: ViatomCheckmeLeRecordingReading,
    ):
      | (R extends "profile"
          ? ViatomCheckmeLeRecordingHeader
          : R extends "ecg"
            ? ViatomCheckmeLeWave
            : ViatomCheckmeLeHeartRate)
      | undefined;
  };
};
/** One original file,two independent finite500Hz ECG/1Hz HR cursors. Summary data is distinct from samples. */
export function viatomCheckmeLeRecordingDevice<
  const M extends RecordingMapping,
>(
  mapping: M & Record<Exclude<keyof M, keyof RecordingMapping>, never>,
  input: ViatomCheckmeLeRecordingDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["ecg", "heartRate", "profile"].includes(k) || v !== true,
    ) ||
    !input
  )
    throw new ViatomError("input");
  const acquire = prepareCheckmeLeAcquisition(
    input,
    input.maxBytes,
    input.native?.fileName ?? "",
  );
  const o = { ...input, source: acquire.source },
    batch = viatomBound(o.batchSamples ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        readerKey: k,
        read: async (
          c: ViatomCheckmeLeRecordingConnection,
        ): Promise<ViatomCheckmeLeRecordingReading> =>
          k === "profile"
            ? {
                kind: "checkme-le-recording-profile",
                source: o.source,
                metadata: c.metadata(),
              }
            : c.read(k as "ecg" | "heartRate"),
        select: (r: ViatomCheckmeLeRecordingReading) =>
          k === "profile"
            ? r.metadata
            : r.kind === "checkme-le-ecg" && k === "ecg" && r.block.count
              ? r.block.data
              : r.kind === "checkme-le-heart-rate" &&
                  k === "heartRate" &&
                  r.block.count
                ? r.block.data
                : undefined,
      },
    ]),
  ) as RecordingRoutes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomCheckmeLeRecordingConnection,
    ViatomCheckmeLeRecordingReading,
    RecordingRoutes<M>
  >({
    id: "viatom:checkme-le-recording",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomCheckmeLeRecording(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        acquisition: () => (receipt ? structuredClone(receipt) : null),
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        readHeartRateBlock: (n) => r.readHeartRateBlock(n),
        close: () => r.close(),
        read: async (metric) => {
          if (metric !== "ecg" && metric !== "heartRate")
            throw new ViatomError("input");
          return metric === "ecg"
            ? {
                kind: "checkme-le-ecg",
                source: o.source,
                metadata: r.metadata(),
                block: r.readBlock(batch),
              }
            : {
                kind: "checkme-le-heart-rate",
                source: o.source,
                metadata: r.metadata(),
                block: r.readHeartRateBlock(batch),
              };
        },
      };
    },
    isDone: (r) => r.kind !== "checkme-le-recording-profile" && r.block.done,
  });
}
