import { viatomGatt } from "../types.js";
/** Exact SDK registry labels ->1225/doab.dof. Selected A5/E8FB contracts,not physical firmware acceptance. */
export const viatomOxy2ModelProfiles = Object.freeze({
  "O2Ring SF": Object.freeze({
    sdkModelId: 219,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  O2MP: Object.freeze({
    sdkModelId: 220,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  "O2Ring SP": Object.freeze({
    sdkModelId: 221,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  "O2Ring SC": Object.freeze({
    sdkModelId: 226,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  /** Exact SDK label;MODEL_O2RING_S. Explicit selected protocol,not shipping-firmware acceptance. */
  "O2Ring S": Object.freeze({
    sdkModelId: 124,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  /** Exact SDK label;MODEL_S8_AW. Explicit selected protocol,not shipping-firmware acceptance. */
  "S8-AW": Object.freeze({
    sdkModelId: 144,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  /** Exact SDK label;MODEL_BAND_WU. Explicit selected protocol,not shipping-firmware acceptance. */
  "Band-WU": Object.freeze({
    sdkModelId: 175,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  /** Exact SDK label;MODEL_SHQO2_PRO. Explicit selected protocol,not shipping-firmware acceptance. */
  SHQO2Pro: Object.freeze({
    sdkModelId: 180,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
  /** Exact SDK label;MODEL_O2RMED_S. Explicit selected protocol,not shipping-firmware acceptance. */
  "O2RMed S": Object.freeze({
    sdkModelId: 227,
    family: "oxy2",
    gatt: viatomGatt.oxy2,
  }),
} as const);
