import type { SourceIdentity } from "../../../core/index.js";
/** Public Python3.6.1 callback type codes;size_t is platform-width,not a float. */
export type BrainAccessSdkDtype = "float32" | "uint8" | "size_t" | "float64";
export type BrainAccessSdkValues = Float32Array | Uint8Array | Uint32Array | BigUint64Array | Float64Array;
export type BrainAccessSdkFloatValues = Float32Array | Float64Array;
export type BrainAccessSdkMode = "voltage" | "test-signal" | "impedance-excitation" | "unknown";
/** Channel IDs are not callback row indices. Obtain every row index from get_channel_index after loading configuration. */
export declare const brainAccessSdkChannels: Readonly<{
    sampleNumber: 0;
    electrodeMeasurement: 1;
    electrodeContactP: 513;
    electrodeContact: 1025;
    electrodeContactN: 1537;
    digitalInput: 2049;
    gyroscope: 2497;
    accelerometer: 2561;
    streaming: 2625;
}>;
export interface BrainAccessSdkVersion {
    readonly major: number;
    readonly minor: number;
    readonly patch: number;
}
export interface BrainAccessSdkDeviceInfo {
    /** Original uint8 model;0..5 and255 are named in3.6.1. Other numeric models remain raw,not mapped to guessed capabilities. */
    readonly model: number;
    readonly hardwareVersion: BrainAccessSdkVersion;
    readonly firmwareVersion: BrainAccessSdkVersion;
    /** Exact SDK size_t word;never coerced through Number. This is not authenticated patient identity. */
    readonly serialNumber: bigint;
    readonly samplesPerPacket: number;
}
export interface BrainAccessSdkFeatures {
    readonly accelerometer: boolean;
    readonly gyroscope: boolean;
    readonly bipolar: boolean;
    readonly electrodeCount: number;
}
export interface BrainAccessSdkChannel {
    readonly channelId: number;
    readonly index: number;
    readonly dtype: BrainAccessSdkDtype;
    /** Host label in observed row order. Repeated labels do not merge channels. */
    readonly label: string;
}
export interface BrainAccessSdkMetadata {
    readonly profile: "brainaccess-python-3.6.1";
    readonly source: Readonly<SourceIdentity>;
    readonly deviceName: string;
    readonly sdkVersion: "3.6.1";
    readonly coreVersion: BrainAccessSdkVersion;
    readonly sizeTBits: 32 | 64;
    readonly deviceInfo: BrainAccessSdkDeviceInfo;
    readonly features: BrainAccessSdkFeatures;
    readonly sampleRateHz: 250 | 500 | 1000 | 2000 | 4000 | 8000 | 16000;
    /** Explicit trusted-host configuration provenance. Not inferred from waveform zeros,contact or a model name.
     * C/Python impedance excitation is not the Kotlin device-computed-kOhm chunk contract. */
    readonly measurementMode: BrainAccessSdkMode;
    /** All callback rows,including unselected/unknown native rows,in observed index order. */
    readonly channels: readonly BrainAccessSdkChannel[];
}
export interface BrainAccessSdkChunk {
    readonly source: Readonly<SourceIdentity>;
    /** Host delivery sequence,not a device packet/sample counter. */
    readonly sequence: number;
    readonly sampleCount: number;
    /** Host monotonic receipt nanoseconds;not UTC or a per-sample hardware timestamp. */
    readonly receivedTimeNs: bigint;
    /** Every original SDK callback row with its original width;source owners must copy native pointers before callback return. */
    readonly rows: readonly BrainAccessSdkValues[];
}
export interface BrainAccessSdkReading extends BrainAccessSdkChunk {
    readonly metadata: Readonly<BrainAccessSdkMetadata>;
}
export interface BrainAccessSdkLimits {
    /** Default4096,max65536. */ readonly maxSamples?: number;
    /** Default262144,max1048576 native scalar values. */ readonly maxValues?: number;
    /** Input backing allocations and copied output are checked separately;default8MiB,max64MiB each. Not a process/driver heap bound. */
    readonly maxRetainedBytes?: number;
}
export interface BrainAccessSdkConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<{
        readonly metadata: BrainAccessSdkMetadata;
    }>;
    readonly closed: boolean;
    read(): Promise<BrainAccessSdkChunk | null>;
    close(): Promise<unknown>;
}
export interface BrainAccessSdkSelection {
    /** Explicit native electrode measurement IDs,not row offsets or inferred electrode labels. */
    readonly eeg?: readonly number[];
    readonly emg?: readonly number[];
    readonly ecg?: readonly number[];
    readonly eog?: readonly number[];
    readonly accelerometer?: true;
    readonly gyroscope?: true;
}
export interface BrainAccessSdkSourceOptions<C extends BrainAccessSdkConnection> extends BrainAccessSdkLimits {
    /** Pins wearer/connection/device/transport attribution before asynchronous setup. */
    readonly source: Readonly<SourceIdentity>;
    /** Newly owned selected SDK source;registration itself never opens hardware or starts a backend. */
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface BrainAccessSdkSignal {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly sampleRateHz: BrainAccessSdkMetadata["sampleRateHz"];
    readonly measurementMode: "voltage" | "test-signal";
    readonly receivedTimeNs: bigint;
    readonly clock: "host-monotonic-receipt-no-utc";
    readonly unit: "microvolt";
    readonly channels: readonly {
        readonly channelId: number;
        readonly label: string;
        readonly values: BrainAccessSdkFloatValues;
    }[];
    /** Exact native counter,when enabled. Repeats/wraps/regressions are not repaired or treated as an inferred loss count. */
    readonly sampleNumbers: Uint32Array | BigUint64Array | null;
    /** Native0/1 values,when enabled;never inferred from EEG zeros. All contact/digital/unknown rows remain in raw.rows. */
    readonly streaming: BrainAccessSdkValues | null;
}
export interface BrainAccessSdkMotion {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly sampleRateHz: BrainAccessSdkMetadata["sampleRateHz"];
    readonly receivedTimeNs: bigint;
    readonly clock: "host-monotonic-receipt-no-utc";
    /** Preserve the selected C/Python callback values. No Kotlin unit/conversion assumption or inferred physical IMU rate. */
    readonly unit: "device-native";
    readonly x: BrainAccessSdkFloatValues;
    readonly y: BrainAccessSdkFloatValues;
    readonly z: BrainAccessSdkFloatValues;
}
export declare class BrainAccessSdkError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
