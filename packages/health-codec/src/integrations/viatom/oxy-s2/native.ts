import { viatomGatt } from "../types.js";
import { createViatomAutomatic } from "../oxy-auto/native.js";
import type { ViatomS2Options, ViatomS2Connection } from "./types.js";
/** Independently traced doah.doae E8FB policy;classic14839/other editions are not auto-selected. */
export const viatomS2Gatt = viatomGatt.oxy2;
export const viatomS2Policy = Object.freeze({
  profile: "oxy-s2-sdk139-plaintext",
  model: "BBSM S2",
  sdkModelId: 65,
  family: "oxy-s2",
  gatt: viatomS2Gatt,
} as const);
/** Selected E1 identity,explicit four-feed mask and bounded passive data over one canonical automatic engine. */
export function createViatomS2(input: ViatomS2Options): ViatomS2Connection {
  return createViatomAutomatic(input, viatomS2Policy);
}
