import type { SourceIdentity } from "../../core/index.js";
import type { BridgeBatch, BridgeDescriptor, BridgeChannel, BridgeValues, LslDescriptor } from "../../bridges/types.js";
import type { PullConnection } from "../../api/pull.js";
export type NirsQuantity = "intensity" | "opticalDensity" | "oxyHemoglobin" | "deoxyHemoglobin" | "totalHemoglobin" | "saturation" | "auxiliary" | "unknown";
export interface NirsChannel {
    readonly key: string;
    readonly quantity: NirsQuantity;
    /** Exact native descriptor unit,including empty string when unknown. No conversion or guessed scaling. */ readonly unit: string;
    readonly sourceId?: string;
    readonly detectorId?: string;
    readonly wavelengthNm?: number;
    /** Source-specific quality/status channel keys. These are not interpreted as a universal quality threshold. */ readonly qualityKeys?: readonly string[];
}
export interface NirsOptode {
    readonly id: string;
    readonly position: readonly [number, number] | readonly [number, number, number];
    readonly label?: string;
}
export interface NirsProbe {
    readonly lengthUnit: string;
    readonly coordinateSystem?: string;
    readonly sources: readonly NirsOptode[];
    readonly detectors: readonly NirsOptode[];
    readonly landmarks?: readonly NirsOptode[];
}
export interface NirsConfig {
    /** Select an observed native UID. No fallback by a guessed manufacturer/stream name. */ readonly uid: string;
    /** Host-declared provenance,not firmware/model attestation. */ readonly vendor?: string;
    readonly channels: readonly NirsChannel[];
    readonly probe?: NirsProbe;
}
type NumericValues = Exclude<BridgeValues, readonly string[]>;
type NirsValues<Spec extends NirsChannel> = Spec extends NirsChannel ? "auxiliary" extends Spec["quantity"] ? BridgeValues : "unknown" extends Spec["quantity"] ? BridgeValues : NumericValues : never;
export type NirsChannelData<Spec extends NirsChannel = NirsChannel> = Omit<BridgeChannel, "values"> & {
    readonly nirs: Readonly<Spec>;
    readonly values: NirsValues<Spec>;
};
export type NirsReading<Config extends NirsConfig = NirsConfig> = Omit<BridgeBatch, "channels"> & {
    readonly channels: readonly NirsChannelData<Config["channels"][number]>[];
    readonly nirs: {
        readonly config: Readonly<Config>;
        readonly descriptor: Readonly<LslDescriptor>;
    };
};
export interface NirsLslConnection extends PullConnection {
    readonly ready: Promise<{
        readonly descriptors: readonly BridgeDescriptor[];
        readonly source?: SourceIdentity;
    }>;
    readonly source?: SourceIdentity;
    read(): Promise<BridgeBatch | null>;
}
export interface NirsDeviceOptions<Input, Connection extends NirsLslConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => Connection | Promise<Connection>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    readonly maxSamples?: number;
    readonly maxPoints?: number;
    readonly maxRetainedBytes?: number;
    /** Optional source-specific check of the immutable, bounded native descriptor.
     * Runs inside owned setup, before readiness; a rejection closes the session.
     * No waveform read/prefetch is required to validate publisher metadata. */
    readonly validateDescriptor?: (descriptor: Readonly<LslDescriptor>) => void | Promise<void>;
}
/** Snapshot explicit optode/channel declarations; metadata never authorizes a participant or turns intensity into hemoglobin. */
export declare function validateNirsConfig<const Config extends NirsConfig>(input: Config): Readonly<Config>;
/** One explicit LSL inlet,zero waveform copies,no prefetch or implicit clock/physiological conversion. Node/browser worker sessions can supply the same structural boundary. */
export declare function nirsDevice<const Config extends NirsConfig, Input, Connection extends NirsLslConnection>(input: Config, options: NirsDeviceOptions<Input, Connection>): import("../../api/pull.js").PullDeviceDefinition<Input, Connection, BridgeBatch, {
    nirs: {
        read: (connection: Connection) => Promise<BridgeBatch | null>;
        select: (batch: BridgeBatch, connection: Connection) => NirsReading<Config>;
    };
}>;
export {};
