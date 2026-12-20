export { ViatomError } from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/bp3/types.js";
export {
  decodeViatomBp3Info,
  decodeViatomBp3Live,
  decodeViatomBp3Status,
  decodeViatomBp3Config,
  decodeViatomBp3Index,
  openViatomBp3Recording,
} from "../../integrations/viatom/bp3/codec.js";
export {
  createViatomBp3,
  viatomBp3Gatt,
} from "../../integrations/viatom/bp3/native.js";
export { viatomBp3Device } from "../../integrations/viatom/bp3/device.js";
export type {
  ViatomBp3Mapping,
  ViatomBp3Pressure,
} from "../../integrations/viatom/bp3/device.js";
export { viatomBp3IndexDevice } from "../../integrations/viatom/bp3/index-device.js";
export type {
  ViatomBp3IndexDeviceOptions,
  ViatomBp3IndexConnection,
  ViatomBp3IndexProfile,
  ViatomBp3IndexHeartRate,
} from "../../integrations/viatom/bp3/index-device.js";
export { viatomBp3RecordingDevice } from "../../integrations/viatom/bp3/recording-device.js";
export type {
  ViatomBp3RecordingDeviceOptions,
  ViatomBp3RecordingConnection,
} from "../../integrations/viatom/bp3/recording-device.js";
export type { ViatomBp3Acquisition } from "../../integrations/viatom/bp3/acquisition.js";
