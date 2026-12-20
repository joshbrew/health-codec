export { ViatomError } from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/bpm188/types.js";
export {
  createViatomBpm188Decoder,
  encodeViatomBpm188Request,
  decodeViatomBpm188Info,
  decodeViatomBpm188Record,
  decodeViatomBpm188Data,
} from "../../integrations/viatom/bpm188/codec.js";
export {
  createViatomBpm188,
  viatomBpm188Gatt,
} from "../../integrations/viatom/bpm188/native.js";
export { viatomBpm188Device } from "../../integrations/viatom/bpm188/device.js";
export type {
  ViatomBpm188Mapping,
  ViatomBpm188HeartRate,
} from "../../integrations/viatom/bpm188/device.js";
export { viatomBpm188HistoryDevice } from "../../integrations/viatom/bpm188/history-device.js";
export type {
  ViatomBpm188HistoryDeviceOptions,
  ViatomBpm188HistoryConnection,
  ViatomBpm188HistoryProfile,
  ViatomBpm188HistoryAcquisition,
  ViatomBpm188HistoryHeartRate,
} from "../../integrations/viatom/bpm188/history-device.js";
