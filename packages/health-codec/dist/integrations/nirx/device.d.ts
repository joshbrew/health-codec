import type { ObservedNirsConfig, ObservedNirsPublisher, ObservedNirsMappedConfig } from "../nirs/observed.js";
import type { NirsDeviceOptions, NirsLslConnection } from "../nirs/lsl.js";
declare const specification: {
    readonly vendor: "NIRx";
    readonly software: readonly ["NIRStar", "Aurora"];
};
/** Acquisition software family,not firmware/model attestation or automatic stream discovery. */
export type NirxSoftware = (typeof specification.software)[number];
/** Host-declared software/version and deeply readonly observed publisher fields.
 * No native channel meanings,units,rate,calibration or geometry are inferred. */
export interface NirxPublisher extends ObservedNirsPublisher<NirxSoftware> {
}
export interface NirxConfig extends ObservedNirsConfig<NirxSoftware> {
    /** Optional exact publisher fence. Without it,explicit UID/channel/unit checks
     * remain. Re-observe/reconnect after changing acquisition mappings/processing. */
    readonly publisher?: NirxPublisher;
}
export type NirxMappedConfig<C extends NirxConfig = NirxConfig> = ObservedNirsMappedConfig<C, typeof specification>;
/** Bounded immutable semantics/publisher snapshot. Original XML is opaque;
 * zero,NaN/status and unselected raw channels are never repaired by label. */
export declare function nirxConfig<const C extends NirxConfig>(input: C): Readonly<NirxMappedConfig<C>>;
/** Canonical NIRStar/Aurora observed-LSL factory. Preserves the concrete
 * native session type on .api.connection(),raw values/clocks and all channels.
 * Optional publisher mismatch closes owned setup before waveform reads;no app,
 * SDK,direct radio,firmware handshake or inferred physical channel order. */
export declare function nirxDevice<const C extends NirxConfig, Input, Connection extends NirsLslConnection>(config: C, options: NirsDeviceOptions<Input, Connection>): import("../../api/pull.js").PullDeviceDefinition<Input, Connection, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: Connection) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: Connection) => import("../nirs/lsl.js").NirsReading<Readonly<ObservedNirsMappedConfig<C, {
            readonly vendor: "NIRx";
            readonly software: readonly ["NIRStar", "Aurora"];
        }>>>;
    };
}>;
export {};
