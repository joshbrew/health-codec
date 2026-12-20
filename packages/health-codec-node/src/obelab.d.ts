import { nirsitDevice as defineNirsit } from "health-codec/local/obelab";
import type { NirsitConfig } from "health-codec/local/obelab";
import type { NirsDeviceOptions } from "health-codec/local/nirs";
import type { LslInletSession } from "./index.js";
import type { NirsSetup } from "./nirs.js";
/** Exact observed UID/channel profile over one existing native LSL child. Vendor software must publish the stream;no model/units/rate/order is inferred. */
export declare function nirsitDevice<const C extends NirsitConfig>(
  config: C,
  options?: Omit<NirsDeviceOptions<NirsSetup, LslInletSession>, "connect">,
): ReturnType<typeof defineNirsit<C, NirsSetup, LslInletSession>>;
