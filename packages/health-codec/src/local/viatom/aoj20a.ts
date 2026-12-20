export type * from "../../integrations/viatom/aoj20a/types.js";
export {
  viatomAoj20aChecksum,
  encodeViatomAoj20aRequest,
  createViatomAoj20aDecoder,
  decodeViatomAoj20aInfo,
  decodeViatomAoj20aTemperature,
  decodeViatomAoj20aError,
  decodeViatomAoj20aRecord,
} from "../../integrations/viatom/aoj20a/codec.js";
export {
  createViatomAoj20a,
  viatomAoj20aGatt,
} from "../../integrations/viatom/aoj20a/native.js";
export { viatomAoj20aDevice } from "../../integrations/viatom/aoj20a/device.js";
export type {
  ViatomAoj20aMapping,
  ViatomAoj20aData,
  ViatomAoj20aRoutes,
} from "../../integrations/viatom/aoj20a/device.js";
