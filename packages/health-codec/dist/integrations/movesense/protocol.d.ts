import { type SourceIdentity } from '../../core/index.js';
import type { SignalBlock } from '../../processing/processor.js';
export declare const movesenseUuids: Readonly<{
    service: "34802252-7185-4d5d-b431-630e7050e8f0";
    write: "34800001-7185-4d5d-b431-630e7050e8f0";
    notify: "34800002-7185-4d5d-b431-630e7050e8f0";
}>;
export declare class MovesenseError extends Error {
    readonly code: 'input' | 'format' | 'unsupported' | 'identity' | 'ownership' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'status' | 'integrity';
    readonly status?: number | undefined;
    readonly packet?: Uint8Array | undefined;
    constructor(code: 'input' | 'format' | 'unsupported' | 'identity' | 'ownership' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'status' | 'integrity', status?: number | undefined, packet?: Uint8Array | undefined);
}
export declare const movesenseInteger: (v: number, min: number, max: number) => number;
export declare function movesenseBytes(input: Uint8Array, max?: number): Uint8Array<ArrayBufferLike>;
export declare function movesensePath(path: string): Uint8Array;
export interface MovesenseHello {
    readonly protocolVersion: 1;
    readonly serialNumber: string;
    readonly productName: string;
    readonly dfuMac: string;
    readonly appName: string;
    readonly appVersion: string;
    /** Newer firmware may append strings, e.g. SDK version. Retain them without assigning undocumented meanings. */
    readonly extraStrings: readonly string[];
    readonly raw: Uint8Array;
}
/** HELLO is exceptional: no uint16 status precedes its version/strings. Pre-GSP Hello samples are rejected. */
export declare function decodeMovesenseHello(payload: Uint8Array): MovesenseHello;
/** Explicit little-endian GET schema. Use only the exact device/firmware's published field order; SBEM streams use different layouts. */
export type MovesenseBinarySchema = 'u8' | 'i8' | 'u16' | 'i16' | 'u32' | 'i32' | 'u64' | 'i64' | 'f32' | 'f64' | {
    readonly array: MovesenseBinarySchema;
} | {
    readonly fields: readonly (readonly [string, MovesenseBinarySchema])[];
};
export type MovesenseValue<S extends MovesenseBinarySchema> = S extends 'u64' | 'i64' ? bigint : S extends string ? number : S extends {
    readonly array: infer A extends MovesenseBinarySchema;
} ? readonly MovesenseValue<A>[] : S extends {
    readonly fields: infer F extends readonly (readonly [string, MovesenseBinarySchema])[];
} ? {
    readonly [P in F[number] as P[0]]: MovesenseValue<P[1]>;
} : never;
/** Native numeric primitives, uint8 length-prefixed arrays, ordered records; exact int64 and strict complete consumption. No optional/null/string encoding guessed. */
export declare function decodeMovesenseValue<const S extends MovesenseBinarySchema>(bytes: Uint8Array, schema: S): MovesenseValue<S>;
export interface MovesenseResource<T> {
    readonly path: string;
    decode(payload: Uint8Array): T;
}
/** Custom native GET resource, including firmware extensions. The decoder is explicit; raw response bytes remain beside its result. */
export declare function movesenseResource<const S extends MovesenseBinarySchema>(path: string, schema: S): MovesenseResource<MovesenseValue<S>>;
export declare const movesenseResources: Readonly<{
    /** Native ECG capabilities, current 2.3 resource order. Reject incompatible optional-field/firmware encodings rather than guess. */
    ecgInfo: MovesenseResource<{
        readonly ArraySize: number;
        readonly AvailableSampleRates: readonly number[];
        readonly CurrentSampleRate: number;
        readonly HighPass: readonly number[];
        readonly LowPass: readonly number[];
    }>;
    accelerometerInfo: MovesenseResource<{
        readonly Ranges: readonly number[];
        readonly SampleRates: readonly number[];
    }>;
    accelerometerConfig: MovesenseResource<{
        readonly GRange: number;
    }>;
    gyroscopeInfo: MovesenseResource<{
        readonly Ranges: readonly number[];
        readonly SampleRates: readonly number[];
    }>;
    gyroscopeConfig: MovesenseResource<{
        readonly DPSRange: number;
    }>;
    magnetometerInfo: MovesenseResource<{
        readonly SampleRates: readonly number[];
        readonly Scale: readonly number[];
    }>;
    magnetometerConfig: MovesenseResource<{
        readonly Scale: number;
    }>;
    imuInfo: MovesenseResource<{
        readonly AccRanges: readonly number[];
        readonly GyroRanges: readonly number[];
        readonly MagnRanges: readonly number[];
        readonly SampleRates: readonly number[];
    }>;
    imuConfig: MovesenseResource<{
        readonly AccRange: number;
        readonly GyroRange: number;
        readonly MagnRange: number;
    }>;
    heartRateInfo: MovesenseResource<{
        readonly Accuracy: number;
        readonly Max: number;
        readonly Min: number;
    }>;
    temperatureInfo: MovesenseResource<{
        readonly Accuracy: number;
        readonly Max: number;
        readonly Min: number;
    }>;
    loggerState: MovesenseResource<number>;
    /** Microseconds since epoch as exact signed int64. Clock configuration/accuracy remain native concerns. */
    utcTime: MovesenseResource<bigint>;
    detailedTime: MovesenseResource<{
        readonly accuracy: number;
        readonly relativeTime: number;
        readonly tickRate: number;
        readonly utcTime: bigint;
    }>;
    /** Native directory page; caller handles firmware pagination/status. Size stays exact uint64. */
    logEntries: MovesenseResource<{
        readonly elements: readonly {
            readonly Id: number;
            readonly ModificationTimestamp: number;
            readonly Size: bigint;
        }[];
    }>;
}>;
export interface MovesenseEcgData<A extends Int32Array | Float32Array = Int32Array | Float32Array> {
    readonly Timestamp: number;
    readonly Samples: A;
}
export interface MovesenseVector {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}
export interface MovesenseMotionData {
    readonly Timestamp: number;
    readonly ArrayAcc?: readonly MovesenseVector[];
    readonly ArrayGyro?: readonly MovesenseVector[];
    readonly ArrayMagn?: readonly MovesenseVector[];
}
export interface MovesenseHeartRateData {
    readonly average: number;
    readonly rrData: Uint16Array;
}
export interface MovesenseTemperatureData {
    readonly Measurement: number;
    readonly Timestamp: number;
}
export interface MovesenseStream<T> {
    readonly path: string;
    /** Exact generated SBEM payload length, excluding response/reference bytes. Required for deterministic continuation assembly. */
    readonly frameBytes: number;
    readonly sampleRateHz?: number;
    decode(payload: Uint8Array): T | Promise<T>;
    /** Optional owned dense conversion; native raw buffers stay available separately. */
    signal?(native: T): {
        readonly timestamp: number;
        readonly channels: SignalBlock['channels'];
    };
}
/** A complete GSP SBEM frame contract. Firmware-specific custom resources can supply their own strict decoder/worker. */
export declare function movesenseStream<T>(definition: MovesenseStream<T>): MovesenseStream<T>;
declare function ecg<const Unit extends 'counts' | 'mV' = 'counts'>(sampleRateHz: number, options: {
    samples: number;
    unit?: Unit;
}): MovesenseStream<MovesenseEcgData<Unit extends 'mV' ? Float32Array : Int32Array>>;
type MotionKind = 'accelerometer' | 'gyroscope' | 'magnetometer' | 'imu6' | 'imu6m' | 'imu9';
declare function motion<K extends MotionKind>(kind: K, sampleRateHz: number, options: {
    samples: number;
}): MovesenseStream<MovesenseMotionData & { readonly [P in {
    readonly accelerometer: readonly ['Acc'];
    readonly gyroscope: readonly ['Gyro'];
    readonly magnetometer: readonly ['Magn'];
    readonly imu6: readonly ['Acc', 'Gyro'];
    readonly imu6m: readonly ['Acc', 'Magn'];
    readonly imu9: readonly ['Acc', 'Gyro', 'Magn'];
}[K][number] as `Array${P}`]: readonly MovesenseVector[]; }>;
export declare const movesenseStreams: Readonly<{
    ecg: typeof ecg;
    motion: typeof motion;
    /** Exact RR count is a firmware/frame contract, not a promise that every HR packet has this count. Variable layouts need a verified custom adapter. */
    heartRate(options: {
        rrCount: number;
    }): MovesenseStream<MovesenseHeartRateData>;
    /** Generated SBEM order is Measurement then Timestamp, unlike the resource YAML property order. */
    temperature(): MovesenseStream<MovesenseTemperatureData>;
}>;
export interface MovesenseReading<T = unknown> {
    readonly source: SourceIdentity;
    readonly path: string;
    readonly reference: number;
    readonly sequence: number;
    readonly native: T;
    /** Complete generated SBEM value (no file header/descriptors), plus every original notification. */
    readonly payload: Uint8Array;
    readonly packets: readonly Uint8Array[];
    readonly receivedTimeMs: number;
    readonly timing: 'native-clock-unmodified';
    readonly lossDetection: 'no-sequence-or-checksum';
}
/** Strict conversion on owned buffers. Callers must assess continuity/wrap/reset from native clock evidence; no UTC unwrapping/resampling is invented. */
export declare function movesenseReadingToSignalBlock<T>(reading: MovesenseReading<T>, stream: MovesenseStream<T>): SignalBlock;
export {};
