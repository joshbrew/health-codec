/** Optional pure native wire codec. Does not install/dial TCP,perform Noise crypto,subscribe to sensors,issue commands or load a native backend. */
export { EsphomeNativeError } from "../../integrations/esphome/native-error.js";
export type { EsphomeNativeCode } from "../../integrations/esphome/native-error.js";
export {
  esphomeNativeSchemas,
  esphomeNativeEnums,
  esphomeNativeSchemaSourceHash,
} from "../../integrations/esphome/native-schema.js";
export type * from "../../integrations/esphome/native-messages.js";
export {
  decodeEsphomeProtobuf,
  encodeEsphomeProtobuf,
} from "../../integrations/esphome/native-protobuf.js";
export type {
  EsphomeProtobufLimits,
  EsphomeProtobufField,
  EsphomeDecodedProtobuf,
} from "../../integrations/esphome/native-protobuf.js";
export {
  esphomeNativeMessageId,
  esphomeNativeMessageName,
  decodeEsphomeNativePacket,
  createEsphomeNativeFrameDecoder,
  encodeEsphomePlaintextPacket,
  encodeEsphomeNoiseFrame,
  encodeEsphomeNoiseData,
  decodeEsphomeNoiseData,
  encodeEsphomeNativeMessage,
} from "../../integrations/esphome/native-frames.js";
export type {
  EsphomeNativeWireMessageName,
  EsphomeNativePacket,
  EsphomeKnownNativePacket,
  EsphomeUnknownNativePacket,
  EsphomeNativeFrameOptions,
  EsphomeNoiseFrame,
} from "../../integrations/esphome/native-frames.js";
