/** Expected V4 protobuf fields. Counts and register words are unscaled native values. */
export interface MendiFrame {
    /** Raw signed counts; no accelerometer range is assumed from a nominal default. */
    readonly acc_x: number;
    readonly acc_y: number;
    readonly acc_z: number;
    /** Raw signed gyroscope counts. */
    readonly ang_x: number;
    readonly ang_y: number;
    readonly ang_z: number;
    /** Native float32 degrees Celsius; the packet retains original IEEE bits. */
    readonly temp: number;
    /** Optical raw int32 counts, not HbO/HbR or calibrated PPG. */
    readonly ir_l: number;
    readonly red_l: number;
    readonly amb_l: number;
    readonly ir_r: number;
    readonly red_r: number;
    readonly amb_r: number;
    readonly ir_p: number;
    readonly red_p: number;
    readonly amb_p: number;
}
export interface MendiSensor {
    readonly read: boolean;
    /** Native uint32; an eight-bit register-address convention does not truncate it. */
    readonly address: number;
    /** Full native fixed32 word, including the high byte. */
    readonly data: number;
}
export interface MendiImu {
    /** Native requested byte count. This decoder does not issue register commands. */
    readonly read: number;
    readonly address: number;
    /** Native bytes, owned by the returned packet. No ten-byte truncation. */
    readonly data: Uint8Array;
}
export interface MendiAdc {
    /** Native uint32 millivolts. No battery-percentage model is applied. */
    readonly voltage: number;
    readonly charging: boolean;
    readonly usb: boolean;
}
export interface MendiDiagnostics {
    /** Absent message stays undefined. Repeated ADC message occurrences merge by protobuf rules. */
    readonly adc?: Readonly<MendiAdc>;
    readonly imu_ok: boolean;
    readonly sensor_ok: boolean;
}
export interface MendiCalibration {
    /** Native float32 offsets, documented in mA; no clamping or control writes. */
    readonly offset_l: number;
    readonly offset_r: number;
    readonly offset_p: number;
    readonly enable: boolean;
    readonly low_power_mode: boolean;
}
export interface MendiMessages {
    readonly frame: MendiFrame;
    readonly sensor: MendiSensor;
    readonly imu: MendiImu;
    readonly adc: MendiAdc;
    readonly diagnostics: MendiDiagnostics;
    readonly calibration: MendiCalibration;
}
export type MendiMessageKind = keyof MendiMessages;
export interface MendiWireField {
    readonly number: number;
    readonly wireType: 0 | 1 | 2 | 5;
    /** Byte offsets into this packet's raw bytes; includes tag and length prefix. */
    readonly start: number;
    readonly end: number;
    /** Undefined for an unknown field. Duplicates remain separate ordered entries. */
    readonly name?: string;
}
export interface MendiDecodeOptions {
    /** Per-packet bound, default512; permitted1..65536. Checked before copying bytes. */
    readonly maxBytes?: number;
    /** Aggregate field-occurrence bound including nested ADC, default128; permitted1..4096. */
    readonly maxFields?: number;
}
/** Discriminated union for all six messages, or a concrete inferred packet for a literal kind. */
export type MendiPacket<K extends MendiMessageKind = MendiMessageKind> = K extends MendiMessageKind ? Readonly<{
    schema: "mendi-v4";
    kind: K;
    value: Readonly<MendiMessages[K]>;
    /** Fields actually encoded, distinct from proto3 default zero/false values. */
    present: readonly (keyof MendiMessages[K])[];
    /** All ordered fields, including duplicates and unknowns. */
    fields: readonly MendiWireField[];
    /** Original owned bytes. Float bits, unknowns and duplicate encodings are preserved. */
    raw: Uint8Array;
    /** Each Diagnostics ADC occurrence, before its known values merge. */
    nested: readonly MendiPacket<"adc">[];
}> : never;
export declare class MendiError extends Error {
    readonly code: "input" | "capacity" | "format" | "ownership" | "identity" | "busy" | "closed" | "aborted" | "timeout" | "transport";
    constructor(code: "input" | "capacity" | "format" | "ownership" | "identity" | "busy" | "closed" | "aborted" | "timeout" | "transport");
}
