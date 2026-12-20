/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://cloud.ouraring.com/v2/docs

 */
/** Native schema Array_Union_float__NoneType__Bits64_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireArray_Union_float__NoneType__Bits64_ = readonly ((number | null))[];
/** Native schema CreateWebhookSubscriptionRequest. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireCreateWebhookSubscriptionRequest = {
    readonly [field: string]: unknown;
    /** Native callback url field; preserve its source meaning. */
    readonly "callback_url": string;
    /** Native verification token field; preserve its source meaning. */
    readonly "verification_token": string;
    /** Native event type field; preserve its source meaning. */
    readonly "event_type": OuraWireWebhookOperation;
    /** Native data type field; preserve its source meaning. */
    readonly "data_type": OuraWireExtApiV2DataType;
};
/** Native schema DailyResilienceModel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireDailyResilienceModel = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native date representation. */
    readonly "day": string;
    /** Native contributors field; preserve its source meaning. */
    readonly "contributors": OuraWireResilienceContributors;
    /** Native level field; preserve its source meaning. */
    readonly "level": OuraWireLongTermResilienceLevel;
};
/** Native schema EnhancedTagModel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireEnhancedTagModel = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** May be null. */
    readonly "tag_type_code"?: (string | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time": OuraWireLocalDateTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "end_time"?: (OuraWireLocalDateTime | null);
    /** Native date representation. */
    readonly "start_day": string;
    /** May be null. */
    readonly "end_day"?: (string | null);
    /** May be null. */
    readonly "comment"?: (string | null);
    /** May be null. */
    readonly "custom_name"?: (string | null);
};
/** Native schema ExtApiV2DataType. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireExtApiV2DataType = "tag" | "enhanced_tag" | "workout" | "session" | "sleep" | "daily_sleep" | "daily_readiness" | "daily_activity" | "daily_spo2" | "sleep_time" | "rest_mode_period" | "ring_configuration" | "daily_stress" | "daily_cardiovascular_age" | "daily_resilience" | "vo2_max" | (string & {});
/** Native schema HTTPValidationError. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireHTTPValidationError = {
    readonly [field: string]: unknown;
    /** Native detail field; preserve its source meaning. */
    readonly "detail"?: readonly (OuraWireValidationError)[];
};
/** Native schema ISODate. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireISODate = string;
/** Native schema LocalDateTime. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireLocalDateTime = string;
/** Native schema LocalizedDateTime. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireLocalizedDateTime = string;
/** Native schema LongTermResilienceLevel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireLongTermResilienceLevel = "limited" | "adequate" | "solid" | "strong" | "exceptional" | (string & {});
/** Native schema MultiDocumentResponseDict. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponseDict = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly ({
        readonly [field: string]: unknown;
    })[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_DailyResilienceModel_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_DailyResilienceModel_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWireDailyResilienceModel)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_EnhancedTagModel_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_EnhancedTagModel_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWireEnhancedTagModel)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailyActivity_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailyActivity_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailyActivity)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailyCardiovascularAge_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailyCardiovascularAge_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailyCardiovascularAge)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailyReadiness_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailyReadiness_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailyReadiness)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailySleep_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailySleep_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailySleep)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailySpO2_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailySpO2_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailySpO2)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicDailyStress_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicDailyStress_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicDailyStress)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicModifiedSleepModel_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicModifiedSleepModel_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicModifiedSleepModel)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicRestModePeriod_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicRestModePeriod_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicRestModePeriod)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicRingConfiguration_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicRingConfiguration_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicRingConfiguration)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicSession_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicSession_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicSession)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicSleepTime_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicSleepTime_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicSleepTime)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicVO2Max_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicVO2Max_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicVO2Max)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_PublicWorkout_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_PublicWorkout_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicWorkout)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema MultiDocumentResponse_TagModel_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireMultiDocumentResponse_TagModel_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWireTagModel)[];
    /** May be null. */
    readonly "next_token": (string | null);
};
/** Native schema PersonalInfoResponse. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePersonalInfoResponse = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** May be null. */
    readonly "age"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "weight"?: (number | null);
    /** May be null. */
    readonly "height"?: (number | null);
    /** May be null. */
    readonly "biological_sex"?: (string | null);
    /** May be null. */
    readonly "email"?: (string | null);
};
/** Native schema PublicActivityContributors. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicActivityContributors = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "meet_daily_targets"?: (number | `${bigint}` | null);
    /** Documented units/context: hour. May be null. */
    readonly "move_every_hour"?: (number | `${bigint}` | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "recovery_time"?: (number | `${bigint}` | null);
    /** Documented units/context: hour. May be null. */
    readonly "stay_active"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "training_frequency"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "training_volume"?: (number | `${bigint}` | null);
};
/** Native schema PublicDailyActivity. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailyActivity = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Documented units/context: kilocalorie. */
    readonly "active_calories": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "average_met_minutes": number;
    /** Documented units/context: minute. May be null. */
    readonly "class_5_min"?: (string | null);
    /** Native contributors field; preserve its source meaning. */
    readonly "contributors": OuraWirePublicActivityContributors;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Native equivalent walking distance field; preserve its source meaning. */
    readonly "equivalent_walking_distance": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "high_activity_met_minutes": number | `${bigint}`;
    /** Documented units/context: second, minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "high_activity_time": number | `${bigint}`;
    /** Native inactivity alerts field; preserve its source meaning. */
    readonly "inactivity_alerts": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "low_activity_met_minutes": number | `${bigint}`;
    /** Documented units/context: second, minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "low_activity_time": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "medium_activity_met_minutes": number | `${bigint}`;
    /** Documented units/context: second, minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "medium_activity_time": number | `${bigint}`;
    /** Native met field; preserve its source meaning. */
    readonly "met": OuraWirePublicSample;
    /** Native meters to target field; preserve its source meaning. */
    readonly "meters_to_target": number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "non_wear_time": number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "resting_time": number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "score"?: (number | `${bigint}` | null);
    /** Documented units/context: minute. */
    readonly "sedentary_met_minutes": number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sedentary_time": number | `${bigint}`;
    /** Native steps field; preserve its source meaning. */
    readonly "steps": number | `${bigint}`;
    /** Documented units/context: kilocalorie. */
    readonly "target_calories": number | `${bigint}`;
    /** Native target meters field; preserve its source meaning. */
    readonly "target_meters": number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
    /** Documented units/context: kilocalorie. */
    readonly "total_calories": number | `${bigint}`;
};
/** Native schema PublicDailyCardiovascularAge. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailyCardiovascularAge = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** May be null. */
    readonly "pulse_wave_velocity"?: (number | null);
    /** May be null. */
    readonly "vascular_age"?: (number | `${bigint}` | null);
};
/** Native schema PublicDailyReadiness. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailyReadiness = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native contributors field; preserve its source meaning. */
    readonly "contributors": OuraWirePublicReadinessContributors;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "score"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "temperature_deviation"?: (number | null);
    /** May be null. */
    readonly "temperature_trend_deviation"?: (number | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
};
/** Native schema PublicDailySleep. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailySleep = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native contributors field; preserve its source meaning. */
    readonly "contributors": OuraWirePublicSleepContributors;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "score"?: (number | `${bigint}` | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
};
/** Native schema PublicDailySpO2. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailySpO2 = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** May be null. */
    readonly "breathing_disturbance_index"?: (number | `${bigint}` | null);
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** May be null. */
    readonly "spo2_percentage"?: (OuraWirePublicSpo2AggregatedValues | null);
};
/** Native schema PublicDailyStress. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailyStress = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** May be null. */
    readonly "day_summary"?: (OuraWirePublicDailyStressSummary | null);
    /** Documented units/context: second. May be null. */
    readonly "recovery_high"?: (number | `${bigint}` | null);
    /** Documented units/context: second. May be null. */
    readonly "stress_high"?: (number | `${bigint}` | null);
};
/** Native schema PublicDailyStressSummary. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicDailyStressSummary = "restored" | "normal" | "stressful" | (string & {});
/** Native schema PublicHeartRateRow. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicHeartRateRow = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireUtcDateTime;
    /** Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp_unix": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "bpm": number | `${bigint}`;
    /** Native source field; preserve its source meaning. */
    readonly "source": OuraWirePublicHeartRateSource;
};
/** Native schema PublicHeartRateSource. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicHeartRateSource = "awake" | "workout" | "rest" | "sleep" | "live" | "session" | (string & {});
/** Native schema PublicModifiedSleepModel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicModifiedSleepModel = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Documented units/context: minute. May be null. */
    readonly "average_breath"?: (number | null);
    /** Documented units/context: second, minute. May be null. */
    readonly "average_heart_rate"?: (number | null);
    /** May be null. */
    readonly "average_hrv"?: (number | `${bigint}` | null);
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "awake_time"?: (number | `${bigint}` | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bedtime_end": OuraWireLocalizedDateTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bedtime_start": OuraWireLocalizedDateTime;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Documented units/context: second. May be null. */
    readonly "deep_sleep_duration"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "efficiency"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "heart_rate"?: (OuraWirePublicSample | null);
    /** May be null. */
    readonly "hrv"?: (OuraWirePublicSample | null);
    /** Documented units/context: second. May be null. */
    readonly "latency"?: (number | `${bigint}` | null);
    /** Documented units/context: second. May be null. */
    readonly "light_sleep_duration"?: (number | `${bigint}` | null);
    /** Native low battery alert field; preserve its source meaning. */
    readonly "low_battery_alert": boolean;
    /** Documented units/context: second, minute. May be null. */
    readonly "lowest_heart_rate"?: (number | `${bigint}` | null);
    /** Documented units/context: second. May be null. */
    readonly "movement_30_sec"?: (string | null);
    /** Native period field; preserve its source meaning. */
    readonly "period": number | `${bigint}`;
    /** May be null. */
    readonly "readiness"?: (OuraWirePublicReadiness | null);
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "readiness_score_delta"?: (number | `${bigint}` | null);
    /** Documented units/context: second. May be null. */
    readonly "rem_sleep_duration"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "restless_periods"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "sleep_algorithm_version"?: (OuraWirePublicSleepAlgorithmVersion | null);
    /** May be null. */
    readonly "sleep_analysis_reason"?: (OuraWirePublicSleepAnalysisReason | null);
    /** Documented units/context: second. May be null. */
    readonly "sleep_phase_30_sec"?: (string | null);
    /** Documented units/context: minute. May be null. */
    readonly "sleep_phase_5_min"?: (string | null);
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "sleep_score_delta"?: (number | `${bigint}` | null);
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_in_bed": number | `${bigint}`;
    /** Documented units/context: second. May be null. */
    readonly "total_sleep_duration"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "type"?: (OuraWirePublicSleepType | null);
    /** May be null. */
    readonly "ring_id"?: (string | null);
    /** Documented units/context: minute. May be null. */
    readonly "app_sleep_phase_5_min"?: (string | null);
};
/** Native schema PublicMomentMood. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicMomentMood = "bad" | "worse" | "same" | "good" | "great" | (string & {});
/** Native schema PublicMomentType. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicMomentType = "breathing" | "meditation" | "nap" | "relaxation" | "rest" | "body_status" | (string & {});
/** Native schema PublicReadiness. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicReadiness = {
    readonly [field: string]: unknown;
    /** Native contributors field; preserve its source meaning. */
    readonly "contributors": OuraWirePublicReadinessContributors;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "score"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "temperature_deviation"?: (number | null);
    /** May be null. */
    readonly "temperature_trend_deviation"?: (number | null);
};
/** Native schema PublicReadinessContributors. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicReadinessContributors = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "activity_balance"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "body_temperature"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "hrv_balance"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "previous_day_activity"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "previous_night"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "recovery_index"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "resting_heart_rate"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "sleep_balance"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "sleep_regularity"?: (number | `${bigint}` | null);
};
/** Native schema PublicRestModeEpisode. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRestModeEpisode = {
    readonly [field: string]: unknown;
    /** Native tags field; preserve its source meaning. */
    readonly "tags": readonly (string)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
};
/** Native schema PublicRestModePeriod. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRestModePeriod = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** May be null. */
    readonly "end_day"?: (OuraWireISODate | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "end_time"?: (OuraWireLocalizedDateTime | null);
    /** Native episodes field; preserve its source meaning. */
    readonly "episodes": readonly (OuraWirePublicRestModeEpisode)[];
    /** Native start day field; preserve its source meaning. */
    readonly "start_day": OuraWireISODate;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "start_time"?: (OuraWireLocalizedDateTime | null);
};
/** Native schema PublicRingBatteryLevelRow. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRingBatteryLevelRow = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireUtcDateTime;
    /** Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp_unix": number | `${bigint}`;
    /** May be null. */
    readonly "charging"?: (boolean | null);
    /** May be null. */
    readonly "in_charger"?: (boolean | null);
    /** Native level field; preserve its source meaning. */
    readonly "level": number | `${bigint}`;
};
/** Native schema PublicRingColor. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRingColor = "brushed_silver" | "glossy_black" | "glossy_gold" | "glossy_white" | "gucci" | "matt_gold" | "rose" | "silver" | "stealth_black" | "titanium" | "titanium_and_gold" | "cloud" | "petal" | "midnight" | "tide" | "deep_rose" | (string & {});
/** Native schema PublicRingConfiguration. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRingConfiguration = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** May be null. */
    readonly "color"?: (OuraWirePublicRingColor | null);
    /** May be null. */
    readonly "design"?: (OuraWirePublicRingDesign | null);
    /** May be null. */
    readonly "firmware_version"?: (string | null);
    /** May be null. */
    readonly "hardware_type"?: (OuraWirePublicRingHardwareType | null);
    /** May be null. */
    readonly "set_up_at"?: (OuraWireUtcDateTime | null);
    /** May be null. */
    readonly "size"?: (number | `${bigint}` | null);
};
/** Native schema PublicRingDesign. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRingDesign = "heritage" | "balance" | "balance_diamond" | "horizon" | "ceramic" | (string & {});
/** Native schema PublicRingHardwareType. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicRingHardwareType = "gen1" | "gen2" | "gen2m" | "gen3" | "gen4" | "or5" | (string & {});
/** Native schema PublicSample. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSample = {
    readonly [field: string]: unknown;
    /** Documented units/context: second. */
    readonly "interval": number;
    /** Native items field; preserve its source meaning. */
    readonly "items": OuraWireArray_Union_float__NoneType__Bits64_;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
};
/** Native schema PublicSession. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSession = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_datetime": OuraWireLocalizedDateTime;
    /** May be null. */
    readonly "heart_rate"?: (OuraWirePublicSample | null);
    /** May be null. */
    readonly "heart_rate_variability"?: (OuraWirePublicSample | null);
    /** May be null. */
    readonly "mood"?: (OuraWirePublicMomentMood | null);
    /** May be null. */
    readonly "motion_count"?: (OuraWirePublicSample | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_datetime": OuraWireLocalizedDateTime;
    /** Native type field; preserve its source meaning. */
    readonly "type": OuraWirePublicMomentType;
};
/** Native schema PublicSleepAlgorithmVersion. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepAlgorithmVersion = "v1" | "v2" | (string & {});
/** Native schema PublicSleepAnalysisReason. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepAnalysisReason = "foreground_sleep_analysis" | "bedtime_edit" | "background_sleep_analysis" | "background_created_foreground_updated" | (string & {});
/** Native schema PublicSleepContributors. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepContributors = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "deep_sleep"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "efficiency"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "latency"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "rem_sleep"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "restfulness"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "timing"?: (number | `${bigint}` | null);
    /** May be null. */
    readonly "total_sleep"?: (number | `${bigint}` | null);
};
/** Native schema PublicSleepTime. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepTime = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "optimal_bedtime"?: (OuraWirePublicSleepTimeWindow | null);
    /** May be null. */
    readonly "recommendation"?: (OuraWirePublicSleepTimeRecommendation | null);
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "status"?: (OuraWirePublicSleepTimeStatus | null);
};
/** Native schema PublicSleepTimeRecommendation. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepTimeRecommendation = "improve_efficiency" | "earlier_bedtime" | "later_bedtime" | "earlier_wake_up_time" | "later_wake_up_time" | "follow_optimal_bedtime" | (string & {});
/** Native schema PublicSleepTimeStatus. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepTimeStatus = "not_enough_nights" | "not_enough_recent_nights" | "bad_sleep_quality" | "only_recommended_found" | "optimal_found" | (string & {});
/** Native schema PublicSleepTimeWindow. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepTimeWindow = {
    readonly [field: string]: unknown;
    /** Documented units/context: second. */
    readonly "day_tz": number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "end_offset": number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "start_offset": number | `${bigint}`;
};
/** Native schema PublicSleepType. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSleepType = "deleted" | "sleep" | "long_sleep" | "late_nap" | "rest" | (string & {});
/** Native schema PublicSpo2AggregatedValues. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicSpo2AggregatedValues = {
    readonly [field: string]: unknown;
    /** Native average field; preserve its source meaning. */
    readonly "average": number;
};
/** Native schema PublicVO2Max. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicVO2Max = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalizedDateTime;
    /** Native vo2 max field; preserve its source meaning. */
    readonly "vo2_max": number | `${bigint}`;
};
/** Native schema PublicWorkout. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicWorkout = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native activity field; preserve its source meaning. */
    readonly "activity": string;
    /** Documented units/context: kilocalorie. May be null. */
    readonly "calories"?: (number | null);
    /** Native day field; preserve its source meaning. */
    readonly "day": OuraWireISODate;
    /** May be null. */
    readonly "distance"?: (number | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_datetime": OuraWireLocalizedDateTime;
    /** Native intensity field; preserve its source meaning. */
    readonly "intensity": OuraWirePublicWorkoutIntensity;
    /** May be null. */
    readonly "label"?: (string | null);
    /** Native source field; preserve its source meaning. */
    readonly "source": OuraWirePublicWorkoutSource;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_datetime": OuraWireLocalizedDateTime;
};
/** Native schema PublicWorkoutIntensity. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicWorkoutIntensity = "easy" | "moderate" | "hard" | (string & {});
/** Native schema PublicWorkoutSource. @see https://cloud.ouraring.com/v2/docs */
export type OuraWirePublicWorkoutSource = "manual" | "autodetected" | "confirmed" | "workout_heart_rate" | "live_third_party_heart_rate" | "live_oura_heart_rate" | (string & {});
/** Native schema ResilienceContributors. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireResilienceContributors = {
    readonly [field: string]: unknown;
    /** Native sleep recovery field; preserve its source meaning. */
    readonly "sleep_recovery": number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "daytime_recovery": number;
    /** Native stress field; preserve its source meaning. */
    readonly "stress": number;
};
/** Native schema TagModel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireTagModel = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native date representation. */
    readonly "day": string;
    /** May be null. */
    readonly "text": (string | null);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp": OuraWireLocalDateTime;
    /** Native tags field; preserve its source meaning. */
    readonly "tags": readonly (string)[];
};
/** Native schema TimeSeriesResponseDict. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireTimeSeriesResponseDict = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly ({
        readonly [field: string]: unknown;
    })[];
    /** May be null. */
    readonly "next_token"?: (string | null);
};
/** Native schema TimeSeriesResponse_PublicHeartRateRow_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireTimeSeriesResponse_PublicHeartRateRow_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicHeartRateRow)[];
    /** May be null. */
    readonly "next_token"?: (string | null);
};
/** Native schema TimeSeriesResponse_PublicRingBatteryLevelRow_. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireTimeSeriesResponse_PublicRingBatteryLevelRow_ = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data": readonly (OuraWirePublicRingBatteryLevelRow)[];
    /** May be null. */
    readonly "next_token"?: (string | null);
};
/** Native schema UpdateWebhookSubscriptionRequest. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireUpdateWebhookSubscriptionRequest = {
    readonly [field: string]: unknown;
    /** Native verification token field; preserve its source meaning. */
    readonly "verification_token": string;
    /** May be null. */
    readonly "callback_url"?: (string | null);
    /** May be null. */
    readonly "event_type"?: (OuraWireWebhookOperation | null);
    /** May be null. */
    readonly "data_type"?: (OuraWireExtApiV2DataType | null);
};
/** Native schema UtcDateTime. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireUtcDateTime = string;
/** Native schema ValidationError. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireValidationError = {
    readonly [field: string]: unknown;
    /** Native loc field; preserve its source meaning. */
    readonly "loc": readonly ((string | number | `${bigint}`))[];
    /** Native msg field; preserve its source meaning. */
    readonly "msg": string;
    /** Native type field; preserve its source meaning. */
    readonly "type": string;
    /** Native input field; preserve its source meaning. */
    readonly "input"?: unknown;
    /** Native ctx field; preserve its source meaning. */
    readonly "ctx"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema WebhookOperation. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireWebhookOperation = "create" | "update" | "delete" | (string & {});
