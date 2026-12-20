import { createSource, type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  openViatomOxy2PpgRecording,
  oxy2PpgRecordPolicy,
  type ViatomOxy2PpgRecordOptions,
  type ViatomOxy2PpgRecording,
  type ViatomOxy2PpgRecordHeader,
  type ViatomOxy2PpgRecordBlock,
  type ViatomNativeWordBlock,
} from "./ppg-recording.js";
export interface ViatomOxy2PpgRecordingDeviceOptions extends ViatomOxy2PpgRecordOptions {
  readonly source: SourceIdentity;
  /** App-owned acquisition. For native files,await full F4/clean link close before returning bytes.
   * Honor the signal;no implicit radio scanning,filesystem reads or native backend loading. */
  readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
  readonly batchWords?: number;
}
export type ViatomOxy2PpgRecordedReading = {
  readonly source: SourceIdentity;
  readonly metadata: ViatomOxy2PpgRecordHeader;
} & (
  | { readonly kind: "ppg-recording"; readonly block: ViatomOxy2PpgRecordBlock }
  | { readonly kind: "ppg-recording-profile" }
);
type Mapping = { readonly ppg?: true; readonly profile?: true };
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<
    ViatomOxy2PpgRecording,
    ViatomOxy2PpgRecordedReading
  > & {
    select(
      r: ViatomOxy2PpgRecordedReading,
    ):
      | (K extends "ppg" ? ViatomNativeWordBlock : ViatomOxy2PpgRecordHeader)
      | undefined;
  };
};
/** Finite getPpg/getProfile and streams with raw recorded headers/blocks alongside common data.
 * One native cursor in .api.connection();no duplicate prefetch queue,channel conversion or inferred physiology. */
export function viatomOxy2PpgRecordingDevice<const M extends Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>,
  input: ViatomOxy2PpgRecordingDeviceOptions,
) {
  const policy = oxy2PpgRecordPolicy(input);
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["ppg", "profile"].includes(k) || v !== true,
    ) ||
    typeof input.open !== "function"
  )
    throw new ViatomError("input");
  const source = createSource(input.source),
    open = input.open,
    batch = viatomBound(input.batchWords ?? 256, 1, 4096);
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (
          c: ViatomOxy2PpgRecording,
        ): Promise<ViatomOxy2PpgRecordedReading> =>
          k === "profile"
            ? { source, metadata: c.metadata(), kind: "ppg-recording-profile" }
            : {
                source,
                metadata: c.metadata(),
                kind: "ppg-recording",
                block: c.readBlock(batch),
              },
        select: (r: ViatomOxy2PpgRecordedReading) =>
          k === "profile"
            ? r.metadata
            : r.kind === "ppg-recording" && r.block.count
              ? r.block.ppg
              : undefined,
      },
    ]),
  ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomOxy2PpgRecording,
    ViatomOxy2PpgRecordedReading,
    Routes<M>
  >({
    id: "viatom:oxy2-stored-ppg",
    transport: source.transport,
    routes,
    connect: async (_values, signal) => {
      const bytes = await open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      return openViatomOxy2PpgRecording(bytes, policy);
    },
    isDone: (r) => r.kind === "ppg-recording" && r.block.done,
  });
}
