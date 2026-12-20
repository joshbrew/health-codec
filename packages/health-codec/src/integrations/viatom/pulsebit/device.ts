import {
  preparePulsebitAcquisition,
  type ViatomPulsebitAcquisition,
  type ViatomPulsebitRecordingSource,
} from "./acquire.js";
import { type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  openViatomPulsebitRecording,
  snapshotPulsebitRecordingOptions,
} from "./recording.js";
import {
  type ViatomPulsebitModel,
  type ViatomPulsebitRecordingOptions,
  type ViatomPulsebitRecording,
  type ViatomPulsebitRecordingMetadata,
  type ViatomPulsebitWave,
  type ViatomPulsebitHeartRate,
  type ViatomPulsebitBlock,
} from "./types.js";
export type ViatomPulsebitRecordingDeviceOptions<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> = ViatomPulsebitRecordingOptions<N> & {
  readonly source: SourceIdentity;
  /** Default256,max4096 output samples/HR rows per pull;independent cursors. */
  readonly batchSamples?: number;
} & ViatomPulsebitRecordingSource<N>;

export type ViatomPulsebitRecordedReading<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> =
  | {
      readonly kind: "pulsebit-ecg";
      readonly source: SourceIdentity;
      readonly metadata: ViatomPulsebitRecordingMetadata<N>;
      readonly block: ViatomPulsebitBlock<ViatomPulsebitWave>;
    }
  | {
      readonly kind: "pulsebit-heart-rate";
      readonly source: SourceIdentity;
      readonly metadata: ViatomPulsebitRecordingMetadata<N>;
      readonly block: ViatomPulsebitBlock<ViatomPulsebitHeartRate>;
    }
  | {
      readonly kind: "pulsebit-recording-profile";
      readonly source: SourceIdentity;
      readonly metadata: ViatomPulsebitRecordingMetadata<N>;
    };
export interface ViatomPulsebitRecordingConnection<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> extends ViatomPulsebitRecording<N> {
  acquisition(): ViatomPulsebitAcquisition<N> | null;
  read(metric: "ecg" | "heartRate"): Promise<ViatomPulsebitRecordedReading<N>>;
}
type Mapping = {
  readonly ecg?: true;
  readonly heartRate?: true;
  readonly profile?: true;
};
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M, N extends ViatomPulsebitModel> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomPulsebitRecordingConnection<N>,
    ViatomPulsebitRecordedReading<N>
  > & {
    select(
      r: ViatomPulsebitRecordedReading<N>,
    ):
      | (K extends "profile"
          ? ViatomPulsebitRecordingMetadata<N>
          : K extends "ecg"
            ? ViatomPulsebitWave
            : ViatomPulsebitHeartRate)
      | undefined;
  };
};
/** Compact finite file setup with familiar getters and canonical native reader tools. ECG and HR have separate clocks/cursors;no background I/O or implicit SDK display expansion. */
export function viatomPulsebitRecordingDevice<
  const M extends Mapping,
  const N extends ViatomPulsebitModel,
>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomPulsebitRecordingDeviceOptions<N>,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["ecg", "heartRate", "profile"].includes(k) || v !== true,
    ) ||
    !input ||
    ["device", "openLink", "family"].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  const options = snapshotPulsebitRecordingOptions(input),
    batch = viatomBound(input.batchSamples ?? 256, 1, 4096),
    acquire = preparePulsebitAcquisition<N>(
      input,
      options.model,
      options.maxBytes,
    ),
    source = acquire.source;
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        readerKey: k,
        read: async (
          c: ViatomPulsebitRecordingConnection<N>,
        ): Promise<ViatomPulsebitRecordedReading<N>> =>
          k === "profile"
            ? {
                kind: "pulsebit-recording-profile",
                source,
                metadata: c.metadata(),
              }
            : c.read(k as "ecg" | "heartRate"),
        select: (r: ViatomPulsebitRecordedReading<N>) =>
          k === "profile"
            ? r.metadata
            : r.kind === "pulsebit-ecg" && k === "ecg" && r.block.count
              ? r.block.data
              : r.kind === "pulsebit-heart-rate" &&
                  k === "heartRate" &&
                  r.block.count
                ? r.block.data
                : undefined,
      },
    ]),
  ) as Routes<M, N>;
  return pullDevice<
    Record<string, never>,
    ViatomPulsebitRecordingConnection<N>,
    ViatomPulsebitRecordedReading<N>,
    Routes<M, N>
  >({
    id: "viatom:pulsebit-recording",
    transport: source.transport,
    routes,
    connect: async (_input, signal) => {
      const { bytes: data, receipt } = await acquire.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomPulsebitRecording(data, options);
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
                kind: "pulsebit-ecg",
                source,
                metadata: r.metadata(),
                block: r.readBlock(batch),
              }
            : {
                kind: "pulsebit-heart-rate",
                source,
                metadata: r.metadata(),
                block: r.readHeartRateBlock(batch),
              };
        },
      };
    },
    isDone: (r) => r.kind !== "pulsebit-recording-profile" && r.block.done,
  });
}
