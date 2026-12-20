import type { NiftiRecording, NiftiOptions } from "health-codec/files/nifti";
import { niftiDevice as defineNifti } from "health-codec/files/nifti";
import type { NiftiDeviceOptions } from "health-codec/files/nifti";
export interface NiftiFileOptions extends Omit<NiftiOptions, "image"> {
  /** Absolute host-authorized .nii or .hdr path. No path inference, remote URLs or sibling traversal. */ readonly path: string;
  /** Explicit absolute .img path for paired headers; never opened automatically. */ readonly imagePath?: string;
  /** Default none. Each compressed source must be explicitly selected; no suffix guessing. */ readonly compression?:
    "none" | "gzip";
  readonly imageCompression?: "none" | "gzip";
  /** Per-source compressed/uncompressed file size ceiling: default 32 GiB, maximum 1 TiB. */ readonly maxFileBytes?: number;
  /** Gzip output per source: default 128 MiB, maximum 512 MiB. Full decompressed data is retained in the worker; plain files use ranges. */ readonly maxInflatedBytes?: number;
  /** Initialization/per-read deadline: default 30s, maximum 120s. Expiry terminates this owned worker and rejects pending work. */ readonly timeoutMs?: number;
}
/** One owned worker per recording; no backend peers. Plain files use demand-driven bounded ranges;
 * explicitly selected gzip uses built-in Node zlib only in that worker, with output/memory limits.
 * close/abort terminates the worker and releases file descriptors. One pending read; no polling or queue. */
export declare function openNiftiFile(
  options: NiftiFileOptions,
): Promise<NiftiRecording>;
export declare function niftiDevice(
  options?: Omit<NiftiDeviceOptions<NiftiFileOptions>, "open">,
): ReturnType<typeof defineNifti<NiftiFileOptions>>;
