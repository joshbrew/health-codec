export { ViatomError } from "../../integrations/viatom/types.js";
export type {
  ViatomClassicIdentity,
  ViatomMapping,
  ViatomOxyInfo,
  ViatomRawPpgReading,
  ViatomFileDownload,
  ViatomFileOptions,
} from "../../integrations/viatom/types.js";
export type { ViatomOxyModel } from "../../integrations/viatom/oxy-models/types.js";
export * from "../../integrations/viatom/oxy-fe60/types.js";
export {
  createViatomFe60,
  viatomFe60Gatt,
} from "../../integrations/viatom/oxy-fe60/native.js";
export { viatomFe60Device } from "../../integrations/viatom/oxy-fe60/device.js";
