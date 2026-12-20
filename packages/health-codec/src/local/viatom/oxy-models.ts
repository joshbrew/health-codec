export { ViatomError, viatomGatt } from "../../integrations/viatom/types.js";
export type {
  ViatomClassicIdentity,
  ViatomMapping,
  ViatomOxyInfo,
  ViatomLive,
  ViatomLiveReading,
  ViatomWave,
  ViatomFileOptions,
  ViatomFileDownload,
  ViatomCloseReport,
  ViatomRawPpgReading,
} from "../../integrations/viatom/types.js";
export { decodeViatomRawPpg } from "../../integrations/viatom/oxy-models/raw-ppg.js";
export type {
  ViatomRawPpg,
  ViatomRawPpgSamples,
  ViatomRawPpgAcknowledgement,
} from "../../integrations/viatom/oxy-models/raw-ppg.js";
export * from "../../integrations/viatom/oxy-models/types.js";
export { viatomOxyModelProfiles } from "../../integrations/viatom/oxy-models/profiles.js";
export { createViatomOxyModel } from "../../integrations/viatom/oxy-models/native.js";
export { viatomOxyModelDevice } from "../../integrations/viatom/oxy-models/device.js";
export * from "../../integrations/viatom/oxy-models/a5/types.js";
export { createViatomOxyA5 } from "../../integrations/viatom/oxy-models/a5/native.js";
export { viatomOxyA5Device } from "../../integrations/viatom/oxy-models/a5/device.js";
export {
  decodeViatomOxyA5Config,
  decodeViatomOxyA5Parameters,
  decodeViatomOxyA5Live,
} from "../../integrations/viatom/oxy-models/a5/codec.js";
