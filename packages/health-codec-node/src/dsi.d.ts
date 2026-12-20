import {
  dsiLslDevice,
  type DsiConfig,
  type DsiDeviceOptions,
} from "health-codec/local/dsi";
import type { LslOptions, LslInletSession } from "./index.js";
/** Trusted native source/runtime options. Exact UID/XML are always pinned by dsiDevice; additional receiver DSP is not applied. */
export type DsiNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<DsiDeviceOptions<Record<string, never>, LslInletSession>, "connect">;
/** One existing native inlet process on start, with pinned source/UID and full native .api.connection() hints. */
export declare function dsiDevice<const Config extends DsiConfig>(
  config: Config,
  options: DsiNativeOptions,
): ReturnType<
  typeof dsiLslDevice<Config, Record<string, never>, LslInletSession>
>;
