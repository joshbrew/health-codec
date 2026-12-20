import { artinisDevice as define } from "health-codec/local/artinis";
import type { ArtinisConfig } from "health-codec/local/artinis";
import type { LslInletSession } from "./index.js";
import type {
  PinnedNirsNativeOptions,
  PinnedNirsDeviceOptions,
} from "./integrations/nirs/pinned-device.js";
/** Library/source/bounds belong to the trusted host,not runtime setup. Pipeline
 * processing can be composed explicitly with the core custom-opener route. */
export type ArtinisNativeOptions = PinnedNirsNativeOptions;
export type ArtinisDeviceOptions = PinnedNirsDeviceOptions;
/** One existing isolated liblsl child with full typed native readFrame and
 * clockCorrection methods. Exact UID/XML and observed publisher pins are kept;
 * no vendor software is started. Import/construction is inert. */
export declare function artinisDevice<const C extends ArtinisConfig>(
  config: C,
  options: ArtinisDeviceOptions,
): ReturnType<typeof define<C, Record<string, never>, LslInletSession>>;
