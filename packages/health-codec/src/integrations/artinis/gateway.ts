import { artinisDevice } from "./device.js";
import type { ArtinisConfig } from "./device.js";
import { pinnedNirsGatewayOptions } from "../nirs/pinned-gateway.js";
import type {
  PinnedNirsGateway,
  PinnedNirsGatewayConnection,
  PinnedNirsGatewayOptions,
} from "../nirs/pinned-gateway.js";
/** Host-fixed endpoint/token/stream/worker URL;no implicit DSP or native backend. */
export type ArtinisGateway = PinnedNirsGateway;
/** Inlet methods only;actual gateway operation grants remain authoritative. */
export type ArtinisGatewayConnection = PinnedNirsGatewayConnection;
export type ArtinisGatewayOptions = PinnedNirsGatewayOptions;
/** Existing browser-worker gateway and full family publisher validation.
 * Empty start({}) cannot replace trusted connection settings. */
export function artinisGatewayDevice<const C extends ArtinisConfig>(
  config: C,
  input: ArtinisGatewayOptions,
) {
  return artinisDevice(config, pinnedNirsGatewayOptions(input));
}
