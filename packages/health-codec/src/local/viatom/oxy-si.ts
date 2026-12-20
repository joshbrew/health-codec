export { ViatomError } from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/oxy-si/types.js";
export {
  createViatomSiDecoder,
  encodeViatomSiRequest,
} from "../../integrations/viatom/oxy-si/codec.js";
export { viatomSiGatt } from "../../integrations/viatom/oxy-si/gatt.js";
export { createViatomSi } from "../../integrations/viatom/oxy-si/native.js";
export {
  viatomSiDevice,
  type ViatomSiMapping,
} from "../../integrations/viatom/oxy-si/device.js";
export type {
  ViatomS3Streams,
  ViatomS3Data,
  ViatomS3Parameters,
  ViatomS3Wave,
  ViatomS3Ppg,
  ViatomS3Accelerometer,
  ViatomS3Sleep,
} from "../../integrations/viatom/oxy-s3/types.js";
export { createViatomSiFile } from "../../integrations/viatom/oxy-si/file-client.js";
export type {
  ViatomSiFileSetup,
  ViatomSiFileOptions,
  ViatomSiFileMetadata,
  ViatomSiFileConnection,
} from "../../integrations/viatom/oxy-si/file-client.js";
export { viatomSiRecordingDevice } from "../../integrations/viatom/oxy-si/recording-device.js";
export type { ViatomSiRecordingDeviceOptions } from "../../integrations/viatom/oxy-si/recording-device.js";
