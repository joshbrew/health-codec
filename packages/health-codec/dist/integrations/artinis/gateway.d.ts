import type { ArtinisConfig } from "./device.js";
import type { PinnedNirsGateway, PinnedNirsGatewayConnection, PinnedNirsGatewayOptions } from "../nirs/pinned-gateway.js";
/** Host-fixed endpoint/token/stream/worker URL;no implicit DSP or native backend. */
export type ArtinisGateway = PinnedNirsGateway;
/** Inlet methods only;actual gateway operation grants remain authoritative. */
export type ArtinisGatewayConnection = PinnedNirsGatewayConnection;
export type ArtinisGatewayOptions = PinnedNirsGatewayOptions;
/** Existing browser-worker gateway and full family publisher validation.
 * Empty start({}) cannot replace trusted connection settings. */
export declare function artinisGatewayDevice<const C extends ArtinisConfig>(config: C, input: ArtinisGatewayOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, PinnedNirsGatewayConnection, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: PinnedNirsGatewayConnection) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: PinnedNirsGatewayConnection) => import("../nirs/lsl.js").NirsReading<Readonly<import("../nirs/observed.js").ObservedNirsMappedConfig<C, {
            readonly vendor: "Artinis";
            readonly software: readonly ["OxySoft", "Brite Connect"];
        }>>>;
    };
}>;
