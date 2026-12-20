/** Audited 2026-10-22 against Ultrahuman Vision public documentation. Example fields are optional/nullable; units and clocks are source-defined. */
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHrValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHr {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanHrValuesItem[] | null;
    readonly last_reading?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTempValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTemp {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanTempValuesItem[] | null;
    readonly last_reading?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHrvValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHrv {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanHrvValuesItem[] | null;
    readonly subtitle?: string | null;
    readonly avg?: number | null;
    readonly unit?: string | null;
    readonly trend_title?: string | null;
    readonly trend_direction?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanStepsValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSteps {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanStepsValuesItem[] | null;
    readonly subtitle?: string | null;
    readonly total?: number | null;
    readonly avg?: number | null;
    readonly unit?: string | null;
    readonly trend_title?: string | null;
    readonly trend_direction?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanNightRhrValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanNightRhr {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanNightRhrValuesItem[] | null;
    readonly subtitle?: string | null;
    readonly avg?: number | null;
    readonly unit?: string | null;
    readonly trend_title?: string | null;
    readonly trend_direction?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsQuickMetricsItem {
    readonly [field: string]: unknown;
    readonly title?: string | null;
    readonly display_text?: string | null;
    readonly unit?: unknown | null;
    readonly value?: number | null;
    readonly type?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsSleepStagesItem {
    readonly [field: string]: unknown;
    readonly title?: string | null;
    readonly type?: string | null;
    readonly percentage?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsSleepGraphDataItem {
    readonly [field: string]: unknown;
    readonly start?: number | null;
    readonly end?: number | null;
    readonly type?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsSleepGraph {
    readonly [field: string]: unknown;
    readonly data?: readonly UltrahumanSleepDetailsSleepGraphDataItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsMovementGraphDataItem {
    readonly [field: string]: unknown;
    readonly timestamp?: number | null;
    readonly type?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsMovementGraph {
    readonly [field: string]: unknown;
    readonly data?: readonly UltrahumanSleepDetailsMovementGraphDataItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsHrGraphDataItem {
    readonly [field: string]: unknown;
    readonly timestamp?: number | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsHrGraph {
    readonly [field: string]: unknown;
    readonly data?: readonly UltrahumanSleepDetailsHrGraphDataItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsHrvGraphDataItem {
    readonly [field: string]: unknown;
    readonly timestamp?: number | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsHrvGraph {
    readonly [field: string]: unknown;
    readonly data?: readonly UltrahumanSleepDetailsHrvGraphDataItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsSummaryItem {
    readonly [field: string]: unknown;
    readonly title?: string | null;
    readonly state?: string | null;
    readonly state_title?: string | null;
    readonly score?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetailsInsightsItem {
    readonly [field: string]: unknown;
    readonly icon_url?: string | null;
    readonly title?: string | null;
    readonly description?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepDetails {
    readonly [field: string]: unknown;
    readonly bedtime_start?: number | null;
    readonly bedtime_end?: number | null;
    readonly quick_metrics?: readonly UltrahumanSleepDetailsQuickMetricsItem[] | null;
    readonly sleep_stages?: readonly UltrahumanSleepDetailsSleepStagesItem[] | null;
    readonly sleep_graph?: UltrahumanSleepDetailsSleepGraph | null;
    readonly movement_graph?: UltrahumanSleepDetailsMovementGraph | null;
    readonly hr_graph?: UltrahumanSleepDetailsHrGraph | null;
    readonly hrv_graph?: UltrahumanSleepDetailsHrvGraph | null;
    readonly summary?: readonly UltrahumanSleepDetailsSummaryItem[] | null;
    readonly insights?: readonly UltrahumanSleepDetailsInsightsItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleep {
    readonly [field: string]: unknown;
    readonly score?: number | null;
    readonly is_processing_new_data?: boolean | null;
    readonly details?: UltrahumanSleepDetails | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanGlucoseValuesItem {
    readonly [field: string]: unknown;
    readonly timestamp?: number | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanGlucose {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanGlucoseValuesItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanMetabolicScore {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanGlucoseVariability {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanAverageGlucose {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHba1c {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTimeInTarget {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanRecoveryIndex {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly title?: string | null;
    readonly day_start_timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanMovementIndex {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly title?: string | null;
    readonly day_start_timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanVo2Max {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly title?: string | null;
    readonly day_start_timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepRhr {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly day_start_timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanAvgSleepHrv {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly day_start_timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSpo2ValuesItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSpo2 {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly values?: readonly UltrahumanSpo2ValuesItem[] | null;
    readonly subtitle?: string | null;
    readonly avg?: number | null;
    readonly unit?: string | null;
    readonly trend_title?: string | null;
    readonly trend_direction?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanActiveMinutes {
    readonly [field: string]: unknown;
    readonly title?: string | null;
    readonly day_start_timestamp?: number | null;
    readonly value?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepScore {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTotalSleep {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly display_text?: string | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanSleepEfficiency {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTimeInBed {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly display_text?: string | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanRemSleep {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly display_text?: string | null;
    readonly percentage?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanDeepSleep {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly display_text?: string | null;
    readonly percentage?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanLightSleep {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly display_text?: string | null;
    readonly percentage?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTemperatureDeviation {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHrDrop {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanRestorativeSleep {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanMovements {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanMorningAlertness {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanFullSleepCycles {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanTossesAndTurns {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanAverageBodyTemperature {
    readonly [field: string]: unknown;
    readonly day_start_timestamp?: number | null;
    readonly title?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanPpgRecordingsResponseDataRecordingsItemDeviceInfo {
    readonly [field: string]: unknown;
    readonly ring_mac?: string | null;
    readonly fw_version?: string | null;
    readonly platform?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanPpgRecordingsResponseDataRecordingsItem {
    readonly [field: string]: unknown;
    readonly session_id?: string | null;
    readonly status?: string | null;
    readonly created_at?: string | null;
    readonly completed_at?: unknown | null;
    readonly duration_seconds?: number | null;
    readonly sample_count?: number | null;
    readonly sampling_rate_hz?: number | null;
    readonly device_info?: UltrahumanPpgRecordingsResponseDataRecordingsItemDeviceInfo | null;
    readonly download_url?: string | null;
    readonly download_expires_at?: string | null;
    readonly file_size_bytes?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanPpgRecordingsResponseData {
    readonly [field: string]: unknown;
    readonly recordings?: readonly UltrahumanPpgRecordingsResponseDataRecordingsItem[] | null;
    readonly total_count?: number | null;
    readonly has_more?: boolean | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanPpgRecordingsResponse {
    readonly [field: string]: unknown;
    readonly data?: UltrahumanPpgRecordingsResponseData | null;
    readonly error?: unknown | null;
    readonly status?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanBloodReportsResponseDataItem {
    readonly [field: string]: unknown;
    readonly report_id?: number | string | null;
    readonly test_date?: string | null;
    readonly status?: string | null;
    readonly test_source?: string | null;
    readonly package_name?: unknown | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanBloodReportsResponse {
    readonly [field: string]: unknown;
    readonly data?: readonly UltrahumanBloodReportsResponseDataItem[] | null;
    readonly error?: unknown | null;
    readonly status?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanBloodReportResponseDataBiomarkersItem {
    readonly [field: string]: unknown;
    readonly marker_name?: string | null;
    readonly marker_identifier?: string | null;
    readonly value?: number | null;
    readonly unit?: string | null;
    readonly range_status?: string | null;
    readonly range_name?: string | null;
    readonly lower_bound?: number | null;
    readonly upper_bound?: unknown | null;
    readonly category?: unknown | null;
    readonly sample_collected_at?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanBloodReportResponseData {
    readonly [field: string]: unknown;
    readonly report_id?: number | string | null;
    readonly test_date?: string | null;
    readonly status?: string | null;
    readonly test_source?: string | null;
    readonly package_name?: string | null;
    readonly biomarkers?: readonly UltrahumanBloodReportResponseDataBiomarkersItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanBloodReportResponse {
    readonly [field: string]: unknown;
    readonly data?: UltrahumanBloodReportResponseData | null;
    readonly error?: unknown | null;
    readonly status?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseDataHome {
    readonly [field: string]: unknown;
    readonly mac_address?: string | null;
    readonly name?: string | null;
    readonly room_type?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseDataDateRange {
    readonly [field: string]: unknown;
    readonly start_epoch?: number | null;
    readonly end_epoch?: number | null;
    readonly timezone?: string | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseDataMetricsItemDataItem {
    readonly [field: string]: unknown;
    readonly value?: number | null;
    readonly timestamp?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseDataMetricsItemSummary {
    readonly [field: string]: unknown;
    readonly count?: number | null;
    readonly average?: number | null;
    readonly min?: number | null;
    readonly max?: number | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseDataMetricsItem {
    readonly [field: string]: unknown;
    readonly type?: string | null;
    readonly title?: string | null;
    readonly unit?: string | null;
    readonly data?: readonly UltrahumanHomeMetricsResponseDataMetricsItemDataItem[] | null;
    readonly summary?: UltrahumanHomeMetricsResponseDataMetricsItemSummary | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponseData {
    readonly [field: string]: unknown;
    readonly home?: UltrahumanHomeMetricsResponseDataHome | null;
    readonly date_range?: UltrahumanHomeMetricsResponseDataDateRange | null;
    readonly metrics?: readonly UltrahumanHomeMetricsResponseDataMetricsItem[] | null;
}
/** Expected fields from the vendor's public example, not a complete runtime schema. Future fields remain unknown. */
export interface UltrahumanHomeMetricsResponse {
    readonly [field: string]: unknown;
    readonly data?: UltrahumanHomeMetricsResponseData | null;
    readonly error?: unknown | null;
    readonly status?: number | null;
}
export interface UltrahumanMetricShapes {
    readonly hr: UltrahumanHr;
    readonly temp: UltrahumanTemp;
    readonly hrv: UltrahumanHrv;
    readonly steps: UltrahumanSteps;
    readonly motion: Readonly<Record<string, unknown>>;
    readonly night_rhr: UltrahumanNightRhr;
    readonly sleep: UltrahumanSleep;
    readonly recovery: Readonly<Record<string, unknown>>;
    readonly glucose: UltrahumanGlucose;
    readonly metabolic_score: UltrahumanMetabolicScore;
    readonly glucose_variability: UltrahumanGlucoseVariability;
    readonly average_glucose: UltrahumanAverageGlucose;
    readonly hba1c: UltrahumanHba1c;
    readonly time_in_target: UltrahumanTimeInTarget;
    readonly recovery_index: UltrahumanRecoveryIndex;
    readonly movement_index: UltrahumanMovementIndex;
    readonly vo2_max: UltrahumanVo2Max;
    readonly sleep_rhr: UltrahumanSleepRhr;
    readonly avg_sleep_hrv: UltrahumanAvgSleepHrv;
    readonly spo2: UltrahumanSpo2;
    readonly active_minutes: UltrahumanActiveMinutes;
    readonly sleep_score: UltrahumanSleepScore;
    readonly total_sleep: UltrahumanTotalSleep;
    readonly sleep_efficiency: UltrahumanSleepEfficiency;
    readonly time_in_bed: UltrahumanTimeInBed;
    readonly rem_sleep: UltrahumanRemSleep;
    readonly deep_sleep: UltrahumanDeepSleep;
    readonly light_sleep: UltrahumanLightSleep;
    readonly temperature_deviation: UltrahumanTemperatureDeviation;
    readonly hr_drop: UltrahumanHrDrop;
    readonly restorative_sleep: UltrahumanRestorativeSleep;
    readonly movements: UltrahumanMovements;
    readonly morning_alertness: UltrahumanMorningAlertness;
    readonly full_sleep_cycles: UltrahumanFullSleepCycles;
    readonly tosses_and_turns: UltrahumanTossesAndTurns;
    readonly average_body_temperature: UltrahumanAverageBodyTemperature;
}
export type UltrahumanMetricType = keyof UltrahumanMetricShapes;
export type UltrahumanMetric<K extends string = string> = K extends unknown ? {
    readonly [field: string]: unknown;
    readonly type: K;
    readonly object: K extends UltrahumanMetricType ? UltrahumanMetricShapes[K] : Readonly<Record<string, unknown>>;
} : never;
export interface UltrahumanDailyResponse {
    readonly [field: string]: unknown;
    readonly data: {
        readonly [field: string]: unknown;
        readonly metrics: Readonly<Record<string, readonly UltrahumanMetric[]>>;
    };
    readonly error: unknown;
    readonly status: number;
}
export interface UltrahumanMetricSelection<K extends UltrahumanMetricType> {
    readonly types: readonly K[];
    readonly days: Readonly<Record<string, readonly UltrahumanMetric<K>[]>>;
}
/** The OAuth user_info and metrics response bodies are not specified in the public OAuth page. No personal-endpoint envelope is asserted for them. */
export type UltrahumanOAuthResource = Readonly<Record<string, unknown>>;
