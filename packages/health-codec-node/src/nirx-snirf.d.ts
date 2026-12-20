import { nirxSnirfDevice as define } from "health-codec/files/nirx";
import type {
  SnirfSelection,
  SnirfDeviceOptions,
} from "health-codec/files/snirf";
import type { SnirfFileOptions } from "./snirf.js";
/** Optional readonly HDF5 worker options. Host fixes path/subject/exact native ID
 * and observed tags before empty start({});backend import remains lazy. */
export type NirxSnirfFileOptions = Omit<SnirfFileOptions, "signal"> &
  Omit<SnirfDeviceOptions<Record<string, never>>, "open"> & {
    readonly expected: SnirfSelection["expected"];
  };
/** Finite NIRS workflow;full selected native recording access stays on .api. */
export declare function nirxSnirfDevice(
  options: NirxSnirfFileOptions,
): ReturnType<typeof define<Record<string, never>>>;
