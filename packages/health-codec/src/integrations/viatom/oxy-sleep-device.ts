import { pullDevice, type PullRoute } from "../../api/pull.js";
import { ViatomError, type ViatomFamily } from "./types.js";
import { viatomBound } from "./codec.js";
import { type ViatomNativeFileAcquisition } from "./file-acquisition.js";
import {
  sleepRecordingPolicy,
  openOxySleepRecording,
} from "./oxy-s3/recording.js";
import type {
  ViatomS3RecordOptions,
  ViatomS3Recording,
  ViatomS3RecordMetadata,
  ViatomS3StoredSamples,
  ViatomS3RecordBlock,
  ViatomS3StoredSummary,
} from "./oxy-s3/recording-types.js";
import type { SourceIdentity } from "../../core/index.js";
export interface ViatomOxySleepAcquisition<A> {
  readonly source: SourceIdentity;
  acquire(
    signal: AbortSignal,
  ): Promise<{
    bytes: Uint8Array;
    receipt: ViatomNativeFileAcquisition<A, ViatomFamily> | null;
  }>;
}
export interface ViatomOxySleepConnection<
  P extends string,
  N extends string,
  I extends number,
  A,
> extends ViatomS3Recording<P, N, I> {
  /** Native metadata/START/END/clean-close evidence,or null for supplied bytes. */
  acquisition(): ViatomNativeFileAcquisition<A, ViatomFamily> | null;
}
export interface ViatomOxyStoredSleep {
  readonly summary: ViatomS3StoredSummary;
  readonly samples: ViatomS3StoredSamples;
  readonly interpretation: "vendor-summary-and-codes";
}
export interface ViatomOxyStoredSignal {
  readonly values: Uint8Array;
  readonly unit: "%" | "bpm";
  readonly startSample: number;
  readonly clockBasis: "sample-index";
  readonly sampleRateHz: null;
  readonly validity: "not-specified";
}
export type ViatomOxySleepReading<
  P extends string,
  N extends string,
  I extends number,
> = {
  readonly source: SourceIdentity;
  readonly metadata: ViatomS3RecordMetadata<P, N, I>;
} & (
  | { readonly kind: "oxy-sleep-profile"; readonly done: true }
  | {
      readonly kind: "oxy-sleep-data";
      readonly block: ViatomS3RecordBlock;
      readonly done: boolean;
    }
);
export type ViatomOxySleepMapping = {
  readonly sleep?: true;
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly activity?: true;
  readonly profile?: true;
};
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<
  K,
  P extends string,
  N extends string,
  I extends number,
> = K extends "profile"
  ? ViatomS3RecordMetadata<P, N, I>
  : K extends "sleep"
    ? ViatomOxyStoredSleep
    : K extends "activity"
      ? ViatomS3StoredSamples
      : ViatomOxyStoredSignal;
type Routes<M, P extends string, N extends string, I extends number, A> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomOxySleepConnection<P, N, I, A>,
    ViatomOxySleepReading<P, N, I>
  > & {
    select(r: ViatomOxySleepReading<P, N, I>): Data<K, P, N, I> | undefined;
  };
};
/** Finite familiar sleep/SpO2/HR/activity/profile getters,complete raw blocks and one native cursor.
 * Supplied bytes or compact exact-name native acquisition;END and clean close precede parsing/exposure.
 * Sleep codes remain vendor data,no clinical stage or acquisition-clock reconstruction. */
export function oxySleepRecordingDevice<
  const M extends ViatomOxySleepMapping,
  P extends string,
  N extends string,
  I extends number,
  A,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>,
  input: ViatomS3RecordOptions<P> & { readonly batchSamples?: number },
  policy: { readonly profile: P; readonly model: N; readonly sdkModelId: I },
  a: ViatomOxySleepAcquisition<A>,
) {
  const p = sleepRecordingPolicy(input, policy.profile),
    batch = viatomBound(input.batchSamples ?? 256, 1, 4096);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "sleep",
          "oxygenSaturation",
          "heartRate",
          "activity",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (
          c: ViatomOxySleepConnection<P, N, I, A>,
        ): Promise<ViatomOxySleepReading<P, N, I>> => {
          const metadata = c.metadata();
          if (key === "profile")
            return {
              source: a.source,
              metadata,
              kind: "oxy-sleep-profile",
              done: true,
            };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "oxy-sleep-data",
            block,
            done: block.done,
          };
        },
        select: (r: ViatomOxySleepReading<P, N, I>) => {
          if (key === "profile") return r.metadata;
          if (r.kind !== "oxy-sleep-data" || !r.block.count) return;
          const data = r.block.data;
          if (key === "sleep")
            return {
              summary: r.metadata.summary,
              samples: data,
              interpretation: "vendor-summary-and-codes",
            };
          if (key === "activity") return data;
          return {
            values: key === "heartRate" ? data.pulseRate : data.spo2,
            unit: key === "heartRate" ? "bpm" : "%",
            startSample: data.startSample,
            clockBasis: "sample-index",
            sampleRateHz: null,
            validity: "not-specified",
          };
        },
      },
    ]),
  ) as Routes<M, P, N, I, A>;
  return pullDevice<
    Record<string, never>,
    ViatomOxySleepConnection<P, N, I, A>,
    ViatomOxySleepReading<P, N, I>,
    Routes<M, P, N, I, A>
  >({
    id: `viatom:${policy.profile}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        r = openOxySleepRecording(bytes, p, policy);
      return {
        get closed() {
          return r.closed;
        },
        metadata: r.metadata,
        bytes: r.bytes,
        readBlock: r.readBlock,
        close: r.close,
        acquisition: () => (receipt ? structuredClone(receipt) : null),
      };
    },
  });
}
