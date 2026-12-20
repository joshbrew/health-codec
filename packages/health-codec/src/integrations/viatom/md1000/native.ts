import { createAd5Session } from "../ad5/session.js";
import type { ViatomMd1000Options, ViatomMd1000Connection } from "./types.js";
/** SDK12 doab.doem manager:5501 is one duplex write/notify characteristic. No fallback to the separate SDK50 GATT route. */
export const viatomMd1000Gatt = Object.freeze({
  service: "00005500-d102-11e1-9b23-00025b00a5a5",
  command: "00005501-d102-11e1-9b23-00025b00a5a5",
  response: "00005501-d102-11e1-9b23-00025b00a5a5",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
});
export const md1000SessionProfile = Object.freeze({
  profile: "md1000af4-sdk139",
  model: "MD1000AF4",
  sdkModelId: 12,
  deviceId: "viatom:md1000af4",
  gatt: viatomMd1000Gatt,
} as const);
/** Passive by default;startup:'realtime' deliberately sends the source enable after SDK delay. One shared bounded engine for SDK12 and50;device policy remains separate. */
export function createViatomMd1000(
  input: ViatomMd1000Options,
): ViatomMd1000Connection {
  return createAd5Session(input, md1000SessionProfile);
}
