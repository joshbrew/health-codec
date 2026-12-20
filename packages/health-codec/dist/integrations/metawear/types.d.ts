import type { SourceIdentity } from "../../core/index.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
export declare class MetaWearError extends Error {
    readonly code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "capacity" | "ownership" | "device";
    constructor(code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "capacity" | "ownership" | "device");
}
export interface MetaWearModule {
    readonly kind: "module";
    readonly module: number;
    readonly register: 128;
    readonly present: boolean;
    readonly implementation?: number;
    readonly revision?: number;
    readonly extra: Uint8Array;
    readonly raw: Uint8Array;
}
/** Explicit decoding provenance. Missing/unsupported hardware or range yields an opaque register,never guessed physical units. */
export interface MetaWearContext {
    readonly accelerometer?: {
        readonly implementation: 1 | 4;
        readonly rangeG: 2 | 4 | 8 | 16;
    };
    readonly gyroscope?: {
        readonly implementation: 0 | 1;
        readonly rangeDps: 125 | 250 | 500 | 1000 | 2000;
    };
    readonly magnetometer?: {
        readonly implementation: 0;
        readonly revision: number;
    };
    readonly temperatureDrivers?: readonly number[];
}
export interface MetaWearVector {
    readonly kind: "vector";
    readonly sensor: "accelerometer" | "gyroscope" | "magnetometer";
    readonly module: number;
    readonly register: number;
    readonly axes: readonly ["x", "y", "z"];
    readonly rows: 1 | 3;
    /** Row-major XYZ native signed counts and scaled values in identical order. */
    readonly counts: Int16Array;
    readonly values: Float64Array;
    readonly unit: "g" | "deg/s" | "uT";
    readonly countsPerUnit: number;
    readonly raw: Uint8Array;
}
export type MetaWearFusionOutput = "correctedAccelerometer" | "correctedGyroscope" | "correctedMagnetometer" | "quaternion" | "euler" | "gravity" | "linearAcceleration";
export interface MetaWearFusion {
    readonly kind: "fusion";
    readonly module: 25;
    readonly register: number;
    readonly output: MetaWearFusionOutput;
    /** Native WXYZ,heading/pitch/roll/yaw,or XYZ. No coordinate transform,normalization or resampling. */
    readonly fields: readonly string[];
    readonly values: Float32Array;
    readonly finite: Uint8Array;
    readonly unit: "mg" | "deg/s" | "uT" | "unitless" | "deg" | "m/s2";
    readonly accuracy?: number;
    readonly raw: Uint8Array;
}
export interface MetaWearScalar {
    readonly kind: "scalar";
    readonly module: number;
    readonly register: number;
    readonly sensor: "temperature" | "pressure" | "altitude" | "illuminance";
    readonly value: number;
    readonly nativeValue: number;
    readonly unit: "degC" | "Pa" | "m" | "lx";
    readonly channel?: number;
    readonly driver?: number;
    readonly raw: Uint8Array;
}
/** A checked channel-temperature reply;channel is a position in discovered temperatureDrivers,not a driver ID. */
export type MetaWearTemperature = MetaWearScalar & {
    readonly module: 4;
    readonly register: 129;
    readonly sensor: "temperature";
    readonly channel: number;
    readonly unit: "degC";
};
export interface MetaWearBattery {
    readonly kind: "battery";
    readonly module: 17;
    readonly register: number;
    readonly percent: number;
    readonly millivolts: number;
    readonly raw: Uint8Array;
}
export interface MetaWearSwitch {
    readonly kind: "switch";
    readonly module: 1;
    readonly register: 1;
    readonly value: number;
    readonly raw: Uint8Array;
}
export interface MetaWearLogs {
    readonly kind: "logs";
    readonly module: 11;
    readonly register: 7;
    /** Individual 4-byte fragments. Logger descriptors/reset epochs are required for reconstruction;adjacent IDs do not prove signal ownership. */
    readonly entries: readonly {
        readonly loggerId: number;
        readonly resetUid: number;
        readonly tick: number;
        readonly data: Uint8Array;
    }[];
    readonly raw: Uint8Array;
}
export interface MetaWearLogClock {
    readonly kind: "log-clock";
    readonly module: 11;
    readonly register: 132;
    readonly tick: number;
    readonly resetUid: number;
    readonly raw: Uint8Array;
}
export interface MetaWearCalibration {
    readonly kind: "calibration";
    readonly module: 25;
    readonly register: 139;
    readonly accelerometer: number;
    readonly gyroscope: number;
    readonly magnetometer: number;
    readonly raw: Uint8Array;
}
export interface MetaWearRegister {
    readonly kind: "register";
    readonly module: number;
    readonly register: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export type MetaWearPacket = MetaWearModule | MetaWearVector | MetaWearFusion | MetaWearScalar | MetaWearBattery | MetaWearSwitch | MetaWearLogs | MetaWearLogClock | MetaWearCalibration | MetaWearRegister;
export interface MetaWearReading {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly receivedTimeMs: number;
    readonly clock: {
        readonly kind: "unspecified";
    };
    readonly packet: MetaWearPacket;
}
export interface MetaWearAcquisition {
    readonly accelerometer?: {
        readonly rateHz: 12.5 | 25 | 50 | 100 | 200 | 400 | 800 | 1600;
        readonly rangeG: 2 | 4 | 8 | 16;
        readonly packed?: boolean;
    };
    readonly gyroscope?: {
        readonly rateHz: 25 | 50 | 100 | 200 | 400 | 800 | 1600 | 3200;
        readonly rangeDps: 125 | 250 | 500 | 1000 | 2000;
        readonly packed?: boolean;
    };
    readonly magnetometer?: {
        readonly rateHz: 2 | 6 | 8 | 10 | 15 | 20 | 25 | 30;
        readonly packed?: boolean;
    };
    /** Firmware fusion owns underlying sensor configuration. Mutually exclusive with raw IMU acquisition. */
    readonly fusion?: {
        readonly mode: "ndof" | "imu-plus" | "compass" | "m4g";
        readonly outputs: readonly MetaWearFusionOutput[];
        readonly rangeG: 2 | 4 | 8 | 16;
        readonly rangeDps: 125 | 250 | 500 | 1000 | 2000;
    };
    readonly switch?: true;
}
export type MetaWearLink = Pick<CommandGattLink, "id" | "maxWriteBytes" | "closed" | "subscribe" | "write" | "close"> & {
    readonly ready?: Promise<void>;
    readonly read?: CommandGattLink["read"];
};
export interface MetaWearOptions {
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Mandatory pinned wire contract;does not assert firmware/model authentication. */
    readonly profile: "metawear-1";
    readonly device?: DeviceHandle;
    /** Host-selected equivalent byte transport (e.g. native BLE);one complete notification per callback. No implicit backend. */
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => MetaWearLink | Promise<MetaWearLink>;
    readonly acquisition?: MetaWearAcquisition;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxQueuedPackets?: number;
}
export interface MetaWearMetadata {
    readonly modules: readonly MetaWearModule[];
    readonly acquisition: MetaWearAcquisition;
    readonly context: MetaWearContext;
}
export interface MetaWearCloseReport {
    readonly forced: boolean;
    readonly pendingOperations: number;
    readonly stop: "unacknowledged" | "unknown" | "not-started";
}
export interface MetaWearConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** One demand-driven cursor. Raw unknown/log/resource notifications remain visible here. */
    next(): Promise<MetaWearReading>;
    metadata(): MetaWearMetadata;
    /** Explicit read;single register transaction. Echoed data-id matches for temperature. No automatic retry (protocol has no transaction IDs). */
    readRegister(module: number, register: number, data?: Uint8Array): Promise<MetaWearReading>;
    readTemperature(channel: number): Promise<MetaWearReading & {
        readonly packet: MetaWearTemperature;
    }>;
    readBattery(): Promise<MetaWearReading & {
        readonly packet: MetaWearBattery;
    }>;
    /** Native module register write. Only idle sessions;start a new configured session after changing sensor state. Delivery has no device ACK. */
    writeRegister(module: number, register: number, data: Uint8Array): Promise<{
        readonly outcome: "unacknowledged";
    }>;
    /** Standard Device Information value;host chooses an advertised identity field explicitly. */
    readIdentity(field: "firmware" | "model" | "hardware" | "manufacturer" | "serial"): Promise<{
        readonly bytes: Uint8Array;
        readonly text: string;
    }>;
    stats(): Readonly<{
        receivedPackets: number;
        queuedPackets: number;
        unsolicitedReads: number;
    }>;
    close(): Promise<MetaWearCloseReport>;
}
