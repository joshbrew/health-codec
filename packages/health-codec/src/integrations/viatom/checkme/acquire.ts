import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { encodeViatomFileName } from "../files.js";
import {
  createClassicCheckme,
  snapshotCheckmeClassic,
  type ClassicCheckmeOptions,
  type ClassicCheckmeProfile,
} from "./classic.js";
import type {
  ViatomCheckmeLeInfoPins,
  ViatomCheckmeLeInfo,
  ViatomCheckmeLeDownloadOptions,
  ViatomCheckmeLeDownload,
  ViatomCheckmeLeNativeMetadata,
  ViatomCheckmeLeClose,
} from "../checkme-le/native-types.js";
type Pins = ViatomCheckmeLeInfoPins & { readonly BranchCode?: string };
export type ClassicCheckmeNativeSource<
  P extends ClassicCheckmeProfile,
  I extends Pins,
> = Omit<ClassicCheckmeOptions<P, I>, "source" | "signal"> & {
  readonly download?: Omit<ViatomCheckmeLeDownloadOptions, "signal">;
};
export type ClassicCheckmeSource<
  P extends ClassicCheckmeProfile,
  I extends Pins,
> = { readonly source: SourceIdentity } & (
  | {
      readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
      readonly native?: never;
    }
  | { readonly native: ClassicCheckmeNativeSource<P, I>; readonly open?: never }
);
export interface ClassicCheckmeAcquisition<
  P extends ClassicCheckmeProfile,
  I extends Pins,
> {
  readonly metadata: Omit<ViatomCheckmeLeNativeMetadata, "profile" | "info"> & {
    readonly profile: P;
    readonly info: ViatomCheckmeLeInfo & I;
  };
  readonly download: Omit<ViatomCheckmeLeDownload, "bytes">;
  readonly close: ViatomCheckmeLeClose;
}
/** Internal canonical native download/END/close composition for finite classic Checkme files. */
export function prepareClassicAcquisition<
  P extends ClassicCheckmeProfile,
  I extends Pins,
>(
  input: ClassicCheckmeSource<P, I>,
  maxBytes: number | undefined,
  name: string,
  profile: P,
) {
  if (
    !input ||
    (input.native !== undefined
      ? !input.native || input.open !== undefined
      : typeof input.open !== "function")
  )
    throw new ViatomError("input");
  if (input.native) encodeViatomFileName("oxy", name);
  const source = createSource({
      ...input.source,
      ...(input.native ? { deviceId: input.native.expectedDeviceId } : {}),
    }),
    native = input.native
      ? snapshotCheckmeClassic({ ...input.native, source }, profile)
      : undefined,
    open = input.open,
    download = input.native?.download ? { ...input.native.download } : {};
  return {
    source,
    async open(signal: AbortSignal): Promise<{
      bytes: Uint8Array;
      receipt: ClassicCheckmeAcquisition<P, I> | null;
    }> {
      if (signal.aborted) throw new ViatomError("aborted");
      if (!native) {
        const bytes = await open!(signal);
        if (signal.aborted) throw new ViatomError("aborted");
        return { bytes, receipt: null };
      }
      const client = createClassicCheckme({ ...native, signal }).tools;
      let file: ViatomCheckmeLeDownload | undefined,
        metadata: ClassicCheckmeAcquisition<P, I>["metadata"] | undefined,
        error: unknown,
        failed = false,
        close: ViatomCheckmeLeClose;
      try {
        await client.ready;
        file = await client.readFile(name, {
          ...download,
          maxBytes: Math.min(download.maxBytes ?? 4194304, maxBytes ?? 4194304),
          signal,
        });
        metadata = client.metadata();
      } catch (e) {
        failed = true;
        error = e;
      } finally {
        close = await client.close();
      }
      if (failed) throw error;
      if (
        close.forced ||
        !close.linkClosed ||
        close.fileReadClosed !== true ||
        signal.aborted
      )
        throw new ViatomError(signal.aborted ? "aborted" : "transport");
      const { bytes, ...receipt } = file!;
      return {
        bytes,
        receipt: { metadata: metadata!, download: receipt, close },
      };
    },
  };
}
