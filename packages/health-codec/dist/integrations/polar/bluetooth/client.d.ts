import { type SourceIdentity } from "../../../core/index.js";
import type { SignalBlock } from "../../../processing/processor.js";
import { type PolarFeatures, type PolarMeasurement, type PolarStreamSettings, type PolarPpiPacket, type PolarPpgMetadataPacket } from "./protocol.js";
/** Structural GATT boundary, also implementable by an explicit native/Node transport. */
export interface PolarCharacteristic extends EventTarget {
    readonly value?: DataView;
    readValue(): Promise<DataView>;
    writeValueWithResponse(value: Uint8Array): Promise<void>;
    startNotifications(): Promise<unknown>;
}
export interface PolarGatt {
    readonly connected: boolean;
    connect(): Promise<PolarGatt>;
    disconnect(): void;
    getPrimaryService(uuid: string): Promise<{
        getCharacteristic(uuid: string): Promise<PolarCharacteristic>;
    }>;
}
export interface PolarDevice extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly gatt?: PolarGatt;
}
export interface PolarBluetooth {
    requestDevice(options: {
        filters: {
            namePrefix: string;
        }[];
        optionalServices: string[];
    }): Promise<PolarDevice>;
}
export interface PolarSignalBlock extends SignalBlock {
    polar: {
        measurement: PolarMeasurement;
        frameType: number;
        compressed: boolean;
        deviceTimeNs: bigint;
        clockOriginNs: bigint;
        receivedTimeMs: number;
        timing: "nominal-rate-ending-at-device-timestamp";
    };
}
export interface PolarPpiBlock extends PolarPpiPacket {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: "polar:ppi";
    readonly sequence: number;
    readonly receivedTimeMs: number;
    readonly clockId: string;
    readonly timing: "native-intervals-ending-at-device-timestamp-or-unavailable";
}
export interface PolarPpgMetadataBlock extends PolarPpgMetadataPacket {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
}
export interface PolarConnectionOptions {
    targetUserId: string;
    connectionId: string;
    onBlock(block: PolarSignalBlock): void | Promise<void>;
    /** Required before startPpi. Irregular intervals have no invented sample rate or receipt-time sample clock. */
    onPpi?(block: PolarPpiBlock): void | Promise<void>;
    /** Optional complete PPG metadata observer. Without it, only the latest frame per metadata type is retained on the connection. */
    onPpgMetadata?(block: PolarPpgMetadataBlock): void | Promise<void>;
    onError?(error: unknown): void;
    onDisconnect?(reason: "requested" | "aborted" | "device" | "error"): void;
    device?: PolarDevice;
    bluetooth?: PolarBluetooth;
    signal?: AbortSignal;
    clock?: () => number;
    /** Applies to GATT setup and each complete control response, default 10 seconds. */
    operationTimeoutMs?: number;
    /** Shared queue for slow consumers and start responses not yet acknowledged, default 4. Overflow closes the link. */
    maxPendingBlocks?: number;
    maxSamplesPerPacket?: number;
    /** Source transport label for an injected implementation; default web-bluetooth. */
    transport?: string;
}
export declare class PolarBusyError extends Error {
    constructor();
}
/** No stream starts on connection. Chooser must be invoked directly from a user gesture. */
export declare function connectPolar(options: PolarConnectionOptions): Promise<Readonly<{
    source: Readonly<SourceIdentity>;
    features: PolarFeatures;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly Readonly<PolarStreamSettings>[];
    readonly ppiActive: boolean;
    readonly sdkModeState: "disabled" | "enabled" | "unknown";
    /** Explicit global mode change. Stop all streams first; never turns SDK mode on implicitly. */
    setSdkMode: (enabled: boolean) => Promise<void>;
    readonly latestPpgMetadata: readonly PolarPpgMetadataBlock[];
    readonly pendingBlocks: number;
    settings: (measurement: PolarMeasurement) => Promise<Readonly<Partial<Record<import("./protocol.js").PolarSetting, readonly number[]>>>>;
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
}>>;
export type PolarConnection = Awaited<ReturnType<typeof connectPolar>>;
