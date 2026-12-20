/** Explicit03.03.00 guide serial framing foundation. Ethernet uses the existing clinical/hl7-v2 MLLP route. */
export * from "../integrations/mindray-a-series/types.js";
export type * from "../integrations/mindray-a-series/observations-types.js";
export type * from "../integrations/mindray-a-series/alerts-types.js";
export * from "../integrations/mindray-a-series/catalog.js";
export type * from "../integrations/mindray-a-series/feed-types.js";
export * from "../integrations/mindray-a-series/device.js";
export * from "../integrations/mindray-a-series/serial-feed.js";
export { selectMindrayAseriesMetrics } from "../integrations/mindray-a-series/select.js";
export {
  parseMindrayAseriesAlerts,
  mindrayAseriesAlertVocabulary,
} from "../integrations/mindray-a-series/alerts.js";
export {
  parseMindrayAseriesObservations,
  mindrayAseriesWaveformValues,
} from "../integrations/mindray-a-series/observations.js";
export {
  mindrayAseriesCrc,
  encodeMindrayAseriesSerial,
  decodeMindrayAseriesSerial,
  createMindrayAseriesSerialDecoder,
} from "../integrations/mindray-a-series/serial.js";

export { mindrayAseriesParseOptions } from "../integrations/mindray-a-series/message.js";
