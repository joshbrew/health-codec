import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import {
  prepareClassicAcquisition,
  type ClassicCheckmeAcquisition,
} from "../checkme/acquire.js";
import { snapshotPulsebitNative, pulsebitNativeMetadata } from "./native.js";
import type { ViatomPulsebitModel } from "./types.js";
import type {
  ViatomPulsebitNativeOptions,
  ViatomPulsebitInfoPins,
  ViatomPulsebitNativeMetadata,
  ViatomPulsebitDownloadOptions,
} from "./native-types.js";
export type ViatomPulsebitNativeSource<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> = Omit<ViatomPulsebitNativeOptions<N>, "source" | "signal"> & {
  readonly fileName: string;
  readonly download?: Omit<ViatomPulsebitDownloadOptions, "signal">;
};
export type ViatomPulsebitAcquisition<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> = Omit<
  ClassicCheckmeAcquisition<"pulsebit-classic-sdk139", ViatomPulsebitInfoPins>,
  "metadata"
> & { readonly metadata: ViatomPulsebitNativeMetadata<N> };
export type ViatomPulsebitRecordingSource<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> = { readonly source: SourceIdentity } & (
  | {
      readonly bytes: Uint8Array;
      readonly open?: never;
      readonly native?: never;
    }
  | {
      readonly bytes?: never;
      readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
      readonly native?: never;
    }
  | {
      readonly bytes?: never;
      readonly open?: never;
      readonly native: ViatomPulsebitNativeSource<NoInfer<N>>;
    }
);
/** One shared classic acquisition path;complete END and clean owned close precede body parsing/exposure. */
export function preparePulsebitAcquisition<N extends ViatomPulsebitModel>(
  input: ViatomPulsebitRecordingSource<N>,
  model: N,
  maxBytes: number,
) {
  if (
    !input ||
    [
      input.bytes !== undefined,
      input.open !== undefined,
      input.native !== undefined,
    ].filter(Boolean).length !== 1
  )
    throw new ViatomError("input");
  if (input.native) {
    if (input.native.model !== model) throw new ViatomError("input");
    const native = snapshotPulsebitNative({
        ...input.native,
        source: input.source,
      }),
      acquire = prepareClassicAcquisition(
        {
          source: native.source,
          native: { ...native, download: input.native.download },
        },
        maxBytes,
        input.native.fileName,
        "pulsebit-classic-sdk139",
      );
    return {
      source: acquire.source,
      async open(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomPulsebitAcquisition<N> | null;
      }> {
        const result = await acquire.open(signal);
        return {
          ...result,
          receipt: result.receipt
            ? {
                ...result.receipt,
                metadata: pulsebitNativeMetadata(
                  model,
                  result.receipt.metadata,
                ),
              }
            : null,
        };
      },
    };
  }
  const source = createSource(input.source),
    body =
      input.bytes !== undefined
        ? viatomBytes(input.bytes, 44, maxBytes)
        : undefined,
    open = input.open;
  if (body === undefined && typeof open !== "function")
    throw new ViatomError("input");
  return {
    source,
    async open(signal: AbortSignal): Promise<{
      bytes: Uint8Array;
      receipt: ViatomPulsebitAcquisition<N> | null;
    }> {
      if (signal.aborted) throw new ViatomError("aborted");
      const bytes = body ?? (await open!(signal));
      if (signal.aborted) throw new ViatomError("aborted");
      return { bytes, receipt: null };
    },
  };
}
