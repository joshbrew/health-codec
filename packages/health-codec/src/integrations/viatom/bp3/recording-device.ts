import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  bp3Acquisition,
  type ViatomBp3Input,
  type ViatomBp3Acquisition,
} from "./acquisition.js";
import { bp3RecordingPolicy, openViatomBp3Recording } from "./codec.js";
import type {
  ViatomBp3RecordingOptions,
  ViatomBp3RecordingKind,
  ViatomBp3Recording,
  ViatomBp3StoredMetadata,
  ViatomBp3EcgWave,
  ViatomBp3PressureWave,
} from "./types.js";
export type ViatomBp3RecordingDeviceOptions<K extends ViatomBp3RecordingKind> =
  ViatomBp3RecordingOptions<K> &
    ViatomBp3Input & { readonly batchSamples?: number };
export interface ViatomBp3RecordingConnection<
  K extends ViatomBp3RecordingKind,
> extends ViatomBp3Recording<K> {
  acquisition(): ViatomBp3Acquisition | null;
}
type Mapping<K> = { readonly profile?: true } & (K extends "ecg"
  ? { readonly ecg?: true }
  : { readonly pressure?: true });
type Keys<M> = {
  [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Reading<K extends ViatomBp3RecordingKind> = {
  readonly source: ViatomBp3Input["source"];
  readonly metadata: ViatomBp3StoredMetadata<K>;
} & (
  | { readonly kind: "profile"; readonly done: true }
  | {
      readonly kind: "data";
      readonly block: ReturnType<ViatomBp3Recording<K>["readBlock"]>;
      readonly done: boolean;
    }
);
type Data<P, K extends ViatomBp3RecordingKind> = P extends "profile"
  ? ViatomBp3StoredMetadata<K>
  : K extends "ecg"
    ? ViatomBp3EcgWave
    : ViatomBp3PressureWave;
type Routes<M, K extends ViatomBp3RecordingKind> = {
  readonly [P in Keys<M>]: PullRoute<
    ViatomBp3RecordingConnection<K>,
    Reading<K>
  > & { select(r: Reading<K>): Data<P, K> | undefined };
};
/** Finite BP3 ECG10 or pressure138 files,provided bytes or compact native known-name download.
 * Headers have no UID;authorized caller index context is retained and its native time checked before exposure.
 * No summary-HR getter is invented for an ECG file containing only waveform samples.
 */
export function viatomBp3RecordingDevice<
  const K extends ViatomBp3RecordingKind,
  const M extends Mapping<K>,
>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>,
  input: ViatomBp3RecordingDeviceOptions<K>,
) {
  const p = bp3RecordingPolicy(input),
    metric = p.kind === "ecg" ? "ecg" : "pressure",
    batch = viatomBound(input.batchSamples ?? 256, 1, 4096),
    a = bp3Acquisition(input, p.maxBytes);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => ![metric, "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (
          c: ViatomBp3RecordingConnection<K>,
        ): Promise<Reading<K>> => {
          const metadata = c.metadata();
          if (key === "profile")
            return { source: a.source, metadata, kind: "profile", done: true };
          const block = c.readBlock(batch);
          return {
            source: a.source,
            metadata,
            kind: "data",
            block,
            done: block.done,
          };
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
    ViatomBp3RecordingConnection<K>,
    Reading<K>,
    Routes<M, K>
  >({
    id: `viatom:bp3-stored-${metric}`,
    transport: a.source.transport,
    routes,
    isDone: (r) => r.done,
    connect: async (_values, signal) => {
      const { bytes, receipt } = await a.acquire(signal),
        r = openViatomBp3Recording(bytes, p);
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
