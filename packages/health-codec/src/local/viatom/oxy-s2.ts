export { ViatomError } from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/oxy-s2/types.js";
export {
  createViatomS2,
  viatomS2Gatt,
} from "../../integrations/viatom/oxy-s2/native.js";
export {
  viatomS2Device,
  type ViatomS2Mapping,
} from "../../integrations/viatom/oxy-s2/device.js";
export type {
  ViatomS3Streams,
  ViatomS3Data,
  ViatomS3Parameters,
  ViatomS3Wave,
  ViatomS3Ppg,
  ViatomS3Accelerometer,
  ViatomS3Sleep,
} from "../../integrations/viatom/oxy-s3/types.js";
export { createViatomS2File } from "../../integrations/viatom/oxy-s2/file-client.js";
export type {
  ViatomS2FileSetup,
  ViatomS2FileOptions,
  ViatomS2FileMetadata,
  ViatomS2FileConnection,
} from "../../integrations/viatom/oxy-s2/file-client.js";
export {
  openViatomS2SleepRecording,
  viatomS2RecordingDevice,
  viatomS2SleepRecordingDevice,
} from "../../integrations/viatom/oxy-s2/recordings.js";
export type {
  ViatomS2RecordingDeviceOptions,
  ViatomS2SleepRecordOptions,
  ViatomS2SleepRecording,
  ViatomS2SleepRecordMetadata,
  ViatomS2SleepRecordingDeviceOptions,
} from "../../integrations/viatom/oxy-s2/recordings.js";
