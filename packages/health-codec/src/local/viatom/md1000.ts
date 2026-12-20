export { ViatomError } from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/md1000/types.js";
export {
  createViatomMd1000,
  viatomMd1000Gatt,
} from "../../integrations/viatom/md1000/native.js";
export { viatomMd1000Device } from "../../integrations/viatom/md1000/device.js";
// The SDK wire contract is Ad5Data for both selected devices;one canonical codec/type vocabulary.
export {
  createViatomAd5Decoder,
  decodeViatomAd5Data,
  encodeViatomAd5Control,
} from "../../integrations/viatom/ad5/codec.js";
export type {
  ViatomAd5Frame,
  ViatomAd5Data,
  ViatomAd5Reading,
  ViatomAd5ControlReceipt,
} from "../../integrations/viatom/ad5/types.js";
export type {
  ViatomAd5Mapping,
  ViatomAd5HeartRate,
} from "../../integrations/viatom/ad5/device-core.js";
