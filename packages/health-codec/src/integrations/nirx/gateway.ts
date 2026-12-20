import { nirxDevice } from "./device.js";
import type { NirxConfig } from "./device.js";
import { pinnedNirsGatewayOptions } from "../nirs/pinned-gateway.js";
import type {
  PinnedNirsGateway,
  PinnedNirsGatewayConnection,
  PinnedNirsGatewayOptions,
} from "../nirs/pinned-gateway.js";
/** Host-fixed endpoint/token/stream/worker URL;no implicit DSP or native backend. */
export type NirxGateway = PinnedNirsGateway;
/** Inlet methods only;actual gateway operation grants remain authoritative. */
export type NirxGatewayConnection = PinnedNirsGatewayConnection;
export type NirxGatewayOptions = PinnedNirsGatewayOptions;
/** Existing browser-worker gateway and full family publisher validation.
 * Empty start({}) cannot replace trusted connection settings. */
export function nirxGatewayDevice<const C extends NirxConfig>(
  config: C,
  input: NirxGatewayOptions,
) {
  return nirxDevice(config, pinnedNirsGatewayOptions(input));
}
