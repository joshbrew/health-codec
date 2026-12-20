import { createSource, type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { encodeViatomFileName } from "../files.js";
import type {
  ViatomA5FileOptions,
  ViatomA5FileDownload,
} from "../file-transfer.js";
import type {
  ViatomBp2StoredKind,
  ViatomBp2StoredWave,
  ViatomBp2StoredBloodPressure,
  ViatomBp2StoredHeartRate,
} from "../bp2/recording-types.js";
import { bp2wStoredPolicy, openViatomBp2wRecording } from "./codec.js";
import { snapshotBp2w, createViatomBp2w } from "./native.js";
import type {
  ViatomBp2wNativeOptions,
  ViatomBp2wRecordingOptions,
  ViatomBp2wRecording,
  ViatomBp2wStoredMetadata,
  ViatomBp2wMetadata,
  ViatomBp2wConnection,
} from "./types.js";
type Mapping<K> = {
  readonly heartRate?: true;
  readonly profile?: true;
} & (K extends "ecg"
  ? { readonly ecg?: true }
  : { readonly bloodPressure?: true });
export type ViatomBp2wRecordingDeviceOptions<K extends ViatomBp2StoredKind> =
  ViatomBp2wRecordingOptions<K> & {
    readonly source: SourceIdentity;
    readonly batchSamples?: number;
  } & (
      | { readonly bytes: Uint8Array; readonly native?: never }
      | {
          readonly bytes?: never;
          readonly native: Omit<
            ViatomBp2wNativeOptions,
            "source" | "signal"
          > & {
            readonly fileName: string;
            readonly download?: Omit<ViatomA5FileOptions<"bp2w">, "signal">;
          };
        }
    );
export interface ViatomBp2wAcquisition {
  readonly metadata: ViatomBp2wMetadata;
  readonly download: Omit<ViatomA5FileDownload<"bp2w">, "bytes">;
  readonly close: Awaited<ReturnType<ViatomBp2wConnection["close"]>>;
}
type Reading<K extends ViatomBp2StoredKind> = {
  readonly source: SourceIdentity;
  readonly metadata: ViatomBp2wStoredMetadata<K>;
} & (
  | { readonly kind: "profile"; readonly done: true }
  | {
      readonly kind: "data";
      readonly block: ReturnType<ViatomBp2wRecording<K>["readBlock"]>;
      readonly done: boolean;
    }
  | {
      readonly kind: "heartRate";
      readonly block: ReturnType<ViatomBp2wRecording<K>["readHeartRateBlock"]>;
      readonly done: true;
    }
);
export interface ViatomBp2wRecordingConnection<
  K extends ViatomBp2StoredKind,
> extends ViatomBp2wRecording<K> {
  acquisition(): ViatomBp2wAcquisition | null;
}
type Keys<M> = {
  [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Data<P, K extends ViatomBp2StoredKind> = P extends "profile"
  ? ViatomBp2wStoredMetadata<K>
  : P extends "ecg"
    ? ViatomBp2StoredWave
    : P extends "heartRate"
      ? ViatomBp2StoredHeartRate
      : ViatomBp2StoredBloodPressure;
type Routes<M, K extends ViatomBp2StoredKind> = {
  readonly [P in Keys<M>]: PullRoute<
    ViatomBp2wRecordingConnection<K>,
    Reading<K>
  > & { select(r: Reading<K>): Data<P, K> | undefined };
};
/** Finite native BP/ECG recording handles. Select provided bytes or a pinned native file acquisition.
 * Native F4 and acknowledged link close complete before exposing the parser. Summary HR uses a separate cursor,not a continuous trace.
 */
export function viatomBp2wRecordingDevice<
  const K extends ViatomBp2StoredKind,
  const M extends Mapping<K>,
>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>,
  input: ViatomBp2wRecordingDeviceOptions<K>,
) {
  const policy = bp2wStoredPolicy(input),
    metric = policy.kind === "ecg" ? "ecg" : "bloodPressure",
    batch = viatomBound(input.batchSamples ?? 256, 1, 4096);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => ![metric, "heartRate", "profile"].includes(k) || v !== true,
    ) ||
    (input.native !== undefined
      ? !input.native || input.bytes !== undefined
      : !(input.bytes instanceof Uint8Array))
  )
    throw new ViatomError("input");
  const source = createSource({
      ...input.source,
      ...(input.native ? { deviceId: input.native.expectedDeviceId } : {}),
    }),
    body = input.bytes;
  const native = input.native
      ? snapshotBp2w({ ...input.native, source })
      : undefined,
    name = input.native?.fileName,
    download = { ...input.native?.download };
  if (native) {
    encodeViatomFileName("oxy2", name!);
    viatomBound(download.maxBytes ?? 4194304, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 120000, 1, 3600000);
    if (
      download.onChunk !== undefined &&
      typeof download.onChunk !== "function"
    )
      throw new ViatomError("input");
  }
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        readerKey: key === "ecg" || key === "bloodPressure" ? "data" : key,
        read: async (
          c: ViatomBp2wRecordingConnection<K>,
        ): Promise<Reading<K>> => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source, metadata, kind: "profile", done: true };
          if (key === "heartRate")
            return {
              source,
              metadata,
              kind: "heartRate",
              block: c.readHeartRateBlock(),
              done: true,
            };
          const block = c.readBlock(batch);
          return { source, metadata, kind: "data", block, done: block.done };
        },
        select: (r: Reading<K>): unknown =>
          r.kind === "profile"
            ? r.metadata
            : r.block.count
              ? r.block.data
              : undefined,
      },
    ]),
  ) as Routes<M, K>;
  return pullDevice<
    Record<string, never>,
    ViatomBp2wRecordingConnection<K>,
    Reading<K>,
    Routes<M, K>
  >({
    id: `viatom:bp2w-stored-${metric}`,
    transport: source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      let bytes = body,
        receipt: ViatomBp2wAcquisition | null = null;
      if (signal.aborted) throw new ViatomError("aborted");
      if (native) {
        const client = createViatomBp2w({ ...native, signal });
        let file: ViatomA5FileDownload<"bp2w"> | undefined,
          metadata: ViatomBp2wMetadata | undefined,
          failed = false,
          error: unknown;
        try {
          await client.ready;
          file = await client.readFile(name!, {
            ...download,
            maxBytes: Math.min(download.maxBytes ?? 4194304, policy.maxBytes),
            signal,
          });
          metadata = client.metadata();
        } catch (e) {
          failed = true;
          error = e;
        }
        const close = await client.close();
        if (failed) throw error;
        if (close.forced || !close.linkClosed || close.fileReadClosed !== true)
          throw new ViatomError("transport");
        const { bytes: payload, ...rest } = file!;
        bytes = payload;
        receipt = { metadata: metadata!, download: rest, close };
      }
      if (signal.aborted) throw new ViatomError("aborted");
      const reader = openViatomBp2wRecording(bytes!, policy);
      return {
        get closed() {
          return reader.closed;
        },
        metadata: reader.metadata,
        bytes: reader.bytes,
        readBlock: reader.readBlock,
        readHeartRateBlock: reader.readHeartRateBlock,
        close: reader.close,
        acquisition: () => (receipt ? structuredClone(receipt) : null),
      };
    },
  });
}
