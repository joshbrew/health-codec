import type { SignalChannel } from "../../../processing/processor.js";
export declare const polarUuids: Readonly<{
    service: "fb005c80-02e7-f387-1cad-8acd2d8df0c8";
    control: "fb005c81-02e7-f387-1cad-8acd2d8df0c8";
    data: "fb005c82-02e7-f387-1cad-8acd2d8df0c8";
}>;
export declare const polarMeasurements: Readonly<{
    readonly ecg: 0;
    readonly ppg: 1;
    readonly accelerometer: 2;
    readonly gyroscope: 5;
    readonly magnetometer: 6;
    readonly skinTemperature: 7;
    readonly pressure: 11;
    readonly temperature: 12;
}>;
export type PolarMeasurement = keyof typeof polarMeasurements;
export type PolarSetting = "sampleRateHz" | "resolutionBits" | "range" | "rangeMilliunit" | "channels" | "factor";
export type PolarSettings = Readonly<Partial<Record<PolarSetting, readonly number[]>>>;
export interface PolarStreamSettings {
    measurement: PolarMeasurement;
    sampleRateHz: number;
    resolutionBits?: number;
    range?: number;
    rangeMilliunit?: number;
    channels?: number;
}
export interface PolarFeatures {
    readonly measurements: readonly PolarMeasurement[];
    readonly ppiSupported: boolean;
    readonly sdkModeSupported: boolean;
    readonly unhandledTypes: readonly number[];
}
export interface PolarPacket {
    measurement: PolarMeasurement;
    deviceTimeNs: bigint;
    frameType: number;
    compressed: boolean;
    channels: SignalChannel[];
    sampleCount: number;
}
export declare function measurementId(measurement: PolarMeasurement): number;
export declare function decodePolarFeatures(view: DataView): PolarFeatures;
/** Response-only FACTOR is float32; settings are TLVs, not a fixed packet layout. */
export declare function decodePolarSettings(view: DataView): PolarSettings;
/** Only selected advertised settings are sent; no maximum-rate or range guess is made. */
export declare function encodePolarStart(input: PolarStreamSettings, advertised: PolarSettings): Uint8Array;
export declare class PolarCommandError extends Error {
    readonly opcode: number;
    readonly measurementType: number;
    readonly status: number;
    constructor(opcode: number, measurementType: number, status: number);
}
export declare function decodePolarResponse(view: DataView): {
    opcode: number;
    measurementType: number;
    more: boolean;
    payload: Uint8Array<ArrayBufferLike>;
};
/** One notification, with owned channel arrays. Unknown formats fail rather than resembling valid data. */
export declare function decodePolarPacket(view: DataView, options?: {
    factor?: number;
    maxSamples?: number;
}): PolarPacket;
/** Irregular pulse intervals. A zero native timestamp means unavailable; flags/blocked samples are preserved, never silently filtered. */
export interface PolarPpiPacket {
    readonly measurement: "ppi";
    readonly deviceTimeNs: bigint;
    readonly frameType: 0;
    readonly compressed: false;
    readonly sampleCount: number;
    readonly heartRateBpm: Uint8Array;
    readonly intervalMs: Uint16Array;
    readonly errorEstimateMs: Uint16Array;
    readonly flags: Uint8Array;
    readonly blocker: Uint8Array;
    readonly skinContactStatus: Uint8Array;
    readonly skinContactSupported: Uint8Array;
    readonly sampleTimesNs: readonly (bigint | null)[];
}
export declare function decodePolarPpiPacket(view: DataView, options?: {
    maxSamples?: number;
}): PolarPpiPacket;
export type PolarPpgMetadataSample = {
    readonly kind: "gains";
    readonly numIntTs: readonly number[];
    readonly channel1GainTs: readonly number[];
    readonly channel2GainTs: readonly number[];
} | {
    readonly kind: "operation-mode";
    readonly operationMode: number;
} | {
    readonly kind: "sport-id";
    readonly sportId: bigint;
};
export interface PolarPpgMetadataPacket {
    readonly measurement: "ppg";
    readonly deviceTimeNs: bigint;
    readonly frameType: 4 | 5 | 6 | 9 | 14;
    readonly samples: readonly PolarPpgMetadataSample[];
    readonly raw: Uint8Array;
}
/** Native PPG gain/mode/sport metadata has its own event shape; it is not a uniformly sampled optical channel. */
export declare function decodePolarPpgMetadata(view: DataView, options?: {
    maxSamples?: number;
}): PolarPpgMetadataPacket;
