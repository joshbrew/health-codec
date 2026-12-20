import { viatomFfeGatt } from "../pc-oximetry/gatt.js";
import { createAd5Session } from "./session.js";
import type { ViatomAd5Options, ViatomAd5Connection } from "./types.js";
export const viatomAd5Gatt = viatomFfeGatt;
/** Frozen SDK50-only BLE binding;the shared engine never guesses a model from bytes/UUIDs. */
export const ad5SessionProfile = Object.freeze({
  profile: "vtm-ad5-sdk139",
  model: "VTM AD5",
  sdkModelId: 50,
  deviceId: "viatom:vtm-ad5",
  gatt: viatomAd5Gatt,
} as const);
export function createViatomAd5(input: ViatomAd5Options): ViatomAd5Connection {
  return createAd5Session(input, ad5SessionProfile);
}
