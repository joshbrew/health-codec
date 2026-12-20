import {
  tmsiLslDevice,
  type TmsiConfig,
  type TmsiDeviceOptions,
} from "health-codec/local/tmsi";
import type { LslOptions, LslInletSession } from "./index.js";
/** Trusted host options. UID/XML/source remain pinned; no receiver DSP or remote runtime/path selection. */
export type TmsiNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<TmsiDeviceOptions<Record<string, never>, LslInletSession>, "connect">;
/** Full concrete native inlet tools on .api.connection(), typed getters only for supplied signal assignments. */
export declare function tmsiDevice<const Config extends TmsiConfig>(
  config: Config,
  options: TmsiNativeOptions,
): ReturnType<
  typeof tmsiLslDevice<Config, Record<string, never>, LslInletSession>
>;
