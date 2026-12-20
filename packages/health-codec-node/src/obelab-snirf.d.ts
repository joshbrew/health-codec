import { nirsitSnirfDevice as defineNirsit } from "health-codec/files/obelab";
import type {
  SnirfSelection,
  SnirfDeviceOptions,
} from "health-codec/files/snirf";
import type { SnirfFileOptions } from "./snirf.js";
export type NirsitSnirfFileOptions = Omit<SnirfFileOptions, "signal"> &
  Omit<SnirfDeviceOptions<Record<string, never>>, "open"> & {
    /** Exact native SubjectID and optional observed native string metadata. Host must map permitted native identity to its authenticated user. */
    readonly expected: SnirfSelection["expected"];
  };
/** Optional h5wasm file worker,lazy until empty start({}). Host fixes the absolute path/identity/bounds.
 * Canonical typed SNIRF raw/common matrices,probe,measurements,independent aux/stim clocks and exact extensions stay on familiar getters/.api.
 * Native connection is scoped to the selected subject;no remote path/SQL/tag changes or other-subject reads.
 */
export declare function nirsitSnirfDevice(
  options: NirsitSnirfFileOptions,
): ReturnType<typeof defineNirsit<Record<string, never>>>;
