import type { BinaryFileSource } from '../../files/binary.js';
/** Errors contain codes/positions only; never participant IDs, paths or sensor values. */
export declare class EmpaticaError extends Error {
    readonly code: 'input' | 'format' | 'capacity' | 'aborted' | 'busy' | 'closed' | 'ownership' | 'source' | 'empty';
    readonly line: number;
    constructor(code: 'input' | 'format' | 'capacity' | 'aborted' | 'busy' | 'closed' | 'ownership' | 'source' | 'empty', line?: number);
}
export type E4Kind = 'ACC' | 'BVP' | 'EDA' | 'TEMP' | 'HR' | 'IBI';
export interface E4Header<K extends E4Kind = E4Kind> {
    readonly kind: K;
    /** UTC Unix seconds; original decimal spelling stays in rawRows. */
    readonly timestampStartSeconds: number;
    /** Absent for irregular IBI detections. Never inferred from a nominal model rate. */
    readonly sampleRateHz: K extends 'IBI' ? undefined : number;
    readonly rawRows: readonly (readonly string[])[];
}
export interface E4SampleBatch<K extends Exclude<E4Kind, 'IBI'> = Exclude<E4Kind, 'IBI'>> {
    readonly type: 'samples';
    readonly kind: K;
    readonly header: E4Header<K>;
    readonly firstSampleIndex: number;
    /** Interleaved x/y/z native ADC counts for ACC; otherwise scalar native values. No silent filtering/scaling. */
    readonly values: K extends 'ACC' ? Int32Array : Float64Array;
    readonly channels: K extends 'ACC' ? readonly ['x', 'y', 'z'] : readonly ['value'];
    readonly unit: K extends 'ACC' ? 'ADC-count' : K extends 'EDA' ? 'uS' : K extends 'TEMP' ? 'degC' : K extends 'HR' ? 'bpm' : 'vendor-BVP';
    readonly rawRows: readonly (readonly string[])[];
}
export interface E4IbiBatch {
    readonly type: 'intervals';
    readonly kind: 'IBI';
    readonly header: E4Header<'IBI'>;
    readonly firstDetectionIndex: number;
    readonly detections: readonly {
        readonly offsetSeconds: number;
        readonly intervalSeconds: number;
    }[];
    readonly rawRows: readonly (readonly string[])[];
}
export type E4Batch<K extends E4Kind = E4Kind> = K extends 'IBI' ? E4IbiBatch : E4SampleBatch<Extract<K, Exclude<E4Kind, 'IBI'>>>;
export type EmpaticaCsvInput = string | Uint8Array | Blob | BinaryFileSource | AsyncIterable<Uint8Array>;
/** Public v2.7e data-access manual, not a claim that every study enables every field. */
export declare const empaticaBiomarkers: {
    readonly 'accelerometers-std': {
        readonly accelerometers_std_g: 'g';
    };
    readonly 'actigraphy-counts': {
        readonly count_x_axis: 'count';
        readonly count_y_axis: 'count';
        readonly count_z_axis: 'count';
        readonly vector_magnitude: 'count';
    };
    readonly 'activity-classification': {
        readonly activity_class: 'code';
    };
    readonly 'activity-counts': {
        readonly activity_counts: 'count';
    };
    readonly 'activity-intensity': {
        readonly activity_intensity: 'code';
    };
    readonly 'body-position': {
        readonly body_position_left: 'code';
        readonly body_position_right: 'code';
    };
    readonly 'double-support': {
        readonly double_support_in_gait: '%';
        readonly initial_double_support_in_gait: '%';
        readonly terminal_double_support_in_gait: '%';
    };
    readonly eda: {
        readonly eda_scl_usiemens: 'uS';
    };
    readonly 'gait-speed': {
        readonly gait_speed_mps: 'm/s';
    };
    readonly mets: {
        readonly met: 'MET';
    };
    readonly prv: {
        readonly prv_rmssd_ms: 'ms';
    };
    readonly 'pulse-rate': {
        readonly pulse_rate_bpm: 'bpm';
    };
    readonly 'respiratory-rate': {
        readonly respiratory_rate_brpm: 'breaths/min';
    };
    readonly 'sleep-detection': {
        readonly sleep_detection_stage: 'code';
    };
    readonly spo2: {
        readonly spo2_percentage: '%';
    };
    readonly 'stance-time': {
        readonly stance_time_s: 's';
        readonly stance_time_right_s: 's';
        readonly stance_time_left_s: 's';
    };
    readonly 'stance-time-asymmetry': {
        readonly stance_time_asymmetry_s: 's';
    };
    readonly 'step-counts': {
        readonly step_counts: 'count';
    };
    readonly 'step-length': {
        readonly step_length_m: 'm';
        readonly step_length_right_m: 'm';
        readonly step_length_left_m: 'm';
    };
    readonly 'step-length-asymmetry': {
        readonly step_length_asymmetry_m: 'm';
    };
    /** The manual spells the right/left time columns *_m; its unit is seconds. These keys intentionally match the source. */
    readonly 'step-time': {
        readonly step_time_s: 's';
        readonly step_time_right_m: 's';
        readonly step_time_left_m: 's';
    };
    readonly 'step-time-asymmetry': {
        readonly step_time_asymmetry_s: 's';
    };
    readonly 'step-time-std': {
        readonly step_time_std_s: 's';
    };
    readonly 'step-time-variance': {
        readonly step_time_variance_s: 's2';
    };
    readonly 'stride-length': {
        readonly stride_length_m: 'm';
    };
    readonly 'stride-time': {
        readonly stride_time_s: 's';
    };
    readonly 'swing-time': {
        readonly swing_time_s: 's';
        readonly swing_time_right_s: 's';
        readonly swing_time_left_s: 's';
    };
    readonly 'swing-time-asymmetry': {
        readonly swing_time_asymmetry_s: 's';
    };
    readonly temperature: {
        readonly temperature_celsius: 'degC';
    };
    readonly 'wearing-detection': {
        readonly wearing_detection_percentage: '%';
    };
};
export type EmpaticaBiomarkerKind = keyof typeof empaticaBiomarkers;
export type EmpaticaMissingReason = 'device_not_recording' | 'device_not_worn_correctly' | 'worn_during_motion' | 'worn_with_low_signal_quality' | 'walking_not_detected' | (string & {});
export interface EmpaticaBiomarkerItem<K extends EmpaticaBiomarkerKind> {
    readonly kind: K;
    readonly timestampUnixMs: number;
    readonly timestampIso: string;
    readonly participantFullId: string;
    readonly missingValueReason: EmpaticaMissingReason | undefined;
    /** Null is an explicitly blank cell. An absent optional column stays absent. Numeric-looking future fields stay strings in rawCells. */
    /** Classification/position encodings are not specified in the public tables: retain those cells as strings. Sleep stages have published numeric codes. */
    readonly values: Readonly<Partial<{
        [F in keyof (typeof empaticaBiomarkers)[K]]: (K extends 'sleep-detection' ? number : (typeof empaticaBiomarkers)[K][F] extends 'code' ? string : number) | null;
    }>>;
    readonly columns: readonly string[];
    readonly rawCells: readonly string[];
    readonly line: number;
}
/** Discriminated by kind even when decoding a heterogeneous worker stream. */
export type EmpaticaBiomarkerRow<K extends EmpaticaBiomarkerKind = EmpaticaBiomarkerKind> = K extends EmpaticaBiomarkerKind ? EmpaticaBiomarkerItem<K> : never;
/** Avro longs are bigint; source epochs are NEVER first rounded through Number. */
export interface EmbracePlusSeries {
    readonly timestampStart: bigint;
    readonly samplingFrequency: number;
    readonly values: readonly number[];
    readonly [extension: string]: unknown;
}
export interface EmbracePlusImuParams {
    readonly physicalMin: number;
    readonly physicalMax: number;
    readonly digitalMin: number;
    readonly digitalMax: number;
    readonly [extension: string]: unknown;
}
export interface EmbracePlusImu {
    readonly timestampStart: bigint;
    readonly samplingFrequency: number;
    readonly imuParams: EmbracePlusImuParams;
    readonly x: readonly number[];
    readonly y: readonly number[];
    readonly z: readonly number[];
    readonly [extension: string]: unknown;
}
export interface EmbracePlusRawData {
    readonly accelerometer?: EmbracePlusImu | null;
    readonly gyroscope?: EmbracePlusImu | null;
    /** Celsius. */ readonly temperature?: EmbracePlusSeries | null;
    /** microSiemens. */ readonly eda?: EmbracePlusSeries | null;
    /** nW in the public EmbracePlus manual; E4 BVP uses a different native representation. */ readonly bvp?: EmbracePlusSeries | null;
    /** Counts in intervals defined by samplingFrequency. */ readonly steps?: EmbracePlusSeries | null;
    readonly tags?: {
        readonly tagsTimeMicros: readonly bigint[];
        readonly [extension: string]: unknown;
    } | null;
    readonly systolicPeaks?: {
        readonly peaksTimeNanos: readonly bigint[];
        readonly [extension: string]: unknown;
    } | null;
    readonly [extension: string]: unknown;
}
/** Only the published sensor keys are asserted. Embedded writer schema controls firmware, enrollment, device and future metadata. */
export interface EmbracePlusRecord {
    readonly rawData: EmbracePlusRawData;
    readonly [nativeField: string]: unknown;
}
export type EmbracePlusSensor = 'accelerometer' | 'gyroscope' | 'temperature' | 'eda' | 'bvp' | 'steps' | 'tags' | 'systolicPeaks';
