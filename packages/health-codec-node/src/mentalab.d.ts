import {
  mentalabLslDevice,
  type MentalabConfig,
  type MentalabDeviceOptions,
} from "health-codec/local/mentalab";
import type { LslOptions, LslInletSession } from "./index.js";
/** Exact UID/XML pins. Receiver processing is rejected; publisher dependencies remain explicitly host-installed. */
export type MentalabNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<
    MentalabDeviceOptions<Record<string, never>, LslInletSession>,
    "connect"
  >;
export declare function mentalabDevice<const C extends MentalabConfig>(
  config: C,
  options: MentalabNativeOptions,
): ReturnType<
  typeof mentalabLslDevice<C, Record<string, never>, LslInletSession>
>;
