import { createSource, type SourceIdentity } from "../../core/index.js";
import { ViatomError } from "./types.js";
import { viatomBound } from "./codec.js";
import { encodeViatomFileName } from "./files.js";
import type {
  ViatomA5FileOptions,
  ViatomA5FileDownload,
} from "./file-transfer.js";
type Close = {
  readonly forced: boolean;
  readonly linkClosed: boolean;
  readonly nativeAcquisitionStopped: false;
  readonly fileReadClosed: boolean | null;
};
export interface ViatomNativeFileAcquisition<M, F extends string> {
  readonly metadata: M;
  readonly download: Omit<ViatomA5FileDownload<F>, "bytes">;
  readonly close: Close;
}
export type ViatomFileAcquisitionInput<N, F extends string> = {
  readonly source: SourceIdentity;
} & (
  | { readonly bytes: Uint8Array; readonly native?: never }
  | {
      readonly bytes?: never;
      readonly native: N & {
        readonly fileName: string;
        readonly download?: Omit<ViatomA5FileOptions<F>, "signal">;
      };
    }
);
interface Client<M, F extends string> {
  readonly ready: Promise<void>;
  metadata(): M;
  readFile(
    name: string,
    o: ViatomA5FileOptions<F>,
  ): Promise<ViatomA5FileDownload<F>>;
  close(): Promise<Close>;
}
/** One finite native acquisition composition. Family callbacks own pin/policy snapshots and native factory.
 * All options/bytes are captured at definition;F4 and acknowledged link close precede parser exposure.
 */
export function prepareViatomFileAcquisition<
  N extends { readonly expectedDeviceId: string },
  F extends string,
  M,
>(
  input: ViatomFileAcquisitionInput<N, F>,
  maxBytes: number,
  snapshot: (native: N, source: SourceIdentity) => N,
  open: (
    native: N,
    source: SourceIdentity,
    signal: AbortSignal,
  ) => Client<M, F>,
) {
  if (
    !input ||
    (input.native !== undefined
      ? !input.native || input.bytes !== undefined
      : !(input.bytes instanceof Uint8Array))
  )
    throw new ViatomError("input");
  const source = createSource({
      ...input.source,
      ...(input.native ? { deviceId: input.native.expectedDeviceId } : {}),
    }),
    native = input.native ? snapshot(input.native, source) : null,
    name = input.native?.fileName,
    download = { ...input.native?.download };
  const body =
    input.bytes === undefined
      ? undefined
      : (() => {
          if (
            typeof SharedArrayBuffer !== "undefined" &&
            input.bytes.buffer instanceof SharedArrayBuffer
          )
            throw new ViatomError("input");
          if (input.bytes.length > maxBytes) throw new ViatomError("capacity");
          return new Uint8Array(input.bytes);
        })();
  if (native) {
    encodeViatomFileName("oxy2", name!);
    viatomBound(download.maxBytes ?? maxBytes, 1, 67108864);
    viatomBound(download.maxChunks ?? 8192, 1, 65536);
    viatomBound(download.timeoutMs ?? 120000, 1, 3600000);
    if (
      download.onChunk !== undefined &&
      typeof download.onChunk !== "function"
    )
      throw new ViatomError("input");
  }
  return {
    source,
    async acquire(
      signal: AbortSignal,
    ): Promise<{
      bytes: Uint8Array;
      receipt: ViatomNativeFileAcquisition<M, F> | null;
    }> {
      if (signal.aborted) throw new ViatomError("aborted");
      if (!native) return { bytes: body!, receipt: null };
      const c = open(native, source, signal);
      let file: ViatomA5FileDownload<F> | undefined,
        metadata: M | undefined,
        failed = false,
        error: unknown;
      try {
        await c.ready;
        file = await c.readFile(name!, {
          ...download,
          maxBytes: Math.min(download.maxBytes ?? maxBytes, maxBytes),
          signal,
        });
        metadata = c.metadata();
      } catch (e) {
        failed = true;
        error = e;
      }
      const close = await c.close();
      if (failed) throw error;
      if (signal.aborted) throw new ViatomError("aborted");
      if (close.forced || !close.linkClosed || close.fileReadClosed !== true)
        throw new ViatomError("transport");
      const { bytes, ...rest } = file!;
      return { bytes, receipt: { metadata: metadata!, download: rest, close } };
    },
  };
}
