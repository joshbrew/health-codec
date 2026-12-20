/** Vendor-neutral read-only OpenICE model/gateway; native DDS is a separate optional backend. */
export * from "../integrations/openice/types.js";
export {
  openIceReaders,
  openIceSelection,
  openIceTopics,
} from "../integrations/openice/config.js";
export { openIceConnectorXml } from "../integrations/openice/xml.js";
export { openIceSchema as openIceTypeModel } from "../integrations/openice/xml.js";
export {
  decodeOpenIceBatch,
  openIceTimeNs,
} from "../integrations/openice/codec.js";
export { openIceDevice } from "../integrations/openice/device.js";
export type { OpenIceDefinition } from "../integrations/openice/device.js";
