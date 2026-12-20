import {
  neuroelectricsLslSourceDevice,
  type NeuroelectricsLslConfig,
  type NeuroelectricsLslOptions,
} from "health-codec/local/neuroelectrics/lsl";
import type { LslOptions, LslInletSession } from "./index.js";
export type NeuroelectricsLslNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<
    NeuroelectricsLslOptions<Record<string, never>, LslInletSession>,
    "connect"
  >;
/** One optional isolated inlet per started explicit UID. EEG,accelerometer,int32 events or native quality getter is inferred from config.kind;all original native inlet tools remain on .api.connection(). */
export function neuroelectricsLslDevice<
  const Config extends NeuroelectricsLslConfig,
>(
  config: Config,
  options: NeuroelectricsLslNativeOptions,
): ReturnType<
  typeof neuroelectricsLslSourceDevice<
    Config,
    Record<string, never>,
    LslInletSession
  >
>;
