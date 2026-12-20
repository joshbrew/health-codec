import { nirxDevice as define } from "health-codec/local/nirx";
import type { NirxConfig } from "health-codec/local/nirx";
import type { LslInletSession } from "./index.js";
import type {
  PinnedNirsNativeOptions,
  PinnedNirsDeviceOptions,
} from "./integrations/nirs/pinned-device.js";
/** Trusted host library/source/bounds. No native library or process loads until start. */
export type NirxNativeOptions = PinnedNirsNativeOptions;
export type NirxDeviceOptions = PinnedNirsDeviceOptions;
/** One isolated existing liblsl inlet. Empty start({});exact UID/XML and publisher
 * pins remain. Full native readFrame/clockCorrection/close types stay on .api. */
export declare function nirxDevice<const C extends NirxConfig>(
  config: C,
  options: NirxDeviceOptions,
): ReturnType<typeof define<C, Record<string, never>, LslInletSession>>;
