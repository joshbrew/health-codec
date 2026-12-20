import { nirsGatewayDevice } from "../nirs/gateway.js";
import { nirsitConfig } from "./lsl.js";
import type { NirsitConfig } from "./lsl.js";
/** Existing browser worker/authenticated local gateway;LSL/runtime/vendor acquisition stays on the host. */
export function nirsitGatewayDevice<const C extends NirsitConfig>(
  config: C,
  options: Parameters<typeof nirsGatewayDevice>[1] = {},
) {
  return nirsGatewayDevice(nirsitConfig(config), options);
}
