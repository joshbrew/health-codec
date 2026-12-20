/** Independent live NIC TCP contract; no socket, SDK or optional backend on import. */
export * from "../integrations/neuroelectrics/tcp/types.js";
export {
  createNeuroelectricsTcpDecoder,
  validateNeuroelectricsTcpLayout,
  encodeNeuroelectricsTcpMarker,
} from "../integrations/neuroelectrics/tcp/codec.js";
export { openNeuroelectricsTcp } from "../integrations/neuroelectrics/tcp/client.js";
export {
  neuroelectricsTcpSourceDevice,
  neuroelectricsTcpEvents,
} from "../integrations/neuroelectrics/tcp/device.js";
export type { NeuroelectricsTcpRoutes } from "../integrations/neuroelectrics/tcp/device.js";
