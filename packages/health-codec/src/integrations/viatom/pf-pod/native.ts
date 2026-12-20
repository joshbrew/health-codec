import { createPcOximetry, snapshotPcOximetry } from "../pc-oximetry/native.js";
import { pcOximetryNusGatt as nus } from "../pc-oximetry/gatt.js";
import type { ViatomPfPodOptions, ViatomPfPodConnection } from "./types.js";
/** Explicit SDK1.3.9 classic AA55 model policies. PF-10AW-1/PF-10BWS/PF10BW-VE use a different protocol and are excluded.
 * SDK model IDs document the selected registry branch;they are not device-reported identity or discovery aliases.
 */
export const viatomPfPodProfiles = Object.freeze({
  "POD-2B": Object.freeze({
    sdkModelId: 35,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "POD-1": Object.freeze({
    sdkModelId: 37,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-10": Object.freeze({
    sdkModelId: 57,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-20": Object.freeze({
    sdkModelId: 58,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  S5W: Object.freeze({ sdkModelId: 70, gatt: nus, info: "f0", serial: true }),
  S6W: Object.freeze({ sdkModelId: 80, gatt: nus, info: "f0", serial: true }),
  S7W: Object.freeze({ sdkModelId: 81, gatt: nus, info: "f0", serial: true }),
  S7BW: Object.freeze({ sdkModelId: 83, gatt: nus, info: "f0", serial: true }),
  S6W1: Object.freeze({ sdkModelId: 84, gatt: nus, info: "f0", serial: true }),
  "PF-10AW": Object.freeze({
    sdkModelId: 85,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-10AW1": Object.freeze({
    sdkModelId: 86,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-10BW": Object.freeze({
    sdkModelId: 87,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-10BW1": Object.freeze({
    sdkModelId: 88,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-20AW": Object.freeze({
    sdkModelId: 89,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "PF-20B": Object.freeze({
    sdkModelId: 90,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "POD-1W-WU": Object.freeze({
    sdkModelId: 140,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
  "S5W-VU": Object.freeze({
    sdkModelId: 141,
    gatt: nus,
    info: "f0",
    serial: true,
  }),
} as const);
export const pfPodConfiguration = Object.freeze({
  profile: "pf-pod-sdk139",
  family: "pf-pod",
  profiles: viatomPfPodProfiles,
} as const);
export function snapshotPfPod(input: ViatomPfPodOptions): ViatomPfPodOptions {
  return snapshotPcOximetry(input, pfPodConfiguration) as ViatomPfPodOptions;
}
/** Subscribe and pin native serial plus full F0 INFO before explicitly requested streams.
 * Accepts one granted browser/Capacitor-compatible device or injected host link;never scans or installs a backend.
 * Returns one bounded pull queue with full raw frames,typed queries,optional owned heartbeat and bounded close.
 */
export function createViatomPfPod(
  input: ViatomPfPodOptions,
): ViatomPfPodConnection {
  return createPcOximetry(input, pfPodConfiguration);
}
