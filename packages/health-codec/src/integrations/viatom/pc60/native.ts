import { createPcOximetry, snapshotPcOximetry } from "../pc-oximetry/native.js";
import {
  pcOximetryNusGatt as nus,
  pcOximetryFffGatt as fff,
} from "../pc-oximetry/gatt.js";
import type { ViatomPc60Options, ViatomPc60Connection } from "./types.js";
/** Exact SDK model/GATT/INFO policies;not discovery aliases. */
export const viatomPc60Profiles = Object.freeze({
  "PC-60FW": Object.freeze({ gatt: nus, info: "f0", serial: true }),
  "PC-60NW-1": Object.freeze({ gatt: nus, info: "f0", serial: true }),
  "PC-60NW_SN": Object.freeze({ gatt: fff, info: "0f", serial: false }),
  "PC-60NW": Object.freeze({ gatt: fff, info: "0f", serial: false }),
  "PC-60NW_BLE": Object.freeze({ gatt: fff, info: "0f", serial: false }),
  "PC-60NW-WPS": Object.freeze({ gatt: fff, info: "0f", serial: false }),
} as const);
export const pc60Configuration = Object.freeze({
  profile: "pc60-sdk139",
  family: "pc60",
  profiles: viatomPc60Profiles,
} as const);
export function snapshotPc60(input: ViatomPc60Options): ViatomPc60Options {
  return snapshotPcOximetry(input, pc60Configuration) as ViatomPc60Options;
}
/** Selected native setup and bounded live/command ownership. Optional streams/heartbeat are explicit. */
export function createViatomPc60(
  input: ViatomPc60Options,
): ViatomPc60Connection {
  return createPcOximetry(input, pc60Configuration);
}
