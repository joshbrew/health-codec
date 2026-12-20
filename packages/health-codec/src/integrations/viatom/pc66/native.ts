import { createPcOximetry, snapshotPcOximetry } from "../pc-oximetry/native.js";
import { pcOximetryFffGatt as fff } from "../pc-oximetry/gatt.js";
import type { ViatomPc66Options, ViatomPc66Connection } from "./types.js";
/** Exact SDK model/GATT/INFO policies;not discovery aliases. */
export const viatomPc66Profiles = Object.freeze({
  "PC-66B": Object.freeze({ gatt: fff, info: "f0", serial: true }),
  "PC66B-VE": Object.freeze({ gatt: fff, info: "f0", serial: true }),
} as const);
export const pc66Configuration = Object.freeze({
  profile: "pc66-sdk139",
  family: "pc66",
  profiles: viatomPc66Profiles,
} as const);
export function snapshotPc66(input: ViatomPc66Options): ViatomPc66Options {
  return snapshotPcOximetry(input, pc66Configuration) as ViatomPc66Options;
}
/** Selected native setup and bounded live/command ownership. Optional streams/heartbeat are explicit. */
export function createViatomPc66(
  input: ViatomPc66Options,
): ViatomPc66Connection {
  return createPcOximetry(input, pc66Configuration);
}
