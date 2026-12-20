import type { LocalRoute } from "../../api/callback.js";
import type { LocalBufferOptions } from "../../api/local.js";
import type { PolarConnectionOptions, PolarConnection, PolarSignalBlock, PolarStreamSettings, PolarMeasurement, PolarPpiBlock } from "./bluetooth/index.js";
import { WithoutCallbacks } from "../../api/local-utils.js";
export type PolarSetup = WithoutCallbacks<PolarConnectionOptions>;
/** PMD settings are explicit per metric; native advertised settings validate them at stream start. Each read/stream starts/stops one selected measurement.
 * ECG,PPG,motion/scalar clocks/settings and native sample arrays are preserved. Skin temperature uses the common temperature route with explicit native selection.
 */
export type PolarCommonMetric = Exclude<PolarMeasurement, "skinTemperature">;
export type PolarCommonConfig = Partial<{
    [K in PolarCommonMetric]: Omit<PolarStreamSettings, "measurement"> & {
        measurement: K extends "temperature" ? "temperature" | "skinTemperature" : K;
    };
}>;
export declare function polarDevice<const Config extends PolarCommonConfig>(config: Config, bounds?: LocalBufferOptions): import("../../api/callback.js").CallbackDeviceDefinition<PolarSetup, Readonly<{
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    features: import("./bluetooth/protocol.js").PolarFeatures;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly Readonly<PolarStreamSettings>[];
    readonly ppiActive: boolean;
    readonly sdkModeState: "disabled" | "enabled" | "unknown";
    setSdkMode: (enabled: boolean) => Promise<void>;
    readonly latestPpgMetadata: readonly import("./bluetooth/client.js").PolarPpgMetadataBlock[];
    readonly pendingBlocks: number;
    settings: (measurement: PolarMeasurement) => Promise<Readonly<Partial<Record<import("./bluetooth/protocol.js").PolarSetting, readonly number[]>>>>;
    start(input: PolarStreamSettings): Promise<Readonly<{
        measurement: PolarMeasurement;
        sampleRateHz: number;
        resolutionBits?: number;
        range?: number;
        rangeMilliunit?: number;
        channels?: number;
    }>>;
    stop: (measurement: PolarMeasurement) => Promise<void>;
    startPpi: () => Promise<void>;
    stopPpi: () => Promise<void>;
    close(): Promise<void>;
}>, PolarSignalBlock, { [K in keyof Config]: LocalRoute<Readonly<{
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    features: import("./bluetooth/protocol.js").PolarFeatures;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly Readonly<PolarStreamSettings>[];
    readonly ppiActive: boolean;
    readonly sdkModeState: "disabled" | "enabled" | "unknown";
    setSdkMode: (enabled: boolean) => Promise<void>;
    readonly latestPpgMetadata: readonly import("./bluetooth/client.js").PolarPpgMetadataBlock[];
    readonly pendingBlocks: number;
    settings: (measurement: PolarMeasurement) => Promise<Readonly<Partial<Record<import("./bluetooth/protocol.js").PolarSetting, readonly number[]>>>>;
    start(input: PolarStreamSettings): Promise<Readonly<{
        measurement: PolarMeasurement;
        sampleRateHz: number;
        resolutionBits?: number;
        range?: number;
        rangeMilliunit?: number;
        channels?: number;
    }>>;
    stop: (measurement: PolarMeasurement) => Promise<void>;
    startPpi: () => Promise<void>;
    stopPpi: () => Promise<void>;
    close(): Promise<void>;
}>, PolarSignalBlock> & {
    select: (block: PolarSignalBlock) => PolarSignalBlock | undefined;
}; }>;
/** Native PPI HR + pulse intervals via the common heartRate getter/stream. No RR equivalence, uniform sample rate or derived HRV is claimed. Quality flags and unavailable device times remain explicit. */
export declare function polarPpiDevice(bounds?: LocalBufferOptions): import("../../api/callback.js").CallbackDeviceDefinition<Omit<PolarSetup, "onPpi">, Readonly<{
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    features: import("./bluetooth/protocol.js").PolarFeatures;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly Readonly<PolarStreamSettings>[];
    readonly ppiActive: boolean;
    readonly sdkModeState: "disabled" | "enabled" | "unknown";
    setSdkMode: (enabled: boolean) => Promise<void>;
    readonly latestPpgMetadata: readonly import("./bluetooth/client.js").PolarPpgMetadataBlock[];
    readonly pendingBlocks: number;
    settings: (measurement: PolarMeasurement) => Promise<Readonly<Partial<Record<import("./bluetooth/protocol.js").PolarSetting, readonly number[]>>>>;
    start(input: PolarStreamSettings): Promise<Readonly<{
        measurement: PolarMeasurement;
        sampleRateHz: number;
        resolutionBits?: number;
        range?: number;
        rangeMilliunit?: number;
        channels?: number;
    }>>;
    stop: (measurement: PolarMeasurement) => Promise<void>;
    startPpi: () => Promise<void>;
    stopPpi: () => Promise<void>;
    close(): Promise<void>;
}>, PolarPpiBlock, {
    heartRate: {
        select: (block: PolarPpiBlock) => PolarPpiBlock;
        start: (c: PolarConnection) => Promise<void>;
        stop: (c: PolarConnection) => Promise<void>;
    };
}>;
