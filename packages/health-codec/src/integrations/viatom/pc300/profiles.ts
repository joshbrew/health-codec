import { pcOximetryFffGatt } from "../pc-oximetry/gatt.js";
/** Exact SDK1.3.9 registry/public-helper selections using doab.dofc/dofb BLE.
 * Names are explicit selections,not discovery aliases or proof of physical sensor availability.
 * DUAL-SPP selects only this reviewed BLE branch;Classic SPP is not implemented here.
 */
export const viatomPc300Profiles = Object.freeze({
  PC_300SNT: Object.freeze({ sdkModelId: 55, gatt: pcOximetryFffGatt }),
  "PC_300SNT-BLE": Object.freeze({ sdkModelId: 94, gatt: pcOximetryFffGatt }),
  "PC-200-BLE": Object.freeze({ sdkModelId: 104, gatt: pcOximetryFffGatt }),
  GM_300SNT: Object.freeze({ sdkModelId: 111, gatt: pcOximetryFffGatt }),
  CMI_PC303: Object.freeze({ sdkModelId: 122, gatt: pcOximetryFffGatt }),
  "GM_300SNT-BLE": Object.freeze({ sdkModelId: 128, gatt: pcOximetryFffGatt }),
  "PC-200": Object.freeze({ sdkModelId: 186, gatt: pcOximetryFffGatt }),
  "QC-200": Object.freeze({ sdkModelId: 187, gatt: pcOximetryFffGatt }),
  "DUAL-SPP": Object.freeze({ sdkModelId: 191, gatt: pcOximetryFffGatt }),
} as const);
