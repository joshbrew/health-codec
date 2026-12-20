import { scopedSnirfDevice } from "../snirf/scoped-device.js";
import type { SnirfDeviceOptions, SnirfSelection } from "../../files/snirf.js";
export type NirsitSnirfOptions<Input> = SnirfDeviceOptions<Input> & {
  /** Required host-pinned native SubjectID and optional exact observed metadata tags. */
  readonly expected: SnirfSelection["expected"];
};
/** Host-attested OBELAB recordings through the canonical SNIRF1.0/1.1 reader.
 * Requires exact native owner metadata,not a guessed vendor-specific file schema. getNirs/finite stream retain original matrices/clocks.
 * .api.connection() exposes scoped full native aux/stim/probe/measurement/extension reads,including all series belonging to that subject.
 */
export function nirsitSnirfDevice<Input>(options: NirsitSnirfOptions<Input>) {
  return scopedSnirfDevice(options);
}
