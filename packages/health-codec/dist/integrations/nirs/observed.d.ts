import type { NirsConfig, NirsDeviceOptions, NirsLslConnection } from "./lsl.js";
import type { LslDescriptor } from "../../bridges/types.js";
/** Internal specification is fixed by a family facade,not selected from native labels. */
export interface ObservedNirsSpec {
    readonly vendor: string;
    readonly software: readonly string[];
}
/** Host-declared software/version and exact observed source;not a firmware/model handshake. */
export interface ObservedNirsPublisher<Software extends string> {
    readonly software: Software;
    readonly version: string;
    readonly descriptor: Readonly<Omit<LslDescriptor, "channels" | "metadata">> & {
        readonly channels: readonly Readonly<LslDescriptor["channels"][number]>[];
        readonly metadata: Readonly<LslDescriptor["metadata"]>;
    };
}
export interface ObservedNirsConfig<Software extends string> extends Omit<NirsConfig, "vendor"> {
    readonly publisher?: ObservedNirsPublisher<Software>;
}
export type ObservedNirsMappedConfig<C, Spec extends ObservedNirsSpec> = Omit<C, "publisher" | "vendor"> & {
    readonly vendor: Spec["vendor"];
    readonly publisher?: ObservedNirsPublisher<Spec["software"][number]>;
};
/** Snapshot explicit semantics and optional observed publisher pins. Descriptor
 * lists/text are bounded before copying; XML stays opaque. Unknown quantities,
 * units, zeros, NaN and status are not repaired or interpreted by label. */
export declare function observedNirsConfig<const Spec extends ObservedNirsSpec, const C extends ObservedNirsConfig<Spec["software"][number]>>(input: C, spec: Spec): Readonly<ObservedNirsMappedConfig<C, Spec>>;
/** Shared observed-LSL factory used by family-owned facades. Optional publisher pins
 * check all labels/units,XML,name,rate,format and native clock during owned setup;
 * mismatch closes before waveform reads. Concrete native methods remain on
 * .api.connection();raw retains unselected channels. No vendor app,BLE decoder,
 * geometry inference or firmware attestation is supplied by this profile. */
export declare function observedNirsDevice<const Spec extends ObservedNirsSpec, const C extends ObservedNirsConfig<Spec["software"][number]>, Input, Connection extends NirsLslConnection>(config: C, options: NirsDeviceOptions<Input, Connection>, spec: Spec): import("../../api/pull.js").PullDeviceDefinition<Input, Connection, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: Connection) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: Connection) => import("./lsl.js").NirsReading<Readonly<ObservedNirsMappedConfig<C, Spec>>>;
    };
}>;
