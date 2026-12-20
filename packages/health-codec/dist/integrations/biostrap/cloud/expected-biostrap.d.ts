/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developers.sensorbio.com/

 */
/** Native schema ActivitiesResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivitiesResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireWorkoutStats)[];
    /** Native links field; preserve its source meaning. */
    readonly "links"?: BiostrapWirePaginationLinks;
};
/** Native schema Activity. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivity = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "active_time"?: number | `${bigint}`;
    /** Native activity equipment field; preserve its source meaning. */
    readonly "activity_equipment"?: string;
    /** Native activity variation field; preserve its source meaning. */
    readonly "activity_variation"?: string;
    /** Native int32 representation. */
    readonly "bad_reps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "breaks"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native cardio metrics field; preserve its source meaning. */
    readonly "cardio_metrics"?: BiostrapWireCardioMetrics;
    /** Native int32 representation. */
    readonly "consistency"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "distance"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "duration"?: number | `${bigint}`;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: number | `${bigint}`;
    /** Native form field; preserve its source meaning. */
    readonly "form"?: BiostrapWireActivityFormQuality;
    /** Native int32 representation. */
    readonly "good_reps"?: number | `${bigint}`;
    /** Native is corrected field; preserve its source meaning. */
    readonly "is_corrected"?: boolean;
    /** Native likely name field; preserve its source meaning. */
    readonly "likely_name"?: string;
    /** Native muscle target field; preserve its source meaning. */
    readonly "muscle_target"?: BiostrapWireActivityMuscleTarget;
    /** Native potential matches field; preserve its source meaning. */
    readonly "potential_matches"?: readonly (string)[];
    /** Native rep unit field; preserve its source meaning. */
    readonly "rep_unit"?: BiostrapWireActivityRepUnit;
    /** Native float representation. */
    readonly "rep_velocity"?: number;
    /** Native int32 representation. */
    readonly "reps"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "rps"?: number;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: number | `${bigint}`;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: number | `${bigint}`;
    /** Native swimming metrics field; preserve its source meaning. */
    readonly "swimming_metrics"?: BiostrapWireSwimMetrics;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native weight unit field; preserve its source meaning. */
    readonly "weight_unit"?: BiostrapWireActivityWeightUnit;
};
/** Native schema ActivityFormQuality. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivityFormQuality = BiostrapWireActivity_FormQuality;
/** Native schema ActivityMuscleTarget. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivityMuscleTarget = BiostrapWireActivity_MuscleTarget;
/** Native schema ActivityRepUnit. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivityRepUnit = BiostrapWireActivity_RepUnit;
/** Native schema ActivityWeightUnit. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivityWeightUnit = BiostrapWireActivity_WeightUnit;
/** Native schema Activity_FormQuality. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivity_FormQuality = number | `${bigint}`;
/** Native schema Activity_MuscleTarget. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivity_MuscleTarget = number | `${bigint}`;
/** Native schema Activity_RepUnit. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivity_RepUnit = number | `${bigint}`;
/** Native schema Activity_WeightUnit. @see https://developers.sensorbio.com/ */
export type BiostrapWireActivity_WeightUnit = number | `${bigint}`;
/** Native schema AdditionalBiometrics. @see https://developers.sensorbio.com/ */
export type BiostrapWireAdditionalBiometrics = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "ae"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "arterial_health_score"?: number;
    /** Native float representation. */
    readonly "pe"?: number;
};
/** Native schema AnonymousMonitoringInfo. @see https://developers.sensorbio.com/ */
export type BiostrapWireAnonymousMonitoringInfo = {
    readonly [field: string]: unknown;
    /** Native subject id field; preserve its source meaning. */
    readonly "subject_id": string;
};
/** Native schema AnonymousMonitoringInfoResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireAnonymousMonitoringInfoResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireAnonymousMonitoringInfo)[];
};
/** Native schema BiometricsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireBiometricsResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireCardioStats)[];
    /** Native links field; preserve its source meaning. */
    readonly "links"?: BiostrapWirePaginationLinks;
};
/** Native schema CalorieDetailMetric. @see https://developers.sensorbio.com/ */
export type BiostrapWireCalorieDetailMetric = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: "Resting Calories" | "Workout Calories" | "Active Calories" | "Step Calories" | "Total Calories" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeseries"?: readonly (BiostrapWireTimeseriesItem)[];
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "Resting Calories" | "Workout Calories" | "Active Calories" | "Step Calories" | "Total Calories" | (string & {});
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Native float representation. */
    readonly "value"?: number;
    /** Native value is an avg field; preserve its source meaning. */
    readonly "value_is_an_avg"?: boolean;
};
/** Native schema CalorieDetailsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireCalorieDetailsResponseBody = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "calories_goal_achieved_percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "daily_calories_goal"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native granularity field; preserve its source meaning. */
    readonly "granularity"?: "day" | "week" | "month" | "year" | (string & {});
    /** Native metrics field; preserve its source meaning. */
    readonly "metrics"?: readonly (BiostrapWireCalorieDetailMetric)[];
};
/** Native schema CardioMetrics. @see https://developers.sensorbio.com/ */
export type BiostrapWireCardioMetrics = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "cadence"?: number | `${bigint}`;
    /** Native calories per minute field; preserve its source meaning. */
    readonly "calories_per_minute"?: readonly (number)[];
    /** Native distance per minute field; preserve its source meaning. */
    readonly "distance_per_minute"?: readonly (number | `${bigint}`)[];
    /** Native environment field; preserve its source meaning. */
    readonly "environment"?: BiostrapWireCardioMetricsEnvironment;
    /** Native is trivial field; preserve its source meaning. */
    readonly "is_trivial"?: boolean;
    /** Native rep per minute field; preserve its source meaning. */
    readonly "rep_per_minute"?: readonly (number | `${bigint}`)[];
};
/** Native schema CardioMetricsEnvironment. @see https://developers.sensorbio.com/ */
export type BiostrapWireCardioMetricsEnvironment = BiostrapWireCardioMetrics_Environment;
/** Native schema CardioMetrics_Environment. @see https://developers.sensorbio.com/ */
export type BiostrapWireCardioMetrics_Environment = number | `${bigint}`;
/** Native schema CardioStats. @see https://developers.sensorbio.com/ */
export type BiostrapWireCardioStats = {
    readonly [field: string]: unknown;
    /** Native additional biometrics field; preserve its source meaning. */
    readonly "additional_biometrics"?: BiostrapWireAdditionalBiometrics;
    /** Native float representation. Documented units/context: minute. */
    readonly "bpm"?: number;
    /** Native float representation. Documented units/context: minute. */
    readonly "brpm"?: number;
    /** Native float representation. */
    readonly "hrv"?: number;
    /** Native float representation. */
    readonly "resting_bpm"?: number;
    /** Native float representation. */
    readonly "resting_hrv"?: number;
    /** Native float representation. */
    readonly "spo2"?: number;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "tz_offset_mins"?: number | `${bigint}`;
};
/** Native schema CreateDeviceSubscriptionRequestBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireCreateDeviceSubscriptionRequestBody = {
    readonly [field: string]: unknown;
    /** Native activation code field; preserve its source meaning. */
    readonly "activation_code"?: string;
    /** Native client subscription id field; preserve its source meaning. */
    readonly "client_subscription_id"?: string;
    /** Native device info metadata field; preserve its source meaning. */
    readonly "device_info_metadata"?: {
        readonly [field: string]: string;
    };
    /** Native device serial number field; preserve its source meaning. */
    readonly "device_serial_number"?: string;
    /** Native device type field; preserve its source meaning. */
    readonly "device_type": "sensr_v1" | "sensr_v2" | (string & {});
    /** Native override window field; preserve its source meaning. */
    readonly "override_window"?: boolean;
    /** Native subscription billing period field; preserve its source meaning. */
    readonly "subscription_billing_period": "monthly" | "yearly" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "subscription_end_time"?: string;
    /** Native subscription purchaser email field; preserve its source meaning. */
    readonly "subscription_purchaser_email"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "subscription_start_time": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "subscription_status"?: "preorder" | "pending" | (string & {});
};
/** Native schema DailySleepDetailsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireDailySleepDetailsResponseBody = {
    readonly [field: string]: unknown;
    /** Native all sleeps stage markers field; preserve its source meaning. */
    readonly "all_sleeps_stage_markers"?: readonly (BiostrapWireSleepStagesTimeInterval)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "all_sleeps_time_details"?: readonly (BiostrapWireSleepTimeDetails)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native main sleep detail metrics field; preserve its source meaning. */
    readonly "main_sleep_detail_metrics"?: BiostrapWireSleepDetailMetrics;
    /** Native main sleep stages percentages field; preserve its source meaning. */
    readonly "main_sleep_stages_percentages"?: BiostrapWireSleepStagesPercentages;
    /** Native sleep stages field; preserve its source meaning. */
    readonly "sleep_stages"?: readonly (BiostrapWireSleepStageInterval)[];
};
/** Native schema DateSleepDetailMetrics. @see https://developers.sensorbio.com/ */
export type BiostrapWireDateSleepDetailMetrics = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "awake_duration_in_mins"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "deep_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "fall_asleep_latency_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "light_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "number_of_awakenings"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "rem_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleep_score"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "total_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_time_in_bed_in_mins"?: number | `${bigint}`;
};
/** Native schema DateSleepStagesPercentages. @see https://developers.sensorbio.com/ */
export type BiostrapWireDateSleepStagesPercentages = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "awake"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. */
    readonly "deep"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "light"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "rem"?: number | `${bigint}`;
};
/** Native schema DeviceSubscriptionResponse. @see https://developers.sensorbio.com/ */
export type BiostrapWireDeviceSubscriptionResponse = {
    readonly [field: string]: unknown;
    /** Native activated at field; preserve its source meaning. */
    readonly "activated_at"?: string;
    /** Native activation code field; preserve its source meaning. */
    readonly "activation_code"?: string;
    /** Native client subscription id field; preserve its source meaning. */
    readonly "client_subscription_id"?: string;
    /** Native created at field; preserve its source meaning. */
    readonly "created_at": string;
    /** Native device info metadata field; preserve its source meaning. */
    readonly "device_info_metadata"?: {
        readonly [field: string]: string;
    };
    /** Native device serial number field; preserve its source meaning. */
    readonly "device_serial_number"?: string;
    /** Native device type field; preserve its source meaning. */
    readonly "device_type": "sensr_v1" | "sensr_v2" | (string & {});
    /** Native organization id field; preserve its source meaning. */
    readonly "organization_id": string;
    /** Native subscription billing period field; preserve its source meaning. */
    readonly "subscription_billing_period": "monthly" | "yearly" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "subscription_end_time": string;
    /** Native subscription id field; preserve its source meaning. */
    readonly "subscription_id": string;
    /** Native subscription purchaser email field; preserve its source meaning. */
    readonly "subscription_purchaser_email"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "subscription_start_time": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "subscription_status": "preorder" | "pending" | "active" | "cancelled" | "payment_failed" | "expired" | "removed" | "suspended" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: string;
};
/** Native schema DeviceSubscriptionsListResponse. @see https://developers.sensorbio.com/ */
export type BiostrapWireDeviceSubscriptionsListResponse = {
    readonly [field: string]: unknown;
    /** Native pagination results field; preserve its source meaning. */
    readonly "pagination_results"?: BiostrapWirePaginationResults;
    /** Native subscriptions field; preserve its source meaning. */
    readonly "subscriptions": readonly (BiostrapWireDeviceSubscriptionResponse)[];
};
/** Native schema ErrorResponse. @see https://developers.sensorbio.com/ */
export type BiostrapWireErrorResponse = {
    readonly [field: string]: unknown;
    /** Native detail field; preserve its source meaning. */
    readonly "detail"?: string;
    /** Native int64 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native title field; preserve its source meaning. */
    readonly "title"?: string;
};
/** Native schema File. @see https://developers.sensorbio.com/ */
export type BiostrapWireFile = {
    readonly [field: string]: unknown;
};
/** Native schema GenericParameterError. @see https://developers.sensorbio.com/ */
export type BiostrapWireGenericParameterError = {
    readonly [field: string]: unknown;
    /** Native detail field; preserve its source meaning. */
    readonly "detail"?: string;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: BiostrapWireParameterErrorSource;
    /** Native int64 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native title field; preserve its source meaning. */
    readonly "title"?: string;
};
/** Native schema Goals. @see https://developers.sensorbio.com/ */
export type BiostrapWireGoals = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "calories": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: second. */
    readonly "sleep": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "steps": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: second. */
    readonly "workout": number | `${bigint}`;
};
/** Native schema GranularSleepDetailsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireGranularSleepDetailsResponseBody = {
    readonly [field: string]: unknown;
    /** Native avg sleep detail metrics field; preserve its source meaning. */
    readonly "avg_sleep_detail_metrics"?: BiostrapWireSleepDetailMetrics;
    /** Native avg sleep stages percentages field; preserve its source meaning. */
    readonly "avg_sleep_stages_percentages"?: BiostrapWireSleepStagesPercentages;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native granularity field; preserve its source meaning. */
    readonly "granularity"?: "week" | "month" | "year" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_detail_metric_date_datapoints"?: readonly (BiostrapWireDateSleepDetailMetrics)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_stages_date_infos"?: readonly (BiostrapWireDateSleepStagesPercentages)[];
};
/** Native schema Insight. @see https://developers.sensorbio.com/ */
export type BiostrapWireInsight = {
    readonly [field: string]: unknown;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
    /** Native content field; preserve its source meaning. */
    readonly "content"?: string;
    /** Native graph field; preserve its source meaning. */
    readonly "graph"?: unknown;
    /** Native insight type field; preserve its source meaning. */
    readonly "insight_type"?: BiostrapWireInsightType;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int32 representation. */
    readonly "priority"?: number | `${bigint}`;
    /** Native title field; preserve its source meaning. */
    readonly "title"?: string;
};
/** Native schema InsightType. @see https://developers.sensorbio.com/ */
export type BiostrapWireInsightType = BiostrapWireInsight_INSIGHT_TYPE;
/** Native schema Insight_INSIGHT_TYPE. @see https://developers.sensorbio.com/ */
export type BiostrapWireInsight_INSIGHT_TYPE = number | `${bigint}`;
/** Native schema Insights. @see https://developers.sensorbio.com/ */
export type BiostrapWireInsights = {
    readonly [field: string]: unknown;
    /** Native insights field; preserve its source meaning. */
    readonly "insights"?: {
        readonly [field: string]: BiostrapWireInsight;
    };
};
/** Native schema InsightsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireInsightsResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: BiostrapWireInsights;
};
/** Native schema JobStatusResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireJobStatusResponseBody = {
    readonly [field: string]: unknown;
    /** Native job id field; preserve its source meaning. */
    readonly "job_id"?: string;
    /** Native job type field; preserve its source meaning. */
    readonly "job_type"?: "bulk_data_download" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "latest_status"?: "start" | "complete" | "failed" | "in_queue" | "processing" | "data_file_generating" | "data_file_generation_failed" | "emailing_job_result" | "email_job_result_failed" | "processing_err" | (string & {});
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_updated_at_ts"?: number | `${bigint}`;
};
/** Native schema LockUnlockDeviceToUserResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireLockUnlockDeviceToUserResponseBody = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "success" | "failed" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_message"?: string;
};
/** Native schema LoginTokenResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireLoginTokenResponseBody = {
    readonly [field: string]: unknown;
    /** Native token field; preserve its source meaning. */
    readonly "token"?: string;
};
/** Native schema MonitoringInfo. @see https://developers.sensorbio.com/ */
export type BiostrapWireMonitoringInfo = {
    readonly [field: string]: unknown;
    /** Native subject email field; preserve its source meaning. */
    readonly "subject_email": string;
    /** Native subject id field; preserve its source meaning. */
    readonly "subject_id": string;
    /** Native subject name field; preserve its source meaning. */
    readonly "subject_name": string;
    /** Native subject photo url field; preserve its source meaning. */
    readonly "subject_photo_url"?: string;
};
/** Native schema MonitoringInfoResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireMonitoringInfoResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireMonitoringInfo)[];
};
/** Native schema PaginationLinks. @see https://developers.sensorbio.com/ */
export type BiostrapWirePaginationLinks = {
    readonly [field: string]: unknown;
    /** Native next field; preserve its source meaning. */
    readonly "next"?: string;
    /** Native prev field; preserve its source meaning. */
    readonly "prev"?: string;
};
/** Native schema PaginationResults. @see https://developers.sensorbio.com/ */
export type BiostrapWirePaginationResults = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "availabe_pages"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "items_per_page"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "page"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "total_items"?: number | `${bigint}`;
};
/** Native schema ParameterErrorSource. @see https://developers.sensorbio.com/ */
export type BiostrapWireParameterErrorSource = {
    readonly [field: string]: unknown;
    /** Native parameter field; preserve its source meaning. */
    readonly "parameter"?: string;
    /** Native reason field; preserve its source meaning. */
    readonly "reason"?: string;
};
/** Native schema PhysicalStats. @see https://developers.sensorbio.com/ */
export type BiostrapWirePhysicalStats = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: minute. */
    readonly "distance"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "steps"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: minute. */
    readonly "total_step_calories"?: number;
};
/** Native schema ProtoSurveyType. @see https://developers.sensorbio.com/ */
export type BiostrapWireProtoSurveyType = number | `${bigint}`;
/** Native schema PublicapimodelsSurveyType. @see https://developers.sensorbio.com/ */
export type BiostrapWirePublicapimodelsSurveyType = BiostrapWireProtoSurveyType;
/** Native schema RecoveryScoreDetailsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireRecoveryScoreDetailsResponseBody = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native granularity field; preserve its source meaning. */
    readonly "granularity"?: "day" | "week" | "month" | "year" | (string & {});
    /** Native in calibration mode field; preserve its source meaning. */
    readonly "in_calibration_mode"?: boolean;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_baseline"?: number;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_datapoints"?: readonly (BiostrapWireTimeseriesItem)[];
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_improvement_over_baseline_percentage"?: number;
};
/** Native schema RegisterOrganizationUserResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireRegisterOrganizationUserResponseBody = {
    readonly [field: string]: unknown;
    /** Native login id field; preserve its source meaning. */
    readonly "login_id"?: string;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: string;
};
/** Native schema RequestRawDataDownloadResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireRequestRawDataDownloadResponseBody = {
    readonly [field: string]: unknown;
    /** Native job id field; preserve its source meaning. */
    readonly "job_id"?: string;
};
/** Native schema SDKTokenRequestBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireSDKTokenRequestBody = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "expires_in_seconds"?: number | `${bigint}`;
    /** Native sdk key id field; preserve its source meaning. */
    readonly "sdk_key_id"?: string;
};
/** Native schema SDKTokenResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireSDKTokenResponseBody = {
    readonly [field: string]: unknown;
    /** Native date-time representation. */
    readonly "expires_at"?: string;
    /** Native int64 representation. */
    readonly "expires_in_seconds"?: number | `${bigint}`;
    /** Native organization id field; preserve its source meaning. */
    readonly "organization_id"?: string;
    /** Native sdk key id field; preserve its source meaning. */
    readonly "sdk_key_id"?: string;
    /** Native sdk token field; preserve its source meaning. */
    readonly "sdk_token"?: string;
};
/** Native schema ScoresResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireScoresResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: BiostrapWireScoresResponseData;
};
/** Native schema ScoresResponseData. @see https://developers.sensorbio.com/ */
export type BiostrapWireScoresResponseData = {
    readonly [field: string]: unknown;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: {
        readonly [field: string]: unknown;
    };
    /** Native recovery field; preserve its source meaning. */
    readonly "recovery"?: {
        readonly [field: string]: unknown;
    };
    /** Native sleep field; preserve its source meaning. */
    readonly "sleep"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema SendInvitationRequestBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireSendInvitationRequestBody = {
    readonly [field: string]: unknown;
    /** Native return invitation links field; preserve its source meaning. */
    readonly "return_invitation_links"?: boolean;
    /** Native users field; preserve its source meaning. */
    readonly "users"?: readonly ({
        readonly [field: string]: unknown;
        /** Native email field; preserve its source meaning. */
        readonly "email"?: string;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
    })[];
};
/** Native schema SendInvitationResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireSendInvitationResponseBody = {
    readonly [field: string]: unknown;
    /** Native invitation links to send field; preserve its source meaning. */
    readonly "invitation_links_to_send"?: readonly (BiostrapWireSendInvitationResponseInviteLink)[];
    /** Native pending to create account field; preserve its source meaning. */
    readonly "pending_to_create_account"?: readonly (string)[];
    /** Native pending to join org field; preserve its source meaning. */
    readonly "pending_to_join_org"?: readonly (string)[];
};
/** Native schema SendInvitationResponseInviteLink. @see https://developers.sensorbio.com/ */
export type BiostrapWireSendInvitationResponseInviteLink = {
    readonly [field: string]: unknown;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native link field; preserve its source meaning. */
    readonly "link"?: string;
};
/** Native schema SleepAccounting. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepAccounting = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "circadian_score"?: number | `${bigint}`;
    /** Native current day field; preserve its source meaning. */
    readonly "current_day"?: BiostrapWireSleepAccountingItem;
    /** Native day before previous day field; preserve its source meaning. */
    readonly "day_before_previous_day"?: BiostrapWireSleepAccountingItem;
    /** Native previous day field; preserve its source meaning. */
    readonly "previous_day"?: BiostrapWireSleepAccountingItem;
    /** Native int32 representation. */
    readonly "sleep_debt_in_mins"?: number | `${bigint}`;
};
/** Native schema SleepAccountingItem. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepAccountingItem = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "achieved_mins"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "debt_mins"?: number | `${bigint}`;
    /** Native no data present field; preserve its source meaning. */
    readonly "no_data_present"?: boolean;
    /** Native int32 representation. */
    readonly "recommended_mins"?: number | `${bigint}`;
};
/** Native schema SleepDetailMetrics. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepDetailMetrics = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "awake_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "deep_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "fall_asleep_latency_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "light_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "number_of_awakenings"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "rem_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleep_score"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "total_sleep_duration_in_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_time_in_bed_in_mins"?: number | `${bigint}`;
};
/** Native schema SleepDisturbanceGraph. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepDisturbanceGraph = {
    readonly [field: string]: unknown;
    /** Native mild field; preserve its source meaning. */
    readonly "mild"?: BiostrapWireSleepDisturbanceGraphStageInfo;
    /** Native moderate field; preserve its source meaning. */
    readonly "moderate"?: BiostrapWireSleepDisturbanceGraphStageInfo;
    /** Native none field; preserve its source meaning. */
    readonly "none"?: BiostrapWireSleepDisturbanceGraphStageInfo;
    /** Native severe field; preserve its source meaning. */
    readonly "severe"?: BiostrapWireSleepDisturbanceGraphStageInfo;
    /** Native stages field; preserve its source meaning. */
    readonly "stages"?: readonly (BiostrapWireSleepDisturbanceStageSegment)[];
};
/** Native schema SleepDisturbanceGraphStageInfo. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepDisturbanceGraphStageInfo = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "minutes_spent_in_stage"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "percentage"?: number;
};
/** Native schema SleepDisturbanceStageSegment. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepDisturbanceStageSegment = {
    readonly [field: string]: unknown;
    /** Native disturbance field; preserve its source meaning. */
    readonly "disturbance"?: string;
    /** Native point field; preserve its source meaning. */
    readonly "point"?: BiostrapWireTimeValuePoint;
};
/** Native schema SleepDisturbances. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepDisturbances = {
    readonly [field: string]: unknown;
    /** Native arm field; preserve its source meaning. */
    readonly "arm"?: BiostrapWireSleepDisturbanceGraph;
    /** Native leg field; preserve its source meaning. */
    readonly "leg"?: BiostrapWireSleepDisturbanceGraph;
    /** Native snoring field; preserve its source meaning. */
    readonly "snoring"?: BiostrapWireSleepDisturbanceGraph;
};
/** Native schema SleepMetric. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepMetric = {
    readonly [field: string]: unknown;
    /** Native Name field; preserve its source meaning. */
    readonly "Name"?: string;
    /** Native Value field; preserve its source meaning. */
    readonly "Value"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema SleepMetricValue. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepMetricValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: number | `${bigint}`;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Native float representation. */
    readonly "value"?: number;
    /** Native value type field; preserve its source meaning. */
    readonly "value_type"?: string;
};
/** Native schema SleepScore. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepScore = {
    readonly [field: string]: unknown;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native meta field; preserve its source meaning. */
    readonly "meta"?: {
        readonly [field: string]: number;
    };
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
};
/** Native schema SleepStage. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStage = BiostrapWireSleepTags;
/** Native schema SleepStageInterval. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStageInterval = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "light" | "deep" | "awake" | "rem" | (string & {});
};
/** Native schema SleepStagesPercentages. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStagesPercentages = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "awake"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "deep"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "light"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "rem"?: number | `${bigint}`;
};
/** Native schema SleepStagesTimeInterval. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStagesTimeInterval = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
};
/** Native schema SleepStats. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStats = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "arousal_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "avg_heart_rate"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "awake_time_mins"?: number | `${bigint}`;
    /** Native biometrics field; preserve its source meaning. */
    readonly "biometrics"?: BiostrapWireCardioStats;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "deep_sleep_mins"?: number | `${bigint}`;
    /** Native disturbances field; preserve its source meaning. */
    readonly "disturbances"?: BiostrapWireSleepDisturbances;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_timestamp"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "fall_asleep_mins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "light_sleep_mins"?: number | `${bigint}`;
    /** Native meta field; preserve its source meaning. */
    readonly "meta"?: {
        readonly [field: string]: number | `${bigint}`;
    };
    /** Native metrics field; preserve its source meaning. */
    readonly "metrics"?: readonly (BiostrapWireSleepMetric)[];
    /** Native int32 representation. Documented units/context: minute. */
    readonly "rem_sleep_mins"?: number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: BiostrapWireSleepScore;
    /** Native sleep accounting field; preserve its source meaning. */
    readonly "sleep_accounting"?: BiostrapWireSleepAccounting;
    /** Native int64 representation. */
    readonly "sleep_onset"?: number | `${bigint}`;
    /** Native stages field; preserve its source meaning. */
    readonly "stages"?: readonly (BiostrapWireSleepStage)[];
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_timestamp"?: number | `${bigint}`;
    /** Native survey field; preserve its source meaning. */
    readonly "survey"?: BiostrapWireSurvey;
    /** Native int32 representation. */
    readonly "tz_offset"?: number | `${bigint}`;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wakeup_time"?: number | `${bigint}`;
};
/** Native schema SleepStatsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepStatsResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireSleepStats)[];
};
/** Native schema SleepTags. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepTags = number | `${bigint}`;
/** Native schema SleepTimeDetails. @see https://developers.sensorbio.com/ */
export type BiostrapWireSleepTimeDetails = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "end_ts_millis"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "slee_wakeup_ts_millis"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "sleep_onset_ts_millis"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "sleep_tz_offset_in_mins"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "start_ts_millis"?: number | `${bigint}`;
};
/** Native schema StepDetailMetric. @see https://developers.sensorbio.com/ */
export type BiostrapWireStepDetailMetric = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: "Calories" | "Duration" | "Distance" | "Steps" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeseries"?: readonly (BiostrapWireTimeseriesItem)[];
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "Calories" | "Duration" | "Distance" | "Steps" | (string & {});
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Native float representation. */
    readonly "value"?: number;
    /** Native value is an avg field; preserve its source meaning. */
    readonly "value_is_an_avg"?: boolean;
};
/** Native schema StepDetailsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireStepDetailsResponseBody = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "daily_steps_goal"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native granularity field; preserve its source meaning. */
    readonly "granularity"?: "day" | "week" | "month" | "year" | (string & {});
    /** Native metrics field; preserve its source meaning. */
    readonly "metrics"?: readonly (BiostrapWireStepDetailMetric)[];
    /** Native int32 representation. */
    readonly "steps_goal_achieved_percentage"?: number | `${bigint}`;
};
/** Native schema StepsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireStepsResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWirePhysicalStats)[];
    /** Native links field; preserve its source meaning. */
    readonly "links"?: BiostrapWirePaginationLinks;
};
/** Native schema Survey. @see https://developers.sensorbio.com/ */
export type BiostrapWireSurvey = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: number | `${bigint}`;
    /** Native questions field; preserve its source meaning. */
    readonly "questions"?: readonly (BiostrapWireSurveyQuestion)[];
    /** Native survey id field; preserve its source meaning. */
    readonly "survey_id"?: string;
    /** Native survey type field; preserve its source meaning. */
    readonly "survey_type"?: BiostrapWirePublicapimodelsSurveyType;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
};
/** Native schema SurveyQuestion. @see https://developers.sensorbio.com/ */
export type BiostrapWireSurveyQuestion = {
    readonly [field: string]: unknown;
    /** Native answer percentage field; preserve its source meaning. */
    readonly "answer_percentage"?: readonly (string)[];
    /** Native float representation. */
    readonly "answer_strings"?: number;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native question text field; preserve its source meaning. */
    readonly "question_text"?: string;
};
/** Native schema SwimMetrics. @see https://developers.sensorbio.com/ */
export type BiostrapWireSwimMetrics = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_lap_time"?: number | `${bigint}`;
    /** Native calories per lap field; preserve its source meaning. */
    readonly "calories_per_lap"?: readonly (number)[];
    /** Native float representation. */
    readonly "laps"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "length_time"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "pool_length"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "strokes_per_lap"?: number | `${bigint}`;
};
/** Native schema TimeTzWrapper. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeTzWrapper = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: number | `${bigint}`;
};
/** Native schema TimeValuePoint. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeValuePoint = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "value"?: number;
};
/** Native schema TimeseriesActivitiesData. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeseriesActivitiesData = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp_ms"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone_offset_mins"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "value": number | `${bigint}`;
};
/** Native schema TimeseriesActivitiesResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeseriesActivitiesResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireTimeseriesActivitiesData)[];
};
/** Native schema TimeseriesBiometricsData. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeseriesBiometricsData = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: minute. */
    readonly "hr_bpm"?: number;
    /** Native float representation. */
    readonly "hrv_ms"?: number;
    /** Native float representation. Documented units/context: millisecond. */
    readonly "ibi_ms"?: number;
    /** Native float representation. Documented units/context: minute. */
    readonly "resp_rate_brpm"?: number;
    /** Native float representation. */
    readonly "spo2_pct"?: number;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: "continuous" | "passive" | "daytime_passive" | "daytime_continuous" | "sleep_passive" | "sleep_continuous" | "activity_passive" | "activity_continuous" | (string & {});
    /** Native int64 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp_ms"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone_offset_mins"?: number | `${bigint}`;
};
/** Native schema TimeseriesBiometricsResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeseriesBiometricsResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (BiostrapWireTimeseriesBiometricsData)[];
};
/** Native schema TimeseriesItem. @see https://developers.sensorbio.com/ */
export type BiostrapWireTimeseriesItem = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
    /** Native float representation. */
    readonly "value"?: number;
};
/** Native schema UserDeviceInfo. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserDeviceInfo = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "battery_percentage"?: number | `${bigint}`;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "last_battery_info_updated_at_ts"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "last_data_uploaded_at_ts"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "last_updated_at_tz_offset_mins"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type": "wristband" | "activity_pod" | "heart_rate_monitor" | "skin_temperature_sensor" | "ethos_wristband" | "ring" | "alter_wristband" | "kairos_wristband" | (string & {});
};
/** Native schema UserDeviceInfoResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserDeviceInfoResponseBody = {
    readonly [field: string]: unknown;
    /** Native devices field; preserve its source meaning. */
    readonly "devices"?: readonly (BiostrapWireUserDeviceInfo)[];
};
/** Native schema UserIDListResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserIDListResponseBody = {
    readonly [field: string]: unknown;
    /** Native user ids field; preserve its source meaning. */
    readonly "user_ids"?: readonly (string)[];
};
/** Native schema UserListResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserListResponseBody = {
    readonly [field: string]: unknown;
    /** Native pagination field; preserve its source meaning. */
    readonly "pagination"?: BiostrapWirePaginationResults;
    /** Native users field; preserve its source meaning. */
    readonly "users"?: readonly (BiostrapWireUserResponseData)[];
};
/** Native schema UserNotFoundResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserNotFoundResponseBody = {
    readonly [field: string]: unknown;
    /** Native detail field; preserve its source meaning. */
    readonly "detail"?: string;
    /** Native int64 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native title field; preserve its source meaning. */
    readonly "title"?: string;
};
/** Native schema UserResponseBody. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserResponseBody = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: BiostrapWireUserResponseData;
};
/** Native schema UserResponseData. @see https://developers.sensorbio.com/ */
export type BiostrapWireUserResponseData = {
    readonly [field: string]: unknown;
    /** Native birthday field; preserve its source meaning. */
    readonly "birthday": string;
    /** Native email field; preserve its source meaning. */
    readonly "email": string;
    /** Native gender field; preserve its source meaning. */
    readonly "gender": string;
    /** Native goals field; preserve its source meaning. */
    readonly "goals": BiostrapWireGoals;
    /** Native float representation. */
    readonly "height": number;
    /** Native id field; preserve its source meaning. */
    readonly "id": string;
    /** Native name field; preserve its source meaning. */
    readonly "name": string;
    /** Native photo url field; preserve its source meaning. */
    readonly "photo_url"?: string;
    /** Native float representation. Documented units/context: kilogram. */
    readonly "weight": number;
};
/** Native schema ValueUnitWrapper. @see https://developers.sensorbio.com/ */
export type BiostrapWireValueUnitWrapper = {
    readonly [field: string]: unknown;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Native float representation. */
    readonly "value"?: number;
    /** Native value type field; preserve its source meaning. */
    readonly "value_type"?: string;
};
/** Native schema WorkoutStats. @see https://developers.sensorbio.com/ */
export type BiostrapWireWorkoutStats = {
    readonly [field: string]: unknown;
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: readonly (BiostrapWireActivity)[];
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface BiostrapWireModels {
    readonly "ActivitiesResponseBody": BiostrapWireActivitiesResponseBody;
    readonly "Activity": BiostrapWireActivity;
    readonly "ActivityFormQuality": BiostrapWireActivityFormQuality;
    readonly "ActivityMuscleTarget": BiostrapWireActivityMuscleTarget;
    readonly "ActivityRepUnit": BiostrapWireActivityRepUnit;
    readonly "ActivityWeightUnit": BiostrapWireActivityWeightUnit;
    readonly "Activity_FormQuality": BiostrapWireActivity_FormQuality;
    readonly "Activity_MuscleTarget": BiostrapWireActivity_MuscleTarget;
    readonly "Activity_RepUnit": BiostrapWireActivity_RepUnit;
    readonly "Activity_WeightUnit": BiostrapWireActivity_WeightUnit;
    readonly "AdditionalBiometrics": BiostrapWireAdditionalBiometrics;
    readonly "AnonymousMonitoringInfo": BiostrapWireAnonymousMonitoringInfo;
    readonly "AnonymousMonitoringInfoResponseBody": BiostrapWireAnonymousMonitoringInfoResponseBody;
    readonly "BiometricsResponseBody": BiostrapWireBiometricsResponseBody;
    readonly "CalorieDetailMetric": BiostrapWireCalorieDetailMetric;
    readonly "CalorieDetailsResponseBody": BiostrapWireCalorieDetailsResponseBody;
    readonly "CardioMetrics": BiostrapWireCardioMetrics;
    readonly "CardioMetricsEnvironment": BiostrapWireCardioMetricsEnvironment;
    readonly "CardioMetrics_Environment": BiostrapWireCardioMetrics_Environment;
    readonly "CardioStats": BiostrapWireCardioStats;
    readonly "CreateDeviceSubscriptionRequestBody": BiostrapWireCreateDeviceSubscriptionRequestBody;
    readonly "DailySleepDetailsResponseBody": BiostrapWireDailySleepDetailsResponseBody;
    readonly "DateSleepDetailMetrics": BiostrapWireDateSleepDetailMetrics;
    readonly "DateSleepStagesPercentages": BiostrapWireDateSleepStagesPercentages;
    readonly "DeviceSubscriptionResponse": BiostrapWireDeviceSubscriptionResponse;
    readonly "DeviceSubscriptionsListResponse": BiostrapWireDeviceSubscriptionsListResponse;
    readonly "ErrorResponse": BiostrapWireErrorResponse;
    readonly "File": BiostrapWireFile;
    readonly "GenericParameterError": BiostrapWireGenericParameterError;
    readonly "Goals": BiostrapWireGoals;
    readonly "GranularSleepDetailsResponseBody": BiostrapWireGranularSleepDetailsResponseBody;
    readonly "Insight": BiostrapWireInsight;
    readonly "InsightType": BiostrapWireInsightType;
    readonly "Insight_INSIGHT_TYPE": BiostrapWireInsight_INSIGHT_TYPE;
    readonly "Insights": BiostrapWireInsights;
    readonly "InsightsResponseBody": BiostrapWireInsightsResponseBody;
    readonly "JobStatusResponseBody": BiostrapWireJobStatusResponseBody;
    readonly "LockUnlockDeviceToUserResponseBody": BiostrapWireLockUnlockDeviceToUserResponseBody;
    readonly "LoginTokenResponseBody": BiostrapWireLoginTokenResponseBody;
    readonly "MonitoringInfo": BiostrapWireMonitoringInfo;
    readonly "MonitoringInfoResponseBody": BiostrapWireMonitoringInfoResponseBody;
    readonly "PaginationLinks": BiostrapWirePaginationLinks;
    readonly "PaginationResults": BiostrapWirePaginationResults;
    readonly "ParameterErrorSource": BiostrapWireParameterErrorSource;
    readonly "PhysicalStats": BiostrapWirePhysicalStats;
    readonly "ProtoSurveyType": BiostrapWireProtoSurveyType;
    readonly "PublicapimodelsSurveyType": BiostrapWirePublicapimodelsSurveyType;
    readonly "RecoveryScoreDetailsResponseBody": BiostrapWireRecoveryScoreDetailsResponseBody;
    readonly "RegisterOrganizationUserResponseBody": BiostrapWireRegisterOrganizationUserResponseBody;
    readonly "RequestRawDataDownloadResponseBody": BiostrapWireRequestRawDataDownloadResponseBody;
    readonly "SDKTokenRequestBody": BiostrapWireSDKTokenRequestBody;
    readonly "SDKTokenResponseBody": BiostrapWireSDKTokenResponseBody;
    readonly "ScoresResponseBody": BiostrapWireScoresResponseBody;
    readonly "ScoresResponseData": BiostrapWireScoresResponseData;
    readonly "SendInvitationRequestBody": BiostrapWireSendInvitationRequestBody;
    readonly "SendInvitationResponseBody": BiostrapWireSendInvitationResponseBody;
    readonly "SendInvitationResponseInviteLink": BiostrapWireSendInvitationResponseInviteLink;
    readonly "SleepAccounting": BiostrapWireSleepAccounting;
    readonly "SleepAccountingItem": BiostrapWireSleepAccountingItem;
    readonly "SleepDetailMetrics": BiostrapWireSleepDetailMetrics;
    readonly "SleepDisturbanceGraph": BiostrapWireSleepDisturbanceGraph;
    readonly "SleepDisturbanceGraphStageInfo": BiostrapWireSleepDisturbanceGraphStageInfo;
    readonly "SleepDisturbanceStageSegment": BiostrapWireSleepDisturbanceStageSegment;
    readonly "SleepDisturbances": BiostrapWireSleepDisturbances;
    readonly "SleepMetric": BiostrapWireSleepMetric;
    readonly "SleepMetricValue": BiostrapWireSleepMetricValue;
    readonly "SleepScore": BiostrapWireSleepScore;
    readonly "SleepStage": BiostrapWireSleepStage;
    readonly "SleepStageInterval": BiostrapWireSleepStageInterval;
    readonly "SleepStagesPercentages": BiostrapWireSleepStagesPercentages;
    readonly "SleepStagesTimeInterval": BiostrapWireSleepStagesTimeInterval;
    readonly "SleepStats": BiostrapWireSleepStats;
    readonly "SleepStatsResponseBody": BiostrapWireSleepStatsResponseBody;
    readonly "SleepTags": BiostrapWireSleepTags;
    readonly "SleepTimeDetails": BiostrapWireSleepTimeDetails;
    readonly "StepDetailMetric": BiostrapWireStepDetailMetric;
    readonly "StepDetailsResponseBody": BiostrapWireStepDetailsResponseBody;
    readonly "StepsResponseBody": BiostrapWireStepsResponseBody;
    readonly "Survey": BiostrapWireSurvey;
    readonly "SurveyQuestion": BiostrapWireSurveyQuestion;
    readonly "SwimMetrics": BiostrapWireSwimMetrics;
    readonly "TimeTzWrapper": BiostrapWireTimeTzWrapper;
    readonly "TimeValuePoint": BiostrapWireTimeValuePoint;
    readonly "TimeseriesActivitiesData": BiostrapWireTimeseriesActivitiesData;
    readonly "TimeseriesActivitiesResponseBody": BiostrapWireTimeseriesActivitiesResponseBody;
    readonly "TimeseriesBiometricsData": BiostrapWireTimeseriesBiometricsData;
    readonly "TimeseriesBiometricsResponseBody": BiostrapWireTimeseriesBiometricsResponseBody;
    readonly "TimeseriesItem": BiostrapWireTimeseriesItem;
    readonly "UserDeviceInfo": BiostrapWireUserDeviceInfo;
    readonly "UserDeviceInfoResponseBody": BiostrapWireUserDeviceInfoResponseBody;
    readonly "UserIDListResponseBody": BiostrapWireUserIDListResponseBody;
    readonly "UserListResponseBody": BiostrapWireUserListResponseBody;
    readonly "UserNotFoundResponseBody": BiostrapWireUserNotFoundResponseBody;
    readonly "UserResponseBody": BiostrapWireUserResponseBody;
    readonly "UserResponseData": BiostrapWireUserResponseData;
    readonly "ValueUnitWrapper": BiostrapWireValueUnitWrapper;
    readonly "WorkoutStats": BiostrapWireWorkoutStats;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface BiostrapWireResponses {
    /** POST /sdk/v1/token; preserve native fields. */
    readonly "exchangeSDKToken": BiostrapWireSDKTokenResponseBody;
    /** GET /v1/activities; preserve native fields. */
    readonly "getActivities": BiostrapWireActivitiesResponseBody;
    /** GET /v1/biometrics; preserve native fields. */
    readonly "getBiometrics": BiostrapWireBiometricsResponseBody;
    /** GET /v1/calorie/details; preserve native fields. */
    readonly "getCalorieDetails": BiostrapWireCalorieDetailsResponseBody;
    /** GET /v1/device-info; preserve native fields. */
    readonly "getUserDeviceInfo": BiostrapWireUserDeviceInfoResponseBody;
    /** GET /v1/insights; preserve native fields. */
    readonly "getInsights": BiostrapWireInsightsResponseBody;
    /** GET /v1/monitoring; preserve native fields. */
    readonly "getMonitoringInfo": BiostrapWireMonitoringInfoResponseBody;
    /** POST /v1/organizations/data-download/raw/send-request; preserve native fields. */
    readonly "requestRawDataDownload": BiostrapWireRequestRawDataDownloadResponseBody;
    /** GET /v1/organizations/device-subscriptions/all; preserve native fields. */
    readonly "getDeviceSubscriptions": BiostrapWireDeviceSubscriptionsListResponse;
    /** POST /v1/organizations/device-subscriptions/create; preserve native fields. */
    readonly "createDeviceSubscription": BiostrapWireDeviceSubscriptionResponse;
    /** GET /v1/organizations/device-subscriptions/qr-codes.pdf; preserve native fields. */
    readonly "downloadDeviceSubscriptionsQRCodesPDF": unknown;
    /** GET /v1/organizations/device-subscriptions/subscription/{lookupID}; preserve native fields. */
    readonly "getDeviceSubscription": BiostrapWireDeviceSubscriptionResponse;
    /** GET /v1/organizations/device-subscriptions/subscription/{subscriptionID}/qr-code.pdf; preserve native fields. */
    readonly "getDeviceSubscriptionQRCodePDF": unknown;
    /** GET /v1/organizations/device-subscriptions/subscription/{subscriptionID}/qr-code.png; preserve native fields. */
    readonly "getDeviceSubscriptionQRCodePNG": unknown;
    /** PUT /v1/organizations/device-subscriptions/update; preserve native fields. */
    readonly "updateDeviceSubscription": BiostrapWireDeviceSubscriptionResponse;
    /** POST /v1/organizations/invite-user; preserve native fields. */
    readonly "postInviteUser": BiostrapWireSendInvitationResponseBody;
    /** GET /v1/organizations/job-status; preserve native fields. */
    readonly "getDataDownloadJobStatus": BiostrapWireJobStatusResponseBody;
    /** POST /v1/organizations/login-qr-code; preserve native fields. */
    readonly "postLoginQRCode": BiostrapWireFile;
    /** POST /v1/organizations/login-tokens; preserve native fields. */
    readonly "postLoginToken": BiostrapWireLoginTokenResponseBody;
    /** POST /v1/organizations/sign-user-up; preserve native fields. */
    readonly "postSignUpOrganizationUser": BiostrapWireRegisterOrganizationUserResponseBody;
    /** POST /v1/organizations/user-device-lock; preserve native fields. */
    readonly "postLockUnlockDeviceToUser": BiostrapWireLockUnlockDeviceToUserResponseBody;
    /** GET /v1/organizations/users; preserve native fields. */
    readonly "getOrganizationUsers": BiostrapWireUserListResponseBody;
    /** GET /v1/organizations/users/ids; preserve native fields. */
    readonly "getOrganizationUserIDs": BiostrapWireUserIDListResponseBody;
    /** GET /v1/scores; preserve native fields. */
    readonly "getScores": BiostrapWireScoresResponseBody;
    /** GET /v1/scores/recovery/details; preserve native fields. */
    readonly "getRecoveryScoreDetails": BiostrapWireRecoveryScoreDetailsResponseBody;
    /** GET /v1/sleep; preserve native fields. */
    readonly "getSleepStats": BiostrapWireSleepStatsResponseBody;
    /** GET /v1/sleep/details/day; preserve native fields. */
    readonly "getDailySleepDetails": BiostrapWireDailySleepDetailsResponseBody;
    /** GET /v1/sleep/details/granular; preserve native fields. */
    readonly "getGranularSleepDetails": BiostrapWireGranularSleepDetailsResponseBody;
    /** GET /v1/step/details; preserve native fields. */
    readonly "getStepDetails": BiostrapWireStepDetailsResponseBody;
    /** GET /v1/steps; preserve native fields. */
    readonly "getSteps": BiostrapWireStepsResponseBody;
    /** GET /v1/timeseries/activity-normalized; preserve native fields. */
    readonly "getTimeseriesActivityNormalized": BiostrapWireTimeseriesActivitiesResponseBody;
    /** GET /v1/timeseries/biometrics/cm; preserve native fields. */
    readonly "getTimeseriesBiometricsContinuousMode": BiostrapWireTimeseriesBiometricsResponseBody;
    /** GET /v1/user; preserve native fields. */
    readonly "getUser": BiostrapWireUserResponseBody;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface BiostrapWireGetResponses {
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/activities": BiostrapWireResponses["getActivities"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/biometrics": BiostrapWireResponses["getBiometrics"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/calorie/details": BiostrapWireResponses["getCalorieDetails"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/device-info": BiostrapWireResponses["getUserDeviceInfo"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/insights": BiostrapWireResponses["getInsights"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/monitoring": BiostrapWireResponses["getMonitoringInfo"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/device-subscriptions/all": BiostrapWireResponses["getDeviceSubscriptions"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/device-subscriptions/qr-codes.pdf": BiostrapWireResponses["downloadDeviceSubscriptionsQRCodesPDF"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/device-subscriptions/subscription/{lookupID}": BiostrapWireResponses["getDeviceSubscription"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/device-subscriptions/subscription/{subscriptionID}/qr-code.pdf": BiostrapWireResponses["getDeviceSubscriptionQRCodePDF"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/device-subscriptions/subscription/{subscriptionID}/qr-code.png": BiostrapWireResponses["getDeviceSubscriptionQRCodePNG"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/job-status": BiostrapWireResponses["getDataDownloadJobStatus"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/users": BiostrapWireResponses["getOrganizationUsers"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/organizations/users/ids": BiostrapWireResponses["getOrganizationUserIDs"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/scores": BiostrapWireResponses["getScores"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/scores/recovery/details": BiostrapWireResponses["getRecoveryScoreDetails"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/sleep": BiostrapWireResponses["getSleepStats"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/sleep/details/day": BiostrapWireResponses["getDailySleepDetails"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/sleep/details/granular": BiostrapWireResponses["getGranularSleepDetails"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/step/details": BiostrapWireResponses["getStepDetails"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/steps": BiostrapWireResponses["getSteps"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/timeseries/activity-normalized": BiostrapWireResponses["getTimeseriesActivityNormalized"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/timeseries/biometrics/cm": BiostrapWireResponses["getTimeseriesBiometricsContinuousMode"];
    /** @see https://developers.sensorbio.com/ */
    readonly "/v1/user": BiostrapWireResponses["getUser"];
}
