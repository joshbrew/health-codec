import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { snapshotCheckmeClassic } from "../checkme/classic.js";
import {
  prepareClassicAcquisition,
  type ClassicCheckmeAcquisition,
} from "../checkme/acquire.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
import type { ViatomCheckmeLeDownloadOptions } from "../checkme-le/native-types.js";
import { createViatomCheckmePod } from "./native.js";
import { openViatomCheckmePodLog } from "./logs.js";
import type {
  ViatomCheckmePodOptions,
  ViatomCheckmePodConnection,
  ViatomCheckmePodMetadata,
  ViatomCheckmePodReading,
  ViatomCheckmePodWave,
  ViatomCheckmePodInfoPins,
  ViatomCheckmePodLogOptions,
  ViatomCheckmePodLog,
  ViatomCheckmePodLogHeader,
  ViatomCheckmePodLogBlock,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Mapping = {
  readonly heartRate?: true;
  readonly oxygenSaturation?: true;
  readonly temperature?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
};
type Reading =
  | ViatomCheckmePodReading
  | {
      readonly kind: "checkme-pod-profile";
      readonly metadata: ViatomCheckmePodMetadata;
    };
type Data<K> = K extends "ppg"
  ? ViatomCheckmePodWave
  : K extends "profile"
    ? ViatomCheckmePodMetadata
    : K extends "events"
      ? HealthEventBatch<ViatomCheckmePodReading>
      : K extends "temperature"
        ? {
            readonly values: Float64Array;
            readonly rawValues: Uint16Array;
            readonly unit: "degC";
            readonly probeState: number;
            readonly validity: "not-specified";
            readonly clockBasis: "host-receipt";
          }
        : {
            readonly values: Uint16Array;
            readonly invalid: Uint8Array;
            readonly unit: K extends "heartRate" ? "bpm" : "%";
            readonly probeState: number;
            readonly clockBasis: "host-receipt";
          };
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomCheckmePodConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar live getters over one native demand request per batch. No timer,hidden cache or automatic measurement/clock command. */
export function viatomCheckmePodDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: Omit<ViatomCheckmePodOptions, "signal">,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "heartRate",
          "oxygenSaturation",
          "temperature",
          "ppg",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotCheckmeClassic(input, "checkme-pod-classic-v1");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c: ViatomCheckmePodConnection): Promise<Reading> =>
          k === "profile"
            ? { kind: "checkme-pod-profile", metadata: c.metadata() }
            : c.read(),
        select: (r: Reading): unknown => {
          if (k === "profile")
            return r.kind === "checkme-pod-profile" ? r.metadata : undefined;
          if (r.kind !== "checkme-pod-live") return;
          const p = r.data.parameters;
          if (k === "ppg") return r.data.wave;
          if (k === "events")
            return {
              data: {
                events: [
                  {
                    clock: {
                      kind: "device",
                      value: r.receivedTimeMs,
                      unit: "host-receipt-ms",
                      clockId: `viatom-pod:${o.source.connectionId}:host`,
                    },
                    code: {
                      system: "viatom/checkme-pod/run-status",
                      value: p.runStatus,
                    },
                    channel: "device-status",
                  },
                ],
              },
              raw: [r],
              done: false,
            };
          if (k === "temperature")
            return {
              values: Float64Array.of(p.temperatureCelsius),
              rawValues: Uint16Array.of(p.temperatureRaw),
              unit: "degC",
              probeState: p.temperatureProbeState,
              validity: "not-specified",
              clockBasis: "host-receipt",
            };
          const n = k === "heartRate" ? p.heartRate : p.oxygenSaturation;
          return {
            values: Uint16Array.of(n),
            invalid: Uint8Array.of(n === 0 ? 1 : 0),
            unit: k === "heartRate" ? "bpm" : "%",
            probeState: p.oxygenProbeState,
            clockBasis: "host-receipt",
          };
        },
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomCheckmePodConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:checkme-pod",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const c = createViatomCheckmePod({ ...o, signal });
      try {
        await c.ready;
        return c;
      } catch (e) {
        await c.close();
        throw e;
      }
    },
  });
}
export type ViatomCheckmePodNativeSource = Omit<
  ViatomCheckmePodOptions,
  "source" | "signal"
> & { readonly download?: Omit<ViatomCheckmeLeDownloadOptions, "signal"> };
export type ViatomCheckmePodLogDeviceOptions = ViatomCheckmePodLogOptions & {
  readonly source: SourceIdentity;
  /** Default256,max4096 complete records. */ readonly batchRecords?: number;
} & (
    | {
        readonly open: (
          signal: AbortSignal,
        ) => Uint8Array | Promise<Uint8Array>;
        readonly native?: never;
      }
    | { readonly native: ViatomCheckmePodNativeSource; readonly open?: never }
  );
