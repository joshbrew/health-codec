import { createSource, type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  openViatomPc80Recording,
  type ViatomPc80RecordOptions,
  type ViatomPc80Recording,
  type ViatomPc80RecordHeader,
  type ViatomPc80RecordBlock,
} from "./recording.js";
export interface ViatomPc80RecordingOptions extends ViatomPc80RecordOptions {
  readonly source: SourceIdentity;
  /** Caller-selected/authorized bytes. Abort is checked again after this provider resolves. */
  readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
  /** Finite demand cursor size,default256,max4096 samples. No complete decoded history. */
  readonly batchSamples?: number;
}
export type ViatomPc80RecordedReading =
  | {
      readonly kind: "pc80-recording";
      readonly source: SourceIdentity;
      readonly metadata: ViatomPc80RecordHeader;
      readonly block: ViatomPc80RecordBlock;
    }
  | {
      readonly kind: "pc80-recording-profile";
      readonly source: SourceIdentity;
      readonly metadata: ViatomPc80RecordHeader;
    };
export interface ViatomPc80RecordConnection extends ViatomPc80Recording {
  read(): Promise<ViatomPc80RecordedReading>;
}
type Mapping = { readonly ecg?: true; readonly profile?: true };
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomPc80RecordConnection,
    ViatomPc80RecordedReading
  > & {
    select(
      r: ViatomPc80RecordedReading,
    ):
      | (K extends "ecg"
          ? ViatomPc80RecordBlock["wave"]
          : ViatomPc80RecordHeader)
      | undefined;
  };
};
/** Finite SCP ECG/profile cursor. Native result/summary HR stay in metadata,not invented sampled HR or clinical events. */
export function viatomPc80RecordingDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomPc80RecordingOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["ecg", "profile"].includes(k) || v !== true,
    ) ||
    !input ||
    typeof input.open !== "function"
  )
    throw new ViatomError("input");
  const o = { ...input, source: createSource(input.source) },
    batch = viatomBound(o.batchSamples ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (
          c: ViatomPc80RecordConnection,
        ): Promise<ViatomPc80RecordedReading> =>
          k === "profile"
            ? {
                kind: "pc80-recording-profile",
                source: o.source,
                metadata: c.metadata(),
              }
            : c.read(),
        select: (r: ViatomPc80RecordedReading) =>
          k === "profile"
            ? r.metadata
            : r.kind === "pc80-recording" && r.block.count
              ? r.block.wave
              : undefined,
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomPc80RecordConnection,
    ViatomPc80RecordedReading,
    Routes<M>
  >({
    id: "viatom:pc80-recording",
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      const r = openViatomPc80Recording(bytes, o);
      return {
        get closed() {
          return r.closed;
        },
        metadata: () => r.metadata(),
        bytes: () => r.bytes(),
        section: (id) => r.section(id),
        readBlock: (n) => r.readBlock(n),
        close: () => r.close(),
        read: async () => ({
          kind: "pc80-recording",
          source: o.source,
          metadata: r.metadata(),
          block: r.readBlock(batch),
        }),
      };
    },
    isDone: (r) => r.kind === "pc80-recording" && r.block.done,
  });
}
