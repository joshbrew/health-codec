import { scopedSnirfDevice } from "../snirf/scoped-device.js";
import type { ScopedSnirfOptions } from "../snirf/scoped-device.js";
/** Exact native SubjectID/tags plus a caller-owned canonical standard recording. */
export type NirxSnirfOptions<Input> = ScopedSnirfOptions<Input>;
/** Host-attested standard SNIRF1.0/1.1. Familiar finite getNirs/stream and scoped
 * native probe/aux/stim/measurement/extension APIs retain raw units/clocks/types.
 * This is not a native NIRx folder/.nirs parser or current model attestation. */
export function nirxSnirfDevice<Input>(options: NirxSnirfOptions<Input>) {
  return scopedSnirfDevice(options);
}
