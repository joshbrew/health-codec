import { snirfDevice as defineSnirf } from "health-codec/files/snirf";
import type {
  SnirfRecording,
  SnirfOptions,
  SnirfDeviceOptions,
} from "health-codec/files/snirf";
export interface SnirfFileOptions extends SnirfOptions {
  /** Absolute path to a host-authorized local recording. Not a remote URL. */
  readonly path: string;
  /** Default 256 MiB; maximum 4 GiB. Reads are hyperslabs, not full-file buffering. */
  readonly maxFileBytes?: number;
  /** Worker initialization/per-request deadline; default 30s, maximum 120s. Timeout terminates this file worker. */
  readonly timeoutMs?: number;
}
/** Optional h5wasm peer runs in one owned worker. Samples transfer without copying; immutable per-series metadata is sent once.
 * HDF5 compression filters must be supported by that peer; no external filter plugins are loaded. */
export declare function openSnirfFile(
  options: SnirfFileOptions,
): Promise<SnirfRecording>;
export declare function snirfDevice(
  options?: Omit<SnirfDeviceOptions<SnirfFileOptions>, "open">,
): ReturnType<typeof defineSnirf<SnirfFileOptions>>;
