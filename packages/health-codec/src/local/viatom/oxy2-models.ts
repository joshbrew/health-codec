export { ViatomError, viatomGatt } from "../../integrations/viatom/types.js";
export type {
  ViatomOxy2Info,
  ViatomRawPpgReading,
  ViatomMapping,
  ViatomFileAccess,
  ViatomFileOptions,
  ViatomFileDownload,
} from "../../integrations/viatom/types.js";
export * from "../../integrations/viatom/oxy2-models/types.js";
export * from "../../integrations/viatom/oxy2-models/raw-ppg.js";
export { viatomOxy2ModelProfiles } from "../../integrations/viatom/oxy2-models/profiles.js";
export { createViatomOxy2Model } from "../../integrations/viatom/oxy2-models/native.js";
export { viatomOxy2ModelDevice } from "../../integrations/viatom/oxy2-models/device.js";

export * from "../../integrations/viatom/oxy2-models/automatic/types.js";
export { createViatomOxy2Automatic } from "../../integrations/viatom/oxy2-models/automatic/native.js";
export { viatomOxy2AutomaticDevice } from "../../integrations/viatom/oxy2-models/automatic/device.js";

export * from "../../integrations/viatom/oxy2-models/encrypted/types.js";
export { createViatomOxy2EncryptedAutomatic } from "../../integrations/viatom/oxy2-models/encrypted/native.js";
export { viatomOxy2EncryptedAutomaticDevice } from "../../integrations/viatom/oxy2-models/encrypted/device.js";
export { openViatomOxy2PpgRecording } from "../../integrations/viatom/oxy2-models/ppg-recording.js";
export type {
  ViatomOxy2PpgRecordOptions,
  ViatomOxy2PpgRecordHeader,
  ViatomOxy2PpgRecordBlock,
  ViatomOxy2PpgRecording,
  ViatomNativeWordConfig,
  ViatomNativeWordBlock,
} from "../../integrations/viatom/oxy2-models/ppg-recording.js";
export { viatomOxy2PpgRecordingDevice } from "../../integrations/viatom/oxy2-models/ppg-recording-device.js";
export type {
  ViatomOxy2PpgRecordingDeviceOptions,
  ViatomOxy2PpgRecordedReading,
} from "../../integrations/viatom/oxy2-models/ppg-recording-device.js";
