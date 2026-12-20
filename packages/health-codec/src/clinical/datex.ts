/** GE / Datex-Ohmeda native DRI codecs,passive feeds and explicit reviewed active requests. No SDK/serial backend import. */
export * from "../integrations/ge-datex/types.js";
export * from "../integrations/ge-datex/physiology-types.js";
export {
  decodeDatexRecord,
  datexSpecialValue,
} from "../integrations/ge-datex/codec.js";
export { createDatexFramer } from "../integrations/ge-datex/framing.js";
export { openDatexFeed } from "../integrations/ge-datex/session.js";
export type {
  DatexFeedOptions,
  DatexFeedMetadata,
  DatexReading,
  DatexSession,
} from "../integrations/ge-datex/session.js";
export * from "../integrations/ge-datex/device.js";
export * from "../integrations/ge-datex/control-types.js";
export {
  datexSerialSettings,
  frameDatexRecord,
  encodeDatexPhysiologyRequest,
  encodeDatexWaveformRequest,
  decodeDatexRequest,
} from "../integrations/ge-datex/commands.js";
export * from "../integrations/ge-datex/active-types.js";
export { openDatexSession } from "../integrations/ge-datex/active.js";
