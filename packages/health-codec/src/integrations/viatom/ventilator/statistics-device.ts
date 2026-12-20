import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomVentilator, snapshotVentilator } from "./native.js";
import { isVentilatorConnectionKey } from "./access.js";
import {
  decodeViatomVentilatorStatistics,
  ventilatorFileName,
} from "./records.js";
import type {
  ViatomVentilatorDeviceOptions,
  ViatomVentilatorModel,
  ViatomVentilatorMetadata,
} from "./types.js";
import type {
  ViatomVentilatorStatistics,
  ViatomVentilatorFileOptions,
  ViatomVentilatorFileDownload,
  ViatomVentilatorStatisticsMetric,
} from "./record-types.js";
export type ViatomVentilatorStatisticsDeviceOptions<
  M extends ViatomVentilatorModel = ViatomVentilatorModel,
> = { readonly maxBytes?: number } & (
  | {
      readonly bytes: Uint8Array;
      readonly source: SourceIdentity;
      readonly native?: never;
    }
  | {
      readonly bytes?: never;
      readonly source?: never;
      readonly native: ViatomVentilatorDeviceOptions<M> & {
        readonly fileName: string;
        readonly download?: Omit<
          ViatomVentilatorFileOptions,
          "signal" | "maxBytes"
        >;
      };
    }
);
export interface ViatomVentilatorStatisticsAcquisition<
  M extends ViatomVentilatorModel = ViatomVentilatorModel,
> {
  readonly metadata: ViatomVentilatorMetadata<M>;
  readonly download: ViatomVentilatorFileDownload;
  readonly close: {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
  };
}
export interface ViatomVentilatorStatisticsConnection<
  M extends ViatomVentilatorModel = ViatomVentilatorModel,
> {
  readonly closed: boolean;
  /** Complete fixed314 aggregate data, not a waveform. */ readonly data: ViatomVentilatorStatistics;
  readonly acquisition: ViatomVentilatorStatisticsAcquisition<M> | null;
  close(): Promise<void>;
}
export interface ViatomVentilatorAggregateMetric {
  /** One manufacturer report slot, not five time samples. */ readonly values: Float64Array;
  readonly unit: "bpm" | "%";
  readonly representation: "aggregate-report-slot";
  readonly clockBasis: "aggregate-no-timeline";
  readonly sourceField: "hr" | "spo2";
  readonly metric: ViatomVentilatorStatisticsMetric<false>;
}
type Mapping = {
  readonly respiration?: true;
  readonly heartRate?: true;
  readonly oxygenSaturation?: true;
  readonly profile?: true;
};
type Keys<S> = {
  [K in keyof S]-?: undefined extends S[K] ? never : K;
}[keyof S];
interface Reading {
  readonly source: SourceIdentity;
  readonly data: ViatomVentilatorStatistics;
  readonly done: true;
}
type Routes<S, M extends ViatomVentilatorModel> = {
  readonly [K in Keys<S>]: PullRoute<
    ViatomVentilatorStatisticsConnection<M>,
    Reading
  > & {
    select(
      r: Reading,
    ): K extends "heartRate" | "oxygenSaturation"
      ? ViatomVentilatorAggregateMetric
      : ViatomVentilatorStatistics;
  };
};
/** One finite summary per selected getter: saved bytes or one native transfer with acknowledged END and clean close before exposure. No repeated downloads, inferred waveform cadence or index-to-time mapping. */
export function viatomVentilatorStatisticsDevice<
  const S extends Mapping,
  const M extends ViatomVentilatorModel,
>(
  mapping: S & Record<Exclude<keyof S, keyof Mapping>, never>,
  input: ViatomVentilatorStatisticsDeviceOptions<M>,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["respiration", "heartRate", "oxygenSaturation", "profile"].includes(
          k,
        ) || v !== true,
    ) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some(
      (k) =>
        typeof k !== "string" ||
        !["maxBytes", "bytes", "source", "native"].includes(k),
    ) ||
    (input.native !== undefined
      ? !input.native ||
        typeof input.native !== "object" ||
        Array.isArray(input.native) ||
        input.bytes !== undefined ||
        input.source !== undefined
      : !(input.bytes instanceof Uint8Array))
  )
    throw new ViatomError("input");
  if (
    input.native &&
    Reflect.ownKeys(input.native).some(
      (k) =>
        k !== "fileName" && k !== "download" && !isVentilatorConnectionKey(k),
    )
  )
    throw new ViatomError("input");
  const download = input.native?.download;
  if (
    download !== undefined &&
    (!download ||
      typeof download !== "object" ||
      Array.isArray(download) ||
      Reflect.ownKeys(download).some(
        (k) =>
          typeof k !== "string" ||
          !["maxChunks", "timeoutMs", "onChunk"].includes(k),
      ))
  )
    throw new ViatomError("input");
  const connectionInput = input.native
    ? (({ fileName: _, download: __, ...connection }) => connection)(
        input.native,
      )
    : null;
  const max = viatomBound(input.maxBytes ?? 4194304, 314, 67108864),
    native = connectionInput ? snapshotVentilator(connectionInput) : null,
    source = native ? native.source : createSource({ ...input.source! }),
    bytes = input.bytes ? viatomBytes(input.bytes, 314, max) : undefined,
    name = input.native?.fileName,
    policy = download ? { ...download } : undefined;
  if (native) ventilatorFileName(name!);
  if (policy) {
    viatomBound(policy.maxChunks ?? 8192, 1, 65536);
    viatomBound(policy.timeoutMs ?? 120000, 1, 3600000);
    if (policy.onChunk !== undefined && typeof policy.onChunk !== "function")
      throw new ViatomError("input");
  }
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (
          c: ViatomVentilatorStatisticsConnection<M>,
        ): Promise<Reading> => ({ source, data: c.data, done: true }),
        select: (r: Reading): unknown => {
          if (key === "heartRate" || key === "oxygenSaturation") {
            const field = key === "heartRate" ? "hr" : "spo2",
              metric = r.data.metrics[field];
            return {
              values: Float64Array.of(metric.values[metric.reportIndex]),
              unit: key === "heartRate" ? "bpm" : "%",
              representation: "aggregate-report-slot",
              clockBasis: "aggregate-no-timeline",
              sourceField: field,
              metric,
            };
          }
          return r.data;
        },
      },
    ]),
  ) as Routes<S, M>;
  return pullDevice<
    Record<string, never>,
    ViatomVentilatorStatisticsConnection<M>,
    Reading,
    Routes<S, M>
  >({
    id: "viatom:ventilator-statistics",
    transport: native ? source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_setup, signal) => {
      let data: ViatomVentilatorStatistics,
        acquisition: ViatomVentilatorStatisticsAcquisition<M> | null = null;
      if (native) {
        const c = createViatomVentilator({ ...native, signal });
        try {
          await c.ready;
          const r = await c.readStatisticsFile(name!, {
              ...policy,
              maxBytes: max,
              signal,
            }),
            metadata = c.metadata(),
            closed = await c.close();
          if (
            closed.forced ||
            !closed.linkClosed ||
            metadata.fileReadClosed !== true
          )
            throw new ViatomError("transport");
          data = r.data;
          acquisition = { metadata, download: r.download, close: closed };
        } catch (e) {
          await c.close();
          throw e;
        }
      } else data = decodeViatomVentilatorStatistics(bytes!, max);
      let closed = false;
      return {
        data,
        acquisition,
        get closed() {
          return closed;
        },
        close: async () => {
          closed = true;
        },
      };
    },
  });
}
