import {readEmpaticaTable, type EmpaticaCsvOptions} from './files.js';
import {EmpaticaError,type EmpaticaCsvInput} from './models.js';
const daily=['participant_full_id','device_sn','date','timezone_offset_s','weekday'] as const;
/** Expected column spellings from public v2.7e tables. Study-dependent columns may be absent; new columns stay in native cells.
 * Reports retain strings: clocks, local dates, missing values and percentage/fraction conventions differ across report families. */
export const empaticaReportColumns={
  'actigraphy-report':[...daily,'daily_steps','locomotion_time_min','movement_time_min','pa_sedentary_min','pa_light_min','pa_moderate_min','pa_vigorous_min','non-sedentary_time_min','mvpa_min','left_arm_angle_90-180_degrees_time_min','right_arm_angle_90-180_degrees_time_min','m6min_met'],
  'autonomic-arousal-report':['participant_full_id','device_sn','autonomic_arousal_peak_time_unix','autonomic_arousal_peak_time_iso'],
  'extended-actigraphy-report':[...daily,'distance_km','calories_kcal'],
  'gait-features-report':[...daily,'walked_distance_km','walked_daily_steps','gait_speed_95th_centile_mps','step_time_mean_s','step_time_right_mean_s','step_time_left_mean_s','step_time_asymmetry_mean_s','step_length_mean_m','step_length_right_mean_m','step_length_left_mean_m','step_length_asymmetry_mean_m','stance_time_mean_s','stance_time_right_mean_s','stance_time_left_mean_s','stance_time_asymmetry_mean_s','swing_time_mean_s','swing_time_right_mean_s','swing_time_left_mean_s','swing_time_asymmetry_mean_s','double_support_in_gait_mean','initial_double_support_in_gait_mean','terminal_double_support_in_gait_mean','daily_walking_bouts'],
  'health-metrics-report':[...daily,
    'temperature_mean_celsius','temperature_std_celsius','temperature_p01_celsius','temperature_p25_celsius','temperature_p50_celsius','temperature_p75_celsius','temperature_p99_celsius','temperature_coverage_min',
    'pulse_rate_mean_bpm','pulse_rate_std_bpm','pulse_rate_p01_bpm','pulse_rate_p25_bpm','pulse_rate_p50_bpm','pulse_rate_p75_bpm','pulse_rate_p99_bpm','pulse_rate_coverage_min',
    'prv_rmssd_mean_ms','prv_rmssd_std_ms','prv_rmssd_p01_ms','prv_rmssd_p25_ms','prv_rmssd_p50_ms','prv_rmssd_p75_ms','prv_rmssd_p99_ms','prv_rmssd_coverage_min',
    'eda_scl_mean_usiemens','eda_scl_std_usiemens','eda_scl_p01_usiemens','eda_scl_p25_usiemens','eda_scl_p50_usiemens','eda_scl_p75_usiemens','eda_scl_p99_usiemens','eda_scl_coverage_min',
    'respiratory_rate_mean_brpm','respiratory_rate_std_brpm','respiratory_rate_p01_brpm','respiratory_rate_p25_brpm','respiratory_rate_p50_brpm','respiratory_rate_p75_brpm','respiratory_rate_p99_brpm','respiratory_rate_coverage_min',
    'spo2_mean_percentage','spo2_std_percentage','spo2_p01_percentage','spo2_p25_percentage','spo2_p50_percentage','spo2_p75_percentage','spo2_p99_percentage','spo2_coverage_min'],
  '6mwt-report':['participant_full_id','device_sn','timezone_offset_s','6mwt_start_time_unix','6mwt_start_time_iso','6mwt_stop_time_unix','6mwt_stop_time_iso','6mwt_steps','6mwt_gait_speed_mps','6mwt_distance_m','6mwt_PR_bpm'],
  'seizure-report':['participant_full_id','device_sn','seizure_time_unix','seizure_time_iso','type'],
  'sleep-report':['participant_full_id','device_sn','date','weekday','time_in_bed_start_time_unix','time_in_bed_start_time_iso','time_in_bed_stop_time_unix','time_in_bed_stop_time_iso','sleep_onset_latency_min','total_sleep_time_min','wake_after_sleep_onset_min','time_in_bed_duration_min','interruptions_count','wake_bouts','sleep_efficiency_percentage','sleep_fragmentation_percentage'],
  'wearing-detection-report':['participant_full_id','date_utc','weekday','device_worn_correctly_min','device_not_worn_correctly_min','device_not_recording_min','status','monitoring_start_date_utc','monitoring_end_date_utc'],
  demographics:['participant_full_id','year_of_birth','height_in_cm','weight_in_kg','sex_M/F'],
  metadata:['timestamp_unix','timestamp_iso','time_offset','timezone_location','mobile_platform','mobile_platform_version','mobile_app_version','algo_version','embrace_fw_version','cdp_version']
} as const;
for(const fields of Object.values(empaticaReportColumns))Object.freeze(fields);Object.freeze(empaticaReportColumns);
export type EmpaticaReportKind=keyof typeof empaticaReportColumns;
export interface EmpaticaReportItem<K extends EmpaticaReportKind> {
  readonly kind:K;
  /** Each occurrence is retained; duplicate columns do not overwrite one another. Absent fields are absent, blank values are ['']. */
  readonly fields:Readonly<Partial<{[F in (typeof empaticaReportColumns)[K][number]]:readonly string[]}>>;
  readonly columns:readonly string[];readonly rawCells:readonly string[];readonly line:number;
}
export type EmpaticaReportRow<K extends EmpaticaReportKind=EmpaticaReportKind>=K extends EmpaticaReportKind?EmpaticaReportItem<K>:never;
/** Explicit report kind, no filename guessing or vendor-derived diagnosis. Metadata/demographics also use this lossless cell view. */
export async function* readEmpaticaReport<K extends EmpaticaReportKind>(input:EmpaticaCsvInput,kind:K,options:EmpaticaCsvOptions={}):AsyncGenerator<EmpaticaReportRow<K>> {
  if(!Object.hasOwn(empaticaReportColumns,kind))throw new EmpaticaError('input');
  let columns:readonly string[]|undefined,indices=new Map<string,number[]>();
  for await(const event of readEmpaticaTable(input,options)){
    if(event.type==='header'){
      columns=event.columns;for(const [i,c]of columns.entries()){const existing=indices.get(c);if(existing)existing.push(i);else indices.set(c,[i]);}
      if(!empaticaReportColumns[kind].some(k=>indices.has(k)))throw new EmpaticaError('format');continue;
    }
    if(!columns)throw new EmpaticaError('format',event.lineStart);
    const fields:Record<string,readonly string[]>=Object.create(null);
    for(const name of empaticaReportColumns[kind]){const positions=indices.get(name);if(positions)fields[name]=positions.map(i=>event.cells[i]);}
    yield {kind,fields,columns,rawCells:event.cells,line:event.lineStart} as EmpaticaReportRow<K>;
  }
}
