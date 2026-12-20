import { nirsDevice as createNirsDefinition } from "health-codec/local/nirs";
import type { NirsConfig, NirsDeviceOptions } from "health-codec/local/nirs";
import type { LslOptions, LslInletSession } from "./index.js";
/** Native library/source ownership is explicit. Exact UID and XML capture come from the NIRS config. */
export type NirsSetup = Omit<LslOptions, "selector" | "includeXml"> & {
  readonly signal?: AbortSignal;
};
export declare function nirsDevice<const Config extends NirsConfig>(
  config: Config,
  options?: Omit<NirsDeviceOptions<NirsSetup, LslInletSession>, "connect">,
): ReturnType<typeof createNirsDefinition<Config, NirsSetup, LslInletSession>>;
