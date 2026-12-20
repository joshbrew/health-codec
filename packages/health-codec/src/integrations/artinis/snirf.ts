import { scopedSnirfDevice } from "../snirf/scoped-device.js";
import type { ScopedSnirfOptions } from "../snirf/scoped-device.js";
/** Canonical standard SNIRF1.0/1.1 subject-scoped options. Exact native SubjectID
 * and optional observed tags are host requirements,not authorization by metadata. */
export type ArtinisSnirfOptions<Input> = ScopedSnirfOptions<Input>;
/** Host-attested Artinis standard export;no proprietary .oxy3/.oxy4 parser or
 * guessed manufacturer tag. getNirs/finite stream and scoped native probe,
 * aux/stim/measurement/extension reads preserve original types,units and clocks. */
export function artinisSnirfDevice<Input>(options: ArtinisSnirfOptions<Input>) {
  return scopedSnirfDevice(options);
}
