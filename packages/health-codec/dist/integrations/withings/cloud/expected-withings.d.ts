/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developer.withings.com/api-reference/

 */
/** Native schema activity_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWireactivity_object = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Native brand field; preserve its source meaning. */
    readonly "brand"?: number | `${bigint}`;
    /** Native is tracker field; preserve its source meaning. */
    readonly "is_tracker"?: boolean;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Documented units/context: bpm. */
    readonly "model"?: string;
    /** Documented units/context: bpm. */
    readonly "modelid"?: number | `${bigint}`;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: number | `${bigint}`;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: number;
    /** Native elevation field; preserve its source meaning. */
    readonly "elevation"?: number;
    /** Documented units/context: second. */
    readonly "soft"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "moderate"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "intense"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "active"?: number | `${bigint}`;
    /** Native calories field; preserve its source meaning. */
    readonly "calories"?: number;
    /** Native totalcalories field; preserve its source meaning. */
    readonly "totalcalories"?: number;
    /** Documented units/context: minute. */
    readonly "hr_average"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "hr_min"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "hr_max"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "hr_zone_0"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "hr_zone_1"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "hr_zone_2"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "hr_zone_3"?: number | `${bigint}`;
};
/** Native schema measuregrp_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiremeasuregrp_object = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "grpid"?: number | `${bigint}`;
    /** Native attrib field; preserve its source meaning. */
    readonly "attrib"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: number | `${bigint}`;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Native measures field; preserve its source meaning. */
    readonly "measures"?: readonly (WithingsWiremeasure_object)[];
    /** Documented units/context: bpm. */
    readonly "model"?: string;
    /** Documented units/context: bpm. */
    readonly "model_id"?: number | `${bigint}`;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
};
/** Native schema measure_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiremeasure_object = {
    readonly [field: string]: unknown;
    /** Documented units/context: kilogram. */
    readonly "value"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: number | `${bigint}`;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: number | `${bigint}`;
    /** Native algo field; preserve its source meaning. */
    readonly "algo"?: number | `${bigint}`;
    /** Native fm field; preserve its source meaning. */
    readonly "fm"?: number | `${bigint}`;
    /** Native position field; preserve its source meaning. */
    readonly "position"?: number | `${bigint}`;
};
/** Native schema sleep_summary_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiresleep_summary_object = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native model field; preserve its source meaning. */
    readonly "model"?: number | `${bigint}`;
    /** Native model id field; preserve its source meaning. */
    readonly "model_id"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startdate"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "enddate"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native timestamp representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Native completed field; preserve its source meaning. */
    readonly "completed"?: boolean;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: {
        readonly [field: string]: unknown;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "total_timeinbed"?: number | `${bigint}`;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "total_sleep_time"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "asleepduration"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "lightsleepduration"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "remsleepduration"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "deepsleepduration"?: number | `${bigint}`;
        /** Native sleep efficiency field; preserve its source meaning. */
        readonly "sleep_efficiency"?: number;
        /** Documented units/context: second. */
        readonly "sleep_latency"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "wakeup_latency"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "wakeupduration"?: number | `${bigint}`;
        /** Native wakeupcount field; preserve its source meaning. */
        readonly "wakeupcount"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "waso"?: number | `${bigint}`;
        /** Native nb rem episodes field; preserve its source meaning. */
        readonly "nb_rem_episodes"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "durationtosleep"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "durationtowakeup"?: number | `${bigint}`;
        /** Native out of bed count field; preserve its source meaning. */
        readonly "out_of_bed_count"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_average"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_min"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_max"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "rr_average"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "rr_min"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "rr_max"?: number | `${bigint}`;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "breathing_quality_assessment"?: number | `${bigint}`;
        /** Native breathing disturbances intensity field; preserve its source meaning. */
        readonly "breathing_disturbances_intensity"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "snoring"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "snoringepisodecount"?: number | `${bigint}`;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "sleep_score"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "night_events"?: readonly (unknown)[];
        /** Documented units/context: hour. */
        readonly "apnea_hypopnea_index"?: number | `${bigint}`;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "mvt_score_avg"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "mvt_active_duration"?: number | `${bigint}`;
        /** Native rmssd start avg field; preserve its source meaning. */
        readonly "rmssd_start_avg"?: number;
        /** Native rmssd end avg field; preserve its source meaning. */
        readonly "rmssd_end_avg"?: number;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_wellness_average"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_wellness_min"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_wellness_max"?: number | `${bigint}`;
        /** Documented units/context: hour. */
        readonly "withings_index"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "breathing_sounds"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "breathing_sounds_episode_count"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_average"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_min"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "chest_movement_rate_max"?: number | `${bigint}`;
        /** Native core body temperature min field; preserve its source meaning. */
        readonly "core_body_temperature_min"?: number;
        /** Native core body temperature max field; preserve its source meaning. */
        readonly "core_body_temperature_max"?: number;
        /** Native core body temperature avg field; preserve its source meaning. */
        readonly "core_body_temperature_avg"?: number;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "core_body_temperature_status"?: string;
    };
};
/** Native schema workout_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWireworkout_object = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Documented units/context: bpm. */
    readonly "model"?: number | `${bigint}`;
    /** Native attrib field; preserve its source meaning. */
    readonly "attrib"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startdate"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "enddate"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: {
        readonly [field: string]: unknown;
        /** Documented units/context: second. */
        readonly "algo_pause_duration"?: number | `${bigint}`;
        /** Native calories field; preserve its source meaning. */
        readonly "calories"?: number | `${bigint}`;
        /** Native core body temperature avg field; preserve its source meaning. */
        readonly "core_body_temperature_avg"?: number | `${bigint}`;
        /** Native core body temperature max field; preserve its source meaning. */
        readonly "core_body_temperature_max"?: number | `${bigint}`;
        /** Native core body temperature min field; preserve its source meaning. */
        readonly "core_body_temperature_min"?: number | `${bigint}`;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "core_body_temperature_status"?: number | `${bigint}`;
        /** Native distance field; preserve its source meaning. */
        readonly "distance"?: number | `${bigint}`;
        /** Native elevation field; preserve its source meaning. */
        readonly "elevation"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_average"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_max"?: number | `${bigint}`;
        /** Documented units/context: minute. */
        readonly "hr_min"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "hr_zone_0"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "hr_zone_1"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "hr_zone_2"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "hr_zone_3"?: number | `${bigint}`;
        /** Native intensity field; preserve its source meaning. */
        readonly "intensity"?: number | `${bigint}`;
        /** Native manual calories field; preserve its source meaning. */
        readonly "manual_calories"?: number | `${bigint}`;
        /** Native manual distance field; preserve its source meaning. */
        readonly "manual_distance"?: number | `${bigint}`;
        /** Native manual intensity field; preserve its source meaning. */
        readonly "manual_intensity"?: number | `${bigint}`;
        /** Documented units/context: second. */
        readonly "pause_duration"?: number | `${bigint}`;
        /** Native pool laps field; preserve its source meaning. */
        readonly "pool_laps"?: number | `${bigint}`;
        /** Native pool length field; preserve its source meaning. */
        readonly "pool_length"?: number | `${bigint}`;
        /** Documented units/context: percent. */
        readonly "spo2_average"?: number | `${bigint}`;
        /** Native steps field; preserve its source meaning. */
        readonly "steps"?: number | `${bigint}`;
        /** Native strokes field; preserve its source meaning. */
        readonly "strokes"?: number | `${bigint}`;
    };
};
/** Native schema notify_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWirenotify_object = {
    readonly [field: string]: unknown;
    /** Native appli field; preserve its source meaning. */
    readonly "appli"?: number | `${bigint}`;
    /** Native callbackurl field; preserve its source meaning. */
    readonly "callbackurl"?: string;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
};
/** Native schema user_device_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWireuser_device_object = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Documented units/context: bpm. */
    readonly "model"?: string;
    /** Documented units/context: bpm. */
    readonly "model_id"?: number | `${bigint}`;
    /** Native battery field; preserve its source meaning. */
    readonly "battery"?: string;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Native mac address field; preserve its source meaning. */
    readonly "mac_address"?: string;
    /** Native fw field; preserve its source meaning. */
    readonly "fw"?: string;
    /** Native network field; preserve its source meaning. */
    readonly "network"?: string;
    /** Native last used network field; preserve its source meaning. */
    readonly "last_used_network"?: string;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "first_session_date"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "last_session_date"?: number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sim_status"?: string;
};
/** Native schema user_device_mac_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWireuser_device_mac_object = {
    readonly [field: string]: unknown;
    /** Native mac address field; preserve its source meaning. */
    readonly "mac_address"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Documented units/context: bpm. */
    readonly "model"?: string;
    /** Documented units/context: bpm. */
    readonly "model_id"?: number | `${bigint}`;
    /** Native battery field; preserve its source meaning. */
    readonly "battery"?: string;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "last_session_date"?: number | `${bigint}`;
    /** Native serial number field; preserve its source meaning. */
    readonly "serial_number"?: string;
};
/** Native schema device_feature_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredevice_feature_object = {
    readonly [field: string]: unknown;
    /** Native feature name field; preserve its source meaning. */
    readonly "feature_name"?: string;
    /** Native active field; preserve its source meaning. */
    readonly "active"?: boolean;
};
/** Native schema heart_measurement_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWireheart_measurement_object = {
    readonly [field: string]: unknown;
    /** Native deviceid field; preserve its source meaning. */
    readonly "deviceid"?: string;
    /** Documented units/context: bpm. */
    readonly "model"?: number | `${bigint}`;
    /** Native ecg field; preserve its source meaning. */
    readonly "ecg"?: {
        readonly [field: string]: unknown;
        /** Native signalid field; preserve its source meaning. */
        readonly "signalid"?: number | `${bigint}`;
        /** Native afib field; preserve its source meaning. */
        readonly "afib"?: number | `${bigint}`;
    };
    /** Native bloodpressure field; preserve its source meaning. */
    readonly "bloodpressure"?: {
        readonly [field: string]: unknown;
        /** Native diastole field; preserve its source meaning. */
        readonly "diastole"?: number | `${bigint}`;
        /** Native systole field; preserve its source meaning. */
        readonly "systole"?: number | `${bigint}`;
    };
    /** Native stetho field; preserve its source meaning. */
    readonly "stetho"?: {
        readonly [field: string]: unknown;
        /** Native signalid field; preserve its source meaning. */
        readonly "signalid"?: number | `${bigint}`;
        /** Native vhd field; preserve its source meaning. */
        readonly "vhd"?: number | `${bigint}`;
    };
    /** Native heart rate field; preserve its source meaning. */
    readonly "heart_rate"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
};
/** Native schema stetho_measurement_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWirestetho_measurement_object = {
    readonly [field: string]: unknown;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Native signalid field; preserve its source meaning. */
    readonly "signalid"?: number | `${bigint}`;
    /** Native vhd field; preserve its source meaning. */
    readonly "vhd"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
};
/** Native schema dropshipment_create_order_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredropshipment_create_order_object = {
    readonly [field: string]: unknown;
    /** Native order id field; preserve its source meaning. */
    readonly "order_id"?: string;
    /** Native customer ref id field; preserve its source meaning. */
    readonly "customer_ref_id"?: string;
    /** Native dropshipmentorderid field; preserve its source meaning. */
    readonly "dropshipmentorderid"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native products field; preserve its source meaning. */
    readonly "products"?: readonly (WithingsWiredropshipment_create_order_product_object)[];
};
/** Native schema dropshipment_get_order_status_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredropshipment_get_order_status_object = {
    readonly [field: string]: unknown;
    /** Native order id field; preserve its source meaning. */
    readonly "order_id"?: string;
    /** Native customer ref id field; preserve its source meaning. */
    readonly "customer_ref_id"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native products field; preserve its source meaning. */
    readonly "products"?: readonly (WithingsWiredropshipment_get_order_status_product_object)[];
    /** Native carrier field; preserve its source meaning. */
    readonly "carrier"?: string;
    /** Native carrier service field; preserve its source meaning. */
    readonly "carrier_service"?: string;
    /** Native tracking number field; preserve its source meaning. */
    readonly "tracking_number"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "parcel_status"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "ship_date"?: string;
    /** Native is replacement field; preserve its source meaning. */
    readonly "is_replacement"?: boolean;
    /** Native original customer ref field; preserve its source meaning. */
    readonly "original_customer_ref"?: string;
};
/** Native schema dropshipment_create_order_product_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredropshipment_create_order_product_object = {
    readonly [field: string]: unknown;
    /** Native ean field; preserve its source meaning. */
    readonly "ean"?: string;
    /** Native partner ref field; preserve its source meaning. */
    readonly "partner_ref"?: string;
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: number | `${bigint}`;
};
/** Native schema dropshipment_get_order_status_product_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredropshipment_get_order_status_product_object = {
    readonly [field: string]: unknown;
    /** Native ean field; preserve its source meaning. */
    readonly "ean"?: string;
    /** Native partner ref field; preserve its source meaning. */
    readonly "partner_ref"?: string;
    /** Native devices field; preserve its source meaning. */
    readonly "devices"?: readonly (WithingsWiredropshipment_get_order_status_product_device_object)[];
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: number | `${bigint}`;
    /** Native mac addresses field; preserve its source meaning. */
    readonly "mac_addresses"?: readonly (unknown)[];
    /** Native hash deviceids field; preserve its source meaning. */
    readonly "hash_deviceids"?: readonly (unknown)[];
    /** Native serial numbers field; preserve its source meaning. */
    readonly "serial_numbers"?: readonly (unknown)[];
};
/** Native schema dropshipment_get_order_status_product_device_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWiredropshipment_get_order_status_product_device_object = {
    readonly [field: string]: unknown;
    /** Native serial number field; preserve its source meaning. */
    readonly "serial_number"?: string;
    /** Native mac address field; preserve its source meaning. */
    readonly "mac_address"?: string;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Documented units/context: bpm. */
    readonly "model"?: string;
    /** Documented units/context: bpm. */
    readonly "model_id"?: number | `${bigint}`;
};
/** Native schema lastupdate_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWirelastupdate_object = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "measure"?: number | `${bigint}`;
};
/** Native schema rawdata_get_rawdata_object. @see https://developer.withings.com/api-reference/ */
export type WithingsWirerawdata_get_rawdata_object = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: string;
    /** Native hash deviceid field; preserve its source meaning. */
    readonly "hash_deviceid"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: number | `${bigint}`;
    /** Native format version field; preserve its source meaning. */
    readonly "format_version"?: number | `${bigint}`;
    /** Native firmware version field; preserve its source meaning. */
    readonly "firmware_version"?: number | `${bigint}`;
    /** Native sensor name field; preserve its source meaning. */
    readonly "sensor_name"?: string;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startdate"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "enddate"?: number | `${bigint}`;
};
/** Native schema nudge. @see https://developer.withings.com/api-reference/ */
export type WithingsWirenudge = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native iconids field; preserve its source meaning. */
    readonly "iconids"?: unknown;
    /** Native content field; preserve its source meaning. */
    readonly "content"?: unknown;
    /** Native campaignids field; preserve its source meaning. */
    readonly "campaignids"?: unknown;
    /** Native model field; preserve its source meaning. */
    readonly "model"?: number | `${bigint}`;
    /** Native position field; preserve its source meaning. */
    readonly "position"?: string;
    /** Native timestamp representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
};
/** Native schema nudge_campaign. @see https://developer.withings.com/api-reference/ */
export type WithingsWirenudge_campaign = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native nudgeid field; preserve its source meaning. */
    readonly "nudgeid"?: number | `${bigint}`;
    /** Native max display count field; preserve its source meaning. */
    readonly "max_display_count"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startdate"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "enddate"?: number | `${bigint}`;
    /** Native user count field; preserve its source meaning. */
    readonly "user_count"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
};
/** Native schema user_campaign. @see https://developer.withings.com/api-reference/ */
export type WithingsWireuser_campaign = {
    readonly [field: string]: unknown;
    /** Native userid field; preserve its source meaning. */
    readonly "userid"?: number | `${bigint}`;
    /** Native campaignid field; preserve its source meaning. */
    readonly "campaignid"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "completion_date"?: number | `${bigint}`;
    /** Native display count field; preserve its source meaning. */
    readonly "display_count"?: number | `${bigint}`;
    /** Native deliver count field; preserve its source meaning. */
    readonly "deliver_count"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native timestamp representation. */
    readonly "modified"?: number | `${bigint}`;
};
/** Native schema user_add_to_rpm_external_ids. @see https://developer.withings.com/api-reference/ */
export type WithingsWireuser_add_to_rpm_external_ids = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native identifier field; preserve its source meaning. */
    readonly "identifier"?: string;
};
/** Native schema survey_list_users. @see https://developer.withings.com/api-reference/ */
export type WithingsWiresurvey_list_users = {
    readonly [field: string]: unknown;
    /** Native userid field; preserve its source meaning. */
    readonly "userid"?: number | `${bigint}`;
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "activation_date"?: number | `${bigint}`;
};
/** Native schema survey_list. @see https://developer.withings.com/api-reference/ */
export type WithingsWiresurvey_list = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native trigger type field; preserve its source meaning. */
    readonly "trigger_type"?: number | `${bigint}`;
    /** Native trigger conditions field; preserve its source meaning. */
    readonly "trigger_conditions"?: readonly (unknown)[];
    /** Native category field; preserve its source meaning. */
    readonly "category"?: number | `${bigint}`;
    /** Native answers type field; preserve its source meaning. */
    readonly "answers_type"?: number | `${bigint}`;
};
/** Native schema answers_list. @see https://developer.withings.com/api-reference/ */
export type WithingsWireanswers_list = {
    readonly [field: string]: unknown;
    /** Native surveyid field; preserve its source meaning. */
    readonly "surveyid"?: number | `${bigint}`;
    /** Native grpid field; preserve its source meaning. */
    readonly "grpid"?: number | `${bigint}`;
    /** Native answers field; preserve its source meaning. */
    readonly "answers"?: readonly (unknown)[];
    /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
};
/** Native schema TokenRequestWithSignature. @see https://developer.withings.com/api-reference/ */
export type WithingsWireTokenRequestWithSignature = {
    readonly [field: string]: unknown;
    /** Native action field; preserve its source meaning. */
    readonly "action": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native nonce field; preserve its source meaning. */
    readonly "nonce": string;
    /** Native signature field; preserve its source meaning. */
    readonly "signature": string;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "authorization_code" | (string & {});
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Native redirect uri field; preserve its source meaning. */
    readonly "redirect_uri": string;
};
/** Native schema TokenRequestWithClientSecret. @see https://developer.withings.com/api-reference/ */
export type WithingsWireTokenRequestWithClientSecret = {
    readonly [field: string]: unknown;
    /** Native action field; preserve its source meaning. */
    readonly "action": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native client secret field; preserve its source meaning. */
    readonly "client_secret": string;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "authorization_code" | (string & {});
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Native redirect uri field; preserve its source meaning. */
    readonly "redirect_uri": string;
};
/** Native schema TokenRequestRefreshWithSignature. @see https://developer.withings.com/api-reference/ */
export type WithingsWireTokenRequestRefreshWithSignature = {
    readonly [field: string]: unknown;
    /** Native action field; preserve its source meaning. */
    readonly "action": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native nonce field; preserve its source meaning. */
    readonly "nonce": string;
    /** Native signature field; preserve its source meaning. */
    readonly "signature": string;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "refresh_token" | (string & {});
    /** Native refresh token field; preserve its source meaning. */
    readonly "refresh_token": string;
};
/** Native schema TokenRequestRefreshWithClientSecret. @see https://developer.withings.com/api-reference/ */
export type WithingsWireTokenRequestRefreshWithClientSecret = {
    readonly [field: string]: unknown;
    /** Native action field; preserve its source meaning. */
    readonly "action": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native client secret field; preserve its source meaning. */
    readonly "client_secret": string;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "refresh_token" | (string & {});
    /** Native refresh token field; preserve its source meaning. */
    readonly "refresh_token": string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface WithingsWireModels {
    readonly "activity_object": WithingsWireactivity_object;
    readonly "measuregrp_object": WithingsWiremeasuregrp_object;
    readonly "measure_object": WithingsWiremeasure_object;
    readonly "sleep_summary_object": WithingsWiresleep_summary_object;
    readonly "workout_object": WithingsWireworkout_object;
    readonly "notify_object": WithingsWirenotify_object;
    readonly "user_device_object": WithingsWireuser_device_object;
    readonly "user_device_mac_object": WithingsWireuser_device_mac_object;
    readonly "device_feature_object": WithingsWiredevice_feature_object;
    readonly "heart_measurement_object": WithingsWireheart_measurement_object;
    readonly "stetho_measurement_object": WithingsWirestetho_measurement_object;
    readonly "dropshipment_create_order_object": WithingsWiredropshipment_create_order_object;
    readonly "dropshipment_get_order_status_object": WithingsWiredropshipment_get_order_status_object;
    readonly "dropshipment_create_order_product_object": WithingsWiredropshipment_create_order_product_object;
    readonly "dropshipment_get_order_status_product_object": WithingsWiredropshipment_get_order_status_product_object;
    readonly "dropshipment_get_order_status_product_device_object": WithingsWiredropshipment_get_order_status_product_device_object;
    readonly "lastupdate_object": WithingsWirelastupdate_object;
    readonly "rawdata_get_rawdata_object": WithingsWirerawdata_get_rawdata_object;
    readonly "nudge": WithingsWirenudge;
    readonly "nudge_campaign": WithingsWirenudge_campaign;
    readonly "user_campaign": WithingsWireuser_campaign;
    readonly "user_add_to_rpm_external_ids": WithingsWireuser_add_to_rpm_external_ids;
    readonly "survey_list_users": WithingsWiresurvey_list_users;
    readonly "survey_list": WithingsWiresurvey_list;
    readonly "answers_list": WithingsWireanswers_list;
    readonly "TokenRequestWithSignature": WithingsWireTokenRequestWithSignature;
    readonly "TokenRequestWithClientSecret": WithingsWireTokenRequestWithClientSecret;
    readonly "TokenRequestRefreshWithSignature": WithingsWireTokenRequestRefreshWithSignature;
    readonly "TokenRequestRefreshWithClientSecret": WithingsWireTokenRequestRefreshWithClientSecret;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface WithingsWireResponses {
    /** GET https://account.withings.com/oauth2_user/authorize2; preserve native fields. */
    readonly "oauth2-authorize": unknown;
    /** POST https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-getaccesstoken": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native userid field; preserve its source meaning. */
            readonly "userid"?: number | `${bigint}`;
            /** Native access token field; preserve its source meaning. */
            readonly "access_token"?: string;
            /** Native refresh token field; preserve its source meaning. */
            readonly "refresh_token"?: string;
            /** Documented units/context: second. */
            readonly "expires_in"?: number | `${bigint}`;
            /** Native scope field; preserve its source meaning. */
            readonly "scope"?: string;
            /** Native csrf token field; preserve its source meaning. */
            readonly "csrf_token"?: string;
            /** Native token type field; preserve its source meaning. */
            readonly "token_type"?: string;
        };
    };
    /** POST   https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-recoverauthorizationcode": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native user field; preserve its source meaning. */
            readonly "user"?: {
                readonly [field: string]: unknown;
                /** Native code field; preserve its source meaning. */
                readonly "code"?: string;
            };
        };
    };
    /** POST    https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-listusers": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native hash userid field; preserve its source meaning. */
            readonly "hash_userid"?: string;
            /** Native userid field; preserve its source meaning. */
            readonly "userid"?: number | `${bigint}`;
            /** Native email field; preserve its source meaning. */
            readonly "email"?: string;
            /** Native fully owned field; preserve its source meaning. */
            readonly "fully_owned"?: boolean;
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST     https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-revoke": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST      https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-getdemoaccess": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native access token field; preserve its source meaning. */
            readonly "access_token"?: string;
            /** Native refresh token field; preserve its source meaning. */
            readonly "refresh_token"?: string;
            /** Documented units/context: second. */
            readonly "expires_in"?: number | `${bigint}`;
        };
    };
    /** POST       https://wbsapi.withings.net/v2/oauth2; preserve native fields. */
    readonly "oauth2-createclient": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native client id field; preserve its source meaning. */
            readonly "client_id"?: string;
            /** Native client secret field; preserve its source meaning. */
            readonly "client_secret"?: string;
            /** Native name field; preserve its source meaning. */
            readonly "name"?: string;
            /** Native desc field; preserve its source meaning. */
            readonly "desc"?: string;
            /** Native img field; preserve its source meaning. */
            readonly "img"?: string;
            /** Native is restricted field; preserve its source meaning. */
            readonly "is_restricted"?: boolean;
            /** Native organization id field; preserve its source meaning. */
            readonly "organization_id"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/measure; preserve native fields. */
    readonly "measure-getmeas": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Preserve the source clock/offset; no UTC or sampling inference. */
            readonly "updatetime"?: string;
            /** Preserve the source clock/offset; no UTC or sampling inference. */
            readonly "timezone"?: string;
            /** Native measuregrps field; preserve its source meaning. */
            readonly "measuregrps"?: readonly (WithingsWiremeasuregrp_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: number | `${bigint}`;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/notify ; preserve native fields. */
    readonly "notify-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native appli field; preserve its source meaning. */
            readonly "appli"?: number | `${bigint}`;
            /** Native callbackurl field; preserve its source meaning. */
            readonly "callbackurl"?: string;
            /** Native comment field; preserve its source meaning. */
            readonly "comment"?: string;
        };
    };
    /** POST https://wbsapi.withings.net/notify  ; preserve native fields. */
    readonly "notify-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native profiles field; preserve its source meaning. */
            readonly "profiles"?: readonly (WithingsWirenotify_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/notify    ; preserve native fields. */
    readonly "notify-revoke": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/notify; preserve native fields. */
    readonly "notify-subscribe": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/notify   ; preserve native fields. */
    readonly "notify-update": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/answers; preserve native fields. */
    readonly "answersv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native answers field; preserve its source meaning. */
            readonly "answers"?: readonly (WithingsWireanswers_list)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/device  ; preserve native fields. */
    readonly "devicev2-disablefeature": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/device ; preserve native fields. */
    readonly "devicev2-enablefeature": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/device; preserve native fields. */
    readonly "devicev2-endpartnerprogram": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Source-defined status/quality/score; not a cross-device clinical scale. */
            readonly "new_sim_status"?: string;
            /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
            readonly "termination_date"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/device   ; preserve native fields. */
    readonly "devicev2-getfeatures": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native features field; preserve its source meaning. */
            readonly "features"?: readonly (WithingsWiredevice_feature_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/dropshipment; preserve native fields. */
    readonly "dropshipmentv2-createorder": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native orders field; preserve its source meaning. */
            readonly "orders"?: readonly (WithingsWiredropshipment_create_order_object)[];
            /** Native dropshipmentorderid field; preserve its source meaning. */
            readonly "dropshipmentorderid"?: string;
            /** Native invalid address customer ref ids field; preserve its source meaning. */
            readonly "invalid_address_customer_ref_ids"?: readonly (string)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/dropshipment ; preserve native fields. */
    readonly "dropshipmentv2-createuserorder": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native user field; preserve its source meaning. */
            readonly "user"?: {
                readonly [field: string]: unknown;
                /** Native code field; preserve its source meaning. */
                readonly "code"?: string;
                /** Native external id field; preserve its source meaning. */
                readonly "external_id"?: string;
            };
            /** Native orders field; preserve its source meaning. */
            readonly "orders"?: readonly (WithingsWiredropshipment_create_order_object)[];
            /** Native dropshipmentorderid field; preserve its source meaning. */
            readonly "dropshipmentorderid"?: string;
            /** Native invalid address customer ref ids field; preserve its source meaning. */
            readonly "invalid_address_customer_ref_ids"?: readonly (string)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/dropshipment   ; preserve native fields. */
    readonly "dropshipmentv2-delete": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/dropshipment  ; preserve native fields. */
    readonly "dropshipmentv2-getorderstatus": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native orders field; preserve its source meaning. */
            readonly "orders"?: readonly (WithingsWiredropshipment_get_order_status_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/dropshipment    ; preserve native fields. */
    readonly "dropshipmentv2-update": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native orders field; preserve its source meaning. */
            readonly "orders"?: readonly (WithingsWiredropshipment_create_order_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/heart ; preserve native fields. */
    readonly "heartv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native signal field; preserve its source meaning. */
            readonly "signal"?: readonly (number | `${bigint}`)[];
            /** Native sampling frequency field; preserve its source meaning. */
            readonly "sampling_frequency"?: number | `${bigint}`;
            /** Native wearposition field; preserve its source meaning. */
            readonly "wearposition"?: number | `${bigint}`;
            /** Documented units/context: bpm. */
            readonly "model"?: number | `${bigint}`;
            /** Native heart rate field; preserve its source meaning. */
            readonly "heart_rate"?: {
                readonly [field: string]: unknown;
                /** Native grpid field; preserve its source meaning. */
                readonly "grpid"?: number | `${bigint}`;
                /** Native value field; preserve its source meaning. */
                readonly "value"?: number | `${bigint}`;
                /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "date"?: number | `${bigint}`;
                /** Native is deleted field; preserve its source meaning. */
                readonly "is_deleted"?: boolean;
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/heart; preserve native fields. */
    readonly "heartv2-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: readonly (WithingsWireheart_measurement_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/measure   ; preserve native fields. */
    readonly "measurev2-confirmuser": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/measure; preserve native fields. */
    readonly "measurev2-getactivity": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native activities field; preserve its source meaning. */
            readonly "activities"?: readonly (WithingsWireactivity_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/measure  ; preserve native fields. */
    readonly "measurev2-getintradayactivity": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: {
                readonly [field: string]: unknown;
                /** Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "$timestamp"?: {
                    readonly [field: string]: unknown;
                    /** Native deviceid field; preserve its source meaning. */
                    readonly "deviceid"?: string;
                    /** Documented units/context: bpm. */
                    readonly "model"?: string;
                    /** Documented units/context: bpm. */
                    readonly "model_id"?: number | `${bigint}`;
                    /** Native steps field; preserve its source meaning. */
                    readonly "steps"?: number | `${bigint}`;
                    /** Native elevation field; preserve its source meaning. */
                    readonly "elevation"?: number;
                    /** Native calories field; preserve its source meaning. */
                    readonly "calories"?: number;
                    /** Native distance field; preserve its source meaning. */
                    readonly "distance"?: number;
                    /** Native stroke field; preserve its source meaning. */
                    readonly "stroke"?: number | `${bigint}`;
                    /** Native pool lap field; preserve its source meaning. */
                    readonly "pool_lap"?: number | `${bigint}`;
                    /** Documented units/context: second. */
                    readonly "duration"?: number | `${bigint}`;
                    /** Native heart rate field; preserve its source meaning. */
                    readonly "heart_rate"?: number | `${bigint}`;
                    /** Native spo2 auto field; preserve its source meaning. */
                    readonly "spo2_auto"?: number;
                    /** Documented units/context: second. */
                    readonly "rmssd"?: number;
                    /** Documented units/context: minute. */
                    readonly "sdnn1"?: number;
                    /** Source-defined status/quality/score; not a cross-device clinical scale. */
                    readonly "hrv_quality"?: number | `${bigint}`;
                    /** Native core body temperature field; preserve its source meaning. */
                    readonly "core_body_temperature"?: number;
                    /** Documented units/context: minute. */
                    readonly "rr"?: number | `${bigint}`;
                    /** Documented units/context: minute. */
                    readonly "chest_movement_rate"?: number | `${bigint}`;
                };
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/measure ; preserve native fields. */
    readonly "measurev2-getworkouts": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: readonly (WithingsWireworkout_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudge  ; preserve native fields. */
    readonly "nudgev2-create": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native nudgeid field; preserve its source meaning. */
            readonly "nudgeid"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudge    ; preserve native fields. */
    readonly "nudgev2-delete": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudge ; preserve native fields. */
    readonly "nudgev2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native nudge field; preserve its source meaning. */
            readonly "nudge"?: {
                readonly [field: string]: unknown;
                /** Native iconids field; preserve its source meaning. */
                readonly "iconids"?: unknown;
                /** Native content field; preserve its source meaning. */
                readonly "content"?: unknown;
                /** Native campaignids field; preserve its source meaning. */
                readonly "campaignids"?: unknown;
                /** Native model field; preserve its source meaning. */
                readonly "model"?: number | `${bigint}`;
                /** Native position field; preserve its source meaning. */
                readonly "position"?: string;
                /** Native timestamp representation. */
                readonly "created"?: number | `${bigint}`;
                /** Native timestamp representation. */
                readonly "modified"?: number | `${bigint}`;
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudge; preserve native fields. */
    readonly "nudgev2-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native nudges field; preserve its source meaning. */
            readonly "nudges"?: readonly (WithingsWirenudge)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudge   ; preserve native fields. */
    readonly "nudgev2-update": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign     ; preserve native fields. */
    readonly "nudgecampaignv2-addusers": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign  ; preserve native fields. */
    readonly "nudgecampaignv2-create": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native campaignid field; preserve its source meaning. */
            readonly "campaignid"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign    ; preserve native fields. */
    readonly "nudgecampaignv2-delete": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign ; preserve native fields. */
    readonly "nudgecampaignv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native campaign field; preserve its source meaning. */
            readonly "campaign"?: {
                readonly [field: string]: unknown;
                /** Native id field; preserve its source meaning. */
                readonly "id"?: number | `${bigint}`;
                /** Native nudgeid field; preserve its source meaning. */
                readonly "nudgeid"?: number | `${bigint}`;
                /** Native max display count field; preserve its source meaning. */
                readonly "max_display_count"?: number | `${bigint}`;
                /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "startdate"?: number | `${bigint}`;
                /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "enddate"?: number | `${bigint}`;
                /** Native user count field; preserve its source meaning. */
                readonly "user_count"?: number | `${bigint}`;
                /** Native timestamp representation. */
                readonly "created"?: number | `${bigint}`;
                /** Native timestamp representation. */
                readonly "modified"?: number | `${bigint}`;
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign; preserve native fields. */
    readonly "nudgecampaignv2-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native campaigns field; preserve its source meaning. */
            readonly "campaigns"?: readonly (WithingsWirenudge_campaign)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign       ; preserve native fields. */
    readonly "nudgecampaignv2-listusers": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native users field; preserve its source meaning. */
            readonly "users"?: readonly (WithingsWireuser_campaign)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign      ; preserve native fields. */
    readonly "nudgecampaignv2-removeusers": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/nudgecampaign   ; preserve native fields. */
    readonly "nudgecampaignv2-update": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/order; preserve native fields. */
    readonly "orderv2-getdetail": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native orders field; preserve its source meaning. */
            readonly "orders"?: readonly (WithingsWiredropshipment_get_order_status_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/rawdata ; preserve native fields. */
    readonly "rawdatav2-activate": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/rawdata  ; preserve native fields. */
    readonly "rawdatav2-deactivate": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/rawdata; preserve native fields. */
    readonly "rawdatav2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native rawdata field; preserve its source meaning. */
            readonly "rawdata"?: readonly (WithingsWirerawdata_get_rawdata_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/signature; preserve native fields. */
    readonly "signaturev2-getnonce": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native nonce field; preserve its source meaning. */
            readonly "nonce"?: string;
        };
    };
    /** POST https://wbsapi.withings.net/v2/sleep; preserve native fields. */
    readonly "sleepv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native model field; preserve its source meaning. */
            readonly "model"?: number | `${bigint}`;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: {
                readonly [field: string]: unknown;
                /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "startdate"?: number | `${bigint}`;
                /** Native timestamp representation. Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "enddate"?: number | `${bigint}`;
                /** Native state field; preserve its source meaning. */
                readonly "state"?: number | `${bigint}`;
                /** Native model field; preserve its source meaning. */
                readonly "model"?: string;
                /** Native model id field; preserve its source meaning. */
                readonly "model_id"?: number | `${bigint}`;
                /** Documented units/context: minute. */
                readonly "hr"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: minute. */
                readonly "rr"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: second. */
                readonly "snoring"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: minute. */
                readonly "sdnn_1"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: second. */
                readonly "rmssd"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Source-defined status/quality/score; not a cross-device clinical scale. */
                readonly "hrv_quality"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: minute. Source-defined status/quality/score; not a cross-device clinical scale. */
                readonly "mvt_score"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: minute. */
                readonly "chest_movement_rate"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: hour. */
                readonly "withings_index"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
                /** Documented units/context: second. */
                readonly "breathing_sounds"?: {
                    readonly [field: string]: unknown;
                    /** Preserve the source clock/offset; no UTC or sampling inference. */
                    readonly "$timestamp"?: number | `${bigint}`;
                };
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/sleep ; preserve native fields. */
    readonly "sleepv2-getsummary": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: readonly (WithingsWiresleep_summary_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/stetho; preserve native fields. */
    readonly "stethov2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native signal field; preserve its source meaning. */
            readonly "signal"?: readonly (number | `${bigint}`)[];
            /** Native frequency field; preserve its source meaning. */
            readonly "frequency"?: number | `${bigint}`;
            /** Native duration field; preserve its source meaning. */
            readonly "duration"?: number | `${bigint}`;
            /** Native format field; preserve its source meaning. */
            readonly "format"?: number | `${bigint}`;
            /** Native size field; preserve its source meaning. */
            readonly "size"?: number | `${bigint}`;
            /** Native resolution field; preserve its source meaning. */
            readonly "resolution"?: number | `${bigint}`;
            /** Native channel field; preserve its source meaning. */
            readonly "channel"?: number | `${bigint}`;
            /** Documented units/context: bpm. */
            readonly "model"?: number | `${bigint}`;
            /** Native position field; preserve its source meaning. */
            readonly "position"?: number | `${bigint}`;
            /** Native vhd field; preserve its source meaning. */
            readonly "vhd"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/stetho ; preserve native fields. */
    readonly "stethov2-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native series field; preserve its source meaning. */
            readonly "series"?: readonly (WithingsWirestetho_measurement_object)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/survey ; preserve native fields. */
    readonly "surveyv2-activate": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/survey  ; preserve native fields. */
    readonly "surveyv2-deactivate": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
    /** POST https://wbsapi.withings.net/v2/survey; preserve native fields. */
    readonly "surveyv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native survey field; preserve its source meaning. */
            readonly "survey"?: {
                readonly [field: string]: unknown;
                /** Native id field; preserve its source meaning. */
                readonly "id"?: number | `${bigint}`;
                /** Native name field; preserve its source meaning. */
                readonly "name"?: string;
                /** Native description field; preserve its source meaning. */
                readonly "description"?: string;
                /** Native trigger type field; preserve its source meaning. */
                readonly "trigger_type"?: number | `${bigint}`;
                /** Native trigger conditions field; preserve its source meaning. */
                readonly "trigger_conditions"?: readonly (unknown)[];
                /** Native answer type field; preserve its source meaning. */
                readonly "answer_type"?: number | `${bigint}`;
                /** Native category field; preserve its source meaning. */
                readonly "category"?: number | `${bigint}`;
                /** Native data field; preserve its source meaning. */
                readonly "data"?: readonly (unknown)[];
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/survey   ; preserve native fields. */
    readonly "surveyv2-list": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native surveys field; preserve its source meaning. */
            readonly "surveys"?: readonly (WithingsWiresurvey_list)[];
            /** Native more field; preserve its source meaning. */
            readonly "more"?: boolean;
            /** Native offset field; preserve its source meaning. */
            readonly "offset"?: number | `${bigint}`;
        };
    };
    /** POST https://wbsapi.withings.net/v2/survey    ; preserve native fields. */
    readonly "surveyv2-listusers": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native users field; preserve its source meaning. */
            readonly "users"?: readonly (WithingsWiresurvey_list_users)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/user ; preserve native fields. */
    readonly "userv2-activate": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native user field; preserve its source meaning. */
            readonly "user"?: {
                readonly [field: string]: unknown;
                /** Native code field; preserve its source meaning. */
                readonly "code"?: string;
                /** Native external id field; preserve its source meaning. */
                readonly "external_id"?: string;
            };
            /** Native devices field; preserve its source meaning. */
            readonly "devices"?: readonly (WithingsWireuser_device_mac_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/user      ; preserve native fields. */
    readonly "userv2-addtorpm": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native user field; preserve its source meaning. */
            readonly "user"?: {
                readonly [field: string]: unknown;
                /** Native preflang field; preserve its source meaning. */
                readonly "preflang"?: string;
                /** Native height field; preserve its source meaning. */
                readonly "height"?: {
                    readonly [field: string]: unknown;
                    /** Native value measure field; preserve its source meaning. */
                    readonly "value_measure"?: number | `${bigint}`;
                    /** Native unit measure field; preserve its source meaning. */
                    readonly "unit_measure"?: number | `${bigint}`;
                    /** Native type measure field; preserve its source meaning. */
                    readonly "type_measure"?: number | `${bigint}`;
                };
                /** Native sms reminder field; preserve its source meaning. */
                readonly "sms_reminder"?: boolean;
                /** Native sms onboarding field; preserve its source meaning. */
                readonly "sms_onboarding"?: boolean;
                /** Native assistance onboarding field; preserve its source meaning. */
                readonly "assistance_onboarding"?: boolean;
                /** Native category field; preserve its source meaning. */
                readonly "category"?: number | `${bigint}`;
                /** Native device types field; preserve its source meaning. */
                readonly "device_types"?: readonly (number | `${bigint}`)[];
                /** Native device models field; preserve its source meaning. */
                readonly "device_models"?: readonly (number | `${bigint}`)[];
                /** Native external ids field; preserve its source meaning. */
                readonly "external_ids"?: readonly (WithingsWireuser_add_to_rpm_external_ids)[];
                /** Native sms notification field; preserve its source meaning. */
                readonly "sms_notification"?: boolean;
                /** Native icd codes field; preserve its source meaning. */
                readonly "icd_codes"?: readonly (number | `${bigint}`)[];
                /** Native userid field; preserve its source meaning. */
                readonly "userid"?: number | `${bigint}`;
            };
            /** Native program field; preserve its source meaning. */
            readonly "program"?: {
                readonly [field: string]: unknown;
                /** Native id field; preserve its source meaning. */
                readonly "id"?: number | `${bigint}`;
                /** Native cohortid field; preserve its source meaning. */
                readonly "cohortid"?: number | `${bigint}`;
                /** Native name field; preserve its source meaning. */
                readonly "name"?: string;
                /** Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "timezone"?: string;
            };
            /** Native department field; preserve its source meaning. */
            readonly "department"?: string;
        };
    };
    /** POST https://wbsapi.withings.net/v2/user; preserve native fields. */
    readonly "userv2-get": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native user field; preserve its source meaning. */
            readonly "user"?: {
                readonly [field: string]: unknown;
                /** Native email field; preserve its source meaning. */
                readonly "email"?: string;
                /** Native firstname field; preserve its source meaning. */
                readonly "firstname"?: string;
                /** Native lastname field; preserve its source meaning. */
                readonly "lastname"?: string;
                /** Native shortname field; preserve its source meaning. */
                readonly "shortname"?: string;
                /** Native gender field; preserve its source meaning. */
                readonly "gender"?: number | `${bigint}`;
                /** Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "birthdate"?: number | `${bigint}`;
                /** Native preflang field; preserve its source meaning. */
                readonly "preflang"?: string;
                /** Preserve the source clock/offset; no UTC or sampling inference. */
                readonly "timezone"?: string;
                /** Native mailingpref field; preserve its source meaning. */
                readonly "mailingpref"?: boolean;
                /** Native unit pref field; preserve its source meaning. */
                readonly "unit_pref"?: {
                    readonly [field: string]: unknown;
                    /** Native weight field; preserve its source meaning. */
                    readonly "weight"?: number | `${bigint}`;
                    /** Native height field; preserve its source meaning. */
                    readonly "height"?: number | `${bigint}`;
                    /** Native temperature field; preserve its source meaning. */
                    readonly "temperature"?: number | `${bigint}`;
                    /** Native distance field; preserve its source meaning. */
                    readonly "distance"?: number | `${bigint}`;
                };
                /** Native phonenumber field; preserve its source meaning. */
                readonly "phonenumber"?: string;
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/user   ; preserve native fields. */
    readonly "userv2-getdevice": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native devices field; preserve its source meaning. */
            readonly "devices"?: readonly (WithingsWireuser_device_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/user     ; preserve native fields. */
    readonly "userv2-getgoals": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native goals field; preserve its source meaning. */
            readonly "goals"?: {
                readonly [field: string]: unknown;
                /** Native steps field; preserve its source meaning. */
                readonly "steps"?: number | `${bigint}`;
                /** Documented units/context: second. */
                readonly "sleep"?: number | `${bigint}`;
                /** Native weight field; preserve its source meaning. */
                readonly "weight"?: {
                    readonly [field: string]: unknown;
                    /** Documented units/context: kilogram. */
                    readonly "value"?: number | `${bigint}`;
                    /** Native unit field; preserve its source meaning. */
                    readonly "unit"?: number | `${bigint}`;
                };
            };
        };
    };
    /** POST https://wbsapi.withings.net/v2/user  ; preserve native fields. */
    readonly "userv2-link": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
            /** Native devices field; preserve its source meaning. */
            readonly "devices"?: readonly (WithingsWireuser_device_mac_object)[];
        };
    };
    /** POST https://wbsapi.withings.net/v2/user    ; preserve native fields. */
    readonly "userv2-unlink": {
        readonly [field: string]: unknown;
        /** Source-defined status/quality/score; not a cross-device clinical scale. */
        readonly "status"?: number | `${bigint}`;
        /** Native body field; preserve its source meaning. */
        readonly "body"?: {
            readonly [field: string]: unknown;
        };
    };
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface WithingsWireGetResponses {
    /** @see https://developer.withings.com/api-reference/ */
    readonly "https://account.withings.com/oauth2_user/authorize2": WithingsWireResponses["oauth2-authorize"];
}
