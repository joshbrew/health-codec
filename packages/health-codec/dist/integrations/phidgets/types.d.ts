import type { SourceIdentity } from "../../core/index.js";
export declare class PhidgetError extends Error {
    readonly code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "ownership" | "backend" | "device";
    readonly sdkCode?: number | undefined;
    constructor(code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "ownership" | "backend" | "device", sdkCode?: number | undefined);
}
export type PhidgetKind = "VoltageRatioInput" | "VoltageInput" | "CurrentInput" | "TemperatureSensor" | "PressureSensor" | "Accelerometer" | "Gyroscope" | "Magnetometer" | "Spatial";
export interface PhidgetAddress {
    readonly deviceSerialNumber: number;
    readonly hubPort: number;
    readonly channel: number;
    readonly isHubPortDevice: boolean;
}
/** Structural SDK boundary. The actual inferred SDK channel type is retained on nativeChannel();all vendor methods/JSDoc remain available. */
export interface PhidgetChannel {
    readonly attached: boolean;
    readonly isOpen: boolean;
    readonly connection: object | null;
    readonly channelClassName: string;
    readonly deviceID: number;
    readonly deviceVersion: number;
    readonly deviceName: string;
    readonly channelName: string;
    readonly deviceSerialNumber: number;
    readonly hubPort: number;
    readonly channel: number;
    readonly isHubPortDevice: boolean;
    setDeviceSerialNumber(value: number): void;
    setHubPort(value: number): void;
    setChannel(value: number): void;
    setIsHubPortDevice(value: boolean): void;
    open(timeout: number): Promise<void>;
    close(): Promise<void>;
}
export interface PhidgetTransport {
    readonly connected: boolean;
    readonly name: string;
    close(): void | Promise<void>;
    delete(): void;
    connect?(retryOnFail?: boolean): Promise<void>;
}
export type PhidgetSdk<K extends PhidgetKind> = {
    readonly [P in K]: new () => PhidgetChannel;
} & {
    readonly NetworkConnection?: new (uri: string, options?: {
        name?: string;
        passwd?: string;
    }) => PhidgetTransport;
};
export type PhidgetNativeChannel<K extends PhidgetKind, S extends PhidgetSdk<K>> = InstanceType<S[K]>;
export interface PhidgetUnit {
    readonly unit: number;
    readonly name: string;
    readonly symbol: string;
}
export type PhidgetVector3 = readonly [number, number, number];
export interface PhidgetEventArgs {
    voltageRatio: readonly [number];
    voltage: readonly [number];
    current: readonly [number];
    temperature: readonly [number];
    pressure: readonly [number];
    sensorValue: readonly [number, PhidgetUnit];
    accelerometer: readonly [PhidgetVector3, number];
    gyroscope: readonly [PhidgetVector3, number];
    magnetometer: readonly [PhidgetVector3, number];
    spatial: readonly [PhidgetVector3, PhidgetVector3, PhidgetVector3, number];
    /** Native Phidget quaternion order is XYZW. No normalization or Euler conversion. */
    quaternion: readonly [readonly [number, number, number, number], number];
}
export type PhidgetEvent = {
    readonly [E in keyof PhidgetEventArgs]: {
        readonly event: E;
        readonly args: PhidgetEventArgs[E];
        readonly sequence: number;
        readonly receivedTimeMs: number;
    };
}[keyof PhidgetEventArgs];
export interface PhidgetBatch {
    readonly source: Readonly<SourceIdentity>;
    readonly events: readonly PhidgetEvent[];
}
export interface PhidgetConfiguration {
    /** Required explicit interval;readback must match exactly. SDK may otherwise round unsupported intervals. */
    readonly dataIntervalMs: number;
    /** Only VoltageRatioInput bridge subclass. Physical gain1/2/4/8/16/32/64/128 is translated to SDK enum1..8. */
    readonly bridge?: {
        readonly enabled: boolean;
        readonly gain: 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128;
    };
    /** Voltage/ratio SDK sensor converter enum;0 selects native voltage/ratio events. */
    readonly sensorType?: number;
    /** Native change-trigger units;unsupported families reject. Omit to preserve SDK defaults. */
    readonly changeTrigger?: number;
}
export interface PhidgetMetadata {
    readonly profile: "phidget22-js-3.26.1";
    readonly kind: PhidgetKind;
    readonly address: PhidgetAddress;
    readonly deviceID: number;
    readonly deviceVersion: number;
    readonly deviceName: string;
    readonly channelName: string;
    readonly connectionName: string;
    readonly configuration: PhidgetConfiguration;
    readonly readback: {
        readonly dataIntervalMs: number;
        readonly minDataIntervalMs: number;
        readonly maxDataIntervalMs: number;
        readonly bridgeEnabled?: boolean;
        readonly bridgeGainEnum?: number;
        readonly sensorType?: number;
        readonly changeTrigger?: number;
    };
}
export interface PhidgetCloseReport {
    readonly forced: boolean;
    readonly channelClosed: boolean;
    readonly transportClosed: boolean;
    readonly pendingOperations: number;
}
export interface PhidgetOptions<K extends PhidgetKind, S extends PhidgetSdk<K>> {
    readonly profile: "phidget22-js-3.26.1";
    readonly source: SourceIdentity;
    readonly address: PhidgetAddress;
    /** Lazy host-owned SDK loader. No module import/download occurs during registration. phidget22-net is sufficient for network-only applications. */
    readonly sdk: () => S | Promise<S>;
    readonly connection: {
        readonly kind: "network";
        readonly uri: string;
        readonly passwd?: string;
    } | {
        readonly kind: "usb";
        /** Must return a fresh,exclusively owned connection after any user-gesture WebUSB permission step. No chooser is opened by setup. */
        readonly create: () => PhidgetTransport | Promise<PhidgetTransport>;
    };
    readonly configuration: PhidgetConfiguration;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxQueuedEvents?: number;
    readonly batchEvents?: number;
}
export interface PhidgetSession<K extends PhidgetKind, S extends PhidgetSdk<K>> {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<PhidgetBatch>;
    metadata(): PhidgetMetadata;
    /** Original concrete SDK channel,including every vendor method/type hint. Do not replace callbacks or change selection during managed acquisition. */
    nativeChannel(): PhidgetNativeChannel<K, S>;
    /** Original loaded SDK module;native logging/discovery/static tools stay explicitly SDK-owned. */
    nativeSdk(): S;
    nativeTransport(): PhidgetTransport;
    stats(): Readonly<{
        received: number;
        queued: number;
        delivered: number;
    }>;
    /** Bounded explicit diagnostics;never printed or forwarded as a common source error. May contain native device/server text. */
    lastNativeError(): Readonly<{
        code: number;
        description: string;
    }> | undefined;
    close(): Promise<PhidgetCloseReport>;
}
export type PhidgetScalarEvent = "voltageRatio" | "voltage" | "current" | "temperature" | "pressure" | "sensorValue";
export interface PhidgetScalarBinding {
    readonly from: PhidgetScalarEvent;
    /** Explicit application output unit;does not change native unit metadata. */
    readonly unit: string;
    /** (nativeValue-zero)*scale. Required when electrical values are assigned to a physical/physiological metric. No automatic tare,gravity factor or body-mass conversion. */
    readonly calibration?: {
        readonly zero: number;
        readonly scale: number;
    };
}
export type PhidgetScalarMetric = "force" | "torque" | "weight" | "temperature" | "pressure" | "ecg" | "emg" | "eeg" | "ppg" | "eda" | "respiration" | "power" | "speed";
export type PhidgetMapping = {
    readonly [P in PhidgetScalarMetric]?: PhidgetScalarBinding;
} & {
    readonly accelerometer?: true;
    readonly gyroscope?: true;
    readonly magnetometer?: true;
    readonly activity?: true;
    readonly profile?: true;
    readonly events?: true;
};
export interface PhidgetScalarSignal {
    readonly values: Float64Array;
    readonly nativeValues: Float64Array;
    readonly finite: Uint8Array;
    readonly sourceIndexes: Uint32Array;
    readonly receivedTimeMs: Float64Array;
    readonly unit: string;
    readonly from: PhidgetScalarEvent;
    readonly calibration?: {
        readonly zero: number;
        readonly scale: number;
    };
    readonly nativeSensorUnits: readonly (PhidgetUnit | undefined)[];
    readonly clock: {
        readonly kind: "unspecified";
    };
}
export interface PhidgetMotionSignal {
    /** Row-major XYZ,one row per matching SDK event. */
    readonly values: Float64Array;
    readonly finite: Uint8Array;
    readonly sourceIndexes: Uint32Array;
    readonly nativeTimestamps: Float64Array;
    readonly axes: readonly ["x", "y", "z"];
    readonly unit: "source-native";
    readonly clock: {
        readonly kind: "device";
        readonly unit: "source-native";
        readonly clockId: string;
    };
}