/** Native schema WebhookSubscriptionModel. @see https://cloud.ouraring.com/v2/docs */
export type OuraWireWebhookSubscriptionModel = {
    readonly [field: string]: unknown;
    /** Native uuid4 representation. */
    readonly "id": string;
    /** Native callback url field; preserve its source meaning. */
    readonly "callback_url": string;
    /** Native event type field; preserve its source meaning. */
    readonly "event_type": OuraWireWebhookOperation;
    /** Native data type field; preserve its source meaning. */
    readonly "data_type": OuraWireExtApiV2DataType;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "expiration_time": string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface OuraWireModels {
    readonly "Array_Union_float__NoneType__Bits64_": OuraWireArray_Union_float__NoneType__Bits64_;
    readonly "CreateWebhookSubscriptionRequest": OuraWireCreateWebhookSubscriptionRequest;
    readonly "DailyResilienceModel": OuraWireDailyResilienceModel;
    readonly "EnhancedTagModel": OuraWireEnhancedTagModel;
    readonly "ExtApiV2DataType": OuraWireExtApiV2DataType;
    readonly "HTTPValidationError": OuraWireHTTPValidationError;
    readonly "ISODate": OuraWireISODate;
    readonly "LocalDateTime": OuraWireLocalDateTime;
    readonly "LocalizedDateTime": OuraWireLocalizedDateTime;
    readonly "LongTermResilienceLevel": OuraWireLongTermResilienceLevel;
    readonly "MultiDocumentResponseDict": OuraWireMultiDocumentResponseDict;
    readonly "MultiDocumentResponse_DailyResilienceModel_": OuraWireMultiDocumentResponse_DailyResilienceModel_;
    readonly "MultiDocumentResponse_EnhancedTagModel_": OuraWireMultiDocumentResponse_EnhancedTagModel_;
    readonly "MultiDocumentResponse_PublicDailyActivity_": OuraWireMultiDocumentResponse_PublicDailyActivity_;
    readonly "MultiDocumentResponse_PublicDailyCardiovascularAge_": OuraWireMultiDocumentResponse_PublicDailyCardiovascularAge_;
    readonly "MultiDocumentResponse_PublicDailyReadiness_": OuraWireMultiDocumentResponse_PublicDailyReadiness_;
    readonly "MultiDocumentResponse_PublicDailySleep_": OuraWireMultiDocumentResponse_PublicDailySleep_;
    readonly "MultiDocumentResponse_PublicDailySpO2_": OuraWireMultiDocumentResponse_PublicDailySpO2_;
    readonly "MultiDocumentResponse_PublicDailyStress_": OuraWireMultiDocumentResponse_PublicDailyStress_;
    readonly "MultiDocumentResponse_PublicModifiedSleepModel_": OuraWireMultiDocumentResponse_PublicModifiedSleepModel_;
    readonly "MultiDocumentResponse_PublicRestModePeriod_": OuraWireMultiDocumentResponse_PublicRestModePeriod_;
    readonly "MultiDocumentResponse_PublicRingConfiguration_": OuraWireMultiDocumentResponse_PublicRingConfiguration_;
    readonly "MultiDocumentResponse_PublicSession_": OuraWireMultiDocumentResponse_PublicSession_;
    readonly "MultiDocumentResponse_PublicSleepTime_": OuraWireMultiDocumentResponse_PublicSleepTime_;
    readonly "MultiDocumentResponse_PublicVO2Max_": OuraWireMultiDocumentResponse_PublicVO2Max_;
    readonly "MultiDocumentResponse_PublicWorkout_": OuraWireMultiDocumentResponse_PublicWorkout_;
    readonly "MultiDocumentResponse_TagModel_": OuraWireMultiDocumentResponse_TagModel_;
    readonly "PersonalInfoResponse": OuraWirePersonalInfoResponse;
    readonly "PublicActivityContributors": OuraWirePublicActivityContributors;
    readonly "PublicDailyActivity": OuraWirePublicDailyActivity;
    readonly "PublicDailyCardiovascularAge": OuraWirePublicDailyCardiovascularAge;
    readonly "PublicDailyReadiness": OuraWirePublicDailyReadiness;
    readonly "PublicDailySleep": OuraWirePublicDailySleep;
    readonly "PublicDailySpO2": OuraWirePublicDailySpO2;
    readonly "PublicDailyStress": OuraWirePublicDailyStress;
    readonly "PublicDailyStressSummary": OuraWirePublicDailyStressSummary;
    readonly "PublicHeartRateRow": OuraWirePublicHeartRateRow;
    readonly "PublicHeartRateSource": OuraWirePublicHeartRateSource;
    readonly "PublicModifiedSleepModel": OuraWirePublicModifiedSleepModel;
    readonly "PublicMomentMood": OuraWirePublicMomentMood;
    readonly "PublicMomentType": OuraWirePublicMomentType;
    readonly "PublicReadiness": OuraWirePublicReadiness;
    readonly "PublicReadinessContributors": OuraWirePublicReadinessContributors;
    readonly "PublicRestModeEpisode": OuraWirePublicRestModeEpisode;
    readonly "PublicRestModePeriod": OuraWirePublicRestModePeriod;
    readonly "PublicRingBatteryLevelRow": OuraWirePublicRingBatteryLevelRow;
    readonly "PublicRingColor": OuraWirePublicRingColor;
    readonly "PublicRingConfiguration": OuraWirePublicRingConfiguration;
    readonly "PublicRingDesign": OuraWirePublicRingDesign;
    readonly "PublicRingHardwareType": OuraWirePublicRingHardwareType;
    readonly "PublicSample": OuraWirePublicSample;
    readonly "PublicSession": OuraWirePublicSession;
    readonly "PublicSleepAlgorithmVersion": OuraWirePublicSleepAlgorithmVersion;
    readonly "PublicSleepAnalysisReason": OuraWirePublicSleepAnalysisReason;
    readonly "PublicSleepContributors": OuraWirePublicSleepContributors;
    readonly "PublicSleepTime": OuraWirePublicSleepTime;
    readonly "PublicSleepTimeRecommendation": OuraWirePublicSleepTimeRecommendation;
    readonly "PublicSleepTimeStatus": OuraWirePublicSleepTimeStatus;
    readonly "PublicSleepTimeWindow": OuraWirePublicSleepTimeWindow;
    readonly "PublicSleepType": OuraWirePublicSleepType;
    readonly "PublicSpo2AggregatedValues": OuraWirePublicSpo2AggregatedValues;
    readonly "PublicVO2Max": OuraWirePublicVO2Max;
    readonly "PublicWorkout": OuraWirePublicWorkout;
    readonly "PublicWorkoutIntensity": OuraWirePublicWorkoutIntensity;
    readonly "PublicWorkoutSource": OuraWirePublicWorkoutSource;
    readonly "ResilienceContributors": OuraWireResilienceContributors;
    readonly "TagModel": OuraWireTagModel;
    readonly "TimeSeriesResponseDict": OuraWireTimeSeriesResponseDict;
    readonly "TimeSeriesResponse_PublicHeartRateRow_": OuraWireTimeSeriesResponse_PublicHeartRateRow_;
    readonly "TimeSeriesResponse_PublicRingBatteryLevelRow_": OuraWireTimeSeriesResponse_PublicRingBatteryLevelRow_;
    readonly "UpdateWebhookSubscriptionRequest": OuraWireUpdateWebhookSubscriptionRequest;
    readonly "UtcDateTime": OuraWireUtcDateTime;
    readonly "ValidationError": OuraWireValidationError;
    readonly "WebhookOperation": OuraWireWebhookOperation;
    readonly "WebhookSubscriptionModel": OuraWireWebhookSubscriptionModel;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface OuraWireResponses {
    /** GET /v2/sandbox/usercollection/daily_activity; preserve native fields. */
    readonly "Sandbox___Multiple_daily_activity_Documents_v2_sandbox_usercollection_daily_activity_get": (OuraWireMultiDocumentResponse_PublicDailyActivity_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_activity/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_activity_Document_v2_sandbox_usercollection_daily_activity__document_id__get": OuraWirePublicDailyActivity;
    /** GET /v2/sandbox/usercollection/daily_cardiovascular_age; preserve native fields. */
    readonly "Sandbox___Multiple_daily_cardiovascular_age_Documents_v2_sandbox_usercollection_daily_cardiovascular_age_get": (OuraWireMultiDocumentResponse_PublicDailyCardiovascularAge_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_cardiovascular_age/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_cardiovascular_age_Document_v2_sandbox_usercollection_daily_cardiovascular_age__document_id__get": OuraWirePublicDailyCardiovascularAge;
    /** GET /v2/sandbox/usercollection/daily_readiness; preserve native fields. */
    readonly "Sandbox___Multiple_daily_readiness_Documents_v2_sandbox_usercollection_daily_readiness_get": (OuraWireMultiDocumentResponse_PublicDailyReadiness_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_readiness/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_readiness_Document_v2_sandbox_usercollection_daily_readiness__document_id__get": OuraWirePublicDailyReadiness;
    /** GET /v2/sandbox/usercollection/daily_resilience; preserve native fields. */
    readonly "Sandbox___Multiple_daily_resilience_Documents_v2_sandbox_usercollection_daily_resilience_get": (OuraWireMultiDocumentResponse_DailyResilienceModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_resilience/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_resilience_Document_v2_sandbox_usercollection_daily_resilience__document_id__get": OuraWireDailyResilienceModel;
    /** GET /v2/sandbox/usercollection/daily_sleep; preserve native fields. */
    readonly "Sandbox___Multiple_daily_sleep_Documents_v2_sandbox_usercollection_daily_sleep_get": (OuraWireMultiDocumentResponse_PublicDailySleep_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_sleep/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_sleep_Document_v2_sandbox_usercollection_daily_sleep__document_id__get": OuraWirePublicDailySleep;
    /** GET /v2/sandbox/usercollection/daily_spo2; preserve native fields. */
    readonly "Sandbox___Multiple_daily_spo2_Documents_v2_sandbox_usercollection_daily_spo2_get": (OuraWireMultiDocumentResponse_PublicDailySpO2_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_spo2/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_spo2_Document_v2_sandbox_usercollection_daily_spo2__document_id__get": OuraWirePublicDailySpO2;
    /** GET /v2/sandbox/usercollection/daily_stress; preserve native fields. */
    readonly "Sandbox___Multiple_daily_stress_Documents_v2_sandbox_usercollection_daily_stress_get": (OuraWireMultiDocumentResponse_PublicDailyStress_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/daily_stress/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_daily_stress_Document_v2_sandbox_usercollection_daily_stress__document_id__get": OuraWirePublicDailyStress;
    /** GET /v2/sandbox/usercollection/enhanced_tag; preserve native fields. */
    readonly "Sandbox___Multiple_enhanced_tag_Documents_v2_sandbox_usercollection_enhanced_tag_get": (OuraWireMultiDocumentResponse_EnhancedTagModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/enhanced_tag/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_enhanced_tag_Document_v2_sandbox_usercollection_enhanced_tag__document_id__get": OuraWireEnhancedTagModel;
    /** GET /v2/sandbox/usercollection/heartrate; preserve native fields. */
    readonly "Sandbox___Multiple_heartrate_Documents_v2_sandbox_usercollection_heartrate_get": (OuraWireTimeSeriesResponse_PublicHeartRateRow_ | OuraWireTimeSeriesResponseDict);
    /** GET /v2/sandbox/usercollection/rest_mode_period; preserve native fields. */
    readonly "Sandbox___Multiple_rest_mode_period_Documents_v2_sandbox_usercollection_rest_mode_period_get": (OuraWireMultiDocumentResponse_PublicRestModePeriod_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/rest_mode_period/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_rest_mode_period_Document_v2_sandbox_usercollection_rest_mode_period__document_id__get": OuraWirePublicRestModePeriod;
    /** GET /v2/sandbox/usercollection/ring_battery_level; preserve native fields. */
    readonly "Sandbox___Multiple_ring_battery_level_Documents_v2_sandbox_usercollection_ring_battery_level_get": (OuraWireTimeSeriesResponse_PublicRingBatteryLevelRow_ | OuraWireTimeSeriesResponseDict);
    /** GET /v2/sandbox/usercollection/ring_configuration; preserve native fields. */
    readonly "Sandbox___Multiple_ring_configuration_Documents_v2_sandbox_usercollection_ring_configuration_get": (OuraWireMultiDocumentResponse_PublicRingConfiguration_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/ring_configuration/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_ring_configuration_Document_v2_sandbox_usercollection_ring_configuration__document_id__get": OuraWirePublicRingConfiguration;
    /** GET /v2/sandbox/usercollection/session; preserve native fields. */
    readonly "Sandbox___Multiple_session_Documents_v2_sandbox_usercollection_session_get": (OuraWireMultiDocumentResponse_PublicSession_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/session/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_session_Document_v2_sandbox_usercollection_session__document_id__get": OuraWirePublicSession;
    /** GET /v2/sandbox/usercollection/sleep; preserve native fields. */
    readonly "Sandbox___Multiple_sleep_Documents_v2_sandbox_usercollection_sleep_get": (OuraWireMultiDocumentResponse_PublicModifiedSleepModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/sleep/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_sleep_Document_v2_sandbox_usercollection_sleep__document_id__get": OuraWirePublicModifiedSleepModel;
    /** GET /v2/sandbox/usercollection/sleep_time; preserve native fields. */
    readonly "Sandbox___Multiple_sleep_time_Documents_v2_sandbox_usercollection_sleep_time_get": (OuraWireMultiDocumentResponse_PublicSleepTime_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/sleep_time/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_sleep_time_Document_v2_sandbox_usercollection_sleep_time__document_id__get": OuraWirePublicSleepTime;
    /** GET /v2/sandbox/usercollection/tag; preserve native fields. */
    readonly "Sandbox___Multiple_tag_Documents_v2_sandbox_usercollection_tag_get": (OuraWireMultiDocumentResponse_TagModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/tag/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_tag_Document_v2_sandbox_usercollection_tag__document_id__get": OuraWireTagModel;
    /** GET /v2/sandbox/usercollection/vO2_max; preserve native fields. */
    readonly "Sandbox___Multiple_vO2_max_Documents_v2_sandbox_usercollection_vO2_max_get": (OuraWireMultiDocumentResponse_PublicVO2Max_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/vO2_max/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_vO2_max_Document_v2_sandbox_usercollection_vO2_max__document_id__get": OuraWirePublicVO2Max;
    /** GET /v2/sandbox/usercollection/workout; preserve native fields. */
    readonly "Sandbox___Multiple_workout_Documents_v2_sandbox_usercollection_workout_get": (OuraWireMultiDocumentResponse_PublicWorkout_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/sandbox/usercollection/workout/{document_id}; preserve native fields. */
    readonly "Sandbox___Single_workout_Document_v2_sandbox_usercollection_workout__document_id__get": OuraWirePublicWorkout;
    /** GET /v2/usercollection/daily_activity; preserve native fields. */
    readonly "Multiple_daily_activity_Documents_v2_usercollection_daily_activity_get": (OuraWireMultiDocumentResponse_PublicDailyActivity_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_activity/{document_id}; preserve native fields. */
    readonly "Single_daily_activity_Document_v2_usercollection_daily_activity__document_id__get": OuraWirePublicDailyActivity;
    /** GET /v2/usercollection/daily_cardiovascular_age; preserve native fields. */
    readonly "Multiple_daily_cardiovascular_age_Documents_v2_usercollection_daily_cardiovascular_age_get": (OuraWireMultiDocumentResponse_PublicDailyCardiovascularAge_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_cardiovascular_age/{document_id}; preserve native fields. */
    readonly "Single_daily_cardiovascular_age_Document_v2_usercollection_daily_cardiovascular_age__document_id__get": OuraWirePublicDailyCardiovascularAge;
    /** GET /v2/usercollection/daily_readiness; preserve native fields. */
    readonly "Multiple_daily_readiness_Documents_v2_usercollection_daily_readiness_get": (OuraWireMultiDocumentResponse_PublicDailyReadiness_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_readiness/{document_id}; preserve native fields. */
    readonly "Single_daily_readiness_Document_v2_usercollection_daily_readiness__document_id__get": OuraWirePublicDailyReadiness;
    /** GET /v2/usercollection/daily_resilience; preserve native fields. */
    readonly "Multiple_daily_resilience_Documents_v2_usercollection_daily_resilience_get": (OuraWireMultiDocumentResponse_DailyResilienceModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_resilience/{document_id}; preserve native fields. */
    readonly "Single_daily_resilience_Document_v2_usercollection_daily_resilience__document_id__get": OuraWireDailyResilienceModel;
    /** GET /v2/usercollection/daily_sleep; preserve native fields. */
    readonly "Multiple_daily_sleep_Documents_v2_usercollection_daily_sleep_get": (OuraWireMultiDocumentResponse_PublicDailySleep_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_sleep/{document_id}; preserve native fields. */
    readonly "Single_daily_sleep_Document_v2_usercollection_daily_sleep__document_id__get": OuraWirePublicDailySleep;
    /** GET /v2/usercollection/daily_spo2; preserve native fields. */
    readonly "Multiple_daily_spo2_Documents_v2_usercollection_daily_spo2_get": (OuraWireMultiDocumentResponse_PublicDailySpO2_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_spo2/{document_id}; preserve native fields. */
    readonly "Single_daily_spo2_Document_v2_usercollection_daily_spo2__document_id__get": OuraWirePublicDailySpO2;
    /** GET /v2/usercollection/daily_stress; preserve native fields. */
    readonly "Multiple_daily_stress_Documents_v2_usercollection_daily_stress_get": (OuraWireMultiDocumentResponse_PublicDailyStress_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/daily_stress/{document_id}; preserve native fields. */
    readonly "Single_daily_stress_Document_v2_usercollection_daily_stress__document_id__get": OuraWirePublicDailyStress;
    /** GET /v2/usercollection/enhanced_tag; preserve native fields. */
    readonly "Multiple_enhanced_tag_Documents_v2_usercollection_enhanced_tag_get": (OuraWireMultiDocumentResponse_EnhancedTagModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/enhanced_tag/{document_id}; preserve native fields. */
    readonly "Single_enhanced_tag_Document_v2_usercollection_enhanced_tag__document_id__get": OuraWireEnhancedTagModel;
    /** GET /v2/usercollection/heartrate; preserve native fields. */
    readonly "Multiple_heartrate_Documents_v2_usercollection_heartrate_get": (OuraWireTimeSeriesResponse_PublicHeartRateRow_ | OuraWireTimeSeriesResponseDict);
    /** GET /v2/usercollection/personal_info; preserve native fields. */
    readonly "Single_Personal_Info_Document_v2_usercollection_personal_info_get": OuraWirePersonalInfoResponse;
    /** GET /v2/usercollection/rest_mode_period; preserve native fields. */
    readonly "Multiple_rest_mode_period_Documents_v2_usercollection_rest_mode_period_get": (OuraWireMultiDocumentResponse_PublicRestModePeriod_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/rest_mode_period/{document_id}; preserve native fields. */
    readonly "Single_rest_mode_period_Document_v2_usercollection_rest_mode_period__document_id__get": OuraWirePublicRestModePeriod;
    /** GET /v2/usercollection/ring_battery_level; preserve native fields. */
    readonly "Multiple_ring_battery_level_Documents_v2_usercollection_ring_battery_level_get": (OuraWireTimeSeriesResponse_PublicRingBatteryLevelRow_ | OuraWireTimeSeriesResponseDict);
    /** GET /v2/usercollection/ring_configuration; preserve native fields. */
    readonly "Multiple_ring_configuration_Documents_v2_usercollection_ring_configuration_get": (OuraWireMultiDocumentResponse_PublicRingConfiguration_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/ring_configuration/{document_id}; preserve native fields. */
    readonly "Single_ring_configuration_Document_v2_usercollection_ring_configuration__document_id__get": OuraWirePublicRingConfiguration;
    /** GET /v2/usercollection/session; preserve native fields. */
    readonly "Multiple_session_Documents_v2_usercollection_session_get": (OuraWireMultiDocumentResponse_PublicSession_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/session/{document_id}; preserve native fields. */
    readonly "Single_session_Document_v2_usercollection_session__document_id__get": OuraWirePublicSession;
    /** GET /v2/usercollection/sleep; preserve native fields. */
    readonly "Multiple_sleep_Documents_v2_usercollection_sleep_get": (OuraWireMultiDocumentResponse_PublicModifiedSleepModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/sleep/{document_id}; preserve native fields. */
    readonly "Single_sleep_Document_v2_usercollection_sleep__document_id__get": OuraWirePublicModifiedSleepModel;
    /** GET /v2/usercollection/sleep_time; preserve native fields. */
    readonly "Multiple_sleep_time_Documents_v2_usercollection_sleep_time_get": (OuraWireMultiDocumentResponse_PublicSleepTime_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/sleep_time/{document_id}; preserve native fields. */
    readonly "Single_sleep_time_Document_v2_usercollection_sleep_time__document_id__get": OuraWirePublicSleepTime;
    /** GET /v2/usercollection/tag; preserve native fields. */
    readonly "Multiple_tag_Documents_v2_usercollection_tag_get": (OuraWireMultiDocumentResponse_TagModel_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/tag/{document_id}; preserve native fields. */
    readonly "Single_tag_Document_v2_usercollection_tag__document_id__get": OuraWireTagModel;
    /** GET /v2/usercollection/vO2_max; preserve native fields. */
    readonly "Multiple_vO2_max_Documents_v2_usercollection_vO2_max_get": (OuraWireMultiDocumentResponse_PublicVO2Max_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/vO2_max/{document_id}; preserve native fields. */
    readonly "Single_vO2_max_Document_v2_usercollection_vO2_max__document_id__get": OuraWirePublicVO2Max;
    /** GET /v2/usercollection/workout; preserve native fields. */
    readonly "Multiple_workout_Documents_v2_usercollection_workout_get": (OuraWireMultiDocumentResponse_PublicWorkout_ | OuraWireMultiDocumentResponseDict);
    /** GET /v2/usercollection/workout/{document_id}; preserve native fields. */
    readonly "Single_workout_Document_v2_usercollection_workout__document_id__get": OuraWirePublicWorkout;
    /** GET /v2/webhook/subscription; preserve native fields. */
    readonly "list_webhook_subscriptions_v2_webhook_subscription_get": readonly (OuraWireWebhookSubscriptionModel)[];
    /** POST /v2/webhook/subscription; preserve native fields. */
    readonly "create_webhook_subscription_v2_webhook_subscription_post": OuraWireWebhookSubscriptionModel;
    /** PUT /v2/webhook/subscription/renew/{id}; preserve native fields. */
    readonly "renew_webhook_subscription_v2_webhook_subscription_renew__id__put": OuraWireWebhookSubscriptionModel;
    /** GET /v2/webhook/subscription/{id}; preserve native fields. */
    readonly "get_webhook_subscription_v2_webhook_subscription__id__get": OuraWireWebhookSubscriptionModel;
    /** PUT /v2/webhook/subscription/{id}; preserve native fields. */
    readonly "update_webhook_subscription_v2_webhook_subscription__id__put": OuraWireWebhookSubscriptionModel;
    /** DELETE /v2/webhook/subscription/{id}; preserve native fields. */
    readonly "delete_webhook_subscription_v2_webhook_subscription__id__delete": null;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface OuraWireGetResponses {
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_activity": OuraWireResponses["Sandbox___Multiple_daily_activity_Documents_v2_sandbox_usercollection_daily_activity_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_activity/{document_id}": OuraWireResponses["Sandbox___Single_daily_activity_Document_v2_sandbox_usercollection_daily_activity__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_cardiovascular_age": OuraWireResponses["Sandbox___Multiple_daily_cardiovascular_age_Documents_v2_sandbox_usercollection_daily_cardiovascular_age_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_cardiovascular_age/{document_id}": OuraWireResponses["Sandbox___Single_daily_cardiovascular_age_Document_v2_sandbox_usercollection_daily_cardiovascular_age__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_readiness": OuraWireResponses["Sandbox___Multiple_daily_readiness_Documents_v2_sandbox_usercollection_daily_readiness_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_readiness/{document_id}": OuraWireResponses["Sandbox___Single_daily_readiness_Document_v2_sandbox_usercollection_daily_readiness__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_resilience": OuraWireResponses["Sandbox___Multiple_daily_resilience_Documents_v2_sandbox_usercollection_daily_resilience_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_resilience/{document_id}": OuraWireResponses["Sandbox___Single_daily_resilience_Document_v2_sandbox_usercollection_daily_resilience__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_sleep": OuraWireResponses["Sandbox___Multiple_daily_sleep_Documents_v2_sandbox_usercollection_daily_sleep_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_sleep/{document_id}": OuraWireResponses["Sandbox___Single_daily_sleep_Document_v2_sandbox_usercollection_daily_sleep__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_spo2": OuraWireResponses["Sandbox___Multiple_daily_spo2_Documents_v2_sandbox_usercollection_daily_spo2_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_spo2/{document_id}": OuraWireResponses["Sandbox___Single_daily_spo2_Document_v2_sandbox_usercollection_daily_spo2__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_stress": OuraWireResponses["Sandbox___Multiple_daily_stress_Documents_v2_sandbox_usercollection_daily_stress_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/daily_stress/{document_id}": OuraWireResponses["Sandbox___Single_daily_stress_Document_v2_sandbox_usercollection_daily_stress__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/enhanced_tag": OuraWireResponses["Sandbox___Multiple_enhanced_tag_Documents_v2_sandbox_usercollection_enhanced_tag_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/enhanced_tag/{document_id}": OuraWireResponses["Sandbox___Single_enhanced_tag_Document_v2_sandbox_usercollection_enhanced_tag__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/heartrate": OuraWireResponses["Sandbox___Multiple_heartrate_Documents_v2_sandbox_usercollection_heartrate_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/rest_mode_period": OuraWireResponses["Sandbox___Multiple_rest_mode_period_Documents_v2_sandbox_usercollection_rest_mode_period_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/rest_mode_period/{document_id}": OuraWireResponses["Sandbox___Single_rest_mode_period_Document_v2_sandbox_usercollection_rest_mode_period__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/ring_battery_level": OuraWireResponses["Sandbox___Multiple_ring_battery_level_Documents_v2_sandbox_usercollection_ring_battery_level_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/ring_configuration": OuraWireResponses["Sandbox___Multiple_ring_configuration_Documents_v2_sandbox_usercollection_ring_configuration_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/ring_configuration/{document_id}": OuraWireResponses["Sandbox___Single_ring_configuration_Document_v2_sandbox_usercollection_ring_configuration__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/session": OuraWireResponses["Sandbox___Multiple_session_Documents_v2_sandbox_usercollection_session_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/session/{document_id}": OuraWireResponses["Sandbox___Single_session_Document_v2_sandbox_usercollection_session__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/sleep": OuraWireResponses["Sandbox___Multiple_sleep_Documents_v2_sandbox_usercollection_sleep_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/sleep/{document_id}": OuraWireResponses["Sandbox___Single_sleep_Document_v2_sandbox_usercollection_sleep__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/sleep_time": OuraWireResponses["Sandbox___Multiple_sleep_time_Documents_v2_sandbox_usercollection_sleep_time_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/sleep_time/{document_id}": OuraWireResponses["Sandbox___Single_sleep_time_Document_v2_sandbox_usercollection_sleep_time__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/tag": OuraWireResponses["Sandbox___Multiple_tag_Documents_v2_sandbox_usercollection_tag_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/tag/{document_id}": OuraWireResponses["Sandbox___Single_tag_Document_v2_sandbox_usercollection_tag__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/vO2_max": OuraWireResponses["Sandbox___Multiple_vO2_max_Documents_v2_sandbox_usercollection_vO2_max_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/vO2_max/{document_id}": OuraWireResponses["Sandbox___Single_vO2_max_Document_v2_sandbox_usercollection_vO2_max__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/workout": OuraWireResponses["Sandbox___Multiple_workout_Documents_v2_sandbox_usercollection_workout_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/sandbox/usercollection/workout/{document_id}": OuraWireResponses["Sandbox___Single_workout_Document_v2_sandbox_usercollection_workout__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_activity": OuraWireResponses["Multiple_daily_activity_Documents_v2_usercollection_daily_activity_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_activity/{document_id}": OuraWireResponses["Single_daily_activity_Document_v2_usercollection_daily_activity__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_cardiovascular_age": OuraWireResponses["Multiple_daily_cardiovascular_age_Documents_v2_usercollection_daily_cardiovascular_age_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_cardiovascular_age/{document_id}": OuraWireResponses["Single_daily_cardiovascular_age_Document_v2_usercollection_daily_cardiovascular_age__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_readiness": OuraWireResponses["Multiple_daily_readiness_Documents_v2_usercollection_daily_readiness_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_readiness/{document_id}": OuraWireResponses["Single_daily_readiness_Document_v2_usercollection_daily_readiness__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_resilience": OuraWireResponses["Multiple_daily_resilience_Documents_v2_usercollection_daily_resilience_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_resilience/{document_id}": OuraWireResponses["Single_daily_resilience_Document_v2_usercollection_daily_resilience__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_sleep": OuraWireResponses["Multiple_daily_sleep_Documents_v2_usercollection_daily_sleep_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_sleep/{document_id}": OuraWireResponses["Single_daily_sleep_Document_v2_usercollection_daily_sleep__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_spo2": OuraWireResponses["Multiple_daily_spo2_Documents_v2_usercollection_daily_spo2_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_spo2/{document_id}": OuraWireResponses["Single_daily_spo2_Document_v2_usercollection_daily_spo2__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_stress": OuraWireResponses["Multiple_daily_stress_Documents_v2_usercollection_daily_stress_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/daily_stress/{document_id}": OuraWireResponses["Single_daily_stress_Document_v2_usercollection_daily_stress__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/enhanced_tag": OuraWireResponses["Multiple_enhanced_tag_Documents_v2_usercollection_enhanced_tag_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/enhanced_tag/{document_id}": OuraWireResponses["Single_enhanced_tag_Document_v2_usercollection_enhanced_tag__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/heartrate": OuraWireResponses["Multiple_heartrate_Documents_v2_usercollection_heartrate_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/personal_info": OuraWireResponses["Single_Personal_Info_Document_v2_usercollection_personal_info_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/rest_mode_period": OuraWireResponses["Multiple_rest_mode_period_Documents_v2_usercollection_rest_mode_period_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/rest_mode_period/{document_id}": OuraWireResponses["Single_rest_mode_period_Document_v2_usercollection_rest_mode_period__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/ring_battery_level": OuraWireResponses["Multiple_ring_battery_level_Documents_v2_usercollection_ring_battery_level_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/ring_configuration": OuraWireResponses["Multiple_ring_configuration_Documents_v2_usercollection_ring_configuration_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/ring_configuration/{document_id}": OuraWireResponses["Single_ring_configuration_Document_v2_usercollection_ring_configuration__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/session": OuraWireResponses["Multiple_session_Documents_v2_usercollection_session_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/session/{document_id}": OuraWireResponses["Single_session_Document_v2_usercollection_session__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/sleep": OuraWireResponses["Multiple_sleep_Documents_v2_usercollection_sleep_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/sleep/{document_id}": OuraWireResponses["Single_sleep_Document_v2_usercollection_sleep__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/sleep_time": OuraWireResponses["Multiple_sleep_time_Documents_v2_usercollection_sleep_time_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/sleep_time/{document_id}": OuraWireResponses["Single_sleep_time_Document_v2_usercollection_sleep_time__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/tag": OuraWireResponses["Multiple_tag_Documents_v2_usercollection_tag_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/tag/{document_id}": OuraWireResponses["Single_tag_Document_v2_usercollection_tag__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/vO2_max": OuraWireResponses["Multiple_vO2_max_Documents_v2_usercollection_vO2_max_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/vO2_max/{document_id}": OuraWireResponses["Single_vO2_max_Document_v2_usercollection_vO2_max__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/workout": OuraWireResponses["Multiple_workout_Documents_v2_usercollection_workout_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/usercollection/workout/{document_id}": OuraWireResponses["Single_workout_Document_v2_usercollection_workout__document_id__get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/webhook/subscription": OuraWireResponses["list_webhook_subscriptions_v2_webhook_subscription_get"];
    /** @see https://cloud.ouraring.com/v2/docs */
    readonly "/v2/webhook/subscription/{id}": OuraWireResponses["get_webhook_subscription_v2_webhook_subscription__id__get"];
}
