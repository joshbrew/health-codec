import type { NirxConfig } from "./device.js";
import type { PinnedNirsGateway, PinnedNirsGatewayConnection, PinnedNirsGatewayOptions } from "../nirs/pinned-gateway.js";
/** Host-fixed endpoint/token/stream/worker URL;no implicit DSP or native backend. */
export type NirxGateway = PinnedNirsGateway;
/** Inlet methods only;actual gateway operation grants remain authoritative. */
export type NirxGatewayConnection = PinnedNirsGatewayConnection;
export type NirxGatewayOptions = PinnedNirsGatewayOptions;
/** Existing browser-worker gateway and full family publisher validation.
 * Empty start({}) cannot replace trusted connection settings. */
export declare function nirxGatewayDevice<const C extends NirxConfig>(config: C, input: NirxGatewayOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, PinnedNirsGatewayConnection, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: PinnedNirsGatewayConnection) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: PinnedNirsGatewayConnection) => import("../nirs/lsl.js").NirsReading<Readonly<import("../nirs/observed.js").ObservedNirsMappedConfig<C, {
            readonly vendor: "NIRx";
            readonly software: readonly ["NIRStar", "Aurora"];
        }>>>;
    };
}>;
