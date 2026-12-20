import { pullDevice, type PullRoute } from "../../api/pull.js";
import type { SourceIdentity } from "../../core/index.js";
import {
  ViatomError,
  type ViatomFamily,
  type ViatomRecordHeader,
  type ViatomRecordBlock,
  type ViatomRecording,
} from "./types.js";
import { viatomBound } from "./codec.js";
import { openViatomRecording } from "./recording.js";
import type { ViatomNativeFileAcquisition } from "./file-acquisition.js";
import type { ViatomOxySleepAcquisition } from "./oxy-sleep-device.js";
export interface ViatomOxyClassicRecordPolicy<P extends string> {
  readonly profile: P;
  readonly expectedVersion: 3 | 5;
  readonly maxBytes?: number;
  readonly maxSamples?: number;
  readonly batchSamples?: number;
}
export interface ViatomOxyClassicStoredMetadata<
  P extends string,
  N extends string,
  I extends number,
> {
  readonly profile: P;
  readonly model: N;
  readonly sdkModelId: I;
  readonly recording: ViatomRecordHeader & {
    readonly family: "oxy";
    readonly stride: 5;
  };
}
export interface ViatomOxyClassicStoredConnection<
  P extends string,
  N extends string,
  I extends number,
  A,
> {
  readonly closed: boolean;
  metadata(): ViatomOxyClassicStoredMetadata<P, N, I>;
  bytes(): Uint8Array;
  readBlock(samples?: number): ViatomRecordBlock;
  acquisition(): ViatomNativeFileAcquisition<A, ViatomFamily> | null;
  close(): void;
}
export type ViatomOxyClassicMapping = {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly activity?: true;
  readonly profile?: true;
};
export type ViatomOxyClassicStoredReading<
  P extends string,
  N extends string,
  I extends number,
> = {
  readonly source: SourceIdentity;
  readonly metadata: ViatomOxyClassicStoredMetadata<P, N, I>;
} & (
  | { readonly kind: "profile"; readonly done: true }
  | {
      readonly kind: "data";
      readonly block: ViatomRecordBlock;
      readonly done: boolean;
    }
);
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<
  K,
  P extends string,
  N extends string,
  I extends number,
> = K extends "profile"
  ? ViatomOxyClassicStoredMetadata<P, N, I>
  : K extends "activity"
    ? ViatomRecordBlock
    : {
        readonly values: K extends "heartRate" ? Uint16Array : Uint8Array;
        readonly invalid: Uint8Array;
        readonly unit: "%" | "bpm";
        readonly sampleIndices: Uint32Array;
        readonly clockBasis: "sample-index";
      };
type Routes<M, P extends string, N extends string, I extends number, A> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomOxyClassicStoredConnection<P, N, I, A>,
    ViatomOxyClassicStoredReading<P, N, I>
  > & {
    select(
      r: ViatomOxyClassicStoredReading<P, N, I>,
    ): Data<K, P, N, I> | undefined;
  };
};
export function oxyClassicRecordingPolicy<P extends string>(
  input: ViatomOxyClassicRecordPolicy<P>,
  profile: P,
) {
  if (
    !input ||
    input.profile !== profile ||
    ![3, 5].includes(input.expectedVersion)
  )
    throw new ViatomError("input");
  return {
    ...input,
    maxBytes: viatomBound(input.maxBytes ?? 4194304, 40, 67108864),
    maxSamples: viatomBound(input.maxSamples ?? 1000000, 1, 8000000),
    batchSamples: viatomBound(input.batchSamples ?? 256, 1, 4096),
  };
}
/** One finite product-bound Oxy40 projection;the original Oxy decoder remains authoritative for bytes/flags/clocks/sentinels. */
export function oxyClassicRecordingDevice<
  const M extends ViatomOxyClassicMapping,
  P extends string,
  N extends string,
  I extends number,
  A,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>,
  input: ViatomOxyClassicRecordPolicy<P>,
  policy: { readonly profile: P; readonly model: N; readonly sdkModelId: I },
  a: ViatomOxySleepAcquisition<A>,
) {
  const p = oxyClassicRecordingPolicy(input, policy.profile);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["oxygenSaturation", "heartRate", "activity", "profile"].includes(k) ||
        v !== true,
    )
  )
    throw new ViatomError("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (
          c: ViatomOxyClassicStoredConnection<P, N, I, A>,
        ): Promise<ViatomOxyClassicStoredReading<P, N, I>> => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(p.batchSamples);
          return {
            source: a.source,
            metadata,
            kind: "data",
            block,
            done: block.done,
          };
        },
        select: (r: ViatomOxyClassicStoredReading<P, N, I>) => {
          if (key === "profile") return r.metadata;
          if (r.kind !== "data" || !r.block.count) return;
          if (key === "activity") return r.block;
          return {
            values: key === "heartRate" ? r.block.pulseRate : r.block.spo2,
            invalid:
              key === "heartRate" ? r.block.pulseInvalid : r.block.spo2Invalid,
            unit: key === "heartRate" ? "bpm" : "%",
            sampleIndices: r.block.sampleIndices,
            clockBasis: "sample-index",
          };
        },
      },
    ]),
  ) as Routes<M, P, N, I, A>;
  return pullDevice<
    Record<string, never>,
    ViatomOxyClassicStoredConnection<P, N, I, A>,
    ViatomOxyClassicStoredReading<P, N, I>,
    Routes<M, P, N, I, A>
  >({
    id: `viatom:${policy.profile}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_input, signal) => {
      const { bytes, receipt } = await a.acquire(signal);
      if (bytes[0] !== p.expectedVersion) throw new ViatomError("format");
      let reader: ViatomRecording | undefined = openViatomRecording(bytes, {
          family: "oxy",
          maxBytes: p.maxBytes,
          maxSamples: p.maxSamples,
        }),
        position = 0;
      const header = reader.metadata() as ViatomRecordHeader & {
          readonly family: "oxy";
          readonly stride: 5;
        },
        metadata = { ...policy, recording: header };
      const check = () => {
        if (!reader) throw new ViatomError("closed");
        return reader;
      };
      return {
        get closed() {
          return !reader;
        },
        metadata: () => {
          check();
          return structuredClone(metadata);
        },
        bytes: () => check().bytes(),
        readBlock: (samples = 256) => {
          viatomBound(samples, 1, 4096);
          const block = check().readBlock(
            position,
            Math.min(samples, header.samples - position),
          );
          position += block.count;
          return block;
        },
        acquisition: () => (receipt ? structuredClone(receipt) : null),
        close: () => {
          reader = undefined;
        },
      };
    },
  });
}
