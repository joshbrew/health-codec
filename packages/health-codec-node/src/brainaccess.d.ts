import {
  brainAccessLslDevice,
  type BrainAccessConfig,
  type BrainAccessDeviceOptions,
} from "health-codec/local/brainaccess";
import type { LslOptions, LslInletSession } from "./index.js";
/** Explicit host runtime/source; exact UID/XML are pinned and receiver DSP is rejected. */
export type BrainAccessNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<
    BrainAccessDeviceOptions<Record<string, never>, LslInletSession>,
    "connect"
  >;
export declare function brainAccessDevice<const C extends BrainAccessConfig>(
  config: C,
  options: BrainAccessNativeOptions,
): ReturnType<
  typeof brainAccessLslDevice<C, Record<string, never>, LslInletSession>
>;
