import {
  smartingLslSourceDevice,
  type SmartingLslConfig,
  type SmartingLslOptions,
  smartingLslMarkerSourceDevice,
  type SmartingLslMarkerConfig,
  type SmartingLslMarkerOptions,
} from "health-codec/local/smarting";
import type { LslOptions, LslInletSession } from "./index.js";
export type SmartingLslNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<SmartingLslOptions<Record<string, never>, LslInletSession>, "connect">;
/** One optional existing isolated LSL inlet per explicitly started observed UID. Getters follow literal row selections,format preserves Float32/Float64 hints,and concrete native inlet methods stay on .api.connection(). */
export function smartingLslDevice<const S extends SmartingLslConfig>(
  config: S,
  options: SmartingLslNativeOptions,
): ReturnType<
  typeof smartingLslSourceDevice<S, Record<string, never>, LslInletSession>
>;
export type SmartingLslMarkerNativeOptions = Omit<
  LslOptions,
  "selector" | "includeXml" | "processing"
> &
  Omit<
    SmartingLslMarkerOptions<Record<string, never>, LslInletSession>,
    "connect"
  >;
/** Exact observed irregular Markers inlet. getEvents() preserves string or int32 code hints;all native inlet tools remain on .api.connection(). */
export function smartingLslMarkerDevice<
  const S extends SmartingLslMarkerConfig,
>(
  config: S,
  options: SmartingLslMarkerNativeOptions,
): ReturnType<
  typeof smartingLslMarkerSourceDevice<
    S,
    Record<string, never>,
    LslInletSession
  >
>;
