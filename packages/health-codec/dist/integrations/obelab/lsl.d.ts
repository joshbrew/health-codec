import type { NirsChannel, NirsConfig, NirsDeviceOptions, NirsLslConnection } from "../nirs/lsl.js";
import type { NirsitModel, NirsitLiteChannelId, NirsitLiteChannelReference } from "./topology.js";
export interface NirsitChannel extends NirsChannel {
    /** Optional explicit Lite reference-channel mapping;never inferred from key/ordinal/name. Requires a Lite model. 18/21 refuse automatic mapping. */
    readonly physicalChannel?: NirsitLiteChannelId;
}
export interface NirsitConfig extends Omit<NirsConfig, "vendor" | "channels"> {
    /** Host-declared provenance only;not a hardware/firmware handshake. */
    readonly model: NirsitModel;
    readonly channels: readonly NirsitChannel[];
}
export type NirsitMappedChannel<C extends NirsitChannel> = C & {
    /** Present only for an explicitly mapped physicalChannel. Carries original reference uncertainty/availability. */
    readonly nirsit?: NirsitLiteChannelReference;
};
export type NirsitMappedConfig<C extends NirsitConfig = NirsitConfig> = Omit<C, "channels" | "vendor"> & {
    readonly vendor: "OBELAB";
    readonly channels: readonly NirsitMappedChannel<C["channels"][number]>[];
};
/** Snapshot an exact observed UID/channel/unit declaration and optional Lite reference mapping.
 * No wavelengths,rates,physical units,channel order,probe coordinates,hemoglobin conversion or vendor controls are inferred.
 */
export declare function nirsitConfig<const C extends NirsitConfig>(input: C): Readonly<NirsitMappedConfig<C>>;
/** Observed host-published LSL/common NIRS profile. Requires explicit UID/units/quantities;does not start vendor software or decode proprietary BLE/serial.
 * getNirs/stream('nirs') preserve native precision/timestamps;raw retains all channels,XML,status and capacity/loss metadata.
 * .api.connection() retains the concrete caller-supplied connection type and its native tools.
 */
export declare function nirsitDevice<const C extends NirsitConfig, Input, Connection extends NirsLslConnection>(config: C, options: NirsDeviceOptions<Input, Connection>): import("../../api/pull.js").PullDeviceDefinition<Input, Connection, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: Connection) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: Connection) => import("../nirs/lsl.js").NirsReading<Readonly<NirsitMappedConfig<C>>>;
    };
}>;
