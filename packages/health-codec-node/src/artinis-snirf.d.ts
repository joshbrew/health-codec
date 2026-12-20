import { artinisSnirfDevice as define } from "health-codec/files/artinis";
import type {
  SnirfSelection,
  SnirfDeviceOptions,
} from "health-codec/files/snirf";
import type { SnirfFileOptions } from "./snirf.js";
/** Exact host-mapped native SubjectID/tags and readonly file limits. Optional HDF5
 * backend remains lazy;no recording/vendor parser is loaded during construction. */
export type ArtinisSnirfFileOptions = Omit<SnirfFileOptions, "signal"> &
  Omit<SnirfDeviceOptions<Record<string, never>>, "open"> & {
    readonly expected: SnirfSelection["expected"];
  };
/** Empty start({});familiar finite NIRS getter/stream plus all scoped native
 * auxiliary,stimulus,probe,measurement and extension data under .api.connection(). */
export declare function artinisSnirfDevice(
  options: ArtinisSnirfFileOptions,
): ReturnType<typeof define<Record<string, never>>>;
