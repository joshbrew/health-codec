/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://www.polar.com/accesslink-api/

 */
/** Native schema training-load-pro-rpe-enum. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiretraining_load_pro_rpe_enum = "UNKNOWN" | "RPE_NONE" | "RPE_EASY" | "RPE_LIGHT" | "RPE_FAIRLY_BRISK" | "RPE_BRISK" | "RPE_MODERATE" | "RPE_FAIRLY_HARD" | "RPE_HARD" | "RPE_EXHAUSTING" | "RPE_EXTREME" | (string & {});
/** Native schema training-load-pro-load-enum. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiretraining_load_pro_load_enum = "UNKNOWN" | "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH" | "NOT_AVAILABLE" | (string & {});
/** Native schema training-load-pro-sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiretraining_load_pro_sample = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native float representation. */
    readonly "cardio-load"?: number;
    /** Native float representation. */
    readonly "muscle-load"?: number;
    /** Native float representation. */
    readonly "perceived-load"?: number;
    /** Native cardio load interpretation field; preserve its source meaning. */
    readonly "cardio-load-interpretation"?: PolarAccessLinkWiretraining_load_pro_load_enum;
    /** Native muscle load interpretation field; preserve its source meaning. */
    readonly "muscle-load-interpretation"?: PolarAccessLinkWiretraining_load_pro_load_enum;
    /** Native perceived load interpretation field; preserve its source meaning. */
    readonly "perceived-load-interpretation"?: PolarAccessLinkWiretraining_load_pro_load_enum;
    /** Native user rpe field; preserve its source meaning. */
    readonly "user-rpe"?: PolarAccessLinkWiretraining_load_pro_rpe_enum;
};
/** Native schema cardio-load-schema. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecardio_load_schema = readonly (PolarAccessLinkWirecardio_load)[];
/** Native schema cardio-load. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecardio_load = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "cardio_load_status"?: PolarAccessLinkWirecardio_load_status_enum;
    /** Native float representation. */
    readonly "cardio_load"?: number;
    /** Native float representation. */
    readonly "strain"?: number;
    /** Native float representation. */
    readonly "tolerance"?: number;
    /** Native float representation. */
    readonly "cardio_load_ratio"?: number;
    /** Native cardio load level field; preserve its source meaning. */
    readonly "cardio_load_level"?: PolarAccessLinkWirecardio_load_levels;
};
/** Native schema cardio-load-status-enum. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecardio_load_status_enum = "LOAD_STATUS_NOT_AVAILABLE" | "DETRAINING" | "MAINTAINING" | "PRODUCTIVE" | "OVERREACHING" | "RECOVERY_AFTER_OVERREACHING" | "PRODUCTIVE_DROPPED_FROM_OVERREACHING" | "PRODUCTIVE_ALMOST_OVERREACHING" | "UNRECOGNIZED" | (string & {});
/** Native schema cardio-load-levels. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecardio_load_levels = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "very_low"?: number;
    /** Native float representation. */
    readonly "low"?: number;
    /** Native float representation. */
    readonly "medium"?: number;
    /** Native float representation. */
    readonly "high"?: number;
    /** Native float representation. */
    readonly "very-high"?: number;
};
/** Native schema AvailableUserData. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireAvailableUserData = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "user-id"?: number | `${bigint}`;
    /** Native data type field; preserve its source meaning. */
    readonly "data-type"?: "EXERCISE" | "ACTIVITY_SUMMARY" | "PHYSICAL_INFORMATION" | (string & {});
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
};
/** Native schema DurationZone. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireDurationZone = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native inzone field; preserve its source meaning. */
    readonly "inzone"?: string;
};
/** Native schema HeartRate. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireHeartRate = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "average"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maximum"?: number | `${bigint}`;
};
/** Native schema UserExtraInfo. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireUserExtraInfo = {
    readonly [field: string]: unknown;
    /** Native value field; preserve its source meaning. */
    readonly "value"?: string;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema activity. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar-user"?: string;
    /** Native int64 representation. */
    readonly "transaction-id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native created field; preserve its source meaning. */
    readonly "created"?: string;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "active-calories"?: number | `${bigint}`;
    /** Native duration field; preserve its source meaning. */
    readonly "duration"?: string;
    /** Native int32 representation. */
    readonly "active-steps"?: number | `${bigint}`;
};
/** Native schema array-of-activity-summary-with-all-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirearray_of_activity_summary_with_all_samples = readonly (PolarAccessLinkWireactivity_summary_with_all_samples)[];
/** Native schema activity-summary-with-all-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_summary_with_all_samples = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Native active duration field; preserve its source meaning. */
    readonly "active_duration"?: string;
    /** Native inactive duration field; preserve its source meaning. */
    readonly "inactive_duration"?: string;
    /** Native float representation. */
    readonly "daily_activity"?: number;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "active_calories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "inactivity_alert_count"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance_from_steps"?: number;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: PolarAccessLinkWireactivity_day_with_samples;
};
/** Native schema activity-summary. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_summary = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Native active duration field; preserve its source meaning. */
    readonly "active_duration"?: string;
    /** Native inactive duration field; preserve its source meaning. */
    readonly "inactive_duration"?: string;
    /** Native float representation. */
    readonly "daily_activity"?: number;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "active_calories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "inactivity_alert_count"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance_from_steps"?: number;
};
/** Native schema activity-log. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_log = {
    readonly [field: string]: unknown;
    /** Native activity log field; preserve its source meaning. */
    readonly "activity-log"?: readonly (string)[];
};
/** Native schema activity-step-sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_step_sample = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
};
/** Native schema array-of-activity-day-with-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirearray_of_activity_day_with_samples = readonly (PolarAccessLinkWireactivity_day_with_samples)[];
/** Native schema activity-day-with-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_day_with_samples = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: PolarAccessLinkWireactivity_steps2;
    /** Native activity zones field; preserve its source meaning. */
    readonly "activity_zones"?: PolarAccessLinkWireactivity_zone_samples2;
    /** Native inactivity stamps field; preserve its source meaning. */
    readonly "inactivity_stamps"?: readonly ({
        readonly [field: string]: unknown;
        /** Native stamp field; preserve its source meaning. */
        readonly "stamp"?: string;
    })[];
};
/** Native schema activity-steps2. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_steps2 = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: millisecond. */
    readonly "interval_ms"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "total_steps"?: number | `${bigint}`;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWireactivity_step_sample2)[];
};
/** Native schema activity-step-sample2. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_step_sample2 = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
};
/** Native schema activity-step-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_step_samples = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "interval"?: number | `${bigint}`;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWireactivity_step_sample)[];
};
/** Native schema activity-zone-sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_zone_sample = {
    readonly [field: string]: unknown;
    /** Native activity zones field; preserve its source meaning. */
    readonly "activity-zones"?: readonly (PolarAccessLinkWireDurationZone)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
};
/** Native schema activity-zone-sample2. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_zone_sample2 = {
    readonly [field: string]: unknown;
    /** Native zone field; preserve its source meaning. */
    readonly "zone"?: "SEDENTARY" | "LIGHT" | "SLEEP" | "MODERATE" | "VIGOROUS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
};
/** Native schema activity-zone-samples2. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_zone_samples2 = {
    readonly [field: string]: unknown;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWireactivity_zone_sample2)[];
};
/** Native schema activity-zone-samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireactivity_zone_samples = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "interval"?: number | `${bigint}`;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWireactivity_zone_sample)[];
};
/** Native schema available-user-datas. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireavailable_user_datas = {
    readonly [field: string]: unknown;
    /** Native available user data field; preserve its source meaning. */
    readonly "available-user-data"?: readonly (PolarAccessLinkWireAvailableUserData)[];
};
/** Native schema error. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireerror = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native errorType field; preserve its source meaning. */
    readonly "errorType"?: string;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native corrId field; preserve its source meaning. */
    readonly "corrId"?: string;
};
/** Native schema exercise. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireexercise = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "upload-time"?: string;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar-user"?: string;
    /** Native int64 representation. */
    readonly "transaction-id"?: number | `${bigint}`;
    /** Native device field; preserve its source meaning. */
    readonly "device"?: string;
    /** Native device id field; preserve its source meaning. */
    readonly "device-id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start-time"?: string;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start-time-utc-offset"?: number | `${bigint}`;
    /** Native duration field; preserve its source meaning. */
    readonly "duration"?: string;
    /** Native int32 representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native heart rate field; preserve its source meaning. */
    readonly "heart-rate"?: PolarAccessLinkWireHeartRate;
    /** Native float representation. */
    readonly "training-load"?: number;
    /** Native sport field; preserve its source meaning. */
    readonly "sport"?: string;
    /** Native has route field; preserve its source meaning. */
    readonly "has-route"?: boolean;
    /** Native int64 representation. */
    readonly "club-id"?: number | `${bigint}`;
    /** Native club name field; preserve its source meaning. */
    readonly "club-name"?: string;
    /** Native detailed sport info field; preserve its source meaning. */
    readonly "detailed-sport-info"?: string;
    /** Native int32 representation. */
    readonly "fat-percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "carbohydrate-percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "protein-percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "running-index"?: number | `${bigint}`;
    /** Native training load pro field; preserve its source meaning. */
    readonly "training-load-pro"?: PolarAccessLinkWiretraining_load_pro_sample;
};
/** Native schema exerciseHashId. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireexerciseHashId = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "upload_time"?: string;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar_user"?: string;
    /** Native device field; preserve its source meaning. */
    readonly "device"?: string;
    /** Native device id field; preserve its source meaning. */
    readonly "device_id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time_utc_offset"?: number | `${bigint}`;
    /** Native duration field; preserve its source meaning. */
    readonly "duration"?: string;
    /** Native int32 representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native heart rate field; preserve its source meaning. */
    readonly "heart_rate"?: PolarAccessLinkWireHeartRate;
    /** Native float representation. */
    readonly "training_load"?: number;
    /** Native sport field; preserve its source meaning. */
    readonly "sport"?: string;
    /** Native has route field; preserve its source meaning. */
    readonly "has_route"?: boolean;
    /** Native int64 representation. */
    readonly "club_id"?: number | `${bigint}`;
    /** Native club name field; preserve its source meaning. */
    readonly "club_name"?: string;
    /** Native detailed sport info field; preserve its source meaning. */
    readonly "detailed_sport_info"?: string;
    /** Native int32 representation. */
    readonly "fat_percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "carbohydrate_percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "protein_percentage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "running-index"?: number | `${bigint}`;
    /** Native heart rate zones field; preserve its source meaning. */
    readonly "heart_rate_zones"?: readonly (PolarAccessLinkWirezone)[];
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWiresample)[];
    /** Native route field; preserve its source meaning. */
    readonly "route"?: readonly (PolarAccessLinkWirelocation)[];
    /** Native training load pro field; preserve its source meaning. */
    readonly "training_load_pro"?: PolarAccessLinkWiretraining_load_pro_sample;
};
/** Native schema exercisesHashId. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireexercisesHashId = readonly (PolarAccessLinkWireexerciseHashId)[];
/** Native schema exercises. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireexercises = {
    readonly [field: string]: unknown;
    /** Native exercises field; preserve its source meaning. */
    readonly "exercises"?: readonly (string)[];
};
/** Native schema physical-info. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirephysical_info = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: kilogram. */
    readonly "weight"?: number;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native date-time representation. */
    readonly "modified"?: string;
    /** Native date representation. */
    readonly "birthday"?: string;
    /** Native gender field; preserve its source meaning. */
    readonly "gender"?: "MALE" | "FEMALE" | (string & {});
    /** Native int32 representation. */
    readonly "maximum_heart_rate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "resting_heart_rate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "aerobic_threshold"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "anaerobic_threshold"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "vo2_max"?: number | `${bigint}`;
    /** Native weight source field; preserve its source meaning. */
    readonly "weight_source"?: "SOURCE_DEFAULT" | "SOURCE_ESTIMATE" | "SOURCE_USER" | "SOURCE_MEASURED" | "SOURCE_KEEP" | (string & {});
    /** Native training background field; preserve its source meaning. */
    readonly "training_background"?: "OCCASIONAL" | "REGULAR" | "FREQUENT" | "HEAVY" | "SEMI_PRO" | "PRO" | (string & {});
    /** Native typical day field; preserve its source meaning. */
    readonly "typical_day"?: "MOSTLY_SITTING" | "MOSTLY_STANDING" | "MOSTLY_MOVING" | (string & {});
    /** Native sleep goal field; preserve its source meaning. */
    readonly "sleep_goal"?: string;
};
/** Native schema physical-information. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirephysical_information = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "transaction-id"?: number | `${bigint}`;
    /** Native created field; preserve its source meaning. */
    readonly "created"?: string;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar-user"?: string;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native int32 representation. */
    readonly "maximum-heart-rate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "resting-heart-rate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "aerobic-threshold"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "anaerobic-threshold"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "vo2-max"?: number | `${bigint}`;
    /** Native weight source field; preserve its source meaning. */
    readonly "weight-source"?: "SOURCE_MEASURED" | "SOURCE_USER" | (string & {});
};
/** Native schema physical-informations. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirephysical_informations = {
    readonly [field: string]: unknown;
    /** Native physical informations field; preserve its source meaning. */
    readonly "physical-informations"?: readonly (string)[];
};
/** Native schema register. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireregister = {
    readonly [field: string]: unknown;
    /** Native member id field; preserve its source meaning. */
    readonly "member-id": string;
};
/** Native schema sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiresample = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: second. */
    readonly "recording-rate"?: number | `${bigint}`;
    /** Native byte representation. */
    readonly "sample-type"?: string;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: string;
};
/** Native schema samples. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiresamples = {
    readonly [field: string]: unknown;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (string)[];
};
/** Native schema location. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirelocation = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "latitude"?: number;
    /** Native double representation. */
    readonly "longitude"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
    /** Native int64 representation. */
    readonly "satellites"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "fix"?: number | `${bigint}`;
};
/** Native schema route. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireroute = readonly (PolarAccessLinkWirelocation)[];
/** Native schema transaction-location. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiretransaction_location = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "transaction-id"?: number | `${bigint}`;
    /** Native uri representation. */
    readonly "resource-uri"?: string;
};
/** Native schema user. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireuser = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "polar-user-id"?: number | `${bigint}`;
    /** Native member id field; preserve its source meaning. */
    readonly "member-id"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "registration-date"?: string;
    /** Native first name field; preserve its source meaning. */
    readonly "first-name"?: string;
    /** Native last name field; preserve its source meaning. */
    readonly "last-name"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "birthdate"?: string;
    /** Native gender field; preserve its source meaning. */
    readonly "gender"?: "MALE" | "FEMALE" | (string & {});
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native extra info field; preserve its source meaning. */
    readonly "extra-info"?: readonly (PolarAccessLinkWireUserExtraInfo)[];
};
/** Native schema createdWebhook. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecreatedWebhook = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: {
        readonly [field: string]: unknown;
        /** Native id field; preserve its source meaning. */
        readonly "id"?: string;
        /** Native events field; preserve its source meaning. */
        readonly "events"?: readonly (PolarAccessLinkWirewebhookType)[];
        /** Native uri representation. */
        readonly "url"?: string;
        /** Native signature secret key field; preserve its source meaning. */
        readonly "signature_secret_key"?: string;
    };
};
/** Native schema webhookInfo. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookInfo = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly ({
        readonly [field: string]: unknown;
        /** Native id field; preserve its source meaning. */
        readonly "id"?: string;
        /** Native events field; preserve its source meaning. */
        readonly "events"?: readonly (PolarAccessLinkWirewebhookType)[];
        /** Native uri representation. */
        readonly "url"?: string;
        /** Native active field; preserve its source meaning. */
        readonly "active"?: boolean;
    })[];
};
/** Native schema webhookPatch. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPatch = {
    readonly [field: string]: unknown;
    /** Native events field; preserve its source meaning. */
    readonly "events"?: readonly (PolarAccessLinkWirewebhookType)[];
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadExercise. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadExercise = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native entity id field; preserve its source meaning. */
    readonly "entity_id"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadSleep. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadSleep = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadContinuousHeartRate. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadContinuousHeartRate = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadCircadianBedtime. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadCircadianBedtime = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native from field; preserve its source meaning. */
    readonly "from"?: string;
    /** Native to field; preserve its source meaning. */
    readonly "to"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadAlertness. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadAlertness = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native from field; preserve its source meaning. */
    readonly "from"?: string;
    /** Native to field; preserve its source meaning. */
    readonly "to"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadActivitySummary. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadActivitySummary = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPayloadPhysicalInformation. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPayloadPhysicalInformation = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: string;
    /** Native int64 representation. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native uri representation. */
    readonly "url"?: string;
};
/** Native schema webhookPing. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookPing = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: "PING" | (string & {});
};
/** Native schema webhookRequest. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookRequest = {
    readonly [field: string]: unknown;
    /** Native events field; preserve its source meaning. */
    readonly "events": readonly (PolarAccessLinkWirewebhookType)[];
    /** Native uri representation. */
    readonly "url": string;
};
/** Native schema webhookType. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirewebhookType = "EXERCISE" | "SLEEP" | "CONTINUOUS_HEART_RATE" | "SLEEP_WISE_CIRCADIAN_BEDTIME" | "SLEEP_WISE_ALERTNESS" | "ACTIVITY_SUMMARY" | "PHYSICAL_INFORMATION" | (string & {});
/** Native schema zone. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirezone = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lower-limit"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "upper-limit"?: number | `${bigint}`;
    /** Native in zone field; preserve its source meaning. */
    readonly "in-zone"?: string;
};
/** Native schema zones. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirezones = {
    readonly [field: string]: unknown;
    /** Native zone field; preserve its source meaning. */
    readonly "zone"?: readonly (PolarAccessLinkWirezone)[];
};
/** Native schema sleep. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWiresleep = {
    readonly [field: string]: unknown;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar_user"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_end_time"?: string;
    /** Native device id field; preserve its source meaning. */
    readonly "device_id"?: string;
    /** Native float representation. */
    readonly "continuity"?: number;
    /** Native int32 representation. */
    readonly "continuity_class"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "light_sleep"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "deep_sleep"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "rem_sleep"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "unrecognized_sleep_stage"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleep_score"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "total_interruption_duration"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sleep_charge"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "sleep_goal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sleep_rating"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "short_interruption_duration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "long_interruption_duration"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sleep_cycles"?: number | `${bigint}`;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "group_duration_score"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "group_solidity_score"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "group_regeneration_score"?: number;
    /** Native hypnogram field; preserve its source meaning. */
    readonly "hypnogram"?: {
        readonly [field: string]: unknown;
    };
    /** Documented units/context: minute, bpm. */
    readonly "heart_rate_samples"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema nights. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirenights = {
    readonly [field: string]: unknown;
    /** Native nights field; preserve its source meaning. */
    readonly "nights"?: readonly (PolarAccessLinkWiresleep)[];
};
/** Native schema available-sleep. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireavailable_sleep = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
};
/** Native schema available-sleeps. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireavailable_sleeps = {
    readonly [field: string]: unknown;
    /** Native available field; preserve its source meaning. */
    readonly "available"?: readonly (PolarAccessLinkWireavailable_sleep)[];
};
/** Native schema nightly-recharge. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirenightly_recharge = {
    readonly [field: string]: unknown;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar_user"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. Documented units/context: minute, hour, bpm. */
    readonly "heart_rate_avg"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond, minute, hour. */
    readonly "beat_to_beat_avg"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond, minute, hour. */
    readonly "heart_rate_variability_avg"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: minute, hour, bpm. */
    readonly "breathing_rate_avg"?: number;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "nightly_recharge_status"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: hour. */
    readonly "ans_charge"?: number;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "ans_charge_status"?: number | `${bigint}`;
    /** Documented units/context: millisecond, minute. */
    readonly "hrv_samples"?: {
        readonly [field: string]: unknown;
    };
    /** Documented units/context: minute, bpm. */
    readonly "breathing_samples"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema continuous-heartrate. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecontinuous_heartrate = {
    readonly [field: string]: unknown;
    /** Native polar user field; preserve its source meaning. */
    readonly "polar_user"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native heart rate samples field; preserve its source meaning. */
    readonly "heart_rate_samples"?: readonly ({
        readonly [field: string]: unknown;
        /** Documented units/context: minute, bpm. */
        readonly "heart_rate"?: number | `${bigint}`;
        /** Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "sample_time"?: string;
    })[];
};
/** Native schema recharges. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirerecharges = {
    readonly [field: string]: unknown;
    /** Native recharges field; preserve its source meaning. */
    readonly "recharges"?: readonly (PolarAccessLinkWirenightly_recharge)[];
};
/** Native schema alertness. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirealertness = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "grade"?: number;
    /** Native int32 representation. Documented units/context: second. */
    readonly "grade_validity_seconds"?: number | `${bigint}`;
    /** Native grade type field; preserve its source meaning. */
    readonly "grade_type"?: "GRADE_TYPE_UNKNOWN" | "GRADE_TYPE_PRIMARY" | "GRADE_TYPE_ADDITIONAL" | (string & {});
    /** Native grade classification field; preserve its source meaning. */
    readonly "grade_classification"?: "GRADE_CLASSIFICATION_UNKNOWN" | "GRADE_CLASSIFICATION_WEAK" | "GRADE_CLASSIFICATION_FAIR" | "GRADE_CLASSIFICATION_STRONG" | "GRADE_CLASSIFICATION_EXCELLENT" | (string & {});
    /** Native validity field; preserve its source meaning. */
    readonly "validity"?: "VALIDITY_UNKNOWN" | "VALIDITY_RESET" | "VALIDITY_NOT_VALID" | "VALIDITY_ESTIMATE" | "VALIDITY_VALID" | (string & {});
    /** Native sleep inertia field; preserve its source meaning. */
    readonly "sleep_inertia"?: "SLEEP_INERTIA_UNKNOWN" | "SLEEP_INERTIA_NO_INERTIA" | "SLEEP_INERTIA_MILD" | "SLEEP_INERTIA_MODERATE" | "SLEEP_INERTIA_HEAVY" | (string & {});
    /** Native sleep type field; preserve its source meaning. */
    readonly "sleep_type"?: "SLEEP_TYPE_UNKNOWN" | "SLEEP_TYPE_PRIMARY" | "SLEEP_TYPE_SECONDARY" | "SLEEP_TYPE_ARTIFICIAL" | (string & {});
    /** Native result type field; preserve its source meaning. */
    readonly "result_type"?: "ALERTNESS_TYPE_UNKNOWN" | "ALERTNESS_TYPE_PREDICTION" | "ALERTNESS_TYPE_HISTORY" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "period_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "period_end_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_period_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_period_end_time"?: string;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_timezone_offset_minutes"?: number | `${bigint}`;
    /** Native hourly data field; preserve its source meaning. */
    readonly "hourly_data"?: readonly (PolarAccessLinkWirealertness_hourly_data)[];
};
/** Native schema circadian-bedtime. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirecircadian_bedtime = {
    readonly [field: string]: unknown;
    /** Native validity field; preserve its source meaning. */
    readonly "validity"?: "VALIDITY_UNKNOWN" | "VALIDITY_RESET" | "VALIDITY_NOT_VALID" | "VALIDITY_ESTIMATE" | "VALIDITY_VALID" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "quality"?: "CIRCADIAN_BEDTIME_QUALITY_UNKNOWN" | "CIRCADIAN_BEDTIME_QUALITY_WEAK" | "CIRCADIAN_BEDTIME_QUALITY_COMPROMISED" | "CIRCADIAN_BEDTIME_QUALITY_CLEARLY_RECOGNIZABLE" | (string & {});
    /** Native result type field; preserve its source meaning. */
    readonly "result_type"?: "CIRCADIAN_BEDTIME_TYPE_UNKNOWN" | "CIRCADIAN_BEDTIME_TYPE_PREDICTION" | "CIRCADIAN_BEDTIME_TYPE_HISTORY" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "period_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "period_end_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "preferred_sleep_period_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "preferred_sleep_period_end_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_gate_start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_gate_end_time"?: string;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_timezone_offset_minutes"?: number | `${bigint}`;
};
/** Native schema alertness-hourly-data. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirealertness_hourly_data = {
    readonly [field: string]: unknown;
    /** Native validity field; preserve its source meaning. */
    readonly "validity"?: "VALIDITY_UNKNOWN" | "VALIDITY_RESET" | "VALIDITY_NOT_VALID" | "VALIDITY_ESTIMATE" | "VALIDITY_VALID" | (string & {});
    /** Native alertness level field; preserve its source meaning. */
    readonly "alertness_level"?: "ALERTNESS_LEVEL_UNKNOWN" | "ALERTNESS_LEVEL_MINIMAL" | "ALERTNESS_LEVEL_VERY_LOW" | "ALERTNESS_LEVEL_LOW" | "ALERTNESS_LEVEL_HIGH" | "ALERTNESS_LEVEL_VERY_HIGH" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
};
/** Native schema body-temperature-period. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirebody_temperature_period = {
    readonly [field: string]: unknown;
    /** Native source device id field; preserve its source meaning. */
    readonly "source_device_id"?: string;
    /** Native measurement type field; preserve its source meaning. */
    readonly "measurement_type"?: "TM_UNKNOWN" | "TM_SKIN_TEMPERATURE" | "TM_CORE_TEMPERATURE" | (string & {});
    /** Native sensor location field; preserve its source meaning. */
    readonly "sensor_location"?: "SL_UNKNOWN" | "SL_DISTAL" | "SL_PROXIMAL" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "modified_time"?: string;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWirebody_temperature_sample)[];
};
/** Native schema body-temperature-sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirebody_temperature_sample = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "temperature_celsius"?: number;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recording_time_delta_milliseconds"?: number | `${bigint}`;
};
/** Native schema skin-temperature. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireskin_temperature = {
    readonly [field: string]: unknown;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_time_skin_temperature_celsius"?: number;
    /** Native float representation. */
    readonly "deviation_from_baseline_celsius"?: number;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleep_date"?: string;
};
/** Native schema skin-contact-period. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireskin_contact_period = {
    readonly [field: string]: unknown;
    /** Native source device id field; preserve its source meaning. */
    readonly "source_device_id"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "modified_time"?: string;
    /** Native skin contact changes field; preserve its source meaning. */
    readonly "skin_contact_changes"?: readonly (PolarAccessLinkWireskin_contact_change)[];
};
/** Native schema skin-contact-change. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireskin_contact_change = {
    readonly [field: string]: unknown;
    /** Native skin contact field; preserve its source meaning. */
    readonly "skin_contact"?: boolean;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recording_time_delta_milliseconds"?: number | `${bigint}`;
};
/** Native schema ecg-test-result. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireecg_test_result = {
    readonly [field: string]: unknown;
    /** Native source device id field; preserve its source meaning. */
    readonly "source_device_id"?: string;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "test_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_zone_offset"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_heart_rate_bpm"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "heart_rate_variability_ms"?: number;
    /** Native heart rate variability level field; preserve its source meaning. */
    readonly "heart_rate_variability_level"?: "ECG_HRV_LEVEL_NO_BASELINE" | "ECG_HRV_LEVEL_BELOW_USUAL" | "ECG_HRV_LEVEL_USUAL" | "ECG_HRV_LEVEL_ABOVE_USUAL" | (string & {});
    /** Native float representation. */
    readonly "rri_ms"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pulse_transit_time_systolic_ms"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pulse_transit_time_diastolic_ms"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "pulse_transit_time_quality_index"?: number;
    /** Native samples field; preserve its source meaning. */
    readonly "samples"?: readonly (PolarAccessLinkWireecg_sample)[];
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "quality_measurements"?: readonly (PolarAccessLinkWirequality_measurement)[];
};
/** Native schema ecg-sample. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWireecg_sample = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recording_time_delta_ms"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "amplitude_mv"?: number;
};
/** Native schema quality-measurement. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirequality_measurement = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recording_time_delta_ms"?: number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "quality_level"?: "ECG_QUALITY_UNKNOWN" | "ECG_QUALITY_NO_CONTACT" | "ECG_QUALITY_LOW" | "ECG_QUALITY_HIGH" | (string & {});
};
/** Native schema spo2-test-result. @see https://www.polar.com/accesslink-api/ */
export type PolarAccessLinkWirespo2_test_result = {
    readonly [field: string]: unknown;
    /** Native source device id field; preserve its source meaning. */
    readonly "source_device_id"?: string;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "test_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_zone_offset"?: number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "test_status"?: "SPO2_TEST_PASSED" | "SPO2_TEST_INCONCLUSIVE_TOO_LOW_QUALITY_IN_SAMPLES" | "SPO2_TEST_INCONCLUSIVE_TOO_LOW_OVERALL_QUALITY" | "SPO2_TEST_INCONCLUSIVE_TOO_MANY_MISSING_SAMPLES" | (string & {});
    /** Native int32 representation. */
    readonly "blood_oxygen_percent"?: number | `${bigint}`;
    /** Native spo2 class field; preserve its source meaning. */
    readonly "spo2_class"?: "SPO2_CLASS_UNKNOWN" | "SPO2_CLASS_VERY_LOW" | "SPO2_CLASS_LOW" | "SPO2_CLASS_NORMAL" | (string & {});
    /** Native spo2 value deviation from baseline field; preserve its source meaning. */
    readonly "spo2_value_deviation_from_baseline"?: "DEVIATION_NO_BASELINE" | "DEVIATION_BELOW_USUAL" | "DEVIATION_USUAL" | "DEVIATION_ABOVE_USUAL" | (string & {});
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "spo2_quality_average_percent"?: number;
    /** Native int32 representation. */
    readonly "average_heart_rate_bpm"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "heart_rate_variability_ms"?: number;
    /** Native spo2 hrv deviation from baseline field; preserve its source meaning. */
    readonly "spo2_hrv_deviation_from_baseline"?: "DEVIATION_NO_BASELINE" | "DEVIATION_BELOW_USUAL" | "DEVIATION_USUAL" | "DEVIATION_ABOVE_USUAL" | (string & {});
    /** Native float representation. */
    readonly "altitude_meters"?: number;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface PolarAccessLinkWireModels {
    readonly "training-load-pro-rpe-enum": PolarAccessLinkWiretraining_load_pro_rpe_enum;
    readonly "training-load-pro-load-enum": PolarAccessLinkWiretraining_load_pro_load_enum;
    readonly "training-load-pro-sample": PolarAccessLinkWiretraining_load_pro_sample;
    readonly "cardio-load-schema": PolarAccessLinkWirecardio_load_schema;
    readonly "cardio-load": PolarAccessLinkWirecardio_load;
    readonly "cardio-load-status-enum": PolarAccessLinkWirecardio_load_status_enum;
    readonly "cardio-load-levels": PolarAccessLinkWirecardio_load_levels;
    readonly "AvailableUserData": PolarAccessLinkWireAvailableUserData;
    readonly "DurationZone": PolarAccessLinkWireDurationZone;
    readonly "HeartRate": PolarAccessLinkWireHeartRate;
    readonly "UserExtraInfo": PolarAccessLinkWireUserExtraInfo;
    readonly "activity": PolarAccessLinkWireactivity;
    readonly "array-of-activity-summary-with-all-samples": PolarAccessLinkWirearray_of_activity_summary_with_all_samples;
    readonly "activity-summary-with-all-samples": PolarAccessLinkWireactivity_summary_with_all_samples;
    readonly "activity-summary": PolarAccessLinkWireactivity_summary;
    readonly "activity-log": PolarAccessLinkWireactivity_log;
    readonly "activity-step-sample": PolarAccessLinkWireactivity_step_sample;
    readonly "array-of-activity-day-with-samples": PolarAccessLinkWirearray_of_activity_day_with_samples;
    readonly "activity-day-with-samples": PolarAccessLinkWireactivity_day_with_samples;
    readonly "activity-steps2": PolarAccessLinkWireactivity_steps2;
    readonly "activity-step-sample2": PolarAccessLinkWireactivity_step_sample2;
    readonly "activity-step-samples": PolarAccessLinkWireactivity_step_samples;
    readonly "activity-zone-sample": PolarAccessLinkWireactivity_zone_sample;
    readonly "activity-zone-sample2": PolarAccessLinkWireactivity_zone_sample2;
    readonly "activity-zone-samples2": PolarAccessLinkWireactivity_zone_samples2;
    readonly "activity-zone-samples": PolarAccessLinkWireactivity_zone_samples;
    readonly "available-user-datas": PolarAccessLinkWireavailable_user_datas;
    readonly "error": PolarAccessLinkWireerror;
    readonly "exercise": PolarAccessLinkWireexercise;
    readonly "exerciseHashId": PolarAccessLinkWireexerciseHashId;
    readonly "exercisesHashId": PolarAccessLinkWireexercisesHashId;
    readonly "exercises": PolarAccessLinkWireexercises;
    readonly "physical-info": PolarAccessLinkWirephysical_info;
    readonly "physical-information": PolarAccessLinkWirephysical_information;
    readonly "physical-informations": PolarAccessLinkWirephysical_informations;
    readonly "register": PolarAccessLinkWireregister;
    readonly "sample": PolarAccessLinkWiresample;
    readonly "samples": PolarAccessLinkWiresamples;
    readonly "location": PolarAccessLinkWirelocation;
    readonly "route": PolarAccessLinkWireroute;
    readonly "transaction-location": PolarAccessLinkWiretransaction_location;
    readonly "user": PolarAccessLinkWireuser;
    readonly "createdWebhook": PolarAccessLinkWirecreatedWebhook;
    readonly "webhookInfo": PolarAccessLinkWirewebhookInfo;
    readonly "webhookPatch": PolarAccessLinkWirewebhookPatch;
    readonly "webhookPayloadExercise": PolarAccessLinkWirewebhookPayloadExercise;
    readonly "webhookPayloadSleep": PolarAccessLinkWirewebhookPayloadSleep;
    readonly "webhookPayloadContinuousHeartRate": PolarAccessLinkWirewebhookPayloadContinuousHeartRate;
    readonly "webhookPayloadCircadianBedtime": PolarAccessLinkWirewebhookPayloadCircadianBedtime;
    readonly "webhookPayloadAlertness": PolarAccessLinkWirewebhookPayloadAlertness;
    readonly "webhookPayloadActivitySummary": PolarAccessLinkWirewebhookPayloadActivitySummary;
    readonly "webhookPayloadPhysicalInformation": PolarAccessLinkWirewebhookPayloadPhysicalInformation;
    readonly "webhookPing": PolarAccessLinkWirewebhookPing;
    readonly "webhookRequest": PolarAccessLinkWirewebhookRequest;
    readonly "webhookType": PolarAccessLinkWirewebhookType;
    readonly "zone": PolarAccessLinkWirezone;
    readonly "zones": PolarAccessLinkWirezones;
    readonly "sleep": PolarAccessLinkWiresleep;
    readonly "nights": PolarAccessLinkWirenights;
    readonly "available-sleep": PolarAccessLinkWireavailable_sleep;
    readonly "available-sleeps": PolarAccessLinkWireavailable_sleeps;
    readonly "nightly-recharge": PolarAccessLinkWirenightly_recharge;
    readonly "continuous-heartrate": PolarAccessLinkWirecontinuous_heartrate;
    readonly "recharges": PolarAccessLinkWirerecharges;
    readonly "alertness": PolarAccessLinkWirealertness;
    readonly "circadian-bedtime": PolarAccessLinkWirecircadian_bedtime;
    readonly "alertness-hourly-data": PolarAccessLinkWirealertness_hourly_data;
    readonly "body-temperature-period": PolarAccessLinkWirebody_temperature_period;
    readonly "body-temperature-sample": PolarAccessLinkWirebody_temperature_sample;
    readonly "skin-temperature": PolarAccessLinkWireskin_temperature;
    readonly "skin-contact-period": PolarAccessLinkWireskin_contact_period;
    readonly "skin-contact-change": PolarAccessLinkWireskin_contact_change;
    readonly "ecg-test-result": PolarAccessLinkWireecg_test_result;
    readonly "ecg-sample": PolarAccessLinkWireecg_sample;
    readonly "quality-measurement": PolarAccessLinkWirequality_measurement;
    readonly "spo2-test-result": PolarAccessLinkWirespo2_test_result;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface PolarAccessLinkWireResponses {
    /** GET /v3/exercises; preserve native fields. */
    readonly "listExercisesWithoutTransaction": PolarAccessLinkWireexercisesHashId;
    /** GET /v3/exercises/{exerciseId}; preserve native fields. */
    readonly "getExerciseWithoutTransaction": PolarAccessLinkWireexerciseHashId;
    /** GET /v3/exercises/{exerciseId}/fit; preserve native fields. */
    readonly "getExerciseFitWithoutTransaction": string;
    /** GET /v3/exercises/{exerciseId}/tcx; preserve native fields. */
    readonly "getExerciseTcxWithoutTransaction": unknown;
    /** GET /v3/exercises/{exerciseId}/gpx; preserve native fields. */
    readonly "getExerciseGpxWithoutTransaction": unknown;
    /** POST /v3/users; preserve native fields. */
    readonly "registerUser": PolarAccessLinkWireuser | null;
    /** GET /v3/users/{user-id}; preserve native fields. */
    readonly "getUserInformation": PolarAccessLinkWireuser | null;
    /** DELETE /v3/users/{user-id}; preserve native fields. */
    readonly "deleteUser": null;
    /** GET /v3/users/physical-info; preserve native fields. */
    readonly "getUserPhysicalInformation": PolarAccessLinkWirephysical_info;
    /** GET /v3/notifications; preserve native fields. */
    readonly "list": PolarAccessLinkWireavailable_user_datas | null;
    /** POST /v3/users/{user-id}/exercise-transactions; preserve native fields. */
    readonly "createExerciseTransaction": PolarAccessLinkWiretransaction_location | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}; preserve native fields. */
    readonly "listExercises": PolarAccessLinkWireexercises | null;
    /** PUT /v3/users/{user-id}/exercise-transactions/{transaction-id}; preserve native fields. */
    readonly "commitExerciseTransaction": unknown | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}; preserve native fields. */
    readonly "getExerciseSummary": PolarAccessLinkWireexercise | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/fit; preserve native fields. */
    readonly "getFit": string | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/gpx; preserve native fields. */
    readonly "getGpx": unknown | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/heart-rate-zones; preserve native fields. */
    readonly "getHeartRateZones": PolarAccessLinkWirezones | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/samples; preserve native fields. */
    readonly "getAvailableSamples": PolarAccessLinkWiresamples | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/samples/{type-id}; preserve native fields. */
    readonly "getSamples": PolarAccessLinkWiresample | null;
    /** GET /v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/tcx; preserve native fields. */
    readonly "getTcx": unknown | null;
    /** POST /v3/users/{user-id}/activity-transactions; preserve native fields. */
    readonly "createActivityTransaction": PolarAccessLinkWiretransaction_location | null;
    /** GET /v3/users/{user-id}/activity-transactions/{transaction-id}; preserve native fields. */
    readonly "listActivities": PolarAccessLinkWireactivity_log | null;
    /** PUT /v3/users/{user-id}/activity-transactions/{transaction-id}; preserve native fields. */
    readonly "commitActivityTransaction": unknown | null;
    /** GET /v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}; preserve native fields. */
    readonly "getActivitySummary": PolarAccessLinkWireactivity | null;
    /** GET /v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}/step-samples; preserve native fields. */
    readonly "getStepSamples": PolarAccessLinkWireactivity_step_samples | null;
    /** GET /v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}/zone-samples; preserve native fields. */
    readonly "getZoneSamples": PolarAccessLinkWireactivity_zone_samples | null;
    /** GET /v3/users/activities; preserve native fields. */
    readonly "listActivitiesWithoutTransaction": PolarAccessLinkWirearray_of_activity_summary_with_all_samples;
    /** GET /v3/users/activities/{date}; preserve native fields. */
    readonly "getActivityWithoutTransaction": PolarAccessLinkWireactivity_summary_with_all_samples | null;
    /** GET /v3/users/activities/samples; preserve native fields. */
    readonly "listActivitySamplesWithoutTransaction": PolarAccessLinkWirearray_of_activity_day_with_samples;
    /** GET /v3/users/activities/samples/{date}; preserve native fields. */
    readonly "getActivitySamplesWithoutTransaction": PolarAccessLinkWireactivity_day_with_samples | null;
    /** POST /v3/users/{user-id}/physical-information-transactions; preserve native fields. */
    readonly "createPhysicalInfoTransaction": PolarAccessLinkWiretransaction_location | null;
    /** GET /v3/users/{user-id}/physical-information-transactions/{transaction-id}; preserve native fields. */
    readonly "listPhysicalInfos": PolarAccessLinkWirephysical_informations | null;
    /** PUT /v3/users/{user-id}/physical-information-transactions/{transaction-id}; preserve native fields. */
    readonly "commitPhysicalInfoTransaction": unknown | null;
    /** GET /v3/users/{user-id}/physical-information-transactions/{transaction-id}/physical-informations/{physical-info-id}; preserve native fields. */
    readonly "getPhysicalInfo": PolarAccessLinkWirephysical_information | null;
    /** POST /v3/webhooks; preserve native fields. */
    readonly "createWebhook": PolarAccessLinkWirecreatedWebhook;
    /** GET /v3/webhooks; preserve native fields. */
    readonly "getWebhook": PolarAccessLinkWirewebhookInfo;
    /** POST /v3/webhooks/activate; preserve native fields. */
    readonly "POST /v3/webhooks/activate": unknown | null;
    /** POST /v3/webhooks/deactivate; preserve native fields. */
    readonly "POST /v3/webhooks/deactivate": unknown | null;
    /** PATCH /v3/webhooks/{webhook-id}; preserve native fields. */
    readonly "updateWebhook": PolarAccessLinkWirewebhookInfo;
    /** DELETE /v3/webhooks/{webhook-id}; preserve native fields. */
    readonly "deleteWebhook": null;
    /** GET /v3/users/sleep; preserve native fields. */
    readonly "listNights": PolarAccessLinkWirenights;
    /** GET /v3/users/sleep/{date}; preserve native fields. */
    readonly "GET /v3/users/sleep/{date}": PolarAccessLinkWiresleep;
    /** GET /v3/users/sleep/available; preserve native fields. */
    readonly "GET /v3/users/sleep/available": PolarAccessLinkWireavailable_sleeps;
    /** GET /v3/users/nightly-recharge; preserve native fields. */
    readonly "listNightlyRecharge": PolarAccessLinkWirerecharges;
    /** GET /v3/users/nightly-recharge/{date}; preserve native fields. */
    readonly "GET /v3/users/nightly-recharge/{date}": PolarAccessLinkWirenightly_recharge;
    /** GET /v3/users/continuous-heart-rate/{date}; preserve native fields. */
    readonly "GET /v3/users/continuous-heart-rate/{date}": PolarAccessLinkWirecontinuous_heartrate;
    /** GET /v3/users/continuous-heart-rate; preserve native fields. */
    readonly "GET /v3/users/continuous-heart-rate": PolarAccessLinkWirecontinuous_heartrate;
    /** GET /v3/users/cardio-load; preserve native fields. */
    readonly "GET /v3/users/cardio-load": PolarAccessLinkWirecardio_load_schema;
    /** GET /v3/users/cardio-load/{date}; preserve native fields. */
    readonly "GET /v3/users/cardio-load/{date}": PolarAccessLinkWirecardio_load_schema;
    /** GET /v3/users/cardio-load/date; preserve native fields. */
    readonly "GET /v3/users/cardio-load/date": PolarAccessLinkWirecardio_load_schema;
    /** GET /v3/users/cardio-load/period/days/{days}; preserve native fields. */
    readonly "GET /v3/users/cardio-load/period/days/{days}": PolarAccessLinkWirecardio_load_schema;
    /** GET /v3/users/cardio-load/period/months/{months}; preserve native fields. */
    readonly "GET /v3/users/cardio-load/period/months/{months}": PolarAccessLinkWirecardio_load_schema;
    /** GET /v3/users/sleepwise/alertness; preserve native fields. */
    readonly "GET /v3/users/sleepwise/alertness": readonly (PolarAccessLinkWirealertness)[] | null;
    /** GET /v3/users/sleepwise/alertness/date; preserve native fields. */
    readonly "GET /v3/users/sleepwise/alertness/date": readonly (PolarAccessLinkWirealertness)[] | null;
    /** GET /v3/users/sleepwise/circadian-bedtime; preserve native fields. */
    readonly "GET /v3/users/sleepwise/circadian-bedtime": readonly (PolarAccessLinkWirecircadian_bedtime)[] | null;
    /** GET /v3/users/sleepwise/circadian-bedtime/date; preserve native fields. */
    readonly "GET /v3/users/sleepwise/circadian-bedtime/date": readonly (PolarAccessLinkWirecircadian_bedtime)[] | null;
    /** GET /v3/users/biosensing/bodytemperature; preserve native fields. */
    readonly "GET /v3/users/biosensing/bodytemperature": readonly (PolarAccessLinkWirebody_temperature_period)[] | null;
    /** GET /v3/users/biosensing/skintemperature; preserve native fields. */
    readonly "GET /v3/users/biosensing/skintemperature": readonly (PolarAccessLinkWireskin_temperature)[] | null;
    /** GET /v3/users/biosensing/skincontacts; preserve native fields. */
    readonly "GET /v3/users/biosensing/skincontacts": readonly (PolarAccessLinkWireskin_contact_period)[] | null;
    /** GET /v3/users/biosensing/ecg; preserve native fields. */
    readonly "GET /v3/users/biosensing/ecg": readonly (PolarAccessLinkWireecg_test_result)[] | null;
    /** GET /v3/users/biosensing/spo2; preserve native fields. */
    readonly "GET /v3/users/biosensing/spo2": readonly (PolarAccessLinkWirespo2_test_result)[] | null;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface PolarAccessLinkWireGetResponses {
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/exercises": PolarAccessLinkWireResponses["listExercisesWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/exercises/{exerciseId}": PolarAccessLinkWireResponses["getExerciseWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/exercises/{exerciseId}/fit": PolarAccessLinkWireResponses["getExerciseFitWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/exercises/{exerciseId}/tcx": PolarAccessLinkWireResponses["getExerciseTcxWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/exercises/{exerciseId}/gpx": PolarAccessLinkWireResponses["getExerciseGpxWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}": PolarAccessLinkWireResponses["getUserInformation"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/physical-info": PolarAccessLinkWireResponses["getUserPhysicalInformation"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/notifications": PolarAccessLinkWireResponses["list"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}": PolarAccessLinkWireResponses["listExercises"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}": PolarAccessLinkWireResponses["getExerciseSummary"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/fit": PolarAccessLinkWireResponses["getFit"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/gpx": PolarAccessLinkWireResponses["getGpx"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/heart-rate-zones": PolarAccessLinkWireResponses["getHeartRateZones"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/samples": PolarAccessLinkWireResponses["getAvailableSamples"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/samples/{type-id}": PolarAccessLinkWireResponses["getSamples"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/exercise-transactions/{transaction-id}/exercises/{exercise-id}/tcx": PolarAccessLinkWireResponses["getTcx"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/activity-transactions/{transaction-id}": PolarAccessLinkWireResponses["listActivities"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}": PolarAccessLinkWireResponses["getActivitySummary"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}/step-samples": PolarAccessLinkWireResponses["getStepSamples"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/activity-transactions/{transaction-id}/activities/{activity-id}/zone-samples": PolarAccessLinkWireResponses["getZoneSamples"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/activities": PolarAccessLinkWireResponses["listActivitiesWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/activities/{date}": PolarAccessLinkWireResponses["getActivityWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/activities/samples": PolarAccessLinkWireResponses["listActivitySamplesWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/activities/samples/{date}": PolarAccessLinkWireResponses["getActivitySamplesWithoutTransaction"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/physical-information-transactions/{transaction-id}": PolarAccessLinkWireResponses["listPhysicalInfos"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/{user-id}/physical-information-transactions/{transaction-id}/physical-informations/{physical-info-id}": PolarAccessLinkWireResponses["getPhysicalInfo"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/webhooks": PolarAccessLinkWireResponses["getWebhook"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleep": PolarAccessLinkWireResponses["listNights"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleep/{date}": PolarAccessLinkWireResponses["GET /v3/users/sleep/{date}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleep/available": PolarAccessLinkWireResponses["GET /v3/users/sleep/available"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/nightly-recharge": PolarAccessLinkWireResponses["listNightlyRecharge"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/nightly-recharge/{date}": PolarAccessLinkWireResponses["GET /v3/users/nightly-recharge/{date}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/continuous-heart-rate/{date}": PolarAccessLinkWireResponses["GET /v3/users/continuous-heart-rate/{date}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/continuous-heart-rate": PolarAccessLinkWireResponses["GET /v3/users/continuous-heart-rate"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/cardio-load": PolarAccessLinkWireResponses["GET /v3/users/cardio-load"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/cardio-load/{date}": PolarAccessLinkWireResponses["GET /v3/users/cardio-load/{date}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/cardio-load/date": PolarAccessLinkWireResponses["GET /v3/users/cardio-load/date"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/cardio-load/period/days/{days}": PolarAccessLinkWireResponses["GET /v3/users/cardio-load/period/days/{days}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/cardio-load/period/months/{months}": PolarAccessLinkWireResponses["GET /v3/users/cardio-load/period/months/{months}"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleepwise/alertness": PolarAccessLinkWireResponses["GET /v3/users/sleepwise/alertness"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleepwise/alertness/date": PolarAccessLinkWireResponses["GET /v3/users/sleepwise/alertness/date"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleepwise/circadian-bedtime": PolarAccessLinkWireResponses["GET /v3/users/sleepwise/circadian-bedtime"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/sleepwise/circadian-bedtime/date": PolarAccessLinkWireResponses["GET /v3/users/sleepwise/circadian-bedtime/date"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/biosensing/bodytemperature": PolarAccessLinkWireResponses["GET /v3/users/biosensing/bodytemperature"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/biosensing/skintemperature": PolarAccessLinkWireResponses["GET /v3/users/biosensing/skintemperature"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/biosensing/skincontacts": PolarAccessLinkWireResponses["GET /v3/users/biosensing/skincontacts"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/biosensing/ecg": PolarAccessLinkWireResponses["GET /v3/users/biosensing/ecg"];
    /** @see https://www.polar.com/accesslink-api/ */
    readonly "/v3/users/biosensing/spo2": PolarAccessLinkWireResponses["GET /v3/users/biosensing/spo2"];
}
