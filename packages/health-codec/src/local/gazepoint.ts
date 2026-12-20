/** Independent Open Gaze API boundary; vendor Control and native TCP transport remain optional and host-owned. */
export * from "../integrations/gazepoint/types.js";
export {
  decodeGazepointMessage,
  createGazepointDecoder,
  encodeGazepointCommand,
  gazepointReply,
  gazepointRecordFields,
  gazepointCommandIds,
} from "../integrations/gazepoint/codec.js";
export * from "../integrations/gazepoint/client.js";
export * from "../integrations/gazepoint/device.js";
export { gazepointEvents } from "../integrations/gazepoint/events.js";
