import type { NirsDeviceOptions } from "health-codec/local/nirs";
import type { LslOptions, LslInletSession } from "../../index.js";
/** Explicit raw-inlet setup. UID/XML are fixed by the observed family facade. */
export type PinnedNirsNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
>;
export type PinnedNirsDeviceOptions = Omit<
  NirsDeviceOptions<Record<string, never>, LslInletSession>,
  "connect"
> & { readonly native: PinnedNirsNativeOptions };
