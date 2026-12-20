import { viatomEcgGatt } from "../ecg/codec.js";
/** Exact SDK1.3.9 selectors traced to ER1/ER2/ER3/Lepod dispatchers. A selection is not a model identifier reported by INFO or a firmware compatibility assertion. */
export const viatomEcgModelProfiles = Object.freeze({
  ER1: Object.freeze({ sdkModelId: 7, family: "er1", gatt: viatomEcgGatt }),
  VBeat: Object.freeze({ sdkModelId: 16, family: "er1", gatt: viatomEcgGatt }),
  HHM1: Object.freeze({ sdkModelId: 73, family: "er1", gatt: viatomEcgGatt }),
  ER1S: Object.freeze({ sdkModelId: 127, family: "er1", gatt: viatomEcgGatt }),
  "ER1-S": Object.freeze({
    sdkModelId: 145,
    family: "er1",
    gatt: viatomEcgGatt,
  }),
  "ER1-H": Object.freeze({
    sdkModelId: 146,
    family: "er1",
    gatt: viatomEcgGatt,
  }),
  "ER1-W": Object.freeze({
    sdkModelId: 147,
    family: "er1",
    gatt: viatomEcgGatt,
  }),
  "ER1-L": Object.freeze({
    sdkModelId: 148,
    family: "er1",
    gatt: viatomEcgGatt,
  }),
  ER2: Object.freeze({ sdkModelId: 33, family: "er2", gatt: viatomEcgGatt }),
  DuoEK: Object.freeze({ sdkModelId: 8, family: "er2", gatt: viatomEcgGatt }),
  HHM2: Object.freeze({ sdkModelId: 74, family: "er2", gatt: viatomEcgGatt }),
  HHM3: Object.freeze({ sdkModelId: 75, family: "er2", gatt: viatomEcgGatt }),
  "LP ER2": Object.freeze({
    sdkModelId: 77,
    family: "er2",
    gatt: viatomEcgGatt,
  }),
  "ER2-S": Object.freeze({
    sdkModelId: 149,
    family: "er2",
    gatt: viatomEcgGatt,
  }),
  ER3: Object.freeze({ sdkModelId: 95, family: "er3", gatt: viatomEcgGatt }),
  Lepod: Object.freeze({
    sdkModelId: 96,
    family: "lepod",
    gatt: viatomEcgGatt,
  }),
  "Lepod Pro": Object.freeze({
    sdkModelId: 151,
    family: "lepod",
    gatt: viatomEcgGatt,
  }),
  "LEPU ER1": Object.freeze({
    sdkModelId: 184,
    family: "er1",
    gatt: viatomEcgGatt,
  }),
  CMTouch: Object.freeze({
    sdkModelId: 165,
    family: "er2",
    gatt: viatomEcgGatt,
  }),
  "LEPU-ER2": Object.freeze({
    sdkModelId: 168,
    family: "er2",
    gatt: viatomEcgGatt,
  }),
  "EZY-HB-01": Object.freeze({
    sdkModelId: 229,
    family: "er2",
    gatt: viatomEcgGatt,
  }),
  M12: Object.freeze({ sdkModelId: 152, family: "er3", gatt: viatomEcgGatt }),
  M5: Object.freeze({ sdkModelId: 176, family: "er3", gatt: viatomEcgGatt }),
} as const);
