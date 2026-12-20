/** Independent native packet boundary. BrainFlow remains a separately selected optional route. */
export * from "../integrations/emotibit/types.js";
export {
  decodeEmotiBitPacket,
  decodeEmotiBitDatagram,
  emotiBitSignal,
  emotiBitEvents,
} from "../integrations/emotibit/codec.js";
export * from "../integrations/emotibit/client.js";
export * from "../integrations/emotibit/device.js";
export { emotiBitTypeTags } from "../integrations/emotibit/tags.js";
export type { EmotiBitKnownTag } from "../integrations/emotibit/tags.js";
export * from "../integrations/emotibit/control.js";
export * from "../integrations/emotibit/metadata.js";
export * from "../integrations/emotibit/osc.js";
