import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import type {
  ViatomBp2StoredWave,
  ViatomBp2StoredHeartRate,
} from "../bp2/recording-types.js";
import {
  lpBp2wAcquisition,
  type ViatomLpBp2wInput,
  type ViatomLpBp2wAcquisition,
} from "./acquisition.js";
import { lpBp2wRecordingPolicy, openViatomLpBp2wRecording } from "./codec.js";
import type {
  ViatomLpBp2wRecordingOptions,
  ViatomLpBp2wRecording,
  ViatomLpBp2wStoredMetadata,
} from "./types.js";
export type ViatomLpBp2wRecordingDeviceOptions = ViatomLpBp2wRecordingOptions &
  ViatomLpBp2wInput & { readonly batchSamples?: number };
export interface ViatomLpBp2wRecordingConnection extends ViatomLpBp2wRecording {
  acquisition(): ViatomLpBp2wAcquisition | null;
}
type Mapping = {
  readonly ecg?: true;
  readonly heartRate?: true;
  readonly profile?: true;
};
type Keys<M> = {
  [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Reading = {
  readonly source: ViatomLpBp2wInput["source"];
  readonly metadata: ViatomLpBp2wStoredMetadata;
} & (
  | { readonly kind: "profile"; readonly done: true }
  | {
      readonly kind: "ecg";
      readonly block: ReturnType<ViatomLpBp2wRecording["readBlock"]>;
      readonly done: boolean;
    }
  | {
      readonly kind: "heartRate";
      readonly block: ReturnType<ViatomLpBp2wRecording["readHeartRateBlock"]>;
      readonly done: true;
    }
);
type Data<K> = K extends "ecg"
  ? ViatomBp2StoredWave
  : K extends "heartRate"
    ? ViatomBp2StoredHeartRate
    : ViatomLpBp2wStoredMetadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomLpBp2wRecordingConnection,
    Reading
  > & { select(r: Reading): Data<K> | undefined };
};
/** Finite UID-pinned125Hz ECG and one summary HR. Bytes or selected native filename;one acquisition per start.
 * .api.connection() exposes original bytes,header,summary,cursors and native acquisition/close receipts.
 */
export function viatomLpBp2wRecordingDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomLpBp2wRecordingDeviceOptions,
) {
  const policy = lpBp2wRecordingPolicy(input),
    batch = viatomBound(input.batchSamples ?? 256, 1, 4096),
    a = lpBp2wAcquisition(input, policy.maxBytes);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["ecg", "heartRate", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c: ViatomLpBp2wRecordingConnection): Promise<Reading> => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          if (key === "heartRate")
            return {
              source: a.source,
              metadata,
              kind: "heartRate",
              block: c.readHeartRateBlock(),
              done: true,
            };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "ecg",
            block,
            done: block.done,
          };
        },
        select: (r: Reading): unknown =>
          r.kind === "profile"
            ? r.metadata
            : r.block.count
              ? r.block.data
              : undefined,
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomLpBp2wRecordingConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:lpbp2w-stored-ecg",
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        r = openViatomLpBp2wRecording(bytes, policy);
      return {
        get closed() {
          return r.closed;
        },
        metadata: r.metadata,
        bytes: r.bytes,
        readBlock: r.readBlock,
        readHeartRateBlock: r.readHeartRateBlock,
        close: r.close,
        acquisition: () => (receipt ? structuredClone(receipt) : null),
      };
    },
  });
}
