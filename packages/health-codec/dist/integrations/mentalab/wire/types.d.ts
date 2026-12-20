import type { SourceIdentity } from "../../../core/index.js";
import type { ByteSessionOptions, ByteSessionCloseReport } from "../../../local/byte-session.js";
import type { HealthEventBatch } from "../../../api/types.js";
export declare class MentalabWireError extends Error {
    readonly code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership";
    constructor(code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership");
}
/** Exact publicly audited packet grammar. Timestamp width is a stream/file property,not guessed from marketing model or a byte pattern. */
export interface MentalabWireConfig {
    readonly profile: "explorepy-e0263d7";
    readonly timestampBytes: 4 | 8;
    /** Declared length includes timestamp,data,and constant trailer. Default/hard maximum550;range12..550. */
    readonly maxPayloadBytes?: number;
}
export interface MentalabPacketClock {
    readonly ticks: bigint;
    readonly tickRateHz: 100000;
    readonly clockId: "mentalab-device-ticks";
    /** No UTC,offset,wrap unrolling,packet-loss reconstruction,or per-sample timestamp interpolation. */
    readonly mapping: "unresolved-device-clock";
}
export interface MentalabExgStatus {
    readonly words: Int32Array;
    readonly ads: Uint8Array;
    readonly reserved: Uint8Array;
    readonly rateExponent: Uint8Array;
    /** Mathematical source formula trunc(16000/2**exponent). Does not reproduce NumPy fixed-integer exponent overflow/sentinels. Raw exponent is authoritative;not a validated physical sampling rate. */
    readonly sampleRateHz: Float64Array;
}
export interface MentalabWireExg {
    readonly channelCount: 4 | 8 | 16 | 32;
    readonly sampleCount: 1 | 4 | 16 | 33;
    readonly byteOrder: "little" | "big";
    readonly referenceVolts: 2.4 | 4.5;
    readonly gain: 6;
    /** All signed24-bit words in original wire order,including status lanes where present. */
    readonly wireCounts: Int32Array;
    /** Channel-major ADC counts. BLE reverses each native block of8 channels,matching the audited public layout;wireCounts and raw bytes preserve original ordering. */
    readonly counts: readonly Int32Array[];
    /** Full-resolution linear source scale counts*referenceV/(8388607*6)*1e6. No publisher2-decimal rounding,filters,reference removal,or impedance interpretation. */
    readonly microvolts: readonly Float64Array[];
    readonly status: MentalabExgStatus | null;
}
export interface MentalabWireMotion {
    readonly counts: Int16Array;
    readonly accelerometer: {
        readonly values: readonly [number, number, number];
        readonly unit: "mg";
    };
    readonly gyroscope: {
        readonly values: readonly [number, number, number];
        readonly unit: "mdps";
    };
    /** Native public conversion flips magnetometer X. Raw signed counts retain the wire sign. */
    readonly magnetometer: {
        readonly values: readonly [number, number, number];
        readonly unit: "mgauss";
    };
    /** Native float32 w,x,y,z,without normalization or coordinate-frame inference. Null in ORN_V1. */
    readonly quaternion: Float32Array | null;
}
export interface MentalabWireEnvironment {
    /** Unsigned native temperature byte;no Celsius claim is inferred from the decoder source alone. */
    readonly temperature: number;
    readonly lightCounts: number;
    readonly lightLux: number;
    readonly batteryCounts: number;
    readonly batteryVolts: number;
    /** Public SDK's empirical3.45..4.1V clamp/truncate estimate,not a fuel gauge or clinical validity. */
    readonly estimatedBatteryPercent: number;
}
export interface MentalabWireInfo {
    readonly firmwareWord: number;
    /** Source decimal-word digits joined with dots;not interpreted as semantic versioning. */
    readonly firmwareVersionText: string;
    readonly sampleRateExponent: number;
    readonly sampleRateHz: number;
    readonly adcMaskByte: number;
    readonly adcMaskMsbFirst: readonly number[];
    readonly boardIdBytes: Uint8Array | null;
    /** Null if absent or invalid UTF8. Complete bytes remain authoritative. NULs are not trimmed. */
    readonly boardId: string | null;
    readonly boardIdUtf8: "absent" | "valid" | "invalid";
    readonly reservedByte: number | null;
    readonly memoryFlag: number | null;
    readonly speedInfoByte: number | null;
    readonly maxOnlineSampleRateHz: number | null;
    readonly maxOfflineSampleRateHz: number | null;
    readonly impedanceMode: boolean;
    readonly hypersync: boolean;
    readonly timeCommand: boolean;
    readonly extension: Uint8Array;
}
export interface MentalabWireCalibration {
    readonly rawPairs: readonly {
        readonly slopeWord: number;
        readonly offsetWord: number;
    }[];
    readonly slopes: Float64Array;
    readonly offsets: Float64Array;
    readonly offsetMultiplier: 0.001 | 0.01;
    /** The audited SDK expands to4 entries,repeating pair0 for missing pairs. This is source behavior,not a32-channel calibration/impedance claim. */
    readonly sourceFourChannelExpansion: {
        readonly slopes: Float64Array;
        readonly offsets: Float64Array;
    };
}
interface Envelope {
    readonly profile: "explorepy-e0263d7";
    readonly timestampBytes: 4 | 8;
    readonly counter: number;
    readonly declaredPayloadBytes: number;
    readonly clock: MentalabPacketClock;
    /** One owned exact frame. body/trailer and metadata byte views share this buffer;no pooled or input allocation escapes. */
    readonly raw: Uint8Array;
    readonly body: Uint8Array;
    readonly trailer: Uint8Array;
    /** AFBEADDE,or FFFFFFFF for timestamp packets,is a fixed sentinel,not Fletcher/CRC/authentication. */
    readonly integrity: "constant-trailer-only";
}
export type MentalabWirePacket = Envelope & ({
    readonly kind: "exg";
    readonly id: 62 | 144 | 146 | 148 | 150 | 151 | 152 | 153 | 208 | 210;
    readonly data: MentalabWireExg;
} | {
    readonly kind: "orientation";
    readonly id: 13 | 14;
    readonly data: MentalabWireMotion;
} | {
    readonly kind: "environment";
    readonly id: 19;
    readonly data: MentalabWireEnvironment;
} | {
    readonly kind: "timestamp";
    readonly id: 27;
    readonly data: {
        readonly hostTimestampWord: bigint;
    };
} | {
    readonly kind: "disconnect";
    readonly id: 111;
    readonly data: null;
} | {
    readonly kind: "info";
    readonly id: 96 | 97 | 98 | 99 | 100;
    readonly data: MentalabWireInfo;
} | {
    readonly kind: "ack";
    readonly id: 192;
    readonly data: {
        readonly opcode: number;
        readonly extension: Uint8Array;
    };
} | {
    readonly kind: "command-status";
    readonly id: 193;
    readonly data: {
        readonly opcode: number;
        readonly status: number;
        readonly reserved: Uint8Array;
        readonly extension: Uint8Array;
    };
} | {
    readonly kind: "calibration";
    readonly id: 195 | 196 | 197;
    readonly data: MentalabWireCalibration;
} | {
    readonly kind: "button";
    readonly id: 194;
    readonly data: {
        readonly code: number;
    };
} | {
    readonly kind: "trigger";
    readonly id: 177 | 178;
    readonly data: {
        readonly direction: "in" | "out";
        readonly code: number;
        readonly addressWord: number;
        readonly prefix: Uint8Array;
    };
} | {
    readonly kind: "version";
    readonly id: 199;
    readonly data: {
        readonly bytes: Uint8Array;
        readonly text: string | null;
        readonly utf8: "valid" | "invalid";
    };
} | {
    readonly kind: "opaque";
    readonly id: number;
    readonly data: {
        readonly bytes: Uint8Array;
    };
});
export interface MentalabWireDiagnostics {
    readonly receivedBytes: number;
    readonly acceptedPackets: number;
    readonly pendingBytes: number;
    readonly failed: boolean;
}
export interface MentalabWireBatch {
    readonly source: Readonly<SourceIdentity>;
    readonly packet: MentalabWirePacket | null;
    /** True only for checked recording exhaustion;packet can be null in an explicit end-of-recording observation. */
    readonly done: boolean;
    readonly receivedPacketIndex: number;
    /** Host completion-chunk receipt for live host feeds;null for a recording. Never substituted for device ticks. */
    readonly receivedTimeMs: number | null;
    readonly diagnostics: MentalabWireDiagnostics;
}
export interface MentalabWireConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    read(): Promise<MentalabWireBatch>;
    stats(): MentalabWireDiagnostics;
    metadata(): {
        readonly profile: "explorepy-e0263d7";
        readonly timestampBytes: 4 | 8;
        readonly acquisition: "host-byte-feed" | "recording" | "bluetooth" | "usb" | "host-native";
        readonly latestInfo: MentalabWireInfo | null;
    };
    /** Read-only owner cleanup only;no native stop/configuration command or publisher lifecycle is inferred. */
    close(): Promise<ByteSessionCloseReport>;
}
export interface MentalabWireOptions extends MentalabWireConfig, ByteSessionOptions {
}
export interface MentalabRecordingOptions extends MentalabWireConfig {
    readonly source: SourceIdentity;
    readonly bytes: Uint8Array;
    /** Copied recording allocation,default8MiB,hard64MiB. Empty recordings reject. */
    readonly maxRecordingBytes?: number;
    /** Bounds recording index cardinality,default/hard65536. */
    readonly maxPackets?: number;
    readonly signal?: AbortSignal;
}
export interface MentalabWireSelection {
    /** Exact packet ID for interpreted waveform getters. All native packet IDs remain available through .api.connection().read(). */
    readonly exgPacketId?: 62 | 144 | 146 | 148 | 150 | 151 | 152 | 153 | 208 | 210;
    readonly eeg?: readonly number[];
    readonly emg?: readonly number[];
    readonly ecg?: readonly number[];
    readonly eog?: readonly number[];
    readonly motion?: true;
    /** Adds full environment activity and native-temperature getters. */
    readonly environment?: true;
    readonly events?: true;
}
export interface MentalabWireSignal {
    readonly channels: readonly Float64Array[];
    readonly counts: readonly Int32Array[];
    readonly channelIndices: readonly number[];
    readonly unit: "uV";
    readonly clock: MentalabPacketClock;
    readonly sampleCount: number;
    readonly status: MentalabExgStatus | null;
}
export type MentalabWireEvents = HealthEventBatch<MentalabWirePacket>;
export {};
