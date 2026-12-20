import { type JsonValue } from "../../files/json.js";
import { type EmotiBitPacket } from "./types.js";
export type EmotiBitJsonValue = JsonValue;
/** Native printConfigInfo()/writeInfoJson() fields. Unknown setup keys remain visible;no calibration is applied. Null retains native invalid/missing numeric metadata. */
export interface EmotiBitSensorSetup {
    readonly range?: number | null;
    readonly acc_bwp?: number | null;
    readonly acc_us?: number | null;
    readonly gyr_bwp?: number | null;
    readonly gyr_us?: number | null;
    readonly samples_averaged?: number | null;
    readonly oversampling_rate?: number | null;
    readonly resolution?: string;
    readonly LED_power_level?: number | null;
    readonly LED_mode?: number | null;
    readonly pulse_width?: number | null;
    readonly ADC_range?: number | null;
    readonly eda_series_resistance?: number | null;
    readonly adc_bits?: number | null;
    readonly enable_digital_filter?: boolean;
    readonly eda_transform_slope?: number | null;
    readonly eda_transform_intercept?: number | null;
    readonly voltage_reference_1?: number | null;
    readonly voltage_reference_2?: number | null;
    readonly EDA_feedback_amp_resistance?: number | null;
    readonly EDR_amplification?: number | null;
    readonly EDA_crossover_filter_frequency?: number | null;
    readonly VCC?: number | null;
    readonly ISR_ADC_offset_correction?: number | null;
    readonly [key: string]: JsonValue | undefined;
}
/** Exact source field names/spellings,including 'degrees celcius' and 'mS'. Rates are declarations,not measured sample timing. */
export interface EmotiBitStreamInfo {
    readonly name: string;
    readonly type: string;
    readonly typeTags: readonly string[];
    readonly channel_count: number;
    readonly channel_format: string;
    readonly nominal_srate?: number | null;
    readonly units?: string;
    readonly setup?: EmotiBitSensorSetup;
    readonly sensor_part_number?: string;
    readonly sensor_serial_number_a?: number;
    readonly sensor_serial_number_b?: number;
    /** Firmware continuous thermopile branch writes this outside setup. Retained at that native location. */
    readonly oversampling_rate?: number | null;
    readonly [key: string]: JsonValue | EmotiBitSensorSetup | undefined;
}
export interface EmotiBitDeviceInfo {
    readonly name: "EmotiBitData";
    readonly type: string;
    readonly source_id?: string;
    readonly hardware_version?: string;
    readonly sku?: string;
    readonly device_id?: string;
    readonly feather_version?: string;
    readonly feather_wifi_mac_addr?: string;
    readonly firmware_version?: string;
    readonly firmware_variant?: string;
    readonly created_at?: string;
    readonly [key: string]: JsonValue | undefined;
}
export interface EmotiBitInfoFile {
    /** Host-selected external sidecar;not automatic live negotiation or proof of device/file identity. */
    readonly device: EmotiBitDeviceInfo;
    readonly streams: readonly EmotiBitStreamInfo[];
    /** Complete original JSON records,including future/unknown fields. */
    readonly records: readonly {
        readonly info: EmotiBitDeviceInfo | EmotiBitStreamInfo;
        readonly [key: string]: JsonValue | EmotiBitDeviceInfo | EmotiBitStreamInfo;
    }[];
    readonly raw: Uint8Array;
}
/** Read a caller-owned .info.json sidecar,maximum256KiB/16384 values/16levels/128 records. Duplicate keys,ambiguous tags,unsafe integers and invalid known fields reject. No I/O or inferred unit/rate defaults. */
export declare function decodeEmotiBitInfoJson(input: Uint8Array): EmotiBitInfoFile;
/** Explicit tag lookup;does not apply calibration,reconcile clock origins or verify that a sidecar matches the live tracker. */
export declare function emotiBitChannelInfo(file: EmotiBitInfoFile, tag: string): EmotiBitStreamInfo | undefined;
export interface EmotiBitModeStatus {
    readonly recording: {
        readonly state: "RB";
        readonly filename: string;
    } | {
        readonly state: "RE";
    };
    readonly power: "MN" | "ML" | "MM" | "MO" | "MH";
    /** Observed native EM status,not a correlated control/SD flush acknowledgement. */
    readonly raw: EmotiBitPacket;
}
/** Pinned firmware EM uses RS,RB,<filename>,PS,<mode> with dataLength4 (the filename is not counted),or RS,RE,PS,<mode>. */
export declare function emotiBitModeStatus(packet: EmotiBitPacket): EmotiBitModeStatus;
