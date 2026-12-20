import type {BinaryFileSource} from '../../files/binary.js';
/** Errors contain codes/positions only; never participant IDs, paths or sensor values. */
export class EmpaticaError extends Error {
  constructor(readonly code: 'input'|'format'|'capacity'|'aborted'|'busy'|'closed'|'ownership'|'source'|'empty', readonly line = 0) {super(`Empatica: ${code} (${line})`); this.name = 'EmpaticaError';}
}
export type E4Kind = 'ACC'|'BVP'|'EDA'|'TEMP'|'HR'|'IBI';
export interface E4Header<K extends E4Kind = E4Kind> {
  readonly kind: K;
  /** UTC Unix seconds; original decimal spelling stays in rawRows. */
  readonly timestampStartSeconds: number;
  /** Absent for irregular IBI detections. Never inferred from a nominal model rate. */
  readonly sampleRateHz: K extends 'IBI' ? undefined : number;
  readonly rawRows: readonly (readonly string[])[];
}
export interface E4SampleBatch<K extends Exclude<E4Kind, 'IBI'> = Exclude<E4Kind, 'IBI'>> {
  readonly type: 'samples'; readonly kind: K; readonly header: E4Header<K>; readonly firstSampleIndex: number;
  /** Interleaved x/y/z native ADC counts for ACC; otherwise scalar native values. No silent filtering/scaling. */
  readonly values: K extends 'ACC' ? Int32Array : Float64Array;
  readonly channels: K extends 'ACC' ? readonly ['x','y','z'] : readonly ['value'];
  readonly unit: K extends 'ACC' ? 'ADC-count' : K extends 'EDA' ? 'uS' : K extends 'TEMP' ? 'degC' : K extends 'HR' ? 'bpm' : 'vendor-BVP';
  readonly rawRows: readonly (readonly string[])[];
}
export interface E4IbiBatch {
  readonly type: 'intervals'; readonly kind: 'IBI'; readonly header: E4Header<'IBI'>;
  readonly firstDetectionIndex: number;
  readonly detections: readonly {readonly offsetSeconds: number; readonly intervalSeconds: number}[];
  readonly rawRows: readonly (readonly string[])[];
}
export type E4Batch<K extends E4Kind = E4Kind> = K extends 'IBI' ? E4IbiBatch : E4SampleBatch<Extract<K, Exclude<E4Kind, 'IBI'>>>;
export type EmpaticaCsvInput = string | Uint8Array | Blob | BinaryFileSource | AsyncIterable<Uint8Array>;

