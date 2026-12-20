import { viatomGatt } from "../types.js";
/** One common Oxy selector table;family/gatt below are classic defaults. The explicit A5 binding selects E8FB separately.
 * SDK model labels do not identify firmware or prove transport compatibility. */
export const viatomOxyModelProfiles = Object.freeze({
  O2Ring: Object.freeze({ sdkModelId: 4, family: "oxy", gatt: viatomGatt.oxy }),
  O2M: Object.freeze({ sdkModelId: 25, family: "oxy", gatt: viatomGatt.oxy }),
  BabyO2: Object.freeze({
    sdkModelId: 13,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  BabyO2N: Object.freeze({
    sdkModelId: 29,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  O2BAND: Object.freeze({ sdkModelId: 2, family: "oxy", gatt: viatomGatt.oxy }),
  WearO2: Object.freeze({ sdkModelId: 5, family: "oxy", gatt: viatomGatt.oxy }),
  SleepU: Object.freeze({ sdkModelId: 6, family: "oxy", gatt: viatomGatt.oxy }),
  Oxylink: Object.freeze({
    sdkModelId: 10,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  KidsO2: Object.freeze({
    sdkModelId: 11,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  Oxyfit: Object.freeze({
    sdkModelId: 20,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  OxyRing: Object.freeze({
    sdkModelId: 63,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  OxyU: Object.freeze({ sdkModelId: 69, family: "oxy", gatt: viatomGatt.oxy }),
  CMRing: Object.freeze({
    sdkModelId: 66,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "O2M-WPS": Object.freeze({
    sdkModelId: 101,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "Oxyfit-WPS": Object.freeze({
    sdkModelId: 112,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "KidsO2-WPS": Object.freeze({
    sdkModelId: 113,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  O2RingF: Object.freeze({
    sdkModelId: 203,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "O2Ring-RE": Object.freeze({
    sdkModelId: 217,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "OxyU SE": Object.freeze({
    sdkModelId: 225,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  SHQFlex: Object.freeze({
    sdkModelId: 232,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "O2 Intg": Object.freeze({
    sdkModelId: 233,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "MT PO2": Object.freeze({
    sdkModelId: 242,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  "MT PO4": Object.freeze({
    sdkModelId: 243,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_CHECKO2 / BT_NAME_O2. Explicit selected protocol,not shipping-firmware acceptance. */
  O2: Object.freeze({ sdkModelId: 1, family: "oxy", gatt: viatomGatt.oxy }),
  /** Exact SDK label;MODEL_SLEEPO2 / BT_NAME_SPO2. Explicit selected protocol,not shipping-firmware acceptance. */
  SleepO2: Object.freeze({
    sdkModelId: 3,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_RINGO2 / BT_NAME_RINGO2. Explicit selected protocol,not shipping-firmware acceptance. */
  O2NCI: Object.freeze({ sdkModelId: 48, family: "oxy", gatt: viatomGatt.oxy }),
  /** Exact SDK label;MODEL_BBSM_S1. Explicit selected protocol,not shipping-firmware acceptance. */
  "BBSM S1": Object.freeze({
    sdkModelId: 64,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_AI_S100. Explicit selected protocol,not shipping-firmware acceptance. */
  "AI-S100": Object.freeze({
    sdkModelId: 72,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_O2S. Explicit selected protocol,not shipping-firmware acceptance. */
  O2S: Object.freeze({ sdkModelId: 170, family: "oxy", gatt: viatomGatt.oxy }),
  /** Exact SDK label;MODEL_LEPU_PO6. Explicit selected protocol,not shipping-firmware acceptance. */
  "Lepu PO6": Object.freeze({
    sdkModelId: 171,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_BM10. Explicit selected protocol,not shipping-firmware acceptance. */
  BM10: Object.freeze({ sdkModelId: 182, family: "oxy", gatt: viatomGatt.oxy }),
  /** Exact SDK label;MODEL_JFR1001. Explicit selected protocol,not shipping-firmware acceptance. */
  JFR1001: Object.freeze({
    sdkModelId: 193,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_JFK1001. Explicit selected protocol,not shipping-firmware acceptance. */
  JFK1001: Object.freeze({
    sdkModelId: 197,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
  /** Exact SDK label;MODEL_OMP. Explicit selected protocol,not shipping-firmware acceptance. */
  OMP: Object.freeze({ sdkModelId: 213, family: "oxy", gatt: viatomGatt.oxy }),
  /** Exact SDK label;MODEL_O2R_WAVE. Explicit selected protocol,not shipping-firmware acceptance. */
  "O2R WAVE": Object.freeze({
    sdkModelId: 222,
    family: "oxy",
    gatt: viatomGatt.oxy,
  }),
} as const);
