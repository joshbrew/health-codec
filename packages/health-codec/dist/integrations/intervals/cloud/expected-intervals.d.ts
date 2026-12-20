/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://intervals.icu/api-docs.html

 */
/** Native schema Activity. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivity = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_ignore_time"?: boolean;
    /** Native int32 representation. */
    readonly "icu_pm_cp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_p_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp_watts"?: number | `${bigint}`;
    /** Native icu ignore power field; preserve its source meaning. */
    readonly "icu_ignore_power"?: boolean;
    /** Native float representation. */
    readonly "icu_rolling_cp"?: number;
    /** Native float representation. */
    readonly "icu_rolling_w_prime"?: number;
    /** Native float representation. */
    readonly "icu_rolling_p_max"?: number;
    /** Native int32 representation. */
    readonly "icu_rolling_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_rolling_ftp_delta"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_atl"?: number;
    /** Native float representation. */
    readonly "icu_ctl"?: number;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native int32 representation. */
    readonly "paired_event_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_joules"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_recording_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_weighted_avg_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "carbs_used"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "icu_distance"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coasting_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "total_elevation_loss"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native trainer field; preserve its source meaning. */
    readonly "trainer"?: boolean;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native race field; preserve its source meaning. */
    readonly "race"?: boolean;
    /** Native float representation. */
    readonly "max_speed"?: number;
    /** Native float representation. */
    readonly "average_speed"?: number;
    /** Native device watts field; preserve its source meaning. */
    readonly "device_watts"?: boolean;
    /** Native has heartrate field; preserve its source meaning. */
    readonly "has_heartrate"?: boolean;
    /** Native int32 representation. */
    readonly "max_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_heartrate"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_temp"?: number;
    /** Native int32 representation. */
    readonly "min_temp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_temp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "avg_lr_balance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time"?: number;
    /** Native float representation. */
    readonly "average_vertical_oscillation"?: number;
    /** Native float representation. */
    readonly "average_vertical_ratio"?: number;
    /** Native float representation. */
    readonly "average_step_length"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_percent"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_balance"?: number;
    /** Native float representation. */
    readonly "average_vertical_speed"?: number;
    /** Native float representation. */
    readonly "average_leg_spring_stiffness"?: number;
    /** Native float representation. */
    readonly "average_impact_loading_rate"?: number;
    /** Native float representation. */
    readonly "gap"?: number;
    /** Native gap model field; preserve its source meaning. */
    readonly "gap_model"?: "NONE" | "STRAVA_RUN" | (string & {});
    /** Native use elevation correction field; preserve its source meaning. */
    readonly "use_elevation_correction"?: boolean;
    /** Native gear field; preserve its source meaning. */
    readonly "gear"?: IntervalsWireStravaGear;
    /** Native float representation. */
    readonly "perceived_exertion"?: number;
    /** Native device name field; preserve its source meaning. */
    readonly "device_name"?: string;
    /** Native power meter field; preserve its source meaning. */
    readonly "power_meter"?: string;
    /** Native power meter serial field; preserve its source meaning. */
    readonly "power_meter_serial"?: string;
    /** Native power meter battery field; preserve its source meaning. */
    readonly "power_meter_battery"?: string;
    /** Native float representation. */
    readonly "crank_length"?: number;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native int32 representation. */
    readonly "file_sport_index"?: number | `${bigint}`;
    /** Native file type field; preserve its source meaning. */
    readonly "file_type"?: string;
    /** Native icu athlete id field; preserve its source meaning. */
    readonly "icu_athlete_id"?: string;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_sync_date"?: string;
    /** Native date-time representation. */
    readonly "analyzed"?: string;
    /** Native int32 representation. */
    readonly "icu_w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p_max"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "threshold_pace"?: number;
    /** Native icu hr zones field; preserve its source meaning. */
    readonly "icu_hr_zones"?: readonly (number | `${bigint}`)[];
    /** Native pace zones field; preserve its source meaning. */
    readonly "pace_zones"?: readonly (number)[];
    /** Native int32 representation. */
    readonly "lthr"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu power zones field; preserve its source meaning. */
    readonly "icu_power_zones"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "icu_sweet_spot_min"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_sweet_spot_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_power_spike_threshold"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "trimp"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_warmup_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_cooldown_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_chat_id"?: number | `${bigint}`;
    /** Native icu ignore hr field; preserve its source meaning. */
    readonly "icu_ignore_hr"?: boolean;
    /** Native ignore velocity field; preserve its source meaning. */
    readonly "ignore_velocity"?: boolean;
    /** Native ignore pace field; preserve its source meaning. */
    readonly "ignore_pace"?: boolean;
    /** Native ignore parts field; preserve its source meaning. */
    readonly "ignore_parts"?: readonly (IntervalsWireIgnore)[];
    /** Native int32 representation. */
    readonly "icu_training_load_data"?: number | `${bigint}`;
    /** Native interval summary field; preserve its source meaning. */
    readonly "interval_summary"?: readonly (string)[];
    /** Native skyline chart bytes field; preserve its source meaning. */
    readonly "skyline_chart_bytes"?: readonly (string)[];
    /** Native stream types field; preserve its source meaning. */
    readonly "stream_types"?: readonly (string)[];
    /** Native has weather field; preserve its source meaning. */
    readonly "has_weather"?: boolean;
    /** Native has segments field; preserve its source meaning. */
    readonly "has_segments"?: boolean;
    /** Native power field names field; preserve its source meaning. */
    readonly "power_field_names"?: readonly (string)[];
    /** Native power field field; preserve its source meaning. */
    readonly "power_field"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_zone_times"?: readonly (IntervalsWireZoneTime)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_hr_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pace_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "gap_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "use_gap_zone_times"?: boolean;
    /** Native custom zones field; preserve its source meaning. */
    readonly "custom_zones"?: readonly (IntervalsWireZoneSet)[];
    /** Native tiz order field; preserve its source meaning. */
    readonly "tiz_order"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native float representation. */
    readonly "polarization_index"?: number;
    /** Native icu achievements field; preserve its source meaning. */
    readonly "icu_achievements"?: readonly (IntervalsWireIcuAchievement)[];
    /** Native icu intervals edited field; preserve its source meaning. */
    readonly "icu_intervals_edited"?: boolean;
    /** Native lock intervals field; preserve its source meaning. */
    readonly "lock_intervals"?: boolean;
    /** Native int32 representation. */
    readonly "icu_lap_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_joules_above_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_max_wbal_depletion"?: number | `${bigint}`;
    /** Native icu hrr field; preserve its source meaning. */
    readonly "icu_hrr"?: IntervalsWireHRRecovery;
    /** Native icu sync error field; preserve its source meaning. */
    readonly "icu_sync_error"?: string;
    /** Native icu color field; preserve its source meaning. */
    readonly "icu_color"?: string;
    /** Native float representation. */
    readonly "icu_power_hr_z2"?: number;
    /** Native int32 representation. */
    readonly "icu_power_hr_z2_mins"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_cadence_z2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_rpe"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "feel"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "kg_lifted"?: number;
    /** Native float representation. */
    readonly "decoupling"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_median_time_delta"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "p30s_exponent"?: number;
    /** Native int32 representation. */
    readonly "workout_shift_secs"?: number | `${bigint}`;
    /** Native strava id field; preserve its source meaning. */
    readonly "strava_id"?: string;
    /** Native int32 representation. */
    readonly "lengths"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "pool_length"?: number;
    /** Native float representation. */
    readonly "compliance"?: number;
    /** Native int32 representation. */
    readonly "coach_tick"?: number | `${bigint}`;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "STRAVA" | "UPLOAD" | "MANUAL" | "GARMIN_CONNECT" | "OAUTH_CLIENT" | "DROPBOX" | "POLAR" | "SUUNTO" | "COROS" | "WAHOO" | "ZWIFT" | "ZEPP" | "CONCEPT2" | "HUAWEI" | (string & {});
    /** Native int32 representation. */
    readonly "oauth_client_id"?: number | `${bigint}`;
    /** Native oauth client name field; preserve its source meaning. */
    readonly "oauth_client_name"?: string;
    /** Native float representation. */
    readonly "average_altitude"?: number;
    /** Native float representation. */
    readonly "min_altitude"?: number;
    /** Native float representation. */
    readonly "max_altitude"?: number;
    /** Native int32 representation. */
    readonly "power_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hr_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "pace_load"?: number | `${bigint}`;
    /** Native hr load type field; preserve its source meaning. */
    readonly "hr_load_type"?: "AVG_HR" | "HR_ZONES" | "HRSS" | (string & {});
    /** Native pace load type field; preserve its source meaning. */
    readonly "pace_load_type"?: "SWIM" | "RUN" | (string & {});
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Native recording stops field; preserve its source meaning. */
    readonly "recording_stops"?: readonly (number | `${bigint}`)[];
    /** Native float representation. */
    readonly "average_weather_temp"?: number;
    /** Native float representation. */
    readonly "min_weather_temp"?: number;
    /** Native float representation. */
    readonly "max_weather_temp"?: number;
    /** Native float representation. */
    readonly "average_feels_like"?: number;
    /** Native float representation. */
    readonly "min_feels_like"?: number;
    /** Native float representation. */
    readonly "max_feels_like"?: number;
    /** Native float representation. */
    readonly "average_wind_speed"?: number;
    /** Native float representation. */
    readonly "average_wind_gust"?: number;
    /** Native int32 representation. */
    readonly "prevailing_wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "headwind_percent"?: number;
    /** Native float representation. */
    readonly "tailwind_percent"?: number;
    /** Native int32 representation. */
    readonly "average_clouds"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "max_rain"?: number;
    /** Native float representation. */
    readonly "max_snow"?: number;
    /** Native int32 representation. */
    readonly "carbs_ingested"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "route_id"?: number | `${bigint}`;
    /** Native analysis issues field; preserve its source meaning. */
    readonly "analysis_issues"?: readonly (IntervalsWireActivityAnalysisIssue)[];
    /** Native submax fatigue test field; preserve its source meaning. */
    readonly "submax_fatigue_test"?: IntervalsWireSubmaxFatigueTest;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
    /** Native float representation. */
    readonly "pace"?: number;
    /** Native float representation. */
    readonly "icu_efficiency_factor"?: number;
    /** Native int32 representation. */
    readonly "athlete_max_hr"?: number | `${bigint}`;
    /** Native group field; preserve its source meaning. */
    readonly "group"?: string;
    /** Native float representation. */
    readonly "icu_power_hr"?: number;
    /** Native int32 representation. */
    readonly "session_rpe"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_stride"?: number;
    /** Native int32 representation. */
    readonly "icu_average_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_variability_index"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
};
/** Native schema DataCurvePt. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDataCurvePt = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
};
/** Native schema IcuAchievement. @see https://intervals.icu/api-docs.html */
export type IntervalsWireIcuAchievement = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "BEST_POWER" | "FTP_UP" | "LTHR_UP" | "BEST_PACE" | (string & {});
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native int32 representation. */
    readonly "watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "pace"?: number;
    /** Native point field; preserve its source meaning. */
    readonly "point"?: IntervalsWireDataCurvePt;
};
/** Native schema IntervalGroup. @see https://intervals.icu/api-docs.html */
export type IntervalsWireIntervalGroup = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts_alt"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts_alt_acc"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "min_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_watts_kg"?: number;
    /** Native float representation. */
    readonly "max_watts_kg"?: number;
    /** Native int32 representation. */
    readonly "intensity"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "w5s_variability"?: number;
    /** Native int32 representation. */
    readonly "weighted_average_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "training_load"?: number;
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "decoupling"?: number;
    /** Native float representation. */
    readonly "avg_lr_balance"?: number;
    /** Native float representation. */
    readonly "average_dfa_a1"?: number;
    /** Native float representation. */
    readonly "average_epoc"?: number;
    /** Native int32 representation. */
    readonly "wbal_start"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "wbal_end"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_respiration"?: number;
    /** Native float representation. */
    readonly "average_tidal_volume"?: number;
    /** Native float representation. */
    readonly "average_tidal_volume_min"?: number;
    /** Native int32 representation. */
    readonly "zone"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone_min_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone_max_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_speed"?: number;
    /** Native float representation. */
    readonly "min_speed"?: number;
    /** Native float representation. */
    readonly "max_speed"?: number;
    /** Native float representation. */
    readonly "gap"?: number;
    /** Native int32 representation. */
    readonly "average_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "min_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_heartrate"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native int32 representation. */
    readonly "min_cadence"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_cadence"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_torque"?: number;
    /** Native float representation. */
    readonly "min_torque"?: number;
    /** Native float representation. */
    readonly "max_torque"?: number;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "min_altitude"?: number;
    /** Native float representation. */
    readonly "max_altitude"?: number;
    /** Native float representation. */
    readonly "average_gradient"?: number;
    /** Native float representation. */
    readonly "average_smo2"?: number;
    /** Native float representation. */
    readonly "average_thb"?: number;
    /** Native float representation. */
    readonly "average_smo2_2"?: number;
    /** Native float representation. */
    readonly "average_thb_2"?: number;
    /** Native float representation. */
    readonly "average_lactate"?: number;
    /** Native float representation. */
    readonly "min_lactate"?: number;
    /** Native float representation. */
    readonly "max_lactate"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time"?: number;
    /** Native float representation. */
    readonly "average_vertical_oscillation"?: number;
    /** Native float representation. */
    readonly "average_vertical_ratio"?: number;
    /** Native float representation. */
    readonly "average_step_length"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_percent"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_balance"?: number;
    /** Native float representation. */
    readonly "average_vertical_speed"?: number;
    /** Native float representation. */
    readonly "average_leg_spring_stiffness"?: number;
    /** Native float representation. */
    readonly "average_impact_loading_rate"?: number;
    /** Native float representation. */
    readonly "average_temp"?: number;
    /** Native float representation. */
    readonly "average_weather_temp"?: number;
    /** Native float representation. */
    readonly "average_feels_like"?: number;
    /** Native float representation. */
    readonly "average_wind_speed"?: number;
    /** Native float representation. */
    readonly "average_wind_gust"?: number;
    /** Native int32 representation. */
    readonly "prevailing_wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_yaw"?: number;
    /** Native float representation. */
    readonly "headwind_percent"?: number;
    /** Native float representation. */
    readonly "tailwind_percent"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int32 representation. */
    readonly "count"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_stride"?: number;
};
/** Native schema Message. @see https://intervals.icu/api-docs.html */
export type IntervalsWireMessage = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "TEXT" | "FOLLOW_REQ" | "COACH_REQ" | "COACH_ME_REQ" | "ACTIVITY" | "NOTE" | "JOIN_REQ" | "ACCEPT_COACHING_GROUP" | (string & {});
    /** Native content field; preserve its source meaning. */
    readonly "content"?: string;
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: string;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native answer field; preserve its source meaning. */
    readonly "answer"?: string;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: IntervalsWireActivity;
    /** Native attachment url field; preserve its source meaning. */
    readonly "attachment_url"?: string;
    /** Native attachment mime type field; preserve its source meaning. */
    readonly "attachment_mime_type"?: string;
    /** Native date-time representation. */
    readonly "deleted"?: string;
    /** Native deleted by id field; preserve its source meaning. */
    readonly "deleted_by_id"?: string;
    /** Native int32 representation. */
    readonly "join_group_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "accept_coaching_group_id"?: number | `${bigint}`;
    /** Native seen field; preserve its source meaning. */
    readonly "seen"?: boolean;
};
/** Native schema AthleteSearchResult. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteSearchResult = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
};
/** Native schema Attachment. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAttachment = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native filename field; preserve its source meaning. */
    readonly "filename"?: string;
    /** Native mimetype field; preserve its source meaning. */
    readonly "mimetype"?: string;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
};
/** Native schema Chat. @see https://intervals.icu/api-docs.html */
export type IntervalsWireChat = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "PRIVATE" | "GROUP" | "ACTIVITY" | (string & {});
    /** Native date-time representation. */
    readonly "coaching_group"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native picture field; preserve its source meaning. */
    readonly "picture"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native slug field; preserve its source meaning. */
    readonly "slug"?: string;
    /** Native pub field; preserve its source meaning. */
    readonly "pub"?: boolean;
    /** Native join policy field; preserve its source meaning. */
    readonly "join_policy"?: "OPEN" | "ASK" | "INVITE_ONLY" | (string & {});
    /** Native sidebar logo field; preserve its source meaning. */
    readonly "sidebar_logo"?: string;
    /** Native sidebar color field; preserve its source meaning. */
    readonly "sidebar_color"?: string;
    /** Native sidebar dark field; preserve its source meaning. */
    readonly "sidebar_dark"?: boolean;
    /** Native sidebar top color field; preserve its source meaning. */
    readonly "sidebar_top_color"?: string;
    /** Native hide members field; preserve its source meaning. */
    readonly "hide_members"?: boolean;
    /** Native members cannot chat field; preserve its source meaning. */
    readonly "members_cannot_chat"?: boolean;
    /** Native primary group field; preserve its source meaning. */
    readonly "primary_group"?: boolean;
    /** Native float representation. */
    readonly "coins"?: number;
    /** Native members field; preserve its source meaning. */
    readonly "members"?: readonly (IntervalsWireChatMember)[];
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: string;
    /** Native other athlete id field; preserve its source meaning. */
    readonly "other_athlete_id"?: string;
    /** Native other athlete sex field; preserve its source meaning. */
    readonly "other_athlete_sex"?: string;
    /** Native follows you field; preserve its source meaning. */
    readonly "follows_you"?: string;
    /** Native you follow field; preserve its source meaning. */
    readonly "you_follow"?: string;
    /** Native role field; preserve its source meaning. */
    readonly "role"?: "MEMBER" | "FOLLOWER" | "COACH" | "ADMIN" | (string & {});
    /** Native int32 representation. */
    readonly "new_message_count"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "kicked"?: string;
    /** Native kicked by id field; preserve its source meaning. */
    readonly "kicked_by_id"?: string;
    /** Native date-time representation. */
    readonly "blocked"?: string;
    /** Native int64 representation. */
    readonly "last_seen_message_id"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "mute_until"?: string;
    /** Native sharedFolders field; preserve its source meaning. */
    readonly "sharedFolders"?: readonly (IntervalsWireFolder)[];
};
/** Native schema ChatMember. @see https://intervals.icu/api-docs.html */
export type IntervalsWireChatMember = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native role field; preserve its source meaning. */
    readonly "role"?: "MEMBER" | "FOLLOWER" | "COACH" | "ADMIN" | (string & {});
    /** Native coach field; preserve its source meaning. */
    readonly "coach"?: boolean;
    /** Native plan field; preserve its source meaning. */
    readonly "plan"?: "FREE" | "PREMIUM" | "SUPPORTER" | "WHITELABEL" | (string & {});
    /** Native date-time representation. */
    readonly "accepted_coaching_group"?: string;
};
/** Native schema Folder. @see https://intervals.icu/api-docs.html */
export type IntervalsWireFolder = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "FOLDER" | "PLAN" | (string & {});
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native children field; preserve its source meaning. */
    readonly "children"?: readonly (IntervalsWireWorkout)[];
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native int32 representation. */
    readonly "rollout_weeks"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "auto_rollout_day"?: number | `${bigint}`;
    /** Native read only workouts field; preserve its source meaning. */
    readonly "read_only_workouts"?: boolean;
    /** Native int32 representation. */
    readonly "starting_ctl"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "starting_atl"?: number | `${bigint}`;
    /** Native activity types field; preserve its source meaning. */
    readonly "activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native int32 representation. */
    readonly "num_workouts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "duration_weeks"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hours_per_week_min"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hours_per_week_max"?: number | `${bigint}`;
    /** Native workout targets field; preserve its source meaning. */
    readonly "workout_targets"?: readonly ("AUTO" | "POWER" | "HR" | "PACE" | (string & {}))[];
    /** Native blurb field; preserve its source meaning. */
    readonly "blurb"?: string;
    /** Native canEdit field; preserve its source meaning. */
    readonly "canEdit"?: boolean;
    /** Native int32 representation. */
    readonly "sharedWithCount"?: number | `${bigint}`;
    /** Native shareToken field; preserve its source meaning. */
    readonly "shareToken"?: string;
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: IntervalsWireAthleteSearchResult;
};
/** Native schema Workout. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWorkout = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native indoor field; preserve its source meaning. */
    readonly "indoor"?: boolean;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native workout doc field; preserve its source meaning. */
    readonly "workout_doc"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native int32 representation. */
    readonly "folder_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "plan_applied"?: string;
    /** Native hide from athlete field; preserve its source meaning. */
    readonly "hide_from_athlete"?: boolean;
    /** Native target field; preserve its source meaning. */
    readonly "target"?: "AUTO" | "POWER" | "HR" | "PACE" | (string & {});
    /** Native targets field; preserve its source meaning. */
    readonly "targets"?: readonly ("AUTO" | "POWER" | "HR" | "PACE" | (string & {}))[];
    /** Native int32 representation. */
    readonly "carbs_per_hour"?: number | `${bigint}`;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native for week field; preserve its source meaning. */
    readonly "for_week"?: boolean;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
};
/** Native schema WorkoutEx. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWorkoutEx = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native indoor field; preserve its source meaning. */
    readonly "indoor"?: boolean;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native workout doc field; preserve its source meaning. */
    readonly "workout_doc"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native int32 representation. */
    readonly "folder_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "plan_applied"?: string;
    /** Native hide from athlete field; preserve its source meaning. */
    readonly "hide_from_athlete"?: boolean;
    /** Native target field; preserve its source meaning. */
    readonly "target"?: "AUTO" | "POWER" | "HR" | "PACE" | (string & {});
    /** Native targets field; preserve its source meaning. */
    readonly "targets"?: readonly ("AUTO" | "POWER" | "HR" | "PACE" | (string & {}))[];
    /** Native int32 representation. */
    readonly "carbs_per_hour"?: number | `${bigint}`;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: string;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native for week field; preserve its source meaning. */
    readonly "for_week"?: boolean;
    /** Native file contents field; preserve its source meaning. */
    readonly "file_contents"?: string;
    /** Native file contents base64 field; preserve its source meaning. */
    readonly "file_contents_base64"?: string;
    /** Native filename field; preserve its source meaning. */
    readonly "filename"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
};
/** Native schema SportInfo. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSportInfo = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {});
    /** Native float representation. */
    readonly "eftp"?: number;
    /** Native float representation. */
    readonly "wPrime"?: number;
    /** Native float representation. */
    readonly "pMax"?: number;
};
/** Native schema Wellness. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWellness = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native float representation. */
    readonly "ctl"?: number;
    /** Native float representation. */
    readonly "atl"?: number;
    /** Native float representation. */
    readonly "rampRate"?: number;
    /** Native float representation. */
    readonly "ctlLoad"?: number;
    /** Native float representation. */
    readonly "atlLoad"?: number;
    /** Native sportInfo field; preserve its source meaning. */
    readonly "sportInfo"?: readonly (IntervalsWireSportInfo)[];
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native int32 representation. */
    readonly "restingHR"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "hrv"?: number;
    /** Native float representation. */
    readonly "hrvSDNN"?: number;
    /** Native menstrualPhase field; preserve its source meaning. */
    readonly "menstrualPhase"?: "PERIOD" | "FOLLICULAR" | "OVULATING" | "LUTEAL" | "NONE" | (string & {});
    /** Native menstrualPhasePredicted field; preserve its source meaning. */
    readonly "menstrualPhasePredicted"?: "PERIOD" | "FOLLICULAR" | "OVULATING" | "LUTEAL" | "NONE" | (string & {});
    /** Native int32 representation. */
    readonly "kcalConsumed"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sleepSecs"?: number | `${bigint}`;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepScore"?: number;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepQuality"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "avgSleepingHR"?: number;
    /** Native int32 representation. */
    readonly "soreness"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "fatigue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "stress"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "mood"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "motivation"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "injury"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "spO2"?: number;
    /** Native int32 representation. */
    readonly "systolic"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "diastolic"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hydration"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "hydrationVolume"?: number;
    /** Native float representation. */
    readonly "readiness"?: number;
    /** Native float representation. */
    readonly "baevskySI"?: number;
    /** Native float representation. */
    readonly "bloodGlucose"?: number;
    /** Native float representation. */
    readonly "lactate"?: number;
    /** Native float representation. */
    readonly "bodyFat"?: number;
    /** Native float representation. */
    readonly "abdomen"?: number;
    /** Native float representation. */
    readonly "vo2max"?: number;
    /** Native comments field; preserve its source meaning. */
    readonly "comments"?: string;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "floorsClimbed"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "respiration"?: number;
    /** Native float representation. */
    readonly "carbohydrates"?: number;
    /** Native float representation. */
    readonly "protein"?: number;
    /** Native float representation. */
    readonly "fatTotal"?: number;
    /** Native locked field; preserve its source meaning. */
    readonly "locked"?: boolean;
    /** Native tempWeight field; preserve its source meaning. */
    readonly "tempWeight"?: boolean;
    /** Native tempRestingHR field; preserve its source meaning. */
    readonly "tempRestingHR"?: boolean;
};
/** Native schema Forecast. @see https://intervals.icu/api-docs.html */
export type IntervalsWireForecast = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native provider field; preserve its source meaning. */
    readonly "provider"?: "OPEN_WEATHER" | (string & {});
    /** Native location field; preserve its source meaning. */
    readonly "location"?: string;
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native float representation. */
    readonly "lat"?: number;
    /** Native float representation. */
    readonly "lon"?: number;
    /** Native enabled field; preserve its source meaning. */
    readonly "enabled"?: boolean;
};
/** Native schema WeatherConfig. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWeatherConfig = {
    readonly [field: string]: unknown;
    /** Native forecasts field; preserve its source meaning. */
    readonly "forecasts"?: readonly (IntervalsWireForecast)[];
};
/** Native schema AthleteTrainingPlanUpdate. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteTrainingPlanUpdate = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Native training plan alias field; preserve its source meaning. */
    readonly "training_plan_alias"?: string;
};
/** Native schema AthleteTrainingPlan. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteTrainingPlan = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native date-time representation. */
    readonly "training_plan_last_applied"?: string;
    /** Native training plan field; preserve its source meaning. */
    readonly "training_plan"?: IntervalsWireFolder;
    /** Native training plan alias field; preserve its source meaning. */
    readonly "training_plan_alias"?: string;
};
/** Native schema AthleteRoute. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteRoute = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int64 representation. */
    readonly "route_id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native rename activities field; preserve its source meaning. */
    readonly "rename_activities"?: boolean;
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native int64 representation. */
    readonly "replaced_by_route_id"?: number | `${bigint}`;
    /** Native latlngs field; preserve its source meaning. */
    readonly "latlngs"?: readonly (readonly (number)[])[];
};
/** Native schema GearReminder. @see https://intervals.icu/api-docs.html */
export type IntervalsWireGearReminder = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native gear id field; preserve its source meaning. */
    readonly "gear_id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: number;
    /** Native int32 representation. */
    readonly "activities"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "last_reset"?: string;
    /** Native float representation. */
    readonly "starting_distance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "starting_time"?: number;
    /** Native int32 representation. */
    readonly "starting_activities"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "snoozed_until"?: string;
    /** Native float representation. */
    readonly "percent_used"?: number;
    /** Native float representation. */
    readonly "distance_used"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_used"?: number;
    /** Native int32 representation. */
    readonly "activities_used"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "days_used"?: number | `${bigint}`;
};
/** Native schema ActivityFilter. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityFilter = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native field id field; preserve its source meaning. */
    readonly "field_id"?: "type" | "indoor" | "name" | "notName" | "description" | "moving_time" | "elapsed_time" | "coasting_time" | "distance" | "climbing" | "load" | "source" | "race" | "average_heartrate" | "max_heartrate" | "hrrc" | "average_power" | "norm_power" | "pace" | "gap" | "average_speed" | "max_speed" | "variability_index" | "intensity" | "average_cadence" | "average_cadence_z2" | "average_temp" | "calories" | "work" | "work_above_ftp" | "max_wbal_depletion" | "efficiency" | "power_hr" | "power_hr_z2" | "power_hr_z2_mins" | "rpe" | "feel" | "session_rpe" | "kg_lifted" | "power_meter" | "power_meter_serial" | "gear_name" | "trimp" | "custom" | "tags" | "device_name" | "compliance" | "polarization_index" | "day_of_week" | "average_altitude" | "min_altitude" | "max_altitude" | "start_time" | "route_id" | (string & {});
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native operator field; preserve its source meaning. */
    readonly "operator"?: string;
    /** Native value field; preserve its source meaning. */
    readonly "value"?: {
        readonly [field: string]: unknown;
    };
    /** Native not field; preserve its source meaning. */
    readonly "not"?: boolean;
};
/** Native schema Gear. @see https://intervals.icu/api-docs.html */
export type IntervalsWireGear = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "Bike" | "Shoes" | "Wetsuit" | "RowingMachine" | "Skis" | "Snowboard" | "Boat" | "Board" | "Equipment" | "Accessories" | "Apparel" | "Computer" | "Light" | "Battery" | "Brake" | "BrakePads" | "Rotor" | "Drivetrain" | "BottomBracket" | "Cassette" | "Chain" | "Chainrings" | "Crankset" | "Derailleur" | "Pedals" | "Lever" | "Cable" | "Frame" | "Fork" | "Handlebar" | "Headset" | "Saddle" | "Seatpost" | "Shock" | "Stem" | "Axel" | "Hub" | "Trainer" | "Tube" | "Tyre" | "Wheel" | "Wheelset" | "PowerMeter" | "Cleats" | "CyclingShoes" | "Paddle" | (string & {});
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native purchased field; preserve its source meaning. */
    readonly "purchased"?: string;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: number;
    /** Native int32 representation. */
    readonly "activities"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "use_elapsed_time"?: boolean;
    /** Native retired field; preserve its source meaning. */
    readonly "retired"?: string;
    /** Native component ids field; preserve its source meaning. */
    readonly "component_ids"?: readonly (string)[];
    /** Native reminders field; preserve its source meaning. */
    readonly "reminders"?: readonly (IntervalsWireGearReminder)[];
    /** Native activity filters field; preserve its source meaning. */
    readonly "activity_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native component field; preserve its source meaning. */
    readonly "component"?: boolean;
};
/** Native schema SharedWith. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSharedWith = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native canEdit field; preserve its source meaning. */
    readonly "canEdit"?: boolean;
};
/** Native schema EventEx. @see https://intervals.icu/api-docs.html */
export type IntervalsWireEventEx = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_atl"?: number;
    /** Native float representation. */
    readonly "icu_ctl"?: number;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native int32 representation. */
    readonly "carbs_used"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native int32 representation. */
    readonly "calendar_id"?: number | `${bigint}`;
    /** Native uid field; preserve its source meaning. */
    readonly "uid"?: string;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: "WORKOUT" | "RACE_A" | "RACE_B" | "RACE_C" | "NOTE" | "PLAN" | "HOLIDAY" | "SICK" | "INJURED" | "SET_EFTP" | "FITNESS_DAYS" | "SEASON_START" | "TARGET" | "SET_FITNESS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native indoor field; preserve its source meaning. */
    readonly "indoor"?: boolean;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "atl_days"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "ctl_days"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native not on fitness chart field; preserve its source meaning. */
    readonly "not_on_fitness_chart"?: boolean;
    /** Native show as note field; preserve its source meaning. */
    readonly "show_as_note"?: boolean;
    /** Native show on ctl line field; preserve its source meaning. */
    readonly "show_on_ctl_line"?: boolean;
    /** Native for week field; preserve its source meaning. */
    readonly "for_week"?: boolean;
    /** Native target field; preserve its source meaning. */
    readonly "target"?: "AUTO" | "POWER" | "HR" | "PACE" | (string & {});
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native workout doc field; preserve its source meaning. */
    readonly "workout_doc"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native push errors field; preserve its source meaning. */
    readonly "push_errors"?: readonly (IntervalsWirePushError)[];
    /** Native athlete cannot edit field; preserve its source meaning. */
    readonly "athlete_cannot_edit"?: boolean;
    /** Native hide from athlete field; preserve its source meaning. */
    readonly "hide_from_athlete"?: boolean;
    /** Native structure read only field; preserve its source meaning. */
    readonly "structure_read_only"?: boolean;
    /** Native created by id field; preserve its source meaning. */
    readonly "created_by_id"?: string;
    /** Native int32 representation. */
    readonly "shared_event_id"?: number | `${bigint}`;
    /** Native entered field; preserve its source meaning. */
    readonly "entered"?: boolean;
    /** Native int32 representation. */
    readonly "carbs_per_hour"?: number | `${bigint}`;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Native int32 representation. */
    readonly "oauth_client_id"?: number | `${bigint}`;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native int32 representation. */
    readonly "load_target"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_target"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance_target"?: number;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: "NORMAL" | "LIMITED" | "UNAVAILABLE" | (string & {});
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "max_training_time"?: number | `${bigint}`;
    /** Native can train sports field; preserve its source meaning. */
    readonly "can_train_sports"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native plan athlete id field; preserve its source meaning. */
    readonly "plan_athlete_id"?: string;
    /** Native int32 representation. */
    readonly "plan_folder_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "plan_workout_id"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "plan_applied"?: string;
    /** Native workout field; preserve its source meaning. */
    readonly "workout"?: IntervalsWireWorkout;
    /** Native file contents field; preserve its source meaning. */
    readonly "file_contents"?: string;
    /** Native file contents base64 field; preserve its source meaning. */
    readonly "file_contents_base64"?: string;
    /** Native filename field; preserve its source meaning. */
    readonly "filename"?: string;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
};
/** Native schema PushError. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePushError = {
    readonly [field: string]: unknown;
    /** Native service field; preserve its source meaning. */
    readonly "service"?: string;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
};
/** Native schema Event. @see https://intervals.icu/api-docs.html */
export type IntervalsWireEvent = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_atl"?: number;
    /** Native float representation. */
    readonly "icu_ctl"?: number;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native int32 representation. */
    readonly "carbs_used"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native int32 representation. */
    readonly "calendar_id"?: number | `${bigint}`;
    /** Native uid field; preserve its source meaning. */
    readonly "uid"?: string;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: "WORKOUT" | "RACE_A" | "RACE_B" | "RACE_C" | "NOTE" | "PLAN" | "HOLIDAY" | "SICK" | "INJURED" | "SET_EFTP" | "FITNESS_DAYS" | "SEASON_START" | "TARGET" | "SET_FITNESS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native indoor field; preserve its source meaning. */
    readonly "indoor"?: boolean;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "atl_days"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "ctl_days"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native not on fitness chart field; preserve its source meaning. */
    readonly "not_on_fitness_chart"?: boolean;
    /** Native show as note field; preserve its source meaning. */
    readonly "show_as_note"?: boolean;
    /** Native show on ctl line field; preserve its source meaning. */
    readonly "show_on_ctl_line"?: boolean;
    /** Native for week field; preserve its source meaning. */
    readonly "for_week"?: boolean;
    /** Native target field; preserve its source meaning. */
    readonly "target"?: "AUTO" | "POWER" | "HR" | "PACE" | (string & {});
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native workout doc field; preserve its source meaning. */
    readonly "workout_doc"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native push errors field; preserve its source meaning. */
    readonly "push_errors"?: readonly (IntervalsWirePushError)[];
    /** Native athlete cannot edit field; preserve its source meaning. */
    readonly "athlete_cannot_edit"?: boolean;
    /** Native hide from athlete field; preserve its source meaning. */
    readonly "hide_from_athlete"?: boolean;
    /** Native structure read only field; preserve its source meaning. */
    readonly "structure_read_only"?: boolean;
    /** Native created by id field; preserve its source meaning. */
    readonly "created_by_id"?: string;
    /** Native int32 representation. */
    readonly "shared_event_id"?: number | `${bigint}`;
    /** Native entered field; preserve its source meaning. */
    readonly "entered"?: boolean;
    /** Native int32 representation. */
    readonly "carbs_per_hour"?: number | `${bigint}`;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Native int32 representation. */
    readonly "oauth_client_id"?: number | `${bigint}`;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native int32 representation. */
    readonly "load_target"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_target"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance_target"?: number;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: "NORMAL" | "LIMITED" | "UNAVAILABLE" | (string & {});
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "max_training_time"?: number | `${bigint}`;
    /** Native can train sports field; preserve its source meaning. */
    readonly "can_train_sports"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native plan athlete id field; preserve its source meaning. */
    readonly "plan_athlete_id"?: string;
    /** Native int32 representation. */
    readonly "plan_folder_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "plan_workout_id"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "plan_applied"?: string;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
};
/** Native schema DoomedEvent. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDoomedEvent = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
};
/** Native schema DeleteEventsResponse. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDeleteEventsResponse = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "eventsDeleted"?: number | `${bigint}`;
};
/** Native schema CustomItem. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCustomItem = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "FITNESS_CHART" | "FITNESS_TABLE" | "TRACE_CHART" | "INPUT_FIELD" | "ACTIVITY_FIELD" | "INTERVAL_FIELD" | "ACTIVITY_STREAM" | "ACTIVITY_CHART" | "ACTIVITY_HISTOGRAM" | "ACTIVITY_HEATMAP" | "ACTIVITY_MAP" | "ACTIVITY_PANEL" | "ZONES" | (string & {});
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "FOLLOWERS" | "PUBLIC" | (string & {});
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native image field; preserve its source meaning. */
    readonly "image"?: string;
    /** Native content field; preserve its source meaning. */
    readonly "content"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native int32 representation. */
    readonly "usage_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native hide script field; preserve its source meaning. */
    readonly "hide_script"?: boolean;
    /** Native hidden by id field; preserve its source meaning. */
    readonly "hidden_by_id"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native from athlete field; preserve its source meaning. */
    readonly "from_athlete"?: IntervalsWireAthleteSearchResult;
    /** Native int32 representation. */
    readonly "from_id"?: number | `${bigint}`;
};
/** Native schema AthleteTrainingAvailability. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteTrainingAvailability = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "day_of_week"?: number | `${bigint}`;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: "NORMAL" | "LIMITED" | "UNAVAILABLE" | (string & {});
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "max_training_time"?: number | `${bigint}`;
    /** Native can train sports field; preserve its source meaning. */
    readonly "can_train_sports"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
};
/** Native schema AthleteUpdateDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteUpdateDTO = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native measurement preference field; preserve its source meaning. */
    readonly "measurement_preference"?: string;
    /** Native weight pref lb field; preserve its source meaning. */
    readonly "weight_pref_lb"?: boolean;
    /** Native fahrenheit field; preserve its source meaning. */
    readonly "fahrenheit"?: boolean;
    /** Native wind speed field; preserve its source meaning. */
    readonly "wind_speed"?: "MPS" | "KNOTS" | "KMH" | "MPH" | "BFT" | (string & {});
    /** Native rain field; preserve its source meaning. */
    readonly "rain"?: "MM" | "INCHES" | (string & {});
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native countries field; preserve its source meaning. */
    readonly "countries"?: readonly (string)[];
    /** Native languages field; preserve its source meaning. */
    readonly "languages"?: readonly (string)[];
    /** Native bikes field; preserve its source meaning. */
    readonly "bikes"?: readonly (IntervalsWireStravaGear)[];
    /** Native shoes field; preserve its source meaning. */
    readonly "shoes"?: readonly (IntervalsWireStravaGear)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native locale field; preserve its source meaning. */
    readonly "locale"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date_format"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_format"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | "HIDDEN" | (string & {});
    /** Native date-time representation. */
    readonly "icu_last_seen"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "ACTIVE" | "DORMANT" | "ARCHIVED" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_updated"?: string;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu weight sync field; preserve its source meaning. */
    readonly "icu_weight_sync"?: "NONE" | "STRAVA" | (string & {});
    /** Native date-time representation. */
    readonly "icu_activated"?: string;
    /** Native int32 representation. */
    readonly "icu_queue_pos"?: number | `${bigint}`;
    /** Native icu admin field; preserve its source meaning. */
    readonly "icu_admin"?: boolean;
    /** Native icu friend invite token field; preserve its source meaning. */
    readonly "icu_friend_invite_token"?: string;
    /** Native icu permission field; preserve its source meaning. */
    readonly "icu_permission"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native icu effort secs field; preserve its source meaning. */
    readonly "icu_effort_secs"?: readonly (number | `${bigint}`)[];
    /** Native icu coach field; preserve its source meaning. */
    readonly "icu_coach"?: boolean;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_date_of_birth"?: string;
    /** Native icu api key field; preserve its source meaning. */
    readonly "icu_api_key"?: string;
    /** Native icu type settings field; preserve its source meaning. */
    readonly "icu_type_settings"?: readonly (IntervalsWireSettings)[];
    /** Native icu form as percent field; preserve its source meaning. */
    readonly "icu_form_as_percent"?: boolean;
    /** Native int32 representation. */
    readonly "icu_mmp_days"?: number | `${bigint}`;
    /** Native icu wellness prompt field; preserve its source meaning. */
    readonly "icu_wellness_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellness_last_prompt_date"?: string;
    /** Native icu wellness keys field; preserve its source meaning. */
    readonly "icu_wellness_keys"?: readonly (string)[];
    /** Native private wellness keys field; preserve its source meaning. */
    readonly "private_wellness_keys"?: readonly (string)[];
    /** Native icu track menstrual cycle field; preserve its source meaning. */
    readonly "icu_track_menstrual_cycle"?: boolean;
    /** Native icu menstrual cycle perm field; preserve its source meaning. */
    readonly "icu_menstrual_cycle_perm"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native activity rpe prompt field; preserve its source meaning. */
    readonly "activity_rpe_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coach_ticks"?: readonly (IntervalsWireCoachTick)[];
    /** Native icu garmin health field; preserve its source meaning. */
    readonly "icu_garmin_health"?: boolean;
    /** Native icu garmin training field; preserve its source meaning. */
    readonly "icu_garmin_training"?: boolean;
    /** Native icu garmin sync activities field; preserve its source meaning. */
    readonly "icu_garmin_sync_activities"?: boolean;
    /** Native garmin sync activity types field; preserve its source meaning. */
    readonly "garmin_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native date-time representation. */
    readonly "garmin_sync_after"?: string;
    /** Native icu garmin download wellness field; preserve its source meaning. */
    readonly "icu_garmin_download_wellness"?: boolean;
    /** Native icu garmin upload workouts field; preserve its source meaning. */
    readonly "icu_garmin_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "icu_garmin_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "icu_garmin_hr_range"?: number;
    /** Native float representation. */
    readonly "garmin_pace_range"?: number;
    /** Native garmin power target field; preserve its source meaning. */
    readonly "garmin_power_target"?: "POWER_LAP" | "POWER" | "POWER_3S" | "POWER_10S" | "POWER_30S" | (string & {});
    /** Native date-time representation. */
    readonly "icu_garmin_last_upload"?: string;
    /** Native icu garmin upload filters field; preserve its source meaning. */
    readonly "icu_garmin_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native icu garmin wellness keys field; preserve its source meaning. */
    readonly "icu_garmin_wellness_keys"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "open_step_duration"?: number | `${bigint}`;
    /** Native polar scope field; preserve its source meaning. */
    readonly "polar_scope"?: string;
    /** Native polar sync activities field; preserve its source meaning. */
    readonly "polar_sync_activities"?: boolean;
    /** Native polar sync activity types field; preserve its source meaning. */
    readonly "polar_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native polar download wellness field; preserve its source meaning. */
    readonly "polar_download_wellness"?: boolean;
    /** Native polar wellness keys field; preserve its source meaning. */
    readonly "polar_wellness_keys"?: readonly (string)[];
    /** Native suunto scope field; preserve its source meaning. */
    readonly "suunto_scope"?: string;
    /** Native suunto user id field; preserve its source meaning. */
    readonly "suunto_user_id"?: string;
    /** Native suunto sync activities field; preserve its source meaning. */
    readonly "suunto_sync_activities"?: boolean;
    /** Native suunto sync activity types field; preserve its source meaning. */
    readonly "suunto_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native suunto upload workouts field; preserve its source meaning. */
    readonly "suunto_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "suunto_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "suunto_hr_range"?: number;
    /** Native float representation. */
    readonly "suunto_pace_range"?: number;
    /** Native date-time representation. */
    readonly "suunto_last_upload"?: string;
    /** Native suunto upload filters field; preserve its source meaning. */
    readonly "suunto_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native suunto download wellness field; preserve its source meaning. */
    readonly "suunto_download_wellness"?: boolean;
    /** Native coros user id field; preserve its source meaning. */
    readonly "coros_user_id"?: string;
    /** Native coros sync activities field; preserve its source meaning. */
    readonly "coros_sync_activities"?: boolean;
    /** Native coros upload workouts field; preserve its source meaning. */
    readonly "coros_upload_workouts"?: boolean;
    /** Native coros download wellness field; preserve its source meaning. */
    readonly "coros_download_wellness"?: boolean;
    /** Native date-time representation. */
    readonly "coros_last_upload"?: string;
    /** Native concept2 user id field; preserve its source meaning. */
    readonly "concept2_user_id"?: string;
    /** Native concept2 sync activities field; preserve its source meaning. */
    readonly "concept2_sync_activities"?: boolean;
    /** Native zepp user id field; preserve its source meaning. */
    readonly "zepp_user_id"?: string;
    /** Native zepp sync activities field; preserve its source meaning. */
    readonly "zepp_sync_activities"?: boolean;
    /** Native zepp upload workouts field; preserve its source meaning. */
    readonly "zepp_upload_workouts"?: boolean;
    /** Native zepp download wellness field; preserve its source meaning. */
    readonly "zepp_download_wellness"?: boolean;
    /** Native huawei user id field; preserve its source meaning. */
    readonly "huawei_user_id"?: string;
    /** Native huawei sync activities field; preserve its source meaning. */
    readonly "huawei_sync_activities"?: boolean;
    /** Native huawei upload workouts field; preserve its source meaning. */
    readonly "huawei_upload_workouts"?: boolean;
    /** Native huawei download wellness field; preserve its source meaning. */
    readonly "huawei_download_wellness"?: boolean;
    /** Native wahoo user id field; preserve its source meaning. */
    readonly "wahoo_user_id"?: string;
    /** Native wahoo sync activities field; preserve its source meaning. */
    readonly "wahoo_sync_activities"?: boolean;
    /** Native wahoo upload workouts field; preserve its source meaning. */
    readonly "wahoo_upload_workouts"?: boolean;
    /** Native zwift user id field; preserve its source meaning. */
    readonly "zwift_user_id"?: string;
    /** Native zwift sync activities field; preserve its source meaning. */
    readonly "zwift_sync_activities"?: boolean;
    /** Native zwift upload workouts field; preserve its source meaning. */
    readonly "zwift_upload_workouts"?: boolean;
    /** Native dropbox scope field; preserve its source meaning. */
    readonly "dropbox_scope"?: string;
    /** Native oura scope field; preserve its source meaning. */
    readonly "oura_scope"?: string;
    /** Native oura wellness keys field; preserve its source meaning. */
    readonly "oura_wellness_keys"?: readonly (string)[];
    /** Native whoop scope field; preserve its source meaning. */
    readonly "whoop_scope"?: string;
    /** Native whoop wellness keys field; preserve its source meaning. */
    readonly "whoop_wellness_keys"?: readonly (string)[];
    /** Native google scope field; preserve its source meaning. */
    readonly "google_scope"?: string;
    /** Native google wellness keys field; preserve its source meaning. */
    readonly "google_wellness_keys"?: readonly (string)[];
    /** Native icu email verified field; preserve its source meaning. */
    readonly "icu_email_verified"?: boolean;
    /** Native icu email disabled field; preserve its source meaning. */
    readonly "icu_email_disabled"?: string;
    /** Native email notifications field; preserve its source meaning. */
    readonly "email_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native push notifications field; preserve its source meaning. */
    readonly "push_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native notification athlete tags enabled field; preserve its source meaning. */
    readonly "notification_athlete_tags_enabled"?: readonly (string)[];
    /** Native has push subscriptions field; preserve its source meaning. */
    readonly "has_push_subscriptions"?: boolean;
    /** Native include descr in plan for week field; preserve its source meaning. */
    readonly "include_descr_in_plan_for_week"?: boolean;
    /** Native icu send achievements field; preserve its source meaning. */
    readonly "icu_send_achievements"?: boolean;
    /** Native icu send newsletter field; preserve its source meaning. */
    readonly "icu_send_newsletter"?: boolean;
    /** Native icu send private chat field; preserve its source meaning. */
    readonly "icu_send_private_chat"?: boolean;
    /** Native icu send private msg field; preserve its source meaning. */
    readonly "icu_send_private_msg"?: boolean;
    /** Native icu send follow req field; preserve its source meaning. */
    readonly "icu_send_follow_req"?: boolean;
    /** Native icu send group chat field; preserve its source meaning. */
    readonly "icu_send_group_chat"?: boolean;
    /** Native icu send group msg field; preserve its source meaning. */
    readonly "icu_send_group_msg"?: boolean;
    /** Native icu send activity chat field; preserve its source meaning. */
    readonly "icu_send_activity_chat"?: boolean;
    /** Native icu send followed activity chat field; preserve its source meaning. */
    readonly "icu_send_followed_activity_chat"?: boolean;
    /** Native icu send coached activity chat field; preserve its source meaning. */
    readonly "icu_send_coached_activity_chat"?: boolean;
    /** Native icu send activity msg field; preserve its source meaning. */
    readonly "icu_send_activity_msg"?: boolean;
    /** Native icu send coach me req field; preserve its source meaning. */
    readonly "icu_send_coach_me_req"?: boolean;
    /** Native icu send gear alerts field; preserve its source meaning. */
    readonly "icu_send_gear_alerts"?: boolean;
    /** Native icu send plan for week field; preserve its source meaning. */
    readonly "icu_send_plan_for_week"?: boolean;
    /** Native icu send followed new activity field; preserve its source meaning. */
    readonly "icu_send_followed_new_activity"?: boolean;
    /** Native icu send coached new activity field; preserve its source meaning. */
    readonly "icu_send_coached_new_activity"?: boolean;
    /** Native icu send coach tick field; preserve its source meaning. */
    readonly "icu_send_coach_tick"?: boolean;
    /** Native strava allowed field; preserve its source meaning. */
    readonly "strava_allowed"?: boolean;
    /** Native int32 representation. */
    readonly "strava_id"?: number | `${bigint}`;
    /** Native scope field; preserve its source meaning. */
    readonly "scope"?: string;
    /** Native strava sync activities field; preserve its source meaning. */
    readonly "strava_sync_activities"?: boolean;
    /** Native strava sync activity types field; preserve its source meaning. */
    readonly "strava_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native strava sync other activities field; preserve its source meaning. */
    readonly "strava_sync_other_activities"?: boolean;
    /** Native ignore strava gear field; preserve its source meaning. */
    readonly "ignore_strava_gear"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "update_strava_name"?: boolean;
    /** Native add weather to strava descr field; preserve its source meaning. */
    readonly "add_weather_to_strava_descr"?: boolean;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native height units field; preserve its source meaning. */
    readonly "height_units"?: "CM" | "FEET" | (string & {});
    /** Native plan field; preserve its source meaning. */
    readonly "plan"?: "FREE" | "PREMIUM" | "SUPPORTER" | "WHITELABEL" | (string & {});
    /** Native date-time representation. */
    readonly "plan_expires"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "trial_end_date"?: string;
    /** Native int32 representation. */
    readonly "sponsored_by_chat_id"?: number | `${bigint}`;
    /** Native has password field; preserve its source meaning. */
    readonly "has_password"?: boolean;
    /** Native beta user field; preserve its source meaning. */
    readonly "beta_user"?: boolean;
    /** Native currency field; preserve its source meaning. */
    readonly "currency"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: readonly (IntervalsWireAthleteTrainingAvailability)[];
    /** Native recalcHrZones field; preserve its source meaning. */
    readonly "recalcHrZones"?: boolean;
    /** Native applyToAll field; preserve its source meaning. */
    readonly "applyToAll"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "localDate"?: string;
    /** Native password field; preserve its source meaning. */
    readonly "password"?: string;
    /** Native icu tags field; preserve its source meaning. */
    readonly "icu_tags"?: readonly (string)[];
    /** Native icu notes field; preserve its source meaning. */
    readonly "icu_notes"?: string;
    /** Native strava authorized field; preserve its source meaning. */
    readonly "strava_authorized"?: boolean;
};
/** Native schema CoachTick. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCoachTick = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native text field; preserve its source meaning. */
    readonly "text"?: string;
};
/** Native schema Settings. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSettings = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {});
    /** Native double representation. */
    readonly "ctlFactor"?: number;
    /** Native double representation. */
    readonly "atlFactor"?: number;
};
/** Native schema StravaGear. @see https://intervals.icu/api-docs.html */
export type IntervalsWireStravaGear = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native primary field; preserve its source meaning. */
    readonly "primary"?: boolean;
};
/** Native schema Athlete. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthlete = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native measurement preference field; preserve its source meaning. */
    readonly "measurement_preference"?: string;
    /** Native weight pref lb field; preserve its source meaning. */
    readonly "weight_pref_lb"?: boolean;
    /** Native fahrenheit field; preserve its source meaning. */
    readonly "fahrenheit"?: boolean;
    /** Native wind speed field; preserve its source meaning. */
    readonly "wind_speed"?: "MPS" | "KNOTS" | "KMH" | "MPH" | "BFT" | (string & {});
    /** Native rain field; preserve its source meaning. */
    readonly "rain"?: "MM" | "INCHES" | (string & {});
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native countries field; preserve its source meaning. */
    readonly "countries"?: readonly (string)[];
    /** Native languages field; preserve its source meaning. */
    readonly "languages"?: readonly (string)[];
    /** Native bikes field; preserve its source meaning. */
    readonly "bikes"?: readonly (IntervalsWireStravaGear)[];
    /** Native shoes field; preserve its source meaning. */
    readonly "shoes"?: readonly (IntervalsWireStravaGear)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native locale field; preserve its source meaning. */
    readonly "locale"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date_format"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_format"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | "HIDDEN" | (string & {});
    /** Native date-time representation. */
    readonly "icu_last_seen"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "ACTIVE" | "DORMANT" | "ARCHIVED" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_updated"?: string;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu weight sync field; preserve its source meaning. */
    readonly "icu_weight_sync"?: "NONE" | "STRAVA" | (string & {});
    /** Native date-time representation. */
    readonly "icu_activated"?: string;
    /** Native int32 representation. */
    readonly "icu_queue_pos"?: number | `${bigint}`;
    /** Native icu admin field; preserve its source meaning. */
    readonly "icu_admin"?: boolean;
    /** Native icu friend invite token field; preserve its source meaning. */
    readonly "icu_friend_invite_token"?: string;
    /** Native icu permission field; preserve its source meaning. */
    readonly "icu_permission"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native icu effort secs field; preserve its source meaning. */
    readonly "icu_effort_secs"?: readonly (number | `${bigint}`)[];
    /** Native icu coach field; preserve its source meaning. */
    readonly "icu_coach"?: boolean;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_date_of_birth"?: string;
    /** Native icu api key field; preserve its source meaning. */
    readonly "icu_api_key"?: string;
    /** Native icu type settings field; preserve its source meaning. */
    readonly "icu_type_settings"?: readonly (IntervalsWireSettings)[];
    /** Native icu form as percent field; preserve its source meaning. */
    readonly "icu_form_as_percent"?: boolean;
    /** Native int32 representation. */
    readonly "icu_mmp_days"?: number | `${bigint}`;
    /** Native icu wellness prompt field; preserve its source meaning. */
    readonly "icu_wellness_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellness_last_prompt_date"?: string;
    /** Native icu wellness keys field; preserve its source meaning. */
    readonly "icu_wellness_keys"?: readonly (string)[];
    /** Native private wellness keys field; preserve its source meaning. */
    readonly "private_wellness_keys"?: readonly (string)[];
    /** Native icu track menstrual cycle field; preserve its source meaning. */
    readonly "icu_track_menstrual_cycle"?: boolean;
    /** Native icu menstrual cycle perm field; preserve its source meaning. */
    readonly "icu_menstrual_cycle_perm"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native activity rpe prompt field; preserve its source meaning. */
    readonly "activity_rpe_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coach_ticks"?: readonly (IntervalsWireCoachTick)[];
    /** Native icu garmin health field; preserve its source meaning. */
    readonly "icu_garmin_health"?: boolean;
    /** Native icu garmin training field; preserve its source meaning. */
    readonly "icu_garmin_training"?: boolean;
    /** Native icu garmin sync activities field; preserve its source meaning. */
    readonly "icu_garmin_sync_activities"?: boolean;
    /** Native garmin sync activity types field; preserve its source meaning. */
    readonly "garmin_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native date-time representation. */
    readonly "garmin_sync_after"?: string;
    /** Native icu garmin download wellness field; preserve its source meaning. */
    readonly "icu_garmin_download_wellness"?: boolean;
    /** Native icu garmin upload workouts field; preserve its source meaning. */
    readonly "icu_garmin_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "icu_garmin_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "icu_garmin_hr_range"?: number;
    /** Native float representation. */
    readonly "garmin_pace_range"?: number;
    /** Native garmin power target field; preserve its source meaning. */
    readonly "garmin_power_target"?: "POWER_LAP" | "POWER" | "POWER_3S" | "POWER_10S" | "POWER_30S" | (string & {});
    /** Native date-time representation. */
    readonly "icu_garmin_last_upload"?: string;
    /** Native icu garmin upload filters field; preserve its source meaning. */
    readonly "icu_garmin_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native icu garmin wellness keys field; preserve its source meaning. */
    readonly "icu_garmin_wellness_keys"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "open_step_duration"?: number | `${bigint}`;
    /** Native polar scope field; preserve its source meaning. */
    readonly "polar_scope"?: string;
    /** Native polar sync activities field; preserve its source meaning. */
    readonly "polar_sync_activities"?: boolean;
    /** Native polar sync activity types field; preserve its source meaning. */
    readonly "polar_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native polar download wellness field; preserve its source meaning. */
    readonly "polar_download_wellness"?: boolean;
    /** Native polar wellness keys field; preserve its source meaning. */
    readonly "polar_wellness_keys"?: readonly (string)[];
    /** Native suunto scope field; preserve its source meaning. */
    readonly "suunto_scope"?: string;
    /** Native suunto user id field; preserve its source meaning. */
    readonly "suunto_user_id"?: string;
    /** Native suunto sync activities field; preserve its source meaning. */
    readonly "suunto_sync_activities"?: boolean;
    /** Native suunto sync activity types field; preserve its source meaning. */
    readonly "suunto_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native suunto upload workouts field; preserve its source meaning. */
    readonly "suunto_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "suunto_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "suunto_hr_range"?: number;
    /** Native float representation. */
    readonly "suunto_pace_range"?: number;
    /** Native date-time representation. */
    readonly "suunto_last_upload"?: string;
    /** Native suunto upload filters field; preserve its source meaning. */
    readonly "suunto_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native suunto download wellness field; preserve its source meaning. */
    readonly "suunto_download_wellness"?: boolean;
    /** Native coros user id field; preserve its source meaning. */
    readonly "coros_user_id"?: string;
    /** Native coros sync activities field; preserve its source meaning. */
    readonly "coros_sync_activities"?: boolean;
    /** Native coros upload workouts field; preserve its source meaning. */
    readonly "coros_upload_workouts"?: boolean;
    /** Native coros download wellness field; preserve its source meaning. */
    readonly "coros_download_wellness"?: boolean;
    /** Native date-time representation. */
    readonly "coros_last_upload"?: string;
    /** Native concept2 user id field; preserve its source meaning. */
    readonly "concept2_user_id"?: string;
    /** Native concept2 sync activities field; preserve its source meaning. */
    readonly "concept2_sync_activities"?: boolean;
    /** Native zepp user id field; preserve its source meaning. */
    readonly "zepp_user_id"?: string;
    /** Native zepp sync activities field; preserve its source meaning. */
    readonly "zepp_sync_activities"?: boolean;
    /** Native zepp upload workouts field; preserve its source meaning. */
    readonly "zepp_upload_workouts"?: boolean;
    /** Native zepp download wellness field; preserve its source meaning. */
    readonly "zepp_download_wellness"?: boolean;
    /** Native huawei user id field; preserve its source meaning. */
    readonly "huawei_user_id"?: string;
    /** Native huawei sync activities field; preserve its source meaning. */
    readonly "huawei_sync_activities"?: boolean;
    /** Native huawei upload workouts field; preserve its source meaning. */
    readonly "huawei_upload_workouts"?: boolean;
    /** Native huawei download wellness field; preserve its source meaning. */
    readonly "huawei_download_wellness"?: boolean;
    /** Native wahoo user id field; preserve its source meaning. */
    readonly "wahoo_user_id"?: string;
    /** Native wahoo sync activities field; preserve its source meaning. */
    readonly "wahoo_sync_activities"?: boolean;
    /** Native wahoo upload workouts field; preserve its source meaning. */
    readonly "wahoo_upload_workouts"?: boolean;
    /** Native zwift user id field; preserve its source meaning. */
    readonly "zwift_user_id"?: string;
    /** Native zwift sync activities field; preserve its source meaning. */
    readonly "zwift_sync_activities"?: boolean;
    /** Native zwift upload workouts field; preserve its source meaning. */
    readonly "zwift_upload_workouts"?: boolean;
    /** Native dropbox scope field; preserve its source meaning. */
    readonly "dropbox_scope"?: string;
    /** Native oura scope field; preserve its source meaning. */
    readonly "oura_scope"?: string;
    /** Native oura wellness keys field; preserve its source meaning. */
    readonly "oura_wellness_keys"?: readonly (string)[];
    /** Native whoop scope field; preserve its source meaning. */
    readonly "whoop_scope"?: string;
    /** Native whoop wellness keys field; preserve its source meaning. */
    readonly "whoop_wellness_keys"?: readonly (string)[];
    /** Native google scope field; preserve its source meaning. */
    readonly "google_scope"?: string;
    /** Native google wellness keys field; preserve its source meaning. */
    readonly "google_wellness_keys"?: readonly (string)[];
    /** Native icu email verified field; preserve its source meaning. */
    readonly "icu_email_verified"?: boolean;
    /** Native icu email disabled field; preserve its source meaning. */
    readonly "icu_email_disabled"?: string;
    /** Native email notifications field; preserve its source meaning. */
    readonly "email_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native push notifications field; preserve its source meaning. */
    readonly "push_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native notification athlete tags enabled field; preserve its source meaning. */
    readonly "notification_athlete_tags_enabled"?: readonly (string)[];
    /** Native has push subscriptions field; preserve its source meaning. */
    readonly "has_push_subscriptions"?: boolean;
    /** Native include descr in plan for week field; preserve its source meaning. */
    readonly "include_descr_in_plan_for_week"?: boolean;
    /** Native icu send achievements field; preserve its source meaning. */
    readonly "icu_send_achievements"?: boolean;
    /** Native icu send newsletter field; preserve its source meaning. */
    readonly "icu_send_newsletter"?: boolean;
    /** Native icu send private chat field; preserve its source meaning. */
    readonly "icu_send_private_chat"?: boolean;
    /** Native icu send private msg field; preserve its source meaning. */
    readonly "icu_send_private_msg"?: boolean;
    /** Native icu send follow req field; preserve its source meaning. */
    readonly "icu_send_follow_req"?: boolean;
    /** Native icu send group chat field; preserve its source meaning. */
    readonly "icu_send_group_chat"?: boolean;
    /** Native icu send group msg field; preserve its source meaning. */
    readonly "icu_send_group_msg"?: boolean;
    /** Native icu send activity chat field; preserve its source meaning. */
    readonly "icu_send_activity_chat"?: boolean;
    /** Native icu send followed activity chat field; preserve its source meaning. */
    readonly "icu_send_followed_activity_chat"?: boolean;
    /** Native icu send coached activity chat field; preserve its source meaning. */
    readonly "icu_send_coached_activity_chat"?: boolean;
    /** Native icu send activity msg field; preserve its source meaning. */
    readonly "icu_send_activity_msg"?: boolean;
    /** Native icu send coach me req field; preserve its source meaning. */
    readonly "icu_send_coach_me_req"?: boolean;
    /** Native icu send gear alerts field; preserve its source meaning. */
    readonly "icu_send_gear_alerts"?: boolean;
    /** Native icu send plan for week field; preserve its source meaning. */
    readonly "icu_send_plan_for_week"?: boolean;
    /** Native icu send followed new activity field; preserve its source meaning. */
    readonly "icu_send_followed_new_activity"?: boolean;
    /** Native icu send coached new activity field; preserve its source meaning. */
    readonly "icu_send_coached_new_activity"?: boolean;
    /** Native icu send coach tick field; preserve its source meaning. */
    readonly "icu_send_coach_tick"?: boolean;
    /** Native strava allowed field; preserve its source meaning. */
    readonly "strava_allowed"?: boolean;
    /** Native int32 representation. */
    readonly "strava_id"?: number | `${bigint}`;
    /** Native scope field; preserve its source meaning. */
    readonly "scope"?: string;
    /** Native strava sync activities field; preserve its source meaning. */
    readonly "strava_sync_activities"?: boolean;
    /** Native strava sync activity types field; preserve its source meaning. */
    readonly "strava_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native strava sync other activities field; preserve its source meaning. */
    readonly "strava_sync_other_activities"?: boolean;
    /** Native ignore strava gear field; preserve its source meaning. */
    readonly "ignore_strava_gear"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "update_strava_name"?: boolean;
    /** Native add weather to strava descr field; preserve its source meaning. */
    readonly "add_weather_to_strava_descr"?: boolean;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native height units field; preserve its source meaning. */
    readonly "height_units"?: "CM" | "FEET" | (string & {});
    /** Native plan field; preserve its source meaning. */
    readonly "plan"?: "FREE" | "PREMIUM" | "SUPPORTER" | "WHITELABEL" | (string & {});
    /** Native date-time representation. */
    readonly "plan_expires"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "trial_end_date"?: string;
    /** Native int32 representation. */
    readonly "sponsored_by_chat_id"?: number | `${bigint}`;
    /** Native has password field; preserve its source meaning. */
    readonly "has_password"?: boolean;
    /** Native beta user field; preserve its source meaning. */
    readonly "beta_user"?: boolean;
    /** Native currency field; preserve its source meaning. */
    readonly "currency"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: readonly (IntervalsWireAthleteTrainingAvailability)[];
    /** Native strava authorized field; preserve its source meaning. */
    readonly "strava_authorized"?: boolean;
};
/** Native schema ActivityCharts. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityCharts = {
    readonly [field: string]: unknown;
    /** Native home field; preserve its source meaning. */
    readonly "home"?: readonly (IntervalsWirePos)[];
    /** Native power field; preserve its source meaning. */
    readonly "power"?: readonly (IntervalsWirePos)[];
    /** Native hr field; preserve its source meaning. */
    readonly "hr"?: readonly (IntervalsWirePos)[];
    /** Native pace field; preserve its source meaning. */
    readonly "pace"?: readonly (IntervalsWirePos)[];
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (IntervalsWirePos)[];
};
/** Native schema Display. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDisplay = {
    readonly [field: string]: unknown;
    /** Native colorScheme field; preserve its source meaning. */
    readonly "colorScheme"?: string;
    /** Native int32 representation. */
    readonly "lowIntensity"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "highIntensity"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lowLoad"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "highLoad"?: number | `${bigint}`;
    /** Native usePairedWorkoutColor field; preserve its source meaning. */
    readonly "usePairedWorkoutColor"?: boolean;
    /** Native ignoreWorkoutColors field; preserve its source meaning. */
    readonly "ignoreWorkoutColors"?: boolean;
    /** Native showAverageHR field; preserve its source meaning. */
    readonly "showAverageHR"?: boolean;
    /** Native showNormalizedWatts field; preserve its source meaning. */
    readonly "showNormalizedWatts"?: boolean;
    /** Native showLoad field; preserve its source meaning. */
    readonly "showLoad"?: boolean;
    /** Native showWork field; preserve its source meaning. */
    readonly "showWork"?: boolean;
    /** Native showWorkAboveFTP field; preserve its source meaning. */
    readonly "showWorkAboveFTP"?: boolean;
    /** Native showWeightLifted field; preserve its source meaning. */
    readonly "showWeightLifted"?: boolean;
    /** Native showAveragePower field; preserve its source meaning. */
    readonly "showAveragePower"?: boolean;
    /** Native showRPE field; preserve its source meaning. */
    readonly "showRPE"?: boolean;
    /** Native showFeel field; preserve its source meaning. */
    readonly "showFeel"?: boolean;
    /** Native showPace field; preserve its source meaning. */
    readonly "showPace"?: boolean;
    /** Native showGAP field; preserve its source meaning. */
    readonly "showGAP"?: boolean;
    /** Native showIntensity field; preserve its source meaning. */
    readonly "showIntensity"?: boolean;
    /** Native showName field; preserve its source meaning. */
    readonly "showName"?: boolean;
    /** Native showIntervals field; preserve its source meaning. */
    readonly "showIntervals"?: boolean;
    /** Native showSkylineChart field; preserve its source meaning. */
    readonly "showSkylineChart"?: boolean;
    /** Native showPairedWorkoutChart field; preserve its source meaning. */
    readonly "showPairedWorkoutChart"?: boolean;
    /** Native showDescription field; preserve its source meaning. */
    readonly "showDescription"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "showStartTime"?: boolean;
    /** Native preciseDistance field; preserve its source meaning. */
    readonly "preciseDistance"?: boolean;
    /** Native shrinkWarmup field; preserve its source meaning. */
    readonly "shrinkWarmup"?: boolean;
    /** Native shrinkCooldown field; preserve its source meaning. */
    readonly "shrinkCooldown"?: boolean;
    /** Native shrinkCommute field; preserve its source meaning. */
    readonly "shrinkCommute"?: boolean;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
    /** Native color2 field; preserve its source meaning. */
    readonly "color2"?: string;
};
/** Native schema Pos. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePos = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native width field; preserve its source meaning. */
    readonly "width"?: string;
    /** Native height field; preserve its source meaning. */
    readonly "height"?: string;
};
/** Native schema PowerModel. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePowerModel = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "MS_2P" | "MORTON_3P" | "FFT_CURVES" | "ECP" | (string & {});
    /** Native int32 representation. */
    readonly "criticalPower"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "wPrime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "pMax"?: number | `${bigint}`;
    /** Native inputPointIndexes field; preserve its source meaning. */
    readonly "inputPointIndexes"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "ftp"?: number | `${bigint}`;
};
/** Native schema SportSettings. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSportSettings = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native types field; preserve its source meaning. */
    readonly "types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "warmup_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "cooldown_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "indoor_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p_max"?: number | `${bigint}`;
    /** Native power zones field; preserve its source meaning. */
    readonly "power_zones"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "sweet_spot_min"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sweet_spot_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "power_spike_threshold"?: number | `${bigint}`;
    /** Native power zone names field; preserve its source meaning. */
    readonly "power_zone_names"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "ftp_est_min_secs"?: number | `${bigint}`;
    /** Native use laps for power intervals field; preserve its source meaning. */
    readonly "use_laps_for_power_intervals"?: boolean;
    /** Native keep all laps for power intervals field; preserve its source meaning. */
    readonly "keep_all_laps_for_power_intervals"?: boolean;
    /** Native power intervals start locked field; preserve its source meaning. */
    readonly "power_intervals_start_locked"?: boolean;
    /** Native int32 representation. */
    readonly "after_kj0"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "after_kj1"?: number | `${bigint}`;
    /** Native power field field; preserve its source meaning. */
    readonly "power_field"?: string;
    /** Native float representation. */
    readonly "p30s_exponent"?: number;
    /** Native int32 representation. */
    readonly "lthr"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_hr"?: number | `${bigint}`;
    /** Native hr zones field; preserve its source meaning. */
    readonly "hr_zones"?: readonly (number | `${bigint}`)[];
    /** Native hr zone names field; preserve its source meaning. */
    readonly "hr_zone_names"?: readonly (string)[];
    /** Native hr load type field; preserve its source meaning. */
    readonly "hr_load_type"?: "AVG_HR" | "HR_ZONES" | "HRSS" | (string & {});
    /** Native float representation. */
    readonly "hrrc_min_percent"?: number;
    /** Native float representation. */
    readonly "threshold_pace"?: number;
    /** Native pace units field; preserve its source meaning. */
    readonly "pace_units"?: "SECS_100M" | "SECS_100Y" | "MINS_KM" | "MINS_MILE" | "SECS_500M" | "SECS_400M" | "SECS_250M" | "NONE" | (string & {});
    /** Native pace zones field; preserve its source meaning. */
    readonly "pace_zones"?: readonly (number)[];
    /** Native pace zone names field; preserve its source meaning. */
    readonly "pace_zone_names"?: readonly (string)[];
    /** Native pace load type field; preserve its source meaning. */
    readonly "pace_load_type"?: "SWIM" | "RUN" | (string & {});
    /** Native gap model field; preserve its source meaning. */
    readonly "gap_model"?: "NONE" | "STRAVA_RUN" | (string & {});
    /** Native elevation correction field; preserve its source meaning. */
    readonly "elevation_correction"?: "NO" | "AUTO" | "YES" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "use_gap_zone_times"?: boolean;
    /** Native best effort distances field; preserve its source meaning. */
    readonly "best_effort_distances"?: readonly (number)[];
    /** Native float representation. */
    readonly "pace_curve_start"?: number;
    /** Native sft type field; preserve its source meaning. */
    readonly "sft_type"?: "POWER" | "PACE" | "NONE" | (string & {});
    /** Native int32 representation. */
    readonly "sft_duration"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sft_max_start_secs"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "sft_threshold_pace"?: number;
    /** Native int32 representation. */
    readonly "sft_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sft_target_percent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sft_tolerance_percent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sft_max_cv_percent"?: number | `${bigint}`;
    /** Native cho used calc field; preserve its source meaning. */
    readonly "cho_used_calc"?: "NONE" | "ROTHSCHILD_2024" | (string & {});
    /** Native load order field; preserve its source meaning. */
    readonly "load_order"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native tiz order field; preserve its source meaning. */
    readonly "tiz_order"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native workout order field; preserve its source meaning. */
    readonly "workout_order"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native interval display field; preserve its source meaning. */
    readonly "interval_display"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native default gear id field; preserve its source meaning. */
    readonly "default_gear_id"?: string;
    /** Native default indoor gear id field; preserve its source meaning. */
    readonly "default_indoor_gear_id"?: string;
    /** Native extract workouts field; preserve its source meaning. */
    readonly "extract_workouts"?: boolean;
    /** Native int32 representation. */
    readonly "show_pauses"?: number | `${bigint}`;
    /** Native ignore velocity field; preserve its source meaning. */
    readonly "ignore_velocity"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "default_workout_time"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "update_activity_name_from_workout"?: boolean;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native mmp model field; preserve its source meaning. */
    readonly "mmp_model"?: IntervalsWirePowerModel;
    /** Native display field; preserve its source meaning. */
    readonly "display"?: IntervalsWireDisplay;
    /** Native activity field ids field; preserve its source meaning. */
    readonly "activity_field_ids"?: readonly (number | `${bigint}`)[];
    /** Native activity charts field; preserve its source meaning. */
    readonly "activity_charts"?: IntervalsWireActivityCharts;
    /** Native custom field ids field; preserve its source meaning. */
    readonly "custom_field_ids"?: readonly (number | `${bigint}`)[];
    /** Native custom field values field; preserve its source meaning. */
    readonly "custom_field_values"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native custom zones ids field; preserve its source meaning. */
    readonly "custom_zones_ids"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "calendar_tile_activity_panel_id"?: number | `${bigint}`;
    /** Native other field; preserve its source meaning. */
    readonly "other"?: boolean;
    /** Native iseFTPSupported field; preserve its source meaning. */
    readonly "iseFTPSupported"?: boolean;
    /** Native use distance for intervals field; preserve its source meaning. */
    readonly "use_distance_for_intervals"?: boolean;
};
/** Native schema UpdateStreamsResult. @see https://intervals.icu/api-docs.html */
export type IntervalsWireUpdateStreamsResult = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: readonly (string)[];
    /** Native deleted field; preserve its source meaning. */
    readonly "deleted"?: readonly (string)[];
};
/** Native schema ActivityStream. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityStream = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: {
        readonly [field: string]: unknown;
    };
    /** Native data2 field; preserve its source meaning. */
    readonly "data2"?: {
        readonly [field: string]: unknown;
    };
    /** Native valueTypeIsArray field; preserve its source meaning. */
    readonly "valueTypeIsArray"?: boolean;
    /** Native anomalies field; preserve its source meaning. */
    readonly "anomalies"?: readonly (IntervalsWireAnomaly)[];
    /** Native custom field; preserve its source meaning. */
    readonly "custom"?: boolean;
    /** Native allNull field; preserve its source meaning. */
    readonly "allNull"?: boolean;
};
/** Native schema Anomaly. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAnomaly = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "valueEnd"?: number | `${bigint}`;
};
/** Native schema Interval. @see https://intervals.icu/api-docs.html */
export type IntervalsWireInterval = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts_alt"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts_alt_acc"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "min_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_watts_kg"?: number;
    /** Native float representation. */
    readonly "max_watts_kg"?: number;
    /** Native int32 representation. */
    readonly "intensity"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "w5s_variability"?: number;
    /** Native int32 representation. */
    readonly "weighted_average_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "training_load"?: number;
    /** Native int32 representation. */
    readonly "joules"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "joules_above_ftp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "decoupling"?: number;
    /** Native float representation. */
    readonly "avg_lr_balance"?: number;
    /** Native float representation. */
    readonly "average_dfa_a1"?: number;
    /** Native float representation. */
    readonly "average_epoc"?: number;
    /** Native int32 representation. */
    readonly "wbal_start"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "wbal_end"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_respiration"?: number;
    /** Native float representation. */
    readonly "average_tidal_volume"?: number;
    /** Native float representation. */
    readonly "average_tidal_volume_min"?: number;
    /** Native int32 representation. */
    readonly "zone"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone_min_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone_max_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_speed"?: number;
    /** Native float representation. */
    readonly "min_speed"?: number;
    /** Native float representation. */
    readonly "max_speed"?: number;
    /** Native float representation. */
    readonly "gap"?: number;
    /** Native int32 representation. */
    readonly "average_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "min_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_heartrate"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native int32 representation. */
    readonly "min_cadence"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_cadence"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_torque"?: number;
    /** Native float representation. */
    readonly "min_torque"?: number;
    /** Native float representation. */
    readonly "max_torque"?: number;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "min_altitude"?: number;
    /** Native float representation. */
    readonly "max_altitude"?: number;
    /** Native float representation. */
    readonly "average_gradient"?: number;
    /** Native float representation. */
    readonly "average_smo2"?: number;
    /** Native float representation. */
    readonly "average_thb"?: number;
    /** Native float representation. */
    readonly "average_smo2_2"?: number;
    /** Native float representation. */
    readonly "average_thb_2"?: number;
    /** Native float representation. */
    readonly "average_lactate"?: number;
    /** Native float representation. */
    readonly "min_lactate"?: number;
    /** Native float representation. */
    readonly "max_lactate"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time"?: number;
    /** Native float representation. */
    readonly "average_vertical_oscillation"?: number;
    /** Native float representation. */
    readonly "average_vertical_ratio"?: number;
    /** Native float representation. */
    readonly "average_step_length"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_percent"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_balance"?: number;
    /** Native float representation. */
    readonly "average_vertical_speed"?: number;
    /** Native float representation. */
    readonly "average_leg_spring_stiffness"?: number;
    /** Native float representation. */
    readonly "average_impact_loading_rate"?: number;
    /** Native float representation. */
    readonly "average_temp"?: number;
    /** Native float representation. */
    readonly "average_weather_temp"?: number;
    /** Native float representation. */
    readonly "average_feels_like"?: number;
    /** Native float representation. */
    readonly "average_wind_speed"?: number;
    /** Native float representation. */
    readonly "average_wind_gust"?: number;
    /** Native int32 representation. */
    readonly "prevailing_wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_yaw"?: number;
    /** Native float representation. */
    readonly "headwind_percent"?: number;
    /** Native float representation. */
    readonly "tailwind_percent"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "RECOVERY" | "WORK" | (string & {});
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native group id field; preserve its source meaning. */
    readonly "group_id"?: string;
    /** Native segment effort ids field; preserve its source meaning. */
    readonly "segment_effort_ids"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: number | `${bigint}`;
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native float representation. */
    readonly "average_stride"?: number;
};
/** Native schema IntervalsDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireIntervalsDTO = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native date-time representation. */
    readonly "analyzed"?: string;
    /** Native icu intervals field; preserve its source meaning. */
    readonly "icu_intervals"?: readonly (IntervalsWireInterval)[];
    /** Native icu groups field; preserve its source meaning. */
    readonly "icu_groups"?: readonly (IntervalsWireIntervalGroup)[];
};
/** Native schema ActivityAnalysisIssue. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityAnalysisIssue = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "script_failed" | (string & {});
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native int32 representation. */
    readonly "custom_item_id"?: number | `${bigint}`;
};
/** Native schema HRRecovery. @see https://intervals.icu/api-docs.html */
export type IntervalsWireHRRecovery = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "start_bpm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_bpm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hrr"?: number | `${bigint}`;
};
/** Native schema Ignore. @see https://intervals.icu/api-docs.html */
export type IntervalsWireIgnore = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native power field; preserve its source meaning. */
    readonly "power"?: boolean;
    /** Native pace field; preserve its source meaning. */
    readonly "pace"?: boolean;
    /** Native hr field; preserve its source meaning. */
    readonly "hr"?: boolean;
};
/** Native schema SubmaxFatigueTest. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSubmaxFatigueTest = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "POWER" | "PACE" | "NONE" | (string & {});
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index_hrrc"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "duration"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_mps"?: number;
    /** Native float representation. */
    readonly "cv"?: number;
    /** Native int32 representation. */
    readonly "final_bpm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hrrc"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "target"?: number;
    /** Native int32 representation. */
    readonly "max_cv_percent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "tolerance_percent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "rpe"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "tte_mins"?: number | `${bigint}`;
    /** Native ignore field; preserve its source meaning. */
    readonly "ignore"?: boolean;
    /** Native float representation. */
    readonly "efficiency_factor"?: number;
};
/** Native schema ZoneInfo. @see https://intervals.icu/api-docs.html */
export type IntervalsWireZoneInfo = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native float representation. */
    readonly "start"?: number;
    /** Native float representation. */
    readonly "end"?: number;
    /** Native float representation. */
    readonly "start_value"?: number;
    /** Native float representation. */
    readonly "end_value"?: number;
    /** Native int32 representation. */
    readonly "secs"?: number | `${bigint}`;
};
/** Native schema ZoneSet. @see https://intervals.icu/api-docs.html */
export type IntervalsWireZoneSet = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native zones field; preserve its source meaning. */
    readonly "zones"?: readonly (IntervalsWireZoneInfo)[];
};
/** Native schema ZoneTime. @see https://intervals.icu/api-docs.html */
export type IntervalsWireZoneTime = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int32 representation. */
    readonly "secs"?: number | `${bigint}`;
};
/** Native schema NewMessage. @see https://intervals.icu/api-docs.html */
export type IntervalsWireNewMessage = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "TEXT" | "FOLLOW_REQ" | "COACH_REQ" | "COACH_ME_REQ" | "ACTIVITY" | "NOTE" | "JOIN_REQ" | "ACCEPT_COACHING_GROUP" | (string & {});
    /** Native content field; preserve its source meaning. */
    readonly "content"?: string;
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: string;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native answer field; preserve its source meaning. */
    readonly "answer"?: string;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: IntervalsWireActivity;
    /** Native attachment url field; preserve its source meaning. */
    readonly "attachment_url"?: string;
    /** Native attachment mime type field; preserve its source meaning. */
    readonly "attachment_mime_type"?: string;
    /** Native date-time representation. */
    readonly "deleted"?: string;
    /** Native deleted by id field; preserve its source meaning. */
    readonly "deleted_by_id"?: string;
    /** Native int32 representation. */
    readonly "join_group_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "accept_coaching_group_id"?: number | `${bigint}`;
    /** Native seen field; preserve its source meaning. */
    readonly "seen"?: boolean;
    /** Native int32 representation. */
    readonly "chat_id"?: number | `${bigint}`;
    /** Native to athlete id field; preserve its source meaning. */
    readonly "to_athlete_id"?: string;
    /** Native to activity id field; preserve its source meaning. */
    readonly "to_activity_id"?: string;
    /** Native askACoach field; preserve its source meaning. */
    readonly "askACoach"?: boolean;
    /** Native attachment id field; preserve its source meaning. */
    readonly "attachment_id"?: string;
};
/** Native schema SendResponse. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSendResponse = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: IntervalsWireMessage;
    /** Native new chat field; preserve its source meaning. */
    readonly "new_chat"?: IntervalsWireChat;
};
/** Native schema CreateFolderDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCreateFolderDTO = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "FOLDER" | "PLAN" | (string & {});
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native children field; preserve its source meaning. */
    readonly "children"?: readonly (IntervalsWireWorkout)[];
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native int32 representation. */
    readonly "rollout_weeks"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "auto_rollout_day"?: number | `${bigint}`;
    /** Native read only workouts field; preserve its source meaning. */
    readonly "read_only_workouts"?: boolean;
    /** Native int32 representation. */
    readonly "starting_ctl"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "starting_atl"?: number | `${bigint}`;
    /** Native activity types field; preserve its source meaning. */
    readonly "activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native int32 representation. */
    readonly "num_workouts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "duration_weeks"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hours_per_week_min"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hours_per_week_max"?: number | `${bigint}`;
    /** Native workout targets field; preserve its source meaning. */
    readonly "workout_targets"?: readonly ("AUTO" | "POWER" | "HR" | "PACE" | (string & {}))[];
    /** Native blurb field; preserve its source meaning. */
    readonly "blurb"?: string;
    /** Native canEdit field; preserve its source meaning. */
    readonly "canEdit"?: boolean;
    /** Native int32 representation. */
    readonly "sharedWithCount"?: number | `${bigint}`;
    /** Native shareToken field; preserve its source meaning. */
    readonly "shareToken"?: string;
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: IntervalsWireAthleteSearchResult;
    /** Native int32 representation. */
    readonly "copy_folder_id"?: number | `${bigint}`;
};
/** Native schema ApplyPlanDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireApplyPlanDTO = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native int32 representation. */
    readonly "folder_id"?: number | `${bigint}`;
    /** Native extra workouts field; preserve its source meaning. */
    readonly "extra_workouts"?: readonly (IntervalsWireWorkout)[];
};
/** Native schema DuplicateWorkoutsDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDuplicateWorkoutsDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "numCopies"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "weeksBetween"?: number | `${bigint}`;
    /** Native workoutIds field; preserve its source meaning. */
    readonly "workoutIds"?: readonly (number | `${bigint}`)[];
};
/** Native schema DuplicateEventsDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDuplicateEventsDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "numCopies"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "weeksBetween"?: number | `${bigint}`;
    /** Native eventIds field; preserve its source meaning. */
    readonly "eventIds"?: readonly (number | `${bigint}`)[];
};
/** Native schema NewCustomItem. @see https://intervals.icu/api-docs.html */
export type IntervalsWireNewCustomItem = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "FITNESS_CHART" | "FITNESS_TABLE" | "TRACE_CHART" | "INPUT_FIELD" | "ACTIVITY_FIELD" | "INTERVAL_FIELD" | "ACTIVITY_STREAM" | "ACTIVITY_CHART" | "ACTIVITY_HISTOGRAM" | "ACTIVITY_HEATMAP" | "ACTIVITY_MAP" | "ACTIVITY_PANEL" | "ZONES" | (string & {});
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "FOLLOWERS" | "PUBLIC" | (string & {});
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native image field; preserve its source meaning. */
    readonly "image"?: string;
    /** Native content field; preserve its source meaning. */
    readonly "content"?: {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** Native int32 representation. */
    readonly "usage_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native hide script field; preserve its source meaning. */
    readonly "hide_script"?: boolean;
    /** Native hidden by id field; preserve its source meaning. */
    readonly "hidden_by_id"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native from athlete field; preserve its source meaning. */
    readonly "from_athlete"?: IntervalsWireAthleteSearchResult;
    /** Native int32 representation. */
    readonly "from_id"?: number | `${bigint}`;
    /** Native required items created field; preserve its source meaning. */
    readonly "required_items_created"?: readonly (IntervalsWireNewCustomItem)[];
};
/** Native schema ActivityId. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityId = {
    readonly [field: string]: unknown;
    /** Native icu athlete id field; preserve its source meaning. */
    readonly "icu_athlete_id"?: string;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
};
/** Native schema UploadResponse. @see https://intervals.icu/api-docs.html */
export type IntervalsWireUploadResponse = {
    readonly [field: string]: unknown;
    /** Native icu athlete id field; preserve its source meaning. */
    readonly "icu_athlete_id"?: string;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: readonly (IntervalsWireActivityId)[];
};
/** Native schema NewActivityMsg. @see https://intervals.icu/api-docs.html */
export type IntervalsWireNewActivityMsg = {
    readonly [field: string]: unknown;
    /** Native content field; preserve its source meaning. */
    readonly "content"?: string;
};
/** Native schema NewMsg. @see https://intervals.icu/api-docs.html */
export type IntervalsWireNewMsg = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native new chat field; preserve its source meaning. */
    readonly "new_chat"?: IntervalsWireChat;
};
/** Native schema ReplaceFileResponse. @see https://intervals.icu/api-docs.html */
export type IntervalsWireReplaceFileResponse = {
    readonly [field: string]: unknown;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: IntervalsWireActivity;
};
/** Native schema ActivityWeather. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityWeather = {
    readonly [field: string]: unknown;
    /** Native points field; preserve its source meaning. */
    readonly "points"?: readonly (IntervalsWireWeatherPoint)[];
    /** Native closest points field; preserve its source meaning. */
    readonly "closest_points"?: readonly (IntervalsWireClosest)[];
};
/** Native schema Closest. @see https://intervals.icu/api-docs.html */
export type IntervalsWireClosest = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p1_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p2_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p3_index"?: number | `${bigint}`;
};
/** Native schema Course. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCourse = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "shared_event_id"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native types field; preserve its source meaning. */
    readonly "types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native file type field; preserve its source meaning. */
    readonly "file_type"?: string;
    /** Native int32 representation. */
    readonly "file_sport_index"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "min_altitude"?: number;
    /** Native float representation. */
    readonly "max_altitude"?: number;
    /** Native float representation. */
    readonly "average_altitude"?: number;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "total_elevation_loss"?: number;
    /** Native float representation. */
    readonly "start_lat"?: number;
    /** Native float representation. */
    readonly "start_lng"?: number;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "weather_updated"?: string;
    /** Native full field; preserve its source meaning. */
    readonly "full"?: boolean;
    /** Native markers field; preserve its source meaning. */
    readonly "markers"?: readonly (IntervalsWireMarker)[];
    /** Native streams field; preserve its source meaning. */
    readonly "streams"?: readonly (IntervalsWireActivityStream)[];
    /** Native bounds field; preserve its source meaning. */
    readonly "bounds"?: readonly (readonly (number)[])[];
    /** Native latlngs field; preserve its source meaning. */
    readonly "latlngs"?: readonly (readonly (number)[])[];
    /** Native weather field; preserve its source meaning. */
    readonly "weather"?: IntervalsWireActivityWeather;
};
/** Native schema Marker. @see https://intervals.icu/api-docs.html */
export type IntervalsWireMarker = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "lat"?: number;
    /** Native float representation. */
    readonly "lng"?: number;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native icon field; preserve its source meaning. */
    readonly "icon"?: string;
    /** Native color field; preserve its source meaning. */
    readonly "color"?: string;
};
/** Native schema Time. @see https://intervals.icu/api-docs.html */
export type IntervalsWireTime = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "temp"?: number;
    /** Native float representation. */
    readonly "feels_like"?: number;
    /** Native int32 representation. */
    readonly "humidity"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "wind_speed"?: number;
    /** Native int32 representation. */
    readonly "wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "wind_gust"?: number;
    /** Native float representation. */
    readonly "rain"?: number;
    /** Native float representation. */
    readonly "showers"?: number;
    /** Native float representation. */
    readonly "snow"?: number;
    /** Native int32 representation. */
    readonly "clouds"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "pressure"?: number;
    /** Native int32 representation. */
    readonly "weather_code"?: number | `${bigint}`;
};
/** Native schema WeatherPoint. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWeatherPoint = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "latitude"?: number;
    /** Native float representation. */
    readonly "longitude"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "times"?: readonly (IntervalsWireTime)[];
};
/** Native schema WithCourses. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWithCourses = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native slug field; preserve its source meaning. */
    readonly "slug"?: string;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: "RACE" | "WORKOUT" | "HIDDEN" | (string & {});
    /** Native types field; preserve its source meaning. */
    readonly "types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PUBLIC" | "GROUP" | (string & {});
    /** Native int32 representation. */
    readonly "chat_id"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "closing_date_local"?: string;
    /** Native location field; preserve its source meaning. */
    readonly "location"?: string;
    /** Native address field; preserve its source meaning. */
    readonly "address"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native region field; preserve its source meaning. */
    readonly "region"?: string;
    /** Native float representation. */
    readonly "lat"?: number;
    /** Native float representation. */
    readonly "lon"?: number;
    /** Native route file field; preserve its source meaning. */
    readonly "route_file"?: string;
    /** Native polyline field; preserve its source meaning. */
    readonly "polyline"?: string;
    /** Native banner image url field; preserve its source meaning. */
    readonly "banner_image_url"?: string;
    /** Native int32 representation. */
    readonly "banner_image_width"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "banner_image_height"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "usage_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "is_duplicate_votes"?: number | `${bigint}`;
    /** Native duplicate ids field; preserve its source meaning. */
    readonly "duplicate_ids"?: readonly (number | `${bigint}`)[];
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: IntervalsWireAthleteSearchResult;
    /** Native courses field; preserve its source meaning. */
    readonly "courses"?: readonly (IntervalsWireCourse)[];
};
/** Native schema PaceDistancesDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePaceDistancesDTO = {
    readonly [field: string]: unknown;
    /** Native distances field; preserve its source meaning. */
    readonly "distances"?: readonly (number)[];
    /** Native defaults field; preserve its source meaning. */
    readonly "defaults"?: readonly (number)[];
};
/** Native schema AthleteWithTags. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteWithTags = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native measurement preference field; preserve its source meaning. */
    readonly "measurement_preference"?: string;
    /** Native weight pref lb field; preserve its source meaning. */
    readonly "weight_pref_lb"?: boolean;
    /** Native fahrenheit field; preserve its source meaning. */
    readonly "fahrenheit"?: boolean;
    /** Native wind speed field; preserve its source meaning. */
    readonly "wind_speed"?: "MPS" | "KNOTS" | "KMH" | "MPH" | "BFT" | (string & {});
    /** Native rain field; preserve its source meaning. */
    readonly "rain"?: "MM" | "INCHES" | (string & {});
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native countries field; preserve its source meaning. */
    readonly "countries"?: readonly (string)[];
    /** Native languages field; preserve its source meaning. */
    readonly "languages"?: readonly (string)[];
    /** Native bikes field; preserve its source meaning. */
    readonly "bikes"?: readonly (IntervalsWireStravaGear)[];
    /** Native shoes field; preserve its source meaning. */
    readonly "shoes"?: readonly (IntervalsWireStravaGear)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native locale field; preserve its source meaning. */
    readonly "locale"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date_format"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_format"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | "HIDDEN" | (string & {});
    /** Native date-time representation. */
    readonly "icu_last_seen"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "ACTIVE" | "DORMANT" | "ARCHIVED" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_updated"?: string;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu weight sync field; preserve its source meaning. */
    readonly "icu_weight_sync"?: "NONE" | "STRAVA" | (string & {});
    /** Native date-time representation. */
    readonly "icu_activated"?: string;
    /** Native int32 representation. */
    readonly "icu_queue_pos"?: number | `${bigint}`;
    /** Native icu admin field; preserve its source meaning. */
    readonly "icu_admin"?: boolean;
    /** Native icu friend invite token field; preserve its source meaning. */
    readonly "icu_friend_invite_token"?: string;
    /** Native icu permission field; preserve its source meaning. */
    readonly "icu_permission"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native icu effort secs field; preserve its source meaning. */
    readonly "icu_effort_secs"?: readonly (number | `${bigint}`)[];
    /** Native icu coach field; preserve its source meaning. */
    readonly "icu_coach"?: boolean;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_date_of_birth"?: string;
    /** Native icu api key field; preserve its source meaning. */
    readonly "icu_api_key"?: string;
    /** Native icu type settings field; preserve its source meaning. */
    readonly "icu_type_settings"?: readonly (IntervalsWireSettings)[];
    /** Native icu form as percent field; preserve its source meaning. */
    readonly "icu_form_as_percent"?: boolean;
    /** Native int32 representation. */
    readonly "icu_mmp_days"?: number | `${bigint}`;
    /** Native icu wellness prompt field; preserve its source meaning. */
    readonly "icu_wellness_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellness_last_prompt_date"?: string;
    /** Native icu wellness keys field; preserve its source meaning. */
    readonly "icu_wellness_keys"?: readonly (string)[];
    /** Native private wellness keys field; preserve its source meaning. */
    readonly "private_wellness_keys"?: readonly (string)[];
    /** Native icu track menstrual cycle field; preserve its source meaning. */
    readonly "icu_track_menstrual_cycle"?: boolean;
    /** Native icu menstrual cycle perm field; preserve its source meaning. */
    readonly "icu_menstrual_cycle_perm"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native activity rpe prompt field; preserve its source meaning. */
    readonly "activity_rpe_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coach_ticks"?: readonly (IntervalsWireCoachTick)[];
    /** Native icu garmin health field; preserve its source meaning. */
    readonly "icu_garmin_health"?: boolean;
    /** Native icu garmin training field; preserve its source meaning. */
    readonly "icu_garmin_training"?: boolean;
    /** Native icu garmin sync activities field; preserve its source meaning. */
    readonly "icu_garmin_sync_activities"?: boolean;
    /** Native garmin sync activity types field; preserve its source meaning. */
    readonly "garmin_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native date-time representation. */
    readonly "garmin_sync_after"?: string;
    /** Native icu garmin download wellness field; preserve its source meaning. */
    readonly "icu_garmin_download_wellness"?: boolean;
    /** Native icu garmin upload workouts field; preserve its source meaning. */
    readonly "icu_garmin_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "icu_garmin_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "icu_garmin_hr_range"?: number;
    /** Native float representation. */
    readonly "garmin_pace_range"?: number;
    /** Native garmin power target field; preserve its source meaning. */
    readonly "garmin_power_target"?: "POWER_LAP" | "POWER" | "POWER_3S" | "POWER_10S" | "POWER_30S" | (string & {});
    /** Native date-time representation. */
    readonly "icu_garmin_last_upload"?: string;
    /** Native icu garmin upload filters field; preserve its source meaning. */
    readonly "icu_garmin_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native icu garmin wellness keys field; preserve its source meaning. */
    readonly "icu_garmin_wellness_keys"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "open_step_duration"?: number | `${bigint}`;
    /** Native polar scope field; preserve its source meaning. */
    readonly "polar_scope"?: string;
    /** Native polar sync activities field; preserve its source meaning. */
    readonly "polar_sync_activities"?: boolean;
    /** Native polar sync activity types field; preserve its source meaning. */
    readonly "polar_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native polar download wellness field; preserve its source meaning. */
    readonly "polar_download_wellness"?: boolean;
    /** Native polar wellness keys field; preserve its source meaning. */
    readonly "polar_wellness_keys"?: readonly (string)[];
    /** Native suunto scope field; preserve its source meaning. */
    readonly "suunto_scope"?: string;
    /** Native suunto user id field; preserve its source meaning. */
    readonly "suunto_user_id"?: string;
    /** Native suunto sync activities field; preserve its source meaning. */
    readonly "suunto_sync_activities"?: boolean;
    /** Native suunto sync activity types field; preserve its source meaning. */
    readonly "suunto_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native suunto upload workouts field; preserve its source meaning. */
    readonly "suunto_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "suunto_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "suunto_hr_range"?: number;
    /** Native float representation. */
    readonly "suunto_pace_range"?: number;
    /** Native date-time representation. */
    readonly "suunto_last_upload"?: string;
    /** Native suunto upload filters field; preserve its source meaning. */
    readonly "suunto_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native suunto download wellness field; preserve its source meaning. */
    readonly "suunto_download_wellness"?: boolean;
    /** Native coros user id field; preserve its source meaning. */
    readonly "coros_user_id"?: string;
    /** Native coros sync activities field; preserve its source meaning. */
    readonly "coros_sync_activities"?: boolean;
    /** Native coros upload workouts field; preserve its source meaning. */
    readonly "coros_upload_workouts"?: boolean;
    /** Native coros download wellness field; preserve its source meaning. */
    readonly "coros_download_wellness"?: boolean;
    /** Native date-time representation. */
    readonly "coros_last_upload"?: string;
    /** Native concept2 user id field; preserve its source meaning. */
    readonly "concept2_user_id"?: string;
    /** Native concept2 sync activities field; preserve its source meaning. */
    readonly "concept2_sync_activities"?: boolean;
    /** Native zepp user id field; preserve its source meaning. */
    readonly "zepp_user_id"?: string;
    /** Native zepp sync activities field; preserve its source meaning. */
    readonly "zepp_sync_activities"?: boolean;
    /** Native zepp upload workouts field; preserve its source meaning. */
    readonly "zepp_upload_workouts"?: boolean;
    /** Native zepp download wellness field; preserve its source meaning. */
    readonly "zepp_download_wellness"?: boolean;
    /** Native huawei user id field; preserve its source meaning. */
    readonly "huawei_user_id"?: string;
    /** Native huawei sync activities field; preserve its source meaning. */
    readonly "huawei_sync_activities"?: boolean;
    /** Native huawei upload workouts field; preserve its source meaning. */
    readonly "huawei_upload_workouts"?: boolean;
    /** Native huawei download wellness field; preserve its source meaning. */
    readonly "huawei_download_wellness"?: boolean;
    /** Native wahoo user id field; preserve its source meaning. */
    readonly "wahoo_user_id"?: string;
    /** Native wahoo sync activities field; preserve its source meaning. */
    readonly "wahoo_sync_activities"?: boolean;
    /** Native wahoo upload workouts field; preserve its source meaning. */
    readonly "wahoo_upload_workouts"?: boolean;
    /** Native zwift user id field; preserve its source meaning. */
    readonly "zwift_user_id"?: string;
    /** Native zwift sync activities field; preserve its source meaning. */
    readonly "zwift_sync_activities"?: boolean;
    /** Native zwift upload workouts field; preserve its source meaning. */
    readonly "zwift_upload_workouts"?: boolean;
    /** Native dropbox scope field; preserve its source meaning. */
    readonly "dropbox_scope"?: string;
    /** Native oura scope field; preserve its source meaning. */
    readonly "oura_scope"?: string;
    /** Native oura wellness keys field; preserve its source meaning. */
    readonly "oura_wellness_keys"?: readonly (string)[];
    /** Native whoop scope field; preserve its source meaning. */
    readonly "whoop_scope"?: string;
    /** Native whoop wellness keys field; preserve its source meaning. */
    readonly "whoop_wellness_keys"?: readonly (string)[];
    /** Native google scope field; preserve its source meaning. */
    readonly "google_scope"?: string;
    /** Native google wellness keys field; preserve its source meaning. */
    readonly "google_wellness_keys"?: readonly (string)[];
    /** Native icu email verified field; preserve its source meaning. */
    readonly "icu_email_verified"?: boolean;
    /** Native icu email disabled field; preserve its source meaning. */
    readonly "icu_email_disabled"?: string;
    /** Native email notifications field; preserve its source meaning. */
    readonly "email_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native push notifications field; preserve its source meaning. */
    readonly "push_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native notification athlete tags enabled field; preserve its source meaning. */
    readonly "notification_athlete_tags_enabled"?: readonly (string)[];
    /** Native has push subscriptions field; preserve its source meaning. */
    readonly "has_push_subscriptions"?: boolean;
    /** Native include descr in plan for week field; preserve its source meaning. */
    readonly "include_descr_in_plan_for_week"?: boolean;
    /** Native icu send achievements field; preserve its source meaning. */
    readonly "icu_send_achievements"?: boolean;
    /** Native icu send newsletter field; preserve its source meaning. */
    readonly "icu_send_newsletter"?: boolean;
    /** Native icu send private chat field; preserve its source meaning. */
    readonly "icu_send_private_chat"?: boolean;
    /** Native icu send private msg field; preserve its source meaning. */
    readonly "icu_send_private_msg"?: boolean;
    /** Native icu send follow req field; preserve its source meaning. */
    readonly "icu_send_follow_req"?: boolean;
    /** Native icu send group chat field; preserve its source meaning. */
    readonly "icu_send_group_chat"?: boolean;
    /** Native icu send group msg field; preserve its source meaning. */
    readonly "icu_send_group_msg"?: boolean;
    /** Native icu send activity chat field; preserve its source meaning. */
    readonly "icu_send_activity_chat"?: boolean;
    /** Native icu send followed activity chat field; preserve its source meaning. */
    readonly "icu_send_followed_activity_chat"?: boolean;
    /** Native icu send coached activity chat field; preserve its source meaning. */
    readonly "icu_send_coached_activity_chat"?: boolean;
    /** Native icu send activity msg field; preserve its source meaning. */
    readonly "icu_send_activity_msg"?: boolean;
    /** Native icu send coach me req field; preserve its source meaning. */
    readonly "icu_send_coach_me_req"?: boolean;
    /** Native icu send gear alerts field; preserve its source meaning. */
    readonly "icu_send_gear_alerts"?: boolean;
    /** Native icu send plan for week field; preserve its source meaning. */
    readonly "icu_send_plan_for_week"?: boolean;
    /** Native icu send followed new activity field; preserve its source meaning. */
    readonly "icu_send_followed_new_activity"?: boolean;
    /** Native icu send coached new activity field; preserve its source meaning. */
    readonly "icu_send_coached_new_activity"?: boolean;
    /** Native icu send coach tick field; preserve its source meaning. */
    readonly "icu_send_coach_tick"?: boolean;
    /** Native strava allowed field; preserve its source meaning. */
    readonly "strava_allowed"?: boolean;
    /** Native int32 representation. */
    readonly "strava_id"?: number | `${bigint}`;
    /** Native scope field; preserve its source meaning. */
    readonly "scope"?: string;
    /** Native strava sync activities field; preserve its source meaning. */
    readonly "strava_sync_activities"?: boolean;
    /** Native strava sync activity types field; preserve its source meaning. */
    readonly "strava_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native strava sync other activities field; preserve its source meaning. */
    readonly "strava_sync_other_activities"?: boolean;
    /** Native ignore strava gear field; preserve its source meaning. */
    readonly "ignore_strava_gear"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "update_strava_name"?: boolean;
    /** Native add weather to strava descr field; preserve its source meaning. */
    readonly "add_weather_to_strava_descr"?: boolean;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native height units field; preserve its source meaning. */
    readonly "height_units"?: "CM" | "FEET" | (string & {});
    /** Native plan field; preserve its source meaning. */
    readonly "plan"?: "FREE" | "PREMIUM" | "SUPPORTER" | "WHITELABEL" | (string & {});
    /** Native date-time representation. */
    readonly "plan_expires"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "trial_end_date"?: string;
    /** Native int32 representation. */
    readonly "sponsored_by_chat_id"?: number | `${bigint}`;
    /** Native has password field; preserve its source meaning. */
    readonly "has_password"?: boolean;
    /** Native beta user field; preserve its source meaning. */
    readonly "beta_user"?: boolean;
    /** Native currency field; preserve its source meaning. */
    readonly "currency"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: readonly (IntervalsWireAthleteTrainingAvailability)[];
    /** Native icu tags field; preserve its source meaning. */
    readonly "icu_tags"?: readonly (string)[];
    /** Native icu notes field; preserve its source meaning. */
    readonly "icu_notes"?: string;
    /** Native strava authorized field; preserve its source meaning. */
    readonly "strava_authorized"?: boolean;
};
/** Native schema WeatherDTO. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWeatherDTO = {
    readonly [field: string]: unknown;
    /** Native forecasts field; preserve its source meaning. */
    readonly "forecasts"?: readonly (IntervalsWireForecast)[];
};
/** Native schema RouteSimilarity. @see https://intervals.icu/api-docs.html */
export type IntervalsWireRouteSimilarity = {
    readonly [field: string]: unknown;
    /** Native route field; preserve its source meaning. */
    readonly "route"?: IntervalsWireAthleteRoute;
    /** Native float representation. */
    readonly "route_distance"?: number;
    /** Native int32 representation. */
    readonly "route_activity_count"?: number | `${bigint}`;
    /** Native other field; preserve its source meaning. */
    readonly "other"?: IntervalsWireAthleteRoute;
    /** Native float representation. */
    readonly "other_distance"?: number;
    /** Native int32 representation. */
    readonly "other_activity_count"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "similarity"?: number;
    /** Native bounds field; preserve its source meaning. */
    readonly "bounds"?: readonly (readonly (number)[])[];
};
/** Native schema WithCount. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWithCount = {
    readonly [field: string]: unknown;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native int64 representation. */
    readonly "route_id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native rename activities field; preserve its source meaning. */
    readonly "rename_activities"?: boolean;
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native int64 representation. */
    readonly "replaced_by_route_id"?: number | `${bigint}`;
    /** Native latlngs field; preserve its source meaning. */
    readonly "latlngs"?: readonly (readonly (number)[])[];
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native int32 representation. */
    readonly "activity_count"?: number | `${bigint}`;
    /** Native most recent id field; preserve its source meaning. */
    readonly "most_recent_id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "most_recent_start_date_local"?: string;
    /** Native most recent type field; preserve its source meaning. */
    readonly "most_recent_type"?: string;
};
/** Native schema AthleteForProfile. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteForProfile = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native countries field; preserve its source meaning. */
    readonly "countries"?: readonly (string)[];
    /** Native languages field; preserve its source meaning. */
    readonly "languages"?: readonly (string)[];
    /** Native icu coach field; preserve its source meaning. */
    readonly "icu_coach"?: boolean;
};
/** Native schema AthleteProfile. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteProfile = {
    readonly [field: string]: unknown;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: IntervalsWireAthleteForProfile;
    /** Native sharedFolders field; preserve its source meaning. */
    readonly "sharedFolders"?: readonly (IntervalsWireFolder)[];
    /** Native customItems field; preserve its source meaning. */
    readonly "customItems"?: readonly (IntervalsWireCustomItem)[];
};
/** Native schema PowerHRCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePowerHRCurve = {
    readonly [field: string]: unknown;
    /** Native athleteId field; preserve its source meaning. */
    readonly "athleteId"?: string;
    /** Native start field; preserve its source meaning. */
    readonly "start"?: string;
    /** Native end field; preserve its source meaning. */
    readonly "end"?: string;
    /** Native int32 representation. */
    readonly "minWatts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxWatts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bucketSize"?: number | `${bigint}`;
    /** Native bpm field; preserve its source meaning. */
    readonly "bpm"?: readonly (number | `${bigint}`)[];
    /** Native cadence field; preserve its source meaning. */
    readonly "cadence"?: readonly (number | `${bigint}`)[];
    /** Native minutes field; preserve its source meaning. */
    readonly "minutes"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "lthr"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_hr"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "ftp"?: number | `${bigint}`;
};
/** Native schema DataCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDataCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int32 representation. */
    readonly "after_kj"?: number | `${bigint}`;
    /** Native filters field; preserve its source meaning. */
    readonly "filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native filter label field; preserve its source meaning. */
    readonly "filter_label"?: string;
    /** Native float representation. */
    readonly "percentile"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: readonly (number)[];
    /** Native values field; preserve its source meaning. */
    readonly "values"?: readonly (number | `${bigint}`)[];
    /** Native submax values field; preserve its source meaning. */
    readonly "submax_values"?: readonly (readonly (number | `${bigint}`)[])[];
    /** Native submax activity id field; preserve its source meaning. */
    readonly "submax_activity_id"?: readonly (readonly (string)[])[];
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: readonly (number | `${bigint}`)[];
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: readonly (number | `${bigint}`)[];
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: readonly (string)[];
};
/** Native schema DataCurveSetPowerCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDataCurveSetPowerCurve = {
    readonly [field: string]: unknown;
    /** Native list field; preserve its source meaning. */
    readonly "list"?: readonly (IntervalsWireDataCurve)[];
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: {
        readonly [field: string]: IntervalsWireActivity;
    };
};
/** Native schema DataCurveSetPaceCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDataCurveSetPaceCurve = {
    readonly [field: string]: unknown;
    /** Native list field; preserve its source meaning. */
    readonly "list"?: readonly (IntervalsWireDataCurve)[];
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: {
        readonly [field: string]: IntervalsWireActivity;
    };
};
/** Native schema DataCurveSetHRCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireDataCurveSetHRCurve = {
    readonly [field: string]: unknown;
    /** Native list field; preserve its source meaning. */
    readonly "list"?: readonly (IntervalsWireDataCurve)[];
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: {
        readonly [field: string]: IntervalsWireActivity;
    };
};
/** Native schema GearStats. @see https://intervals.icu/api-docs.html */
export type IntervalsWireGearStats = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number;
    /** Native int32 representation. */
    readonly "activities"?: number | `${bigint}`;
};
/** Native schema AthleteConnections. @see https://intervals.icu/api-docs.html */
export type IntervalsWireAthleteConnections = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native garmin health connected field; preserve its source meaning. */
    readonly "garmin_health_connected"?: boolean;
    /** Native garmin training connected field; preserve its source meaning. */
    readonly "garmin_training_connected"?: boolean;
    /** Native polar connected field; preserve its source meaning. */
    readonly "polar_connected"?: boolean;
    /** Native suunto connected field; preserve its source meaning. */
    readonly "suunto_connected"?: boolean;
    /** Native coros connected field; preserve its source meaning. */
    readonly "coros_connected"?: boolean;
    /** Native concept2 connected field; preserve its source meaning. */
    readonly "concept2_connected"?: boolean;
    /** Native zepp connected field; preserve its source meaning. */
    readonly "zepp_connected"?: boolean;
    /** Native huawei connected field; preserve its source meaning. */
    readonly "huawei_connected"?: boolean;
    /** Native wahoo connected field; preserve its source meaning. */
    readonly "wahoo_connected"?: boolean;
    /** Native zwift connected field; preserve its source meaning. */
    readonly "zwift_connected"?: boolean;
    /** Native oura connected field; preserve its source meaning. */
    readonly "oura_connected"?: boolean;
    /** Native whoop connected field; preserve its source meaning. */
    readonly "whoop_connected"?: boolean;
    /** Native strava connected field; preserve its source meaning. */
    readonly "strava_connected"?: boolean;
    /** Native dropbox connected field; preserve its source meaning. */
    readonly "dropbox_connected"?: boolean;
    /** Native hammerhead connected field; preserve its source meaning. */
    readonly "hammerhead_connected"?: boolean;
    /** Native tp virtual connected field; preserve its source meaning. */
    readonly "tp_virtual_connected"?: boolean;
    /** Native rouvy connected field; preserve its source meaning. */
    readonly "rouvy_connected"?: boolean;
    /** Native mywhoosh connected field; preserve its source meaning. */
    readonly "mywhoosh_connected"?: boolean;
    /** Native biketerra connected field; preserve its source meaning. */
    readonly "biketerra_connected"?: boolean;
    /** Native tymewear connected field; preserve its source meaning. */
    readonly "tymewear_connected"?: boolean;
};
/** Native schema CategorySummary. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCategorySummary = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "count"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "srpe"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "eftp"?: number;
    /** Native float representation. */
    readonly "eftpPerKg"?: number;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {});
};
/** Native schema SummaryWithCats. @see https://intervals.icu/api-docs.html */
export type IntervalsWireSummaryWithCats = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "count"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "srpe"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "eftp"?: number;
    /** Native float representation. */
    readonly "eftpPerKg"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native athlete id field; preserve its source meaning. */
    readonly "athlete_id"?: string;
    /** Native athlete name field; preserve its source meaning. */
    readonly "athlete_name"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native float representation. */
    readonly "fitness"?: number;
    /** Native float representation. */
    readonly "fatigue"?: number;
    /** Native float representation. */
    readonly "form"?: number;
    /** Native float representation. */
    readonly "rampRate"?: number;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInZones"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInZonesTot"?: number | `${bigint}`;
    /** Native byCategory field; preserve its source meaning. */
    readonly "byCategory"?: readonly (IntervalsWireCategorySummary)[];
    /** Native mostRecentWellnessId field; preserve its source meaning. */
    readonly "mostRecentWellnessId"?: string;
};
/** Native schema ActivityPowerCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityPowerCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native watts field; preserve its source meaning. */
    readonly "watts"?: readonly (number | `${bigint}`)[];
};
/** Native schema ActivityPowerCurvePayload. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityPowerCurvePayload = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "after_kj"?: number | `${bigint}`;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native curves field; preserve its source meaning. */
    readonly "curves"?: readonly (IntervalsWireActivityPowerCurve)[];
};
/** Native schema ActivityHRCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityHRCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native bpm field; preserve its source meaning. */
    readonly "bpm"?: readonly (number | `${bigint}`)[];
};
/** Native schema ActivityHRCurvePayload. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityHRCurvePayload = {
    readonly [field: string]: unknown;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native curves field; preserve its source meaning. */
    readonly "curves"?: readonly (IntervalsWireActivityHRCurve)[];
};
/** Native schema ActivitySearchResult. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivitySearchResult = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native race field; preserve its source meaning. */
    readonly "race"?: boolean;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
};
/** Native schema WithSportSettings. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWithSportSettings = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native measurement preference field; preserve its source meaning. */
    readonly "measurement_preference"?: string;
    /** Native weight pref lb field; preserve its source meaning. */
    readonly "weight_pref_lb"?: boolean;
    /** Native fahrenheit field; preserve its source meaning. */
    readonly "fahrenheit"?: boolean;
    /** Native wind speed field; preserve its source meaning. */
    readonly "wind_speed"?: "MPS" | "KNOTS" | "KMH" | "MPH" | "BFT" | (string & {});
    /** Native rain field; preserve its source meaning. */
    readonly "rain"?: "MM" | "INCHES" | (string & {});
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native countries field; preserve its source meaning. */
    readonly "countries"?: readonly (string)[];
    /** Native languages field; preserve its source meaning. */
    readonly "languages"?: readonly (string)[];
    /** Native bikes field; preserve its source meaning. */
    readonly "bikes"?: readonly (IntervalsWireStravaGear)[];
    /** Native shoes field; preserve its source meaning. */
    readonly "shoes"?: readonly (IntervalsWireStravaGear)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native locale field; preserve its source meaning. */
    readonly "locale"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date_format"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_format"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: "PRIVATE" | "PUBLIC" | "HIDDEN" | (string & {});
    /** Native date-time representation. */
    readonly "icu_last_seen"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "ACTIVE" | "DORMANT" | "ARCHIVED" | (string & {});
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status_updated"?: string;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu weight sync field; preserve its source meaning. */
    readonly "icu_weight_sync"?: "NONE" | "STRAVA" | (string & {});
    /** Native date-time representation. */
    readonly "icu_activated"?: string;
    /** Native int32 representation. */
    readonly "icu_queue_pos"?: number | `${bigint}`;
    /** Native icu admin field; preserve its source meaning. */
    readonly "icu_admin"?: boolean;
    /** Native icu friend invite token field; preserve its source meaning. */
    readonly "icu_friend_invite_token"?: string;
    /** Native icu permission field; preserve its source meaning. */
    readonly "icu_permission"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native icu effort secs field; preserve its source meaning. */
    readonly "icu_effort_secs"?: readonly (number | `${bigint}`)[];
    /** Native icu coach field; preserve its source meaning. */
    readonly "icu_coach"?: boolean;
    /** Native bio field; preserve its source meaning. */
    readonly "bio"?: string;
    /** Native website field; preserve its source meaning. */
    readonly "website"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_date_of_birth"?: string;
    /** Native icu api key field; preserve its source meaning. */
    readonly "icu_api_key"?: string;
    /** Native icu type settings field; preserve its source meaning. */
    readonly "icu_type_settings"?: readonly (IntervalsWireSettings)[];
    /** Native icu form as percent field; preserve its source meaning. */
    readonly "icu_form_as_percent"?: boolean;
    /** Native int32 representation. */
    readonly "icu_mmp_days"?: number | `${bigint}`;
    /** Native icu wellness prompt field; preserve its source meaning. */
    readonly "icu_wellness_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellness_last_prompt_date"?: string;
    /** Native icu wellness keys field; preserve its source meaning. */
    readonly "icu_wellness_keys"?: readonly (string)[];
    /** Native private wellness keys field; preserve its source meaning. */
    readonly "private_wellness_keys"?: readonly (string)[];
    /** Native icu track menstrual cycle field; preserve its source meaning. */
    readonly "icu_track_menstrual_cycle"?: boolean;
    /** Native icu menstrual cycle perm field; preserve its source meaning. */
    readonly "icu_menstrual_cycle_perm"?: "NONE" | "READ" | "WRITE" | (string & {});
    /** Native activity rpe prompt field; preserve its source meaning. */
    readonly "activity_rpe_prompt"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coach_ticks"?: readonly (IntervalsWireCoachTick)[];
    /** Native icu garmin health field; preserve its source meaning. */
    readonly "icu_garmin_health"?: boolean;
    /** Native icu garmin training field; preserve its source meaning. */
    readonly "icu_garmin_training"?: boolean;
    /** Native icu garmin sync activities field; preserve its source meaning. */
    readonly "icu_garmin_sync_activities"?: boolean;
    /** Native garmin sync activity types field; preserve its source meaning. */
    readonly "garmin_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native date-time representation. */
    readonly "garmin_sync_after"?: string;
    /** Native icu garmin download wellness field; preserve its source meaning. */
    readonly "icu_garmin_download_wellness"?: boolean;
    /** Native icu garmin upload workouts field; preserve its source meaning. */
    readonly "icu_garmin_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "icu_garmin_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "icu_garmin_hr_range"?: number;
    /** Native float representation. */
    readonly "garmin_pace_range"?: number;
    /** Native garmin power target field; preserve its source meaning. */
    readonly "garmin_power_target"?: "POWER_LAP" | "POWER" | "POWER_3S" | "POWER_10S" | "POWER_30S" | (string & {});
    /** Native date-time representation. */
    readonly "icu_garmin_last_upload"?: string;
    /** Native icu garmin upload filters field; preserve its source meaning. */
    readonly "icu_garmin_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native icu garmin wellness keys field; preserve its source meaning. */
    readonly "icu_garmin_wellness_keys"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "open_step_duration"?: number | `${bigint}`;
    /** Native polar scope field; preserve its source meaning. */
    readonly "polar_scope"?: string;
    /** Native polar sync activities field; preserve its source meaning. */
    readonly "polar_sync_activities"?: boolean;
    /** Native polar sync activity types field; preserve its source meaning. */
    readonly "polar_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native polar download wellness field; preserve its source meaning. */
    readonly "polar_download_wellness"?: boolean;
    /** Native polar wellness keys field; preserve its source meaning. */
    readonly "polar_wellness_keys"?: readonly (string)[];
    /** Native suunto scope field; preserve its source meaning. */
    readonly "suunto_scope"?: string;
    /** Native suunto user id field; preserve its source meaning. */
    readonly "suunto_user_id"?: string;
    /** Native suunto sync activities field; preserve its source meaning. */
    readonly "suunto_sync_activities"?: boolean;
    /** Native suunto sync activity types field; preserve its source meaning. */
    readonly "suunto_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native suunto upload workouts field; preserve its source meaning. */
    readonly "suunto_upload_workouts"?: boolean;
    /** Native float representation. */
    readonly "suunto_outdoor_power_range"?: number;
    /** Native float representation. */
    readonly "suunto_hr_range"?: number;
    /** Native float representation. */
    readonly "suunto_pace_range"?: number;
    /** Native date-time representation. */
    readonly "suunto_last_upload"?: string;
    /** Native suunto upload filters field; preserve its source meaning. */
    readonly "suunto_upload_filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native suunto download wellness field; preserve its source meaning. */
    readonly "suunto_download_wellness"?: boolean;
    /** Native coros user id field; preserve its source meaning. */
    readonly "coros_user_id"?: string;
    /** Native coros sync activities field; preserve its source meaning. */
    readonly "coros_sync_activities"?: boolean;
    /** Native coros upload workouts field; preserve its source meaning. */
    readonly "coros_upload_workouts"?: boolean;
    /** Native coros download wellness field; preserve its source meaning. */
    readonly "coros_download_wellness"?: boolean;
    /** Native date-time representation. */
    readonly "coros_last_upload"?: string;
    /** Native concept2 user id field; preserve its source meaning. */
    readonly "concept2_user_id"?: string;
    /** Native concept2 sync activities field; preserve its source meaning. */
    readonly "concept2_sync_activities"?: boolean;
    /** Native zepp user id field; preserve its source meaning. */
    readonly "zepp_user_id"?: string;
    /** Native zepp sync activities field; preserve its source meaning. */
    readonly "zepp_sync_activities"?: boolean;
    /** Native zepp upload workouts field; preserve its source meaning. */
    readonly "zepp_upload_workouts"?: boolean;
    /** Native zepp download wellness field; preserve its source meaning. */
    readonly "zepp_download_wellness"?: boolean;
    /** Native huawei user id field; preserve its source meaning. */
    readonly "huawei_user_id"?: string;
    /** Native huawei sync activities field; preserve its source meaning. */
    readonly "huawei_sync_activities"?: boolean;
    /** Native huawei upload workouts field; preserve its source meaning. */
    readonly "huawei_upload_workouts"?: boolean;
    /** Native huawei download wellness field; preserve its source meaning. */
    readonly "huawei_download_wellness"?: boolean;
    /** Native wahoo user id field; preserve its source meaning. */
    readonly "wahoo_user_id"?: string;
    /** Native wahoo sync activities field; preserve its source meaning. */
    readonly "wahoo_sync_activities"?: boolean;
    /** Native wahoo upload workouts field; preserve its source meaning. */
    readonly "wahoo_upload_workouts"?: boolean;
    /** Native zwift user id field; preserve its source meaning. */
    readonly "zwift_user_id"?: string;
    /** Native zwift sync activities field; preserve its source meaning. */
    readonly "zwift_sync_activities"?: boolean;
    /** Native zwift upload workouts field; preserve its source meaning. */
    readonly "zwift_upload_workouts"?: boolean;
    /** Native dropbox scope field; preserve its source meaning. */
    readonly "dropbox_scope"?: string;
    /** Native oura scope field; preserve its source meaning. */
    readonly "oura_scope"?: string;
    /** Native oura wellness keys field; preserve its source meaning. */
    readonly "oura_wellness_keys"?: readonly (string)[];
    /** Native whoop scope field; preserve its source meaning. */
    readonly "whoop_scope"?: string;
    /** Native whoop wellness keys field; preserve its source meaning. */
    readonly "whoop_wellness_keys"?: readonly (string)[];
    /** Native google scope field; preserve its source meaning. */
    readonly "google_scope"?: string;
    /** Native google wellness keys field; preserve its source meaning. */
    readonly "google_wellness_keys"?: readonly (string)[];
    /** Native icu email verified field; preserve its source meaning. */
    readonly "icu_email_verified"?: boolean;
    /** Native icu email disabled field; preserve its source meaning. */
    readonly "icu_email_disabled"?: string;
    /** Native email notifications field; preserve its source meaning. */
    readonly "email_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native push notifications field; preserve its source meaning. */
    readonly "push_notifications"?: readonly ("NEWSLETTER" | "ACHIEVEMENTS" | "FOLLOW_REQUEST" | "COACH_ME_REQUEST" | "PRIVATE_CHAT" | "PRIVATE_MSG" | "GROUP_CHAT" | "GROUP_MSG" | "ACTIVITY_CHAT" | "ACTIVITY_MSG" | "COACH_TICK" | "FOLLOWED_ACTIVITY_CHAT" | "COACHED_ACTIVITY_CHAT" | "FOLLOWED_NEW_ACTIVITY" | "COACHED_NEW_ACTIVITY" | "GEAR_ALERTS" | "PLAN_FOR_WEEK" | "NEW_ACTIVITY" | (string & {}))[];
    /** Native notification athlete tags enabled field; preserve its source meaning. */
    readonly "notification_athlete_tags_enabled"?: readonly (string)[];
    /** Native has push subscriptions field; preserve its source meaning. */
    readonly "has_push_subscriptions"?: boolean;
    /** Native include descr in plan for week field; preserve its source meaning. */
    readonly "include_descr_in_plan_for_week"?: boolean;
    /** Native icu send achievements field; preserve its source meaning. */
    readonly "icu_send_achievements"?: boolean;
    /** Native icu send newsletter field; preserve its source meaning. */
    readonly "icu_send_newsletter"?: boolean;
    /** Native icu send private chat field; preserve its source meaning. */
    readonly "icu_send_private_chat"?: boolean;
    /** Native icu send private msg field; preserve its source meaning. */
    readonly "icu_send_private_msg"?: boolean;
    /** Native icu send follow req field; preserve its source meaning. */
    readonly "icu_send_follow_req"?: boolean;
    /** Native icu send group chat field; preserve its source meaning. */
    readonly "icu_send_group_chat"?: boolean;
    /** Native icu send group msg field; preserve its source meaning. */
    readonly "icu_send_group_msg"?: boolean;
    /** Native icu send activity chat field; preserve its source meaning. */
    readonly "icu_send_activity_chat"?: boolean;
    /** Native icu send followed activity chat field; preserve its source meaning. */
    readonly "icu_send_followed_activity_chat"?: boolean;
    /** Native icu send coached activity chat field; preserve its source meaning. */
    readonly "icu_send_coached_activity_chat"?: boolean;
    /** Native icu send activity msg field; preserve its source meaning. */
    readonly "icu_send_activity_msg"?: boolean;
    /** Native icu send coach me req field; preserve its source meaning. */
    readonly "icu_send_coach_me_req"?: boolean;
    /** Native icu send gear alerts field; preserve its source meaning. */
    readonly "icu_send_gear_alerts"?: boolean;
    /** Native icu send plan for week field; preserve its source meaning. */
    readonly "icu_send_plan_for_week"?: boolean;
    /** Native icu send followed new activity field; preserve its source meaning. */
    readonly "icu_send_followed_new_activity"?: boolean;
    /** Native icu send coached new activity field; preserve its source meaning. */
    readonly "icu_send_coached_new_activity"?: boolean;
    /** Native icu send coach tick field; preserve its source meaning. */
    readonly "icu_send_coach_tick"?: boolean;
    /** Native strava allowed field; preserve its source meaning. */
    readonly "strava_allowed"?: boolean;
    /** Native int32 representation. */
    readonly "strava_id"?: number | `${bigint}`;
    /** Native scope field; preserve its source meaning. */
    readonly "scope"?: string;
    /** Native strava sync activities field; preserve its source meaning. */
    readonly "strava_sync_activities"?: boolean;
    /** Native strava sync activity types field; preserve its source meaning. */
    readonly "strava_sync_activity_types"?: readonly ("Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other" | (string & {}))[];
    /** Native strava sync other activities field; preserve its source meaning. */
    readonly "strava_sync_other_activities"?: boolean;
    /** Native ignore strava gear field; preserve its source meaning. */
    readonly "ignore_strava_gear"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "update_strava_name"?: boolean;
    /** Native add weather to strava descr field; preserve its source meaning. */
    readonly "add_weather_to_strava_descr"?: boolean;
    /** Native float representation. */
    readonly "height"?: number;
    /** Native height units field; preserve its source meaning. */
    readonly "height_units"?: "CM" | "FEET" | (string & {});
    /** Native plan field; preserve its source meaning. */
    readonly "plan"?: "FREE" | "PREMIUM" | "SUPPORTER" | "WHITELABEL" | (string & {});
    /** Native date-time representation. */
    readonly "plan_expires"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "trial_end_date"?: string;
    /** Native int32 representation. */
    readonly "sponsored_by_chat_id"?: number | `${bigint}`;
    /** Native has password field; preserve its source meaning. */
    readonly "has_password"?: boolean;
    /** Native beta user field; preserve its source meaning. */
    readonly "beta_user"?: boolean;
    /** Native currency field; preserve its source meaning. */
    readonly "currency"?: string;
    /** Native int32 representation. */
    readonly "training_plan_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "training_plan_start_date"?: string;
    /** Native training availability field; preserve its source meaning. */
    readonly "training_availability"?: readonly (IntervalsWireAthleteTrainingAvailability)[];
    /** Native strava authorized field; preserve its source meaning. */
    readonly "strava_authorized"?: boolean;
    /** Native custom items field; preserve its source meaning. */
    readonly "custom_items"?: readonly (IntervalsWireCustomItem)[];
    /** Native sportSettings field; preserve its source meaning. */
    readonly "sportSettings"?: readonly (IntervalsWireSportSettings)[];
};
/** Native schema ActivityWeatherSummary. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityWeatherSummary = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "start_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_secs"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native whole activity field; preserve its source meaning. */
    readonly "whole_activity"?: boolean;
    /** Native wind speed field; preserve its source meaning. */
    readonly "wind_speed"?: IntervalsWireWindRose;
    /** Native wind gust field; preserve its source meaning. */
    readonly "wind_gust"?: IntervalsWireWindRose;
    /** Native apparent wind speed field; preserve its source meaning. */
    readonly "apparent_wind_speed"?: IntervalsWireWindRose;
    /** Native apparent wind gust field; preserve its source meaning. */
    readonly "apparent_wind_gust"?: IntervalsWireWindRose;
    /** Native float representation. */
    readonly "average_temp"?: number;
    /** Native int32 representation. */
    readonly "min_temp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_temp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_weather_temp"?: number;
    /** Native float representation. */
    readonly "min_weather_temp"?: number;
    /** Native float representation. */
    readonly "max_weather_temp"?: number;
    /** Native float representation. */
    readonly "average_feels_like"?: number;
    /** Native float representation. */
    readonly "min_feels_like"?: number;
    /** Native float representation. */
    readonly "max_feels_like"?: number;
    /** Native float representation. */
    readonly "average_wind_speed"?: number;
    /** Native float representation. */
    readonly "min_wind_speed"?: number;
    /** Native float representation. */
    readonly "max_wind_speed"?: number;
    /** Native float representation. */
    readonly "average_wind_gust"?: number;
    /** Native float representation. */
    readonly "min_wind_gust"?: number;
    /** Native float representation. */
    readonly "max_wind_gust"?: number;
    /** Native int32 representation. */
    readonly "prevailing_wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_yaw"?: number;
    /** Native float representation. */
    readonly "headwind_percent"?: number;
    /** Native float representation. */
    readonly "tailwind_percent"?: number;
    /** Native float representation. */
    readonly "max_rain"?: number;
    /** Native float representation. */
    readonly "max_showers"?: number;
    /** Native float representation. */
    readonly "max_snow"?: number;
    /** Native int32 representation. */
    readonly "average_clouds"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
};
/** Native schema WindRose. @see https://intervals.icu/api-docs.html */
export type IntervalsWireWindRose = {
    readonly [field: string]: unknown;
    /** Native avg speed field; preserve its source meaning. */
    readonly "avg_speed"?: readonly (number)[];
    /** Native count field; preserve its source meaning. */
    readonly "count"?: readonly (number | `${bigint}`)[];
};
/** Native schema Plot. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePlot = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "max_bpm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "min_bpm"?: number | `${bigint}`;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native cumulative secs field; preserve its source meaning. */
    readonly "cumulative_secs"?: readonly (number | `${bigint}`)[];
};
/** Native schema IcuSegment. @see https://intervals.icu/api-docs.html */
export type IntervalsWireIcuSegment = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int64 representation. */
    readonly "segment_id"?: number | `${bigint}`;
    /** Native starred field; preserve its source meaning. */
    readonly "starred"?: boolean;
};
/** Native schema Bucket. @see https://intervals.icu/api-docs.html */
export type IntervalsWireBucket = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "movingSecs"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "watts"?: number;
    /** Native double representation. */
    readonly "hr"?: number;
    /** Native int32 representation. */
    readonly "cadence"?: number | `${bigint}`;
};
/** Native schema Curve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native coefficients field; preserve its source meaning. */
    readonly "coefficients"?: readonly (number)[];
    /** Native double representation. */
    readonly "r2"?: number;
};
/** Native schema PowerVsHRPlot. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePowerVsHRPlot = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "bucketSize"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "warmup"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "cooldown"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsedTime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hrLag"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "powerHr"?: number;
    /** Native float representation. */
    readonly "powerHrFirst"?: number;
    /** Native float representation. */
    readonly "powerHrSecond"?: number;
    /** Native float representation. */
    readonly "decoupling"?: number;
    /** Native float representation. */
    readonly "powerHrZ2"?: number;
    /** Native int32 representation. */
    readonly "medianCadenceZ2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "avgCadenceZ2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hrZ2BucketCount"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "start"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "mid"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end"?: number | `${bigint}`;
    /** Native series field; preserve its source meaning. */
    readonly "series"?: readonly (IntervalsWireBucket)[];
    /** Native curves field; preserve its source meaning. */
    readonly "curves"?: readonly (IntervalsWireCurve)[];
    /** Native ratioCoefficients field; preserve its source meaning. */
    readonly "ratioCoefficients"?: readonly (number)[];
};
/** Native schema PowerCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePowerCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int32 representation. */
    readonly "after_kj"?: number | `${bigint}`;
    /** Native filters field; preserve its source meaning. */
    readonly "filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native filter label field; preserve its source meaning. */
    readonly "filter_label"?: string;
    /** Native float representation. */
    readonly "percentile"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native values field; preserve its source meaning. */
    readonly "values"?: readonly (number | `${bigint}`)[];
    /** Native submax values field; preserve its source meaning. */
    readonly "submax_values"?: readonly (readonly (number | `${bigint}`)[])[];
    /** Native submax activity id field; preserve its source meaning. */
    readonly "submax_activity_id"?: readonly (readonly (string)[])[];
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: readonly (number | `${bigint}`)[];
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: readonly (number | `${bigint}`)[];
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: readonly (string)[];
    /** Native watts per kg field; preserve its source meaning. */
    readonly "watts_per_kg"?: readonly (number)[];
    /** Native wkg activity id field; preserve its source meaning. */
    readonly "wkg_activity_id"?: readonly (string)[];
    /** Native submax watts per kg field; preserve its source meaning. */
    readonly "submax_watts_per_kg"?: readonly (readonly (number)[])[];
    /** Native submax wkg activity id field; preserve its source meaning. */
    readonly "submax_wkg_activity_id"?: readonly (readonly (string)[])[];
    /** Native powerModels field; preserve its source meaning. */
    readonly "powerModels"?: readonly (IntervalsWirePowerModel)[];
    /** Native ranks field; preserve its source meaning. */
    readonly "ranks"?: {
        readonly [field: string]: IntervalsWireRank;
    };
    /** Native mapPlot field; preserve its source meaning. */
    readonly "mapPlot"?: IntervalsWirePlot;
    /** Native stream type field; preserve its source meaning. */
    readonly "stream_type"?: string;
    /** Native stream name field; preserve its source meaning. */
    readonly "stream_name"?: string;
    /** Native watts field; preserve its source meaning. */
    readonly "watts"?: readonly (number | `${bigint}`)[];
    /** Native float representation. */
    readonly "vo2max_5m"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "compound_score_5m"?: number;
};
/** Native schema Rank. @see https://intervals.icu/api-docs.html */
export type IntervalsWireRank = {
    readonly [field: string]: unknown;
    /** Native position field; preserve its source meaning. */
    readonly "position"?: {
        readonly [field: string]: number;
    };
    /** Native watts field; preserve its source meaning. */
    readonly "watts"?: {
        readonly [field: string]: number;
    };
};
/** Native schema PaceCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePaceCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native filters field; preserve its source meaning. */
    readonly "filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native filter label field; preserve its source meaning. */
    readonly "filter_label"?: string;
    /** Native float representation. */
    readonly "percentile"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: readonly (number)[];
    /** Native values field; preserve its source meaning. */
    readonly "values"?: readonly (number | `${bigint}`)[];
    /** Native submax values field; preserve its source meaning. */
    readonly "submax_values"?: readonly (readonly (number | `${bigint}`)[])[];
    /** Native submax activity id field; preserve its source meaning. */
    readonly "submax_activity_id"?: readonly (readonly (string)[])[];
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: readonly (number | `${bigint}`)[];
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: readonly (number | `${bigint}`)[];
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: readonly (string)[];
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "POWER" | "HR" | "PACE" | "GAP" | (string & {});
    /** Native paceModels field; preserve its source meaning. */
    readonly "paceModels"?: readonly (IntervalsWirePaceModel)[];
};
/** Native schema PaceModel. @see https://intervals.icu/api-docs.html */
export type IntervalsWirePaceModel = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "CS" | (string & {});
    /** Native float representation. */
    readonly "criticalSpeed"?: number;
    /** Native float representation. */
    readonly "dPrime"?: number;
    /** Native float representation. */
    readonly "r2"?: number;
    /** Native inputPointIndexes field; preserve its source meaning. */
    readonly "inputPointIndexes"?: readonly (number | `${bigint}`)[];
};
/** Native schema MapData. @see https://intervals.icu/api-docs.html */
export type IntervalsWireMapData = {
    readonly [field: string]: unknown;
    /** Native bounds field; preserve its source meaning. */
    readonly "bounds"?: readonly (readonly (number)[])[];
    /** Native latlngs field; preserve its source meaning. */
    readonly "latlngs"?: readonly (readonly (number)[])[];
    /** Native route field; preserve its source meaning. */
    readonly "route"?: IntervalsWireAthleteRoute;
    /** Native weather field; preserve its source meaning. */
    readonly "weather"?: IntervalsWireActivityWeather;
};
/** Native schema HRLoadModel. @see https://intervals.icu/api-docs.html */
export type IntervalsWireHRLoadModel = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "AVG_HR" | "HR_ZONES" | "HRSS" | (string & {});
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "trainingDataCount"?: number | `${bigint}`;
};
/** Native schema HRCurve. @see https://intervals.icu/api-docs.html */
export type IntervalsWireHRCurve = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native filters field; preserve its source meaning. */
    readonly "filters"?: readonly (IntervalsWireActivityFilter)[];
    /** Native label field; preserve its source meaning. */
    readonly "label"?: string;
    /** Native filter label field; preserve its source meaning. */
    readonly "filter_label"?: string;
    /** Native float representation. */
    readonly "percentile"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date_local"?: string;
    /** Native int32 representation. */
    readonly "days"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native secs field; preserve its source meaning. */
    readonly "secs"?: readonly (number | `${bigint}`)[];
    /** Native values field; preserve its source meaning. */
    readonly "values"?: readonly (number | `${bigint}`)[];
    /** Native submax values field; preserve its source meaning. */
    readonly "submax_values"?: readonly (readonly (number | `${bigint}`)[])[];
    /** Native submax activity id field; preserve its source meaning. */
    readonly "submax_activity_id"?: readonly (readonly (string)[])[];
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: readonly (number | `${bigint}`)[];
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: readonly (number | `${bigint}`)[];
    /** Native activity id field; preserve its source meaning. */
    readonly "activity_id"?: readonly (string)[];
};
/** Native schema BestEfforts. @see https://intervals.icu/api-docs.html */
export type IntervalsWireBestEfforts = {
    readonly [field: string]: unknown;
    /** Native efforts field; preserve its source meaning. */
    readonly "efforts"?: readonly (IntervalsWireEffort)[];
};
/** Native schema Effort. @see https://intervals.icu/api-docs.html */
export type IntervalsWireEffort = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average"?: number;
    /** Native int32 representation. */
    readonly "duration"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
};
/** Native schema ActivityWithIntervals. @see https://intervals.icu/api-docs.html */
export type IntervalsWireActivityWithIntervals = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_ignore_time"?: boolean;
    /** Native int32 representation. */
    readonly "icu_pm_cp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_p_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp_secs"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_pm_ftp_watts"?: number | `${bigint}`;
    /** Native icu ignore power field; preserve its source meaning. */
    readonly "icu_ignore_power"?: boolean;
    /** Native float representation. */
    readonly "icu_rolling_cp"?: number;
    /** Native float representation. */
    readonly "icu_rolling_w_prime"?: number;
    /** Native float representation. */
    readonly "icu_rolling_p_max"?: number;
    /** Native int32 representation. */
    readonly "icu_rolling_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_rolling_ftp_delta"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_training_load"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_atl"?: number;
    /** Native float representation. */
    readonly "icu_ctl"?: number;
    /** Native float representation. */
    readonly "ss_p_max"?: number;
    /** Native float representation. */
    readonly "ss_w_prime"?: number;
    /** Native float representation. */
    readonly "ss_cp"?: number;
    /** Native int32 representation. */
    readonly "paired_event_id"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_joules"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_recording_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_weighted_avg_watts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "carbs_used"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "icu_distance"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "coasting_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "total_elevation_loss"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native trainer field; preserve its source meaning. */
    readonly "trainer"?: boolean;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: "NONE" | "COMMUTE" | "WARMUP" | "COOLDOWN" | "RACE" | (string & {});
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native race field; preserve its source meaning. */
    readonly "race"?: boolean;
    /** Native float representation. */
    readonly "max_speed"?: number;
    /** Native float representation. */
    readonly "average_speed"?: number;
    /** Native device watts field; preserve its source meaning. */
    readonly "device_watts"?: boolean;
    /** Native has heartrate field; preserve its source meaning. */
    readonly "has_heartrate"?: boolean;
    /** Native int32 representation. */
    readonly "max_heartrate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "average_heartrate"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native int32 representation. */
    readonly "calories"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_temp"?: number;
    /** Native int32 representation. */
    readonly "min_temp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_temp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "avg_lr_balance"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time"?: number;
    /** Native float representation. */
    readonly "average_vertical_oscillation"?: number;
    /** Native float representation. */
    readonly "average_vertical_ratio"?: number;
    /** Native float representation. */
    readonly "average_step_length"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_percent"?: number;
    /** Native float representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "average_stance_time_balance"?: number;
    /** Native float representation. */
    readonly "average_vertical_speed"?: number;
    /** Native float representation. */
    readonly "average_leg_spring_stiffness"?: number;
    /** Native float representation. */
    readonly "average_impact_loading_rate"?: number;
    /** Native float representation. */
    readonly "gap"?: number;
    /** Native gap model field; preserve its source meaning. */
    readonly "gap_model"?: "NONE" | "STRAVA_RUN" | (string & {});
    /** Native use elevation correction field; preserve its source meaning. */
    readonly "use_elevation_correction"?: boolean;
    /** Native gear field; preserve its source meaning. */
    readonly "gear"?: IntervalsWireStravaGear;
    /** Native float representation. */
    readonly "perceived_exertion"?: number;
    /** Native device name field; preserve its source meaning. */
    readonly "device_name"?: string;
    /** Native power meter field; preserve its source meaning. */
    readonly "power_meter"?: string;
    /** Native power meter serial field; preserve its source meaning. */
    readonly "power_meter_serial"?: string;
    /** Native power meter battery field; preserve its source meaning. */
    readonly "power_meter_battery"?: string;
    /** Native float representation. */
    readonly "crank_length"?: number;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native int32 representation. */
    readonly "file_sport_index"?: number | `${bigint}`;
    /** Native file type field; preserve its source meaning. */
    readonly "file_type"?: string;
    /** Native icu athlete id field; preserve its source meaning. */
    readonly "icu_athlete_id"?: string;
    /** Native date-time representation. */
    readonly "created"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_sync_date"?: string;
    /** Native date-time representation. */
    readonly "analyzed"?: string;
    /** Native int32 representation. */
    readonly "icu_w_prime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "p_max"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "threshold_pace"?: number;
    /** Native icu hr zones field; preserve its source meaning. */
    readonly "icu_hr_zones"?: readonly (number | `${bigint}`)[];
    /** Native pace zones field; preserve its source meaning. */
    readonly "pace_zones"?: readonly (number)[];
    /** Native int32 representation. */
    readonly "lthr"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_resting_hr"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_weight"?: number;
    /** Native icu power zones field; preserve its source meaning. */
    readonly "icu_power_zones"?: readonly (number | `${bigint}`)[];
    /** Native int32 representation. */
    readonly "icu_sweet_spot_min"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_sweet_spot_max"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_power_spike_threshold"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "trimp"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_warmup_time"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_cooldown_time"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_chat_id"?: number | `${bigint}`;
    /** Native icu ignore hr field; preserve its source meaning. */
    readonly "icu_ignore_hr"?: boolean;
    /** Native ignore velocity field; preserve its source meaning. */
    readonly "ignore_velocity"?: boolean;
    /** Native ignore pace field; preserve its source meaning. */
    readonly "ignore_pace"?: boolean;
    /** Native ignore parts field; preserve its source meaning. */
    readonly "ignore_parts"?: readonly (IntervalsWireIgnore)[];
    /** Native int32 representation. */
    readonly "icu_training_load_data"?: number | `${bigint}`;
    /** Native interval summary field; preserve its source meaning. */
    readonly "interval_summary"?: readonly (string)[];
    /** Native skyline chart bytes field; preserve its source meaning. */
    readonly "skyline_chart_bytes"?: readonly (string)[];
    /** Native stream types field; preserve its source meaning. */
    readonly "stream_types"?: readonly (string)[];
    /** Native has weather field; preserve its source meaning. */
    readonly "has_weather"?: boolean;
    /** Native has segments field; preserve its source meaning. */
    readonly "has_segments"?: boolean;
    /** Native power field names field; preserve its source meaning. */
    readonly "power_field_names"?: readonly (string)[];
    /** Native power field field; preserve its source meaning. */
    readonly "power_field"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_zone_times"?: readonly (IntervalsWireZoneTime)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_hr_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pace_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "gap_zone_times"?: readonly (number | `${bigint}`)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "use_gap_zone_times"?: boolean;
    /** Native custom zones field; preserve its source meaning. */
    readonly "custom_zones"?: readonly (IntervalsWireZoneSet)[];
    /** Native tiz order field; preserve its source meaning. */
    readonly "tiz_order"?: "POWER_HR_PACE" | "POWER_PACE_HR" | "HR_POWER_PACE" | "HR_PACE_POWER" | "PACE_POWER_HR" | "PACE_HR_POWER" | (string & {});
    /** Native float representation. */
    readonly "polarization_index"?: number;
    /** Native icu achievements field; preserve its source meaning. */
    readonly "icu_achievements"?: readonly (IntervalsWireIcuAchievement)[];
    /** Native icu intervals edited field; preserve its source meaning. */
    readonly "icu_intervals_edited"?: boolean;
    /** Native lock intervals field; preserve its source meaning. */
    readonly "lock_intervals"?: boolean;
    /** Native int32 representation. */
    readonly "icu_lap_count"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_joules_above_ftp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_max_wbal_depletion"?: number | `${bigint}`;
    /** Native icu hrr field; preserve its source meaning. */
    readonly "icu_hrr"?: IntervalsWireHRRecovery;
    /** Native icu sync error field; preserve its source meaning. */
    readonly "icu_sync_error"?: string;
    /** Native icu color field; preserve its source meaning. */
    readonly "icu_color"?: string;
    /** Native float representation. */
    readonly "icu_power_hr_z2"?: number;
    /** Native int32 representation. */
    readonly "icu_power_hr_z2_mins"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_cadence_z2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "icu_rpe"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "feel"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "kg_lifted"?: number;
    /** Native float representation. */
    readonly "decoupling"?: number;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "icu_median_time_delta"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "p30s_exponent"?: number;
    /** Native int32 representation. */
    readonly "workout_shift_secs"?: number | `${bigint}`;
    /** Native strava id field; preserve its source meaning. */
    readonly "strava_id"?: string;
    /** Native int32 representation. */
    readonly "lengths"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "pool_length"?: number;
    /** Native float representation. */
    readonly "compliance"?: number;
    /** Native int32 representation. */
    readonly "coach_tick"?: number | `${bigint}`;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "STRAVA" | "UPLOAD" | "MANUAL" | "GARMIN_CONNECT" | "OAUTH_CLIENT" | "DROPBOX" | "POLAR" | "SUUNTO" | "COROS" | "WAHOO" | "ZWIFT" | "ZEPP" | "CONCEPT2" | "HUAWEI" | (string & {});
    /** Native int32 representation. */
    readonly "oauth_client_id"?: number | `${bigint}`;
    /** Native oauth client name field; preserve its source meaning. */
    readonly "oauth_client_name"?: string;
    /** Native float representation. */
    readonly "average_altitude"?: number;
    /** Native float representation. */
    readonly "min_altitude"?: number;
    /** Native float representation. */
    readonly "max_altitude"?: number;
    /** Native int32 representation. */
    readonly "power_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "hr_load"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "pace_load"?: number | `${bigint}`;
    /** Native hr load type field; preserve its source meaning. */
    readonly "hr_load_type"?: "AVG_HR" | "HR_ZONES" | "HRSS" | (string & {});
    /** Native pace load type field; preserve its source meaning. */
    readonly "pace_load_type"?: "SWIM" | "RUN" | (string & {});
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native attachments field; preserve its source meaning. */
    readonly "attachments"?: readonly (IntervalsWireAttachment)[];
    /** Native recording stops field; preserve its source meaning. */
    readonly "recording_stops"?: readonly (number | `${bigint}`)[];
    /** Native float representation. */
    readonly "average_weather_temp"?: number;
    /** Native float representation. */
    readonly "min_weather_temp"?: number;
    /** Native float representation. */
    readonly "max_weather_temp"?: number;
    /** Native float representation. */
    readonly "average_feels_like"?: number;
    /** Native float representation. */
    readonly "min_feels_like"?: number;
    /** Native float representation. */
    readonly "max_feels_like"?: number;
    /** Native float representation. */
    readonly "average_wind_speed"?: number;
    /** Native float representation. */
    readonly "average_wind_gust"?: number;
    /** Native int32 representation. */
    readonly "prevailing_wind_deg"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "headwind_percent"?: number;
    /** Native float representation. */
    readonly "tailwind_percent"?: number;
    /** Native int32 representation. */
    readonly "average_clouds"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "max_rain"?: number;
    /** Native float representation. */
    readonly "max_snow"?: number;
    /** Native int32 representation. */
    readonly "carbs_ingested"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "route_id"?: number | `${bigint}`;
    /** Native analysis issues field; preserve its source meaning. */
    readonly "analysis_issues"?: readonly (IntervalsWireActivityAnalysisIssue)[];
    /** Native submax fatigue test field; preserve its source meaning. */
    readonly "submax_fatigue_test"?: IntervalsWireSubmaxFatigueTest;
    /** Native float representation. */
    readonly "icu_intensity"?: number;
    /** Native float representation. */
    readonly "pace"?: number;
    /** Native float representation. */
    readonly "icu_efficiency_factor"?: number;
    /** Native int32 representation. */
    readonly "athlete_max_hr"?: number | `${bigint}`;
    /** Native group field; preserve its source meaning. */
    readonly "group"?: string;
    /** Native float representation. */
    readonly "icu_power_hr"?: number;
    /** Native int32 representation. */
    readonly "session_rpe"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_stride"?: number;
    /** Native int32 representation. */
    readonly "icu_average_watts"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "icu_variability_index"?: number;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "strain_score"?: number;
    /** Native icu intervals field; preserve its source meaning. */
    readonly "icu_intervals"?: readonly (IntervalsWireInterval)[];
    /** Native icu groups field; preserve its source meaning. */
    readonly "icu_groups"?: readonly (IntervalsWireIntervalGroup)[];
};
/** Native schema Hidden. @see https://intervals.icu/api-docs.html */
export type IntervalsWireHidden = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native icu athlete id field; preserve its source meaning. */
    readonly "icu_athlete_id"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "STRAVA" | "UPLOAD" | "MANUAL" | "GARMIN_CONNECT" | "OAUTH_CLIENT" | "DROPBOX" | "POLAR" | "SUUNTO" | "COROS" | "WAHOO" | "ZWIFT" | "ZEPP" | "CONCEPT2" | "HUAWEI" | (string & {});
    /** Native  note field; preserve its source meaning. */
    readonly "_note"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface IntervalsWireModels {
    readonly "Activity": IntervalsWireActivity;
    readonly "DataCurvePt": IntervalsWireDataCurvePt;
    readonly "IcuAchievement": IntervalsWireIcuAchievement;
    readonly "IntervalGroup": IntervalsWireIntervalGroup;
    readonly "Message": IntervalsWireMessage;
    readonly "AthleteSearchResult": IntervalsWireAthleteSearchResult;
    readonly "Attachment": IntervalsWireAttachment;
    readonly "Chat": IntervalsWireChat;
    readonly "ChatMember": IntervalsWireChatMember;
    readonly "Folder": IntervalsWireFolder;
    readonly "Workout": IntervalsWireWorkout;
    readonly "WorkoutEx": IntervalsWireWorkoutEx;
    readonly "SportInfo": IntervalsWireSportInfo;
    readonly "Wellness": IntervalsWireWellness;
    readonly "Forecast": IntervalsWireForecast;
    readonly "WeatherConfig": IntervalsWireWeatherConfig;
    readonly "AthleteTrainingPlanUpdate": IntervalsWireAthleteTrainingPlanUpdate;
    readonly "AthleteTrainingPlan": IntervalsWireAthleteTrainingPlan;
    readonly "AthleteRoute": IntervalsWireAthleteRoute;
    readonly "GearReminder": IntervalsWireGearReminder;
    readonly "ActivityFilter": IntervalsWireActivityFilter;
    readonly "Gear": IntervalsWireGear;
    readonly "SharedWith": IntervalsWireSharedWith;
    readonly "EventEx": IntervalsWireEventEx;
    readonly "PushError": IntervalsWirePushError;
    readonly "Event": IntervalsWireEvent;
    readonly "DoomedEvent": IntervalsWireDoomedEvent;
    readonly "DeleteEventsResponse": IntervalsWireDeleteEventsResponse;
    readonly "CustomItem": IntervalsWireCustomItem;
    readonly "AthleteTrainingAvailability": IntervalsWireAthleteTrainingAvailability;
    readonly "AthleteUpdateDTO": IntervalsWireAthleteUpdateDTO;
    readonly "CoachTick": IntervalsWireCoachTick;
    readonly "Settings": IntervalsWireSettings;
    readonly "StravaGear": IntervalsWireStravaGear;
    readonly "Athlete": IntervalsWireAthlete;
    readonly "ActivityCharts": IntervalsWireActivityCharts;
    readonly "Display": IntervalsWireDisplay;
    readonly "Pos": IntervalsWirePos;
    readonly "PowerModel": IntervalsWirePowerModel;
    readonly "SportSettings": IntervalsWireSportSettings;
    readonly "UpdateStreamsResult": IntervalsWireUpdateStreamsResult;
    readonly "ActivityStream": IntervalsWireActivityStream;
    readonly "Anomaly": IntervalsWireAnomaly;
    readonly "Interval": IntervalsWireInterval;
    readonly "IntervalsDTO": IntervalsWireIntervalsDTO;
    readonly "ActivityAnalysisIssue": IntervalsWireActivityAnalysisIssue;
    readonly "HRRecovery": IntervalsWireHRRecovery;
    readonly "Ignore": IntervalsWireIgnore;
    readonly "SubmaxFatigueTest": IntervalsWireSubmaxFatigueTest;
    readonly "ZoneInfo": IntervalsWireZoneInfo;
    readonly "ZoneSet": IntervalsWireZoneSet;
    readonly "ZoneTime": IntervalsWireZoneTime;
    readonly "NewMessage": IntervalsWireNewMessage;
    readonly "SendResponse": IntervalsWireSendResponse;
    readonly "CreateFolderDTO": IntervalsWireCreateFolderDTO;
    readonly "ApplyPlanDTO": IntervalsWireApplyPlanDTO;
    readonly "DuplicateWorkoutsDTO": IntervalsWireDuplicateWorkoutsDTO;
    readonly "DuplicateEventsDTO": IntervalsWireDuplicateEventsDTO;
    readonly "NewCustomItem": IntervalsWireNewCustomItem;
    readonly "ActivityId": IntervalsWireActivityId;
    readonly "UploadResponse": IntervalsWireUploadResponse;
    readonly "NewActivityMsg": IntervalsWireNewActivityMsg;
    readonly "NewMsg": IntervalsWireNewMsg;
    readonly "ReplaceFileResponse": IntervalsWireReplaceFileResponse;
    readonly "ActivityWeather": IntervalsWireActivityWeather;
    readonly "Closest": IntervalsWireClosest;
    readonly "Course": IntervalsWireCourse;
    readonly "Marker": IntervalsWireMarker;
    readonly "Time": IntervalsWireTime;
    readonly "WeatherPoint": IntervalsWireWeatherPoint;
    readonly "WithCourses": IntervalsWireWithCourses;
    readonly "PaceDistancesDTO": IntervalsWirePaceDistancesDTO;
    readonly "AthleteWithTags": IntervalsWireAthleteWithTags;
    readonly "WeatherDTO": IntervalsWireWeatherDTO;
    readonly "RouteSimilarity": IntervalsWireRouteSimilarity;
    readonly "WithCount": IntervalsWireWithCount;
    readonly "AthleteForProfile": IntervalsWireAthleteForProfile;
    readonly "AthleteProfile": IntervalsWireAthleteProfile;
    readonly "PowerHRCurve": IntervalsWirePowerHRCurve;
    readonly "DataCurve": IntervalsWireDataCurve;
    readonly "DataCurveSetPowerCurve": IntervalsWireDataCurveSetPowerCurve;
    readonly "DataCurveSetPaceCurve": IntervalsWireDataCurveSetPaceCurve;
    readonly "DataCurveSetHRCurve": IntervalsWireDataCurveSetHRCurve;
    readonly "GearStats": IntervalsWireGearStats;
    readonly "AthleteConnections": IntervalsWireAthleteConnections;
    readonly "CategorySummary": IntervalsWireCategorySummary;
    readonly "SummaryWithCats": IntervalsWireSummaryWithCats;
    readonly "ActivityPowerCurve": IntervalsWireActivityPowerCurve;
    readonly "ActivityPowerCurvePayload": IntervalsWireActivityPowerCurvePayload;
    readonly "ActivityHRCurve": IntervalsWireActivityHRCurve;
    readonly "ActivityHRCurvePayload": IntervalsWireActivityHRCurvePayload;
    readonly "ActivitySearchResult": IntervalsWireActivitySearchResult;
    readonly "WithSportSettings": IntervalsWireWithSportSettings;
    readonly "ActivityWeatherSummary": IntervalsWireActivityWeatherSummary;
    readonly "WindRose": IntervalsWireWindRose;
    readonly "Plot": IntervalsWirePlot;
    readonly "IcuSegment": IntervalsWireIcuSegment;
    readonly "Bucket": IntervalsWireBucket;
    readonly "Curve": IntervalsWireCurve;
    readonly "PowerVsHRPlot": IntervalsWirePowerVsHRPlot;
    readonly "PowerCurve": IntervalsWirePowerCurve;
    readonly "Rank": IntervalsWireRank;
    readonly "PaceCurve": IntervalsWirePaceCurve;
    readonly "PaceModel": IntervalsWirePaceModel;
    readonly "MapData": IntervalsWireMapData;
    readonly "HRLoadModel": IntervalsWireHRLoadModel;
    readonly "HRCurve": IntervalsWireHRCurve;
    readonly "BestEfforts": IntervalsWireBestEfforts;
    readonly "Effort": IntervalsWireEffort;
    readonly "ActivityWithIntervals": IntervalsWireActivityWithIntervals;
    readonly "Hidden": IntervalsWireHidden;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface IntervalsWireResponses {
    /** PUT /api/v1/chats/{id}/messages/{msgId}/seen; preserve native fields. */
    readonly "updateLastSeenMessageId": {
        readonly [field: string]: unknown;
    };
    /** PUT /api/v1/chats/{id}/messages/{msgId}; preserve native fields. */
    readonly "updateMessage": {
        readonly [field: string]: unknown;
    };
    /** DELETE /api/v1/chats/{id}/messages/{msgId}; preserve native fields. */
    readonly "deleteMessage": {
        readonly [field: string]: unknown;
    };
    /** PUT /api/v1/chats/{id}/block; preserve native fields. */
    readonly "updateChatBlocked": IntervalsWireChat;
    /** GET /api/v1/athlete/{id}/workouts/{workoutId}; preserve native fields. */
    readonly "showWorkout": IntervalsWireWorkout;
    /** PUT /api/v1/athlete/{id}/workouts/{workoutId}; preserve native fields. */
    readonly "updateWorkout": IntervalsWireWorkout;
    /** DELETE /api/v1/athlete/{id}/workouts/{workoutId}; preserve native fields. */
    readonly "deleteWorkout": readonly (number | `${bigint}`)[];
    /** GET /api/v1/athlete/{id}/wellness/{date}; preserve native fields. */
    readonly "getRecord": IntervalsWireWellness;
    /** PUT /api/v1/athlete/{id}/wellness/{date}; preserve native fields. */
    readonly "updateWellness": IntervalsWireWellness;
    /** PUT /api/v1/athlete/{id}/wellness-bulk; preserve native fields. */
    readonly "updateWellnessBulk": unknown;
    /** PUT /api/v1/athlete/{id}/wellness; preserve native fields. */
    readonly "updateWellness_1": IntervalsWireWellness;
    /** POST /api/v1/athlete/{id}/wellness; preserve native fields. */
    readonly "uploadWellness": {
        readonly [field: string]: unknown;
    };
    /** GET /api/v1/athlete/{id}/weather-config; preserve native fields. */
    readonly "getWeatherConfig": IntervalsWireWeatherConfig;
    /** PUT /api/v1/athlete/{id}/weather-config; preserve native fields. */
    readonly "updateWeatherConfig": IntervalsWireWeatherConfig;
    /** GET /api/v1/athlete/{id}/training-plan; preserve native fields. */
    readonly "getAthleteTrainingPlan": IntervalsWireAthleteTrainingPlan;
    /** PUT /api/v1/athlete/{id}/training-plan; preserve native fields. */
    readonly "updateAthletePlan": IntervalsWireAthleteTrainingPlan;
    /** GET /api/v1/athlete/{id}/routes/{route_id}; preserve native fields. */
    readonly "getAthleteRoute": IntervalsWireAthleteRoute;
    /** PUT /api/v1/athlete/{id}/routes/{route_id}; preserve native fields. */
    readonly "updateAthleteRoute": IntervalsWireAthleteRoute;
    /** PUT /api/v1/athlete/{id}/gear/{gearId}/reminder/{reminderId}; preserve native fields. */
    readonly "updateReminder": IntervalsWireGear;
    /** DELETE /api/v1/athlete/{id}/gear/{gearId}/reminder/{reminderId}; preserve native fields. */
    readonly "deleteReminder": IntervalsWireGear;
    /** PUT /api/v1/athlete/{id}/gear/{gearId}; preserve native fields. */
    readonly "updateGear": IntervalsWireGear;
    /** DELETE /api/v1/athlete/{id}/gear/{gearId}; preserve native fields. */
    readonly "deleteGear": unknown;
    /** PUT /api/v1/athlete/{id}/folders/{folderId}/workouts; preserve native fields. */
    readonly "updatePlanWorkouts": readonly (IntervalsWireWorkout)[];
    /** GET /api/v1/athlete/{id}/folders/{folderId}/shared-with; preserve native fields. */
    readonly "listFolderSharedWith": readonly (IntervalsWireSharedWith)[];
    /** PUT /api/v1/athlete/{id}/folders/{folderId}/shared-with; preserve native fields. */
    readonly "updateFolderSharedWith": readonly (IntervalsWireSharedWith)[];
    /** PUT /api/v1/athlete/{id}/folders/{folderId}; preserve native fields. */
    readonly "updateFolder": IntervalsWireFolder;
    /** DELETE /api/v1/athlete/{id}/folders/{folderId}; preserve native fields. */
    readonly "deleteFolder": {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** GET /api/v1/athlete/{id}/events/{eventId}; preserve native fields. */
    readonly "showEvent": IntervalsWireEvent;
    /** PUT /api/v1/athlete/{id}/events/{eventId}; preserve native fields. */
    readonly "updateEvent": IntervalsWireEvent;
    /** DELETE /api/v1/athlete/{id}/events/{eventId}; preserve native fields. */
    readonly "deleteEvent": {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** PUT /api/v1/athlete/{id}/events/bulk-delete; preserve native fields. */
    readonly "deleteEventsBulk": IntervalsWireDeleteEventsResponse;
    /** PUT /api/v1/athlete/{id}/events; preserve native fields. */
    readonly "updateEvents": readonly (IntervalsWireEvent)[];
    /** POST /api/v1/athlete/{id}/events; preserve native fields. */
    readonly "createEvent": IntervalsWireEvent;
    /** DELETE /api/v1/athlete/{id}/events; preserve native fields. */
    readonly "deleteEvents": unknown;
    /** GET /api/v1/athlete/{id}/custom-item/{itemId}; preserve native fields. */
    readonly "getCustomItem": IntervalsWireCustomItem;
    /** PUT /api/v1/athlete/{id}/custom-item/{itemId}; preserve native fields. */
    readonly "updateCustomItem": IntervalsWireCustomItem;
    /** DELETE /api/v1/athlete/{id}/custom-item/{itemId}; preserve native fields. */
    readonly "deleteCustomItem": unknown;
    /** PUT /api/v1/athlete/{id}/custom-item-indexes; preserve native fields. */
    readonly "updateCustomItemIndexes": unknown;
    /** PUT /api/v1/athlete/{id}/apply-plan-changes; preserve native fields. */
    readonly "applyCurrentPlanChanges": {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** GET /api/v1/athlete/{id}; preserve native fields. */
    readonly "getAthlete": IntervalsWireWithSportSettings;
    /** PUT /api/v1/athlete/{id}; preserve native fields. */
    readonly "updateAthlete": IntervalsWireAthlete;
    /** GET /api/v1/athlete/{athleteId}/sport-settings/{id}; preserve native fields. */
    readonly "getSettings_1": IntervalsWireSportSettings;
    /** PUT /api/v1/athlete/{athleteId}/sport-settings/{id}; preserve native fields. */
    readonly "updateSettings": IntervalsWireSportSettings;
    /** DELETE /api/v1/athlete/{athleteId}/sport-settings/{id}; preserve native fields. */
    readonly "deleteSettings": {
        readonly [field: string]: unknown;
    };
    /** GET /api/v1/athlete/{athleteId}/sport-settings; preserve native fields. */
    readonly "listSettings": readonly (IntervalsWireSportSettings)[];
    /** PUT /api/v1/athlete/{athleteId}/sport-settings; preserve native fields. */
    readonly "updateSettingsMulti": readonly (IntervalsWireSportSettings)[];
    /** POST /api/v1/athlete/{athleteId}/sport-settings; preserve native fields. */
    readonly "createSettings": IntervalsWireSportSettings;
    /** PUT /api/v1/athlete-plans; preserve native fields. */
    readonly "updateAthletePlans": {
        readonly [field: string]: unknown;
    };
    /** PUT /api/v1/activity/{id}/streams.csv; preserve native fields. */
    readonly "uploadActivityStreamsCSV": IntervalsWireUpdateStreamsResult;
    /** PUT /api/v1/activity/{id}/streams; preserve native fields. */
    readonly "updateActivityStreams": IntervalsWireUpdateStreamsResult;
    /** PUT /api/v1/activity/{id}/split-interval; preserve native fields. */
    readonly "splitInterval": IntervalsWireIntervalsDTO;
    /** PUT /api/v1/activity/{id}/intervals/{intervalId}; preserve native fields. */
    readonly "updateInterval": IntervalsWireIntervalsDTO;
    /** GET /api/v1/activity/{id}/intervals; preserve native fields. */
    readonly "getIntervals": IntervalsWireIntervalsDTO;
    /** PUT /api/v1/activity/{id}/intervals; preserve native fields. */
    readonly "updateIntervals": IntervalsWireIntervalsDTO;
    /** PUT /api/v1/activity/{id}/delete-intervals; preserve native fields. */
    readonly "deleteIntervals": IntervalsWireIntervalsDTO;
    /** GET /api/v1/activity/{id}; preserve native fields. */
    readonly "getActivity": (IntervalsWireActivity | IntervalsWireActivityWithIntervals | IntervalsWireHidden);
    /** PUT /api/v1/activity/{id}; preserve native fields. */
    readonly "updateActivity": IntervalsWireActivity;
    /** DELETE /api/v1/activity/{id}; preserve native fields. */
    readonly "deleteActivity": IntervalsWireActivityId;
    /** POST /api/v1/download-workout{ext}; preserve native fields. */
    readonly "downloadWorkout": unknown;
    /** POST /api/v1/chats/send-message; preserve native fields. */
    readonly "sendMessage": IntervalsWireSendResponse;
    /** POST /api/v1/athlete/{id}/workouts/bulk; preserve native fields. */
    readonly "createMultipleWorkouts": readonly (IntervalsWireWorkout)[];
    /** GET /api/v1/athlete/{id}/workouts; preserve native fields. */
    readonly "listWorkouts": readonly (IntervalsWireWorkout)[];
    /** POST /api/v1/athlete/{id}/workouts; preserve native fields. */
    readonly "createWorkout": IntervalsWireWorkout;
    /** POST /api/v1/athlete/{id}/gear/{gearId}/replace; preserve native fields. */
    readonly "replaceGear": readonly (IntervalsWireGear)[];
    /** POST /api/v1/athlete/{id}/gear/{gearId}/reminder; preserve native fields. */
    readonly "createReminder": IntervalsWireGear;
    /** POST /api/v1/athlete/{id}/gear; preserve native fields. */
    readonly "createGear": IntervalsWireGear;
    /** POST /api/v1/athlete/{id}/folders/{folderId}/import-workout; preserve native fields. */
    readonly "importWorkoutFile": IntervalsWireWorkout;
    /** GET /api/v1/athlete/{id}/folders; preserve native fields. */
    readonly "listFolders": readonly (IntervalsWireFolder)[];
    /** POST /api/v1/athlete/{id}/folders; preserve native fields. */
    readonly "createFolder": IntervalsWireFolder;
    /** POST /api/v1/athlete/{id}/events/{eventId}/mark-done; preserve native fields. */
    readonly "markEventAsDone": IntervalsWireActivity;
    /** POST /api/v1/athlete/{id}/events/bulk; preserve native fields. */
    readonly "createMultipleEvents": readonly (IntervalsWireEvent)[];
    /** POST /api/v1/athlete/{id}/events/apply-plan; preserve native fields. */
    readonly "applyPlan": {
        readonly [field: string]: unknown;
    };
    /** POST /api/v1/athlete/{id}/duplicate-workouts; preserve native fields. */
    readonly "duplicateWorkouts": readonly (IntervalsWireWorkout)[];
    /** POST /api/v1/athlete/{id}/duplicate-events; preserve native fields. */
    readonly "duplicateEvents": readonly (IntervalsWireEvent)[];
    /** POST /api/v1/athlete/{id}/download-workout{ext}; preserve native fields. */
    readonly "downloadWorkoutForAthlete": unknown;
    /** POST /api/v1/athlete/{id}/download-fit-files; preserve native fields. */
    readonly "downloadActivityFitFiles": unknown;
    /** POST /api/v1/athlete/{id}/custom-item/{itemId}/image; preserve native fields. */
    readonly "updateCustomItemImage": IntervalsWireCustomItem;
    /** GET /api/v1/athlete/{id}/custom-item; preserve native fields. */
    readonly "listCustomItems": readonly (IntervalsWireCustomItem)[];
    /** POST /api/v1/athlete/{id}/custom-item; preserve native fields. */
    readonly "createCustomItem": IntervalsWireNewCustomItem;
    /** POST /api/v1/athlete/{id}/activities/manual/bulk; preserve native fields. */
    readonly "createMultipleManualActivities": readonly (IntervalsWireActivity)[];
    /** POST /api/v1/athlete/{id}/activities/manual; preserve native fields. */
    readonly "createManualActivity": IntervalsWireActivity;
    /** GET /api/v1/athlete/{id}/activities; preserve native fields. */
    readonly "listActivities": readonly (IntervalsWireActivity)[];
    /** POST /api/v1/athlete/{id}/activities; preserve native fields. */
    readonly "uploadActivity": IntervalsWireUploadResponse;
    /** GET /api/v1/activity/{id}/messages; preserve native fields. */
    readonly "listActivityMessages": readonly (IntervalsWireMessage)[];
    /** POST /api/v1/activity/{id}/messages; preserve native fields. */
    readonly "sendActivityMessage": IntervalsWireNewMsg;
    /** GET /api/v1/activity/{id}/file; preserve native fields. */
    readonly "downloadActivityFile": unknown;
    /** POST /api/v1/activity/{id}/file; preserve native fields. */
    readonly "replaceActivityFile": IntervalsWireReplaceFileResponse;
    /** GET /api/v1/shared-event/{id}; preserve native fields. */
    readonly "getSharedEvent": IntervalsWireWithCourses;
    /** GET /api/v1/pace_distances; preserve native fields. */
    readonly "listPaceDistances": IntervalsWirePaceDistancesDTO;
    /** GET /api/v1/chats/{id}/messages; preserve native fields. */
    readonly "listMessages": readonly (IntervalsWireMessage)[];
    /** GET /api/v1/chats/{id}; preserve native fields. */
    readonly "showChat": IntervalsWireChat;
    /** GET /api/v1/athletes; preserve native fields. */
    readonly "listAthletes": readonly (IntervalsWireAthleteWithTags)[];
    /** GET /api/v1/athlete/{id}/workouts.zip; preserve native fields. */
    readonly "downloadWorkouts": unknown;
    /** GET /api/v1/athlete/{id}/workout-tags; preserve native fields. */
    readonly "listTags": readonly (string)[];
    /** GET /api/v1/athlete/{id}/wellness{ext}; preserve native fields. */
    readonly "listWellnessRecords": readonly (IntervalsWireWellness)[];
    /** GET /api/v1/athlete/{id}/weather-forecast; preserve native fields. */
    readonly "getForecast": IntervalsWireWeatherDTO;
    /** GET /api/v1/athlete/{id}/settings/{deviceClass}; preserve native fields. */
    readonly "getSettings": {
        readonly [field: string]: {
            readonly [field: string]: unknown;
        };
    };
    /** GET /api/v1/athlete/{id}/routes/{route_id}/similarity/{other_id}; preserve native fields. */
    readonly "checkMerge": IntervalsWireRouteSimilarity;
    /** GET /api/v1/athlete/{id}/routes; preserve native fields. */
    readonly "listAthleteRoutes": readonly (IntervalsWireWithCount)[];
    /** GET /api/v1/athlete/{id}/profile; preserve native fields. */
    readonly "getAthleteProfile": IntervalsWireAthleteProfile;
    /** GET /api/v1/athlete/{id}/power-hr-curve; preserve native fields. */
    readonly "getPowerHRCurve": IntervalsWirePowerHRCurve;
    /** GET /api/v1/athlete/{id}/power-curves{ext}; preserve native fields. */
    readonly "listAthletePowerCurves": IntervalsWireDataCurveSetPowerCurve;
    /** GET /api/v1/athlete/{id}/pace-curves{ext}; preserve native fields. */
    readonly "listAthletePaceCurves": IntervalsWireDataCurveSetPaceCurve;
    /** GET /api/v1/athlete/{id}/mmp-model; preserve native fields. */
    readonly "getAthleteMMPModel": IntervalsWirePowerModel;
    /** GET /api/v1/athlete/{id}/hr-curves{ext}; preserve native fields. */
    readonly "listAthleteHRCurves": IntervalsWireDataCurveSetHRCurve;
    /** GET /api/v1/athlete/{id}/groups; preserve native fields. */
    readonly "listGroups": readonly (IntervalsWireChat)[];
    /** GET /api/v1/athlete/{id}/gear{ext}; preserve native fields. */
    readonly "listGear": readonly (IntervalsWireGear)[];
    /** GET /api/v1/athlete/{id}/gear/{gearId}/calc; preserve native fields. */
    readonly "calcDistanceEtc": IntervalsWireGearStats;
    /** GET /api/v1/athlete/{id}/fitness-model-events; preserve native fields. */
    readonly "listFitnessModelEvents": readonly (IntervalsWireEvent)[];
    /** GET /api/v1/athlete/{id}/events/{eventId}/download{ext}; preserve native fields. */
    readonly "downloadWorkout_1": unknown;
    /** GET /api/v1/athlete/{id}/event-tags; preserve native fields. */
    readonly "listTags_1": readonly (string)[];
    /** GET /api/v1/athlete/{id}/connections; preserve native fields. */
    readonly "getAthleteConnections": IntervalsWireAthleteConnections;
    /** GET /api/v1/athlete/{id}/chats; preserve native fields. */
    readonly "listChats": readonly (IntervalsWireChat)[];
    /** GET /api/v1/athlete/{id}/athlete-summary{ext}; preserve native fields. */
    readonly "getAthleteSummary": readonly (IntervalsWireSummaryWithCats)[];
    /** GET /api/v1/athlete/{id}/activity-tags; preserve native fields. */
    readonly "listTags_2": readonly (string)[];
    /** GET /api/v1/athlete/{id}/activity-power-curves{ext}; preserve native fields. */
    readonly "listActivityPowerCurves": IntervalsWireActivityPowerCurvePayload;
    /** GET /api/v1/athlete/{id}/activity-pace-curves{ext}; preserve native fields. */
    readonly "listActivityPaceCurves": unknown;
    /** GET /api/v1/athlete/{id}/activity-hr-curves{ext}; preserve native fields. */
    readonly "listActivityHRCurves": IntervalsWireActivityHRCurvePayload;
    /** GET /api/v1/athlete/{id}/activities/search-full; preserve native fields. */
    readonly "searchForActivitiesFull": readonly (IntervalsWireActivity)[];
    /** GET /api/v1/athlete/{id}/activities/search; preserve native fields. */
    readonly "searchForActivities": readonly (IntervalsWireActivitySearchResult)[];
    /** GET /api/v1/athlete/{id}/activities/interval-search; preserve native fields. */
    readonly "searchForIntervals": readonly (IntervalsWireActivity)[];
    /** GET /api/v1/athlete/{id}/activities.csv; preserve native fields. */
    readonly "downloadActivitiesAsCSV": unknown;
    /** GET /api/v1/athlete/{id}/activities-around; preserve native fields. */
    readonly "listActivitiesAround": readonly (IntervalsWireActivity)[];
    /** GET /api/v1/athlete/{athleteId}/sport-settings/{id}/pace_distances; preserve native fields. */
    readonly "listPaceDistancesForSport": IntervalsWirePaceDistancesDTO;
    /** GET /api/v1/athlete/{athleteId}/sport-settings/{id}/matching-activities; preserve native fields. */
    readonly "listMatchingActivities": readonly (IntervalsWireActivitySearchResult)[];
    /** GET /api/v1/athlete/{athleteId}/activities/{ids}; preserve native fields. */
    readonly "getActivities": readonly (IntervalsWireActivity)[];
    /** GET /api/v1/activity/{id}/weather-summary; preserve native fields. */
    readonly "getActivityWeatherSummary": IntervalsWireActivityWeatherSummary;
    /** GET /api/v1/activity/{id}/time-at-hr; preserve native fields. */
    readonly "getTimeAtHR": IntervalsWirePlot;
    /** GET /api/v1/activity/{id}/streams{ext}; preserve native fields. */
    readonly "getActivityStreams": readonly (IntervalsWireActivityStream)[];
    /** GET /api/v1/activity/{id}/segments; preserve native fields. */
    readonly "getActivitySegments": readonly (IntervalsWireIcuSegment)[];
    /** GET /api/v1/activity/{id}/power-vs-hr{ext}; preserve native fields. */
    readonly "getPowerVsHR": IntervalsWirePowerVsHRPlot;
    /** GET /api/v1/activity/{id}/power-spike-model; preserve native fields. */
    readonly "getActivityPowerSpikeModel": IntervalsWirePowerModel;
    /** GET /api/v1/activity/{id}/power-histogram; preserve native fields. */
    readonly "getPowerHistogram": readonly (IntervalsWireBucket)[];
    /** GET /api/v1/activity/{id}/power-curve{ext}; preserve native fields. */
    readonly "getActivityPowerCurve": IntervalsWirePowerCurve;
    /** GET /api/v1/activity/{id}/power-curves{ext}; preserve native fields. */
    readonly "listActivityPowerCurves_1": readonly (IntervalsWirePowerCurve)[];
    /** GET /api/v1/activity/{id}/pace-histogram; preserve native fields. */
    readonly "getPaceHistogram": readonly (IntervalsWireBucket)[];
    /** GET /api/v1/activity/{id}/pace-curve{ext}; preserve native fields. */
    readonly "getActivityPaceCurve": IntervalsWirePaceCurve;
    /** GET /api/v1/activity/{id}/map; preserve native fields. */
    readonly "getActivityMap": IntervalsWireMapData;
    /** GET /api/v1/activity/{id}/interval-stats; preserve native fields. */
    readonly "getIntervalStats": IntervalsWireInterval;
    /** GET /api/v1/activity/{id}/hr-load-model; preserve native fields. */
    readonly "getHRTrainingLoadModel": IntervalsWireHRLoadModel;
    /** GET /api/v1/activity/{id}/hr-histogram; preserve native fields. */
    readonly "getHRHistogram": readonly (IntervalsWireBucket)[];
    /** GET /api/v1/activity/{id}/hr-curve{ext}; preserve native fields. */
    readonly "getActivityHRCurve": IntervalsWireHRCurve;
    /** GET /api/v1/activity/{id}/gpx-file; preserve native fields. */
    readonly "downloadActivityGpxFile": unknown;
    /** GET /api/v1/activity/{id}/gap-histogram; preserve native fields. */
    readonly "getGapHistogram": readonly (IntervalsWireBucket)[];
    /** GET /api/v1/activity/{id}/fit-file; preserve native fields. */
    readonly "downloadActivityFitFile": unknown;
    /** GET /api/v1/activity/{id}/best-efforts; preserve native fields. */
    readonly "findBestEfforts": IntervalsWireBestEfforts;
    /** GET /api/v1/athlete/{id}/events{format}; preserve native fields. */
    readonly "listEvents": readonly (IntervalsWireEvent)[];
    /** DELETE /api/v1/disconnect-app; preserve native fields. */
    readonly "disconnectApp": unknown;
    /** DELETE /api/v1/activity/{id}/tombstone; preserve native fields. */
    readonly "deleteTombstone": unknown;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface IntervalsWireGetResponses {
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/workouts/{workoutId}": IntervalsWireResponses["showWorkout"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/wellness/{date}": IntervalsWireResponses["getRecord"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/weather-config": IntervalsWireResponses["getWeatherConfig"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/training-plan": IntervalsWireResponses["getAthleteTrainingPlan"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/routes/{route_id}": IntervalsWireResponses["getAthleteRoute"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/folders/{folderId}/shared-with": IntervalsWireResponses["listFolderSharedWith"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/events/{eventId}": IntervalsWireResponses["showEvent"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/custom-item/{itemId}": IntervalsWireResponses["getCustomItem"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}": IntervalsWireResponses["getAthlete"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{athleteId}/sport-settings/{id}": IntervalsWireResponses["getSettings_1"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{athleteId}/sport-settings": IntervalsWireResponses["listSettings"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/intervals": IntervalsWireResponses["getIntervals"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}": IntervalsWireResponses["getActivity"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/workouts": IntervalsWireResponses["listWorkouts"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/folders": IntervalsWireResponses["listFolders"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/custom-item": IntervalsWireResponses["listCustomItems"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities": IntervalsWireResponses["listActivities"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/messages": IntervalsWireResponses["listActivityMessages"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/file": IntervalsWireResponses["downloadActivityFile"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/shared-event/{id}": IntervalsWireResponses["getSharedEvent"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/pace_distances": IntervalsWireResponses["listPaceDistances"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/chats/{id}/messages": IntervalsWireResponses["listMessages"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/chats/{id}": IntervalsWireResponses["showChat"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athletes": IntervalsWireResponses["listAthletes"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/workouts.zip": IntervalsWireResponses["downloadWorkouts"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/workout-tags": IntervalsWireResponses["listTags"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/wellness{ext}": IntervalsWireResponses["listWellnessRecords"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/weather-forecast": IntervalsWireResponses["getForecast"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/settings/{deviceClass}": IntervalsWireResponses["getSettings"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/routes/{route_id}/similarity/{other_id}": IntervalsWireResponses["checkMerge"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/routes": IntervalsWireResponses["listAthleteRoutes"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/profile": IntervalsWireResponses["getAthleteProfile"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/power-hr-curve": IntervalsWireResponses["getPowerHRCurve"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/power-curves{ext}": IntervalsWireResponses["listAthletePowerCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/pace-curves{ext}": IntervalsWireResponses["listAthletePaceCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/mmp-model": IntervalsWireResponses["getAthleteMMPModel"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/hr-curves{ext}": IntervalsWireResponses["listAthleteHRCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/groups": IntervalsWireResponses["listGroups"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/gear{ext}": IntervalsWireResponses["listGear"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/gear/{gearId}/calc": IntervalsWireResponses["calcDistanceEtc"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/fitness-model-events": IntervalsWireResponses["listFitnessModelEvents"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/events/{eventId}/download{ext}": IntervalsWireResponses["downloadWorkout_1"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/event-tags": IntervalsWireResponses["listTags_1"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/connections": IntervalsWireResponses["getAthleteConnections"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/chats": IntervalsWireResponses["listChats"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/athlete-summary{ext}": IntervalsWireResponses["getAthleteSummary"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activity-tags": IntervalsWireResponses["listTags_2"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activity-power-curves{ext}": IntervalsWireResponses["listActivityPowerCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activity-pace-curves{ext}": IntervalsWireResponses["listActivityPaceCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activity-hr-curves{ext}": IntervalsWireResponses["listActivityHRCurves"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities/search-full": IntervalsWireResponses["searchForActivitiesFull"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities/search": IntervalsWireResponses["searchForActivities"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities/interval-search": IntervalsWireResponses["searchForIntervals"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities.csv": IntervalsWireResponses["downloadActivitiesAsCSV"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/activities-around": IntervalsWireResponses["listActivitiesAround"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{athleteId}/sport-settings/{id}/pace_distances": IntervalsWireResponses["listPaceDistancesForSport"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{athleteId}/sport-settings/{id}/matching-activities": IntervalsWireResponses["listMatchingActivities"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{athleteId}/activities/{ids}": IntervalsWireResponses["getActivities"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/weather-summary": IntervalsWireResponses["getActivityWeatherSummary"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/time-at-hr": IntervalsWireResponses["getTimeAtHR"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/streams{ext}": IntervalsWireResponses["getActivityStreams"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/segments": IntervalsWireResponses["getActivitySegments"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/power-vs-hr{ext}": IntervalsWireResponses["getPowerVsHR"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/power-spike-model": IntervalsWireResponses["getActivityPowerSpikeModel"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/power-histogram": IntervalsWireResponses["getPowerHistogram"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/power-curve{ext}": IntervalsWireResponses["getActivityPowerCurve"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/power-curves{ext}": IntervalsWireResponses["listActivityPowerCurves_1"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/pace-histogram": IntervalsWireResponses["getPaceHistogram"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/pace-curve{ext}": IntervalsWireResponses["getActivityPaceCurve"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/map": IntervalsWireResponses["getActivityMap"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/interval-stats": IntervalsWireResponses["getIntervalStats"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/hr-load-model": IntervalsWireResponses["getHRTrainingLoadModel"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/hr-histogram": IntervalsWireResponses["getHRHistogram"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/hr-curve{ext}": IntervalsWireResponses["getActivityHRCurve"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/gpx-file": IntervalsWireResponses["downloadActivityGpxFile"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/gap-histogram": IntervalsWireResponses["getGapHistogram"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/fit-file": IntervalsWireResponses["downloadActivityFitFile"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/activity/{id}/best-efforts": IntervalsWireResponses["findBestEfforts"];
    /** @see https://intervals.icu/api-docs.html */
    readonly "/api/v1/athlete/{id}/events{format}": IntervalsWireResponses["listEvents"];
}