/** Public v2.7e data-access manual, not a claim that every study enables every field. */
export const empaticaBiomarkers = {
  'accelerometers-std': {accelerometers_std_g:'g'},
  'actigraphy-counts': {count_x_axis:'count',count_y_axis:'count',count_z_axis:'count',vector_magnitude:'count'},
  'activity-classification': {activity_class:'code'},
  'activity-counts': {activity_counts:'count'},
  'activity-intensity': {activity_intensity:'code'},
  'body-position': {body_position_left:'code',body_position_right:'code'},
  'double-support': {double_support_in_gait:'%',initial_double_support_in_gait:'%',terminal_double_support_in_gait:'%'},
  eda: {eda_scl_usiemens:'uS'}, 'gait-speed': {gait_speed_mps:'m/s'},
  mets: {met:'MET'}, prv: {prv_rmssd_ms:'ms'}, 'pulse-rate': {pulse_rate_bpm:'bpm'},
  'respiratory-rate': {respiratory_rate_brpm:'breaths/min'}, 'sleep-detection': {sleep_detection_stage:'code'}, spo2: {spo2_percentage:'%'},
  'stance-time': {stance_time_s:'s',stance_time_right_s:'s',stance_time_left_s:'s'},
  'stance-time-asymmetry': {stance_time_asymmetry_s:'s'}, 'step-counts': {step_counts:'count'},
  'step-length': {step_length_m:'m',step_length_right_m:'m',step_length_left_m:'m'}, 'step-length-asymmetry': {step_length_asymmetry_m:'m'},
  /** The manual spells the right/left time columns *_m; its unit is seconds. These keys intentionally match the source. */
  'step-time': {step_time_s:'s',step_time_right_m:'s',step_time_left_m:'s'},
  'step-time-asymmetry': {step_time_asymmetry_s:'s'}, 'step-time-std': {step_time_std_s:'s'}, 'step-time-variance': {step_time_variance_s:'s2'},
  'stride-length': {stride_length_m:'m'}, 'stride-time': {stride_time_s:'s'},
  'swing-time': {swing_time_s:'s',swing_time_right_s:'s',swing_time_left_s:'s'}, 'swing-time-asymmetry': {swing_time_asymmetry_s:'s'},
  temperature: {temperature_celsius:'degC'}, 'wearing-detection': {wearing_detection_percentage:'%'}
} as const;
// Freeze nested public configuration so one consumer cannot silently change another reader's units/field inventory.
for (const spec of Object.values(empaticaBiomarkers)) Object.freeze(spec);
Object.freeze(empaticaBiomarkers);
export type EmpaticaBiomarkerKind = keyof typeof empaticaBiomarkers;
export type EmpaticaMissingReason = 'device_not_recording'|'device_not_worn_correctly'|'worn_during_motion'|'worn_with_low_signal_quality'|'walking_not_detected'|(string & {});
export interface EmpaticaBiomarkerItem<K extends EmpaticaBiomarkerKind> {
  readonly kind: K; readonly timestampUnixMs: number; readonly timestampIso: string; readonly participantFullId: string;
  readonly missingValueReason: EmpaticaMissingReason | undefined;
  /** Null is an explicitly blank cell. An absent optional column stays absent. Numeric-looking future fields stay strings in rawCells. */
  /** Classification/position encodings are not specified in the public tables: retain those cells as strings. Sleep stages have published numeric codes. */
  readonly values: Readonly<Partial<{[F in keyof (typeof empaticaBiomarkers)[K]]: (K extends 'sleep-detection' ? number : (typeof empaticaBiomarkers)[K][F] extends 'code' ? string : number) | null}>>;
  readonly columns: readonly string[]; readonly rawCells: readonly string[]; readonly line: number;
}
/** Discriminated by kind even when decoding a heterogeneous worker stream. */
export type EmpaticaBiomarkerRow<K extends EmpaticaBiomarkerKind = EmpaticaBiomarkerKind> = K extends EmpaticaBiomarkerKind ? EmpaticaBiomarkerItem<K> : never;
/** Avro longs are bigint; source epochs are NEVER first rounded through Number. */
export interface EmbracePlusSeries {
  readonly timestampStart: bigint; readonly samplingFrequency: number; readonly values: readonly number[];
  readonly [extension: string]: unknown;
}
export interface EmbracePlusImuParams {
  readonly physicalMin: number; readonly physicalMax: number; readonly digitalMin: number; readonly digitalMax: number;
  readonly [extension: string]: unknown;
}
export interface EmbracePlusImu {
  readonly timestampStart: bigint; readonly samplingFrequency: number; readonly imuParams: EmbracePlusImuParams;
  readonly x: readonly number[]; readonly y: readonly number[]; readonly z: readonly number[]; readonly [extension: string]: unknown;
}
export interface EmbracePlusRawData {
  readonly accelerometer?: EmbracePlusImu | null; readonly gyroscope?: EmbracePlusImu | null;
  /** Celsius. */ readonly temperature?: EmbracePlusSeries | null;
  /** microSiemens. */ readonly eda?: EmbracePlusSeries | null;
  /** nW in the public EmbracePlus manual; E4 BVP uses a different native representation. */ readonly bvp?: EmbracePlusSeries | null;
  /** Counts in intervals defined by samplingFrequency. */ readonly steps?: EmbracePlusSeries | null;
  readonly tags?: {readonly tagsTimeMicros: readonly bigint[]; readonly [extension: string]: unknown} | null;
  readonly systolicPeaks?: {readonly peaksTimeNanos: readonly bigint[]; readonly [extension: string]: unknown} | null;
  readonly [extension: string]: unknown;
}
/** Only the published sensor keys are asserted. Embedded writer schema controls firmware, enrollment, device and future metadata. */
export interface EmbracePlusRecord {readonly rawData: EmbracePlusRawData; readonly [nativeField: string]: unknown;}
export type EmbracePlusSensor='accelerometer'|'gyroscope'|'temperature'|'eda'|'bvp'|'steps'|'tags'|'systolicPeaks';