export interface ViatomCheckmePodAcquisition extends ClassicCheckmeAcquisition<
  "checkme-pod-classic-v1",
  ViatomCheckmePodInfoPins
> {}
export type ViatomCheckmePodLogReading =
  | {
      readonly kind: "checkme-pod-log";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmePodLogHeader;
      readonly block: ViatomCheckmePodLogBlock;
    }
  | {
      readonly kind: "checkme-pod-log-profile";
      readonly source: SourceIdentity;
      readonly metadata: ViatomCheckmePodLogHeader;
    };
export interface ViatomCheckmePodLogConnection extends ViatomCheckmePodLog {
  acquisition(): ViatomCheckmePodAcquisition | null;
  read(): Promise<ViatomCheckmePodLogReading>;
}
type LogMapping = Omit<Mapping, "ppg">;
type LogData<K> = K extends "profile"
  ? ViatomCheckmePodLogHeader
  : K extends "events"
    ? HealthEventBatch<ViatomCheckmePodLogReading>
    : {
        readonly values: K extends "temperature" ? Float64Array : Uint8Array;
        readonly invalid: K extends "temperature" ? null : Uint8Array;
        readonly unit: K extends "temperature"
          ? "degC"
          : K extends "heartRate"
            ? "bpm"
            : "%";
        readonly recordIndices: Uint32Array;
        readonly calendars: readonly ViatomCheckmeCalendar[];
        readonly clockBasis: "record-index";
      };
type LogRoutes<M> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomCheckmePodLogConnection,
    ViatomCheckmePodLogReading
  > & { select(r: ViatomCheckmePodLogReading): LogData<K> | undefined };
};
/** Finite oxi_T file getters from caller bytes or explicit native download/END/close using the canonical classic acquisition helper. */
export function viatomCheckmePodLogDevice<const M extends LogMapping>(
  mapping: M & Record<Exclude<keyof M, keyof LogMapping>, never>,
  input: ViatomCheckmePodLogDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "heartRate",
          "oxygenSaturation",
          "temperature",
          "events",
          "profile",
        ].includes(k) || v !== true,
    ) ||
    !input
  )
    throw new ViatomError("input");
  const acquire = prepareClassicAcquisition(
      input,
      input.maxBytes,
      "oxi_T.dat",
      "checkme-pod-classic-v1",
    ),
    o = { ...input, source: acquire.source },
    batch = viatomBound(o.batchRecords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (
          c: ViatomCheckmePodLogConnection,
        ): Promise<ViatomCheckmePodLogReading> =>
          k === "profile"
            ? {
                kind: "checkme-pod-log-profile",
                source: o.source,
                metadata: c.metadata(),
              }
            : c.read(),
        select: (r: ViatomCheckmePodLogReading): unknown => {
          if (k === "profile") return r.metadata;
          if (r.kind !== "checkme-pod-log") return;
          if (k === "events")
            return {
              data: {
                events: r.block.records.map((row, i) => ({
                  clock: {
                    kind: "device",
                    value: r.block.start + i,
                    unit: "record-index",
                    clockId: `viatom-pod-log:${o.source.connectionId}`,
                  },
                  code: {
                    system: "viatom/checkme-pod/lead-type",
                    value: row.leadType,
                  },
                  channel: "stored-check",
                })),
              },
              raw: [r],
              done: r.block.done,
            };
          if (!r.block.count) return;
          const numbers = r.block.records.map((row) =>
            k === "temperature"
              ? row.temperatureCelsius
              : k === "heartRate"
                ? row.heartRate
                : row.oxygenSaturation,
          );
          return {
            values:
              k === "temperature"
                ? Float64Array.from(numbers)
                : Uint8Array.from(numbers),
            invalid:
              k === "temperature"
                ? null
                : Uint8Array.from(numbers, (n) => (n === 0 ? 1 : 0)),
            unit:
              k === "temperature" ? "degC" : k === "heartRate" ? "bpm" : "%",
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
  ) as LogRoutes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomCheckmePodLogConnection,
    ViatomCheckmePodLogReading,
    LogRoutes<M>
  >({
    id: "viatom:checkme-pod-log",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomCheckmePodLog(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        bytes: () => r.bytes(),
        readBlock: (n) => r.readBlock(n),
        acquisition: () => (receipt ? structuredClone(receipt) : null),
        close: () => r.close(),
        read: async () => ({
          kind: "checkme-pod-log",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch),
        }),
      };
    },
    isDone: (r) => r.kind === "checkme-pod-log" && r.block.done,
  });
}
