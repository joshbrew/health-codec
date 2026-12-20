/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://log.concept2.com/developers/documentation/

 */
/** Native schema user. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wireuser = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "data"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "username"?: (string) | null;
        /** May be null. */
        readonly "first_name"?: (string) | null;
        /** May be null. */
        readonly "last_name"?: (string) | null;
        /** May be null. */
        readonly "gender"?: (string) | null;
        /** May be null. */
        readonly "dob"?: (string) | null;
        /** May be null. */
        readonly "email"?: (string) | null;
        /** May be null. */
        readonly "country"?: (string) | null;
        /** May be null. */
        readonly "profile_image"?: (string) | null;
        /** May be null. */
        readonly "age_restricted"?: (boolean) | null;
        /** May be null. */
        readonly "email_permission"?: (boolean) | null;
        /** May be null. */
        readonly "max_heart_rate"?: (unknown) | null;
        /** May be null. */
        readonly "logbook_privacy"?: (string) | null;
    }) | null;
};
/** Native schema results. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wireresults = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "data"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "user_id"?: (number | `${bigint}`) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "date"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "timezone"?: ((unknown | string)) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "date_utc"?: ((unknown | string)) | null;
        /** May be null. */
        readonly "distance"?: (number) | null;
        /** May be null. */
        readonly "type"?: (string) | null;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time_formatted"?: (string) | null;
        /** May be null. */
        readonly "workout_type"?: (string) | null;
        /** May be null. */
        readonly "source"?: (string) | null;
        /** May be null. */
        readonly "weight_class"?: (string) | null;
        /** May be null. */
        readonly "verified"?: (boolean) | null;
        /** May be null. */
        readonly "ranked"?: (boolean) | null;
        /** May be null. */
        readonly "comments"?: ((unknown | string)) | null;
        /** May be null. */
        readonly "privacy"?: (string) | null;
        /** May be null. */
        readonly "verification_code"?: (string) | null;
        /** May be null. */
        readonly "stroke_rate"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "stroke_count"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "calories_total"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "wattminutes_total"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "drag_factor"?: (number | `${bigint}`) | null;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "rest_time"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "rest_distance"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "heart_rate"?: ({
            readonly [field: string]: unknown;
            /** Documented units/context: bpm. May be null. */
            readonly "average"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "min"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "max"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "ending"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "rest"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "recovery"?: ((number | `${bigint}` | string)) | null;
        }) | null;
        /** May be null. */
        readonly "metadata"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "client_version"?: (unknown) | null;
            /** May be null. */
            readonly "pm_version"?: (unknown) | null;
            /** May be null. */
            readonly "firmware_version"?: (unknown) | null;
            /** May be null. */
            readonly "serial_number"?: (unknown) | null;
            /** May be null. */
            readonly "device"?: (unknown) | null;
            /** May be null. */
            readonly "device_os"?: (unknown) | null;
            /** May be null. */
            readonly "device_os_version"?: (unknown) | null;
            /** May be null. */
            readonly "erg_model_type"?: (unknown) | null;
            /** May be null. */
            readonly "hr_type"?: (unknown) | null;
            /** May be null. */
            readonly "other"?: (unknown) | null;
        }) | null;
        /** May be null. */
        readonly "workout"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "splits"?: (readonly ({
                readonly [field: string]: unknown;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories_total"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "wattminutes_total"?: (number | `${bigint}`) | null;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "rest_time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "rest_distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "machine"?: (string) | null;
                /** May be null. */
                readonly "type"?: (string) | null;
                /** May be null. */
                readonly "heart_rate"?: ({
                    readonly [field: string]: unknown;
                    /** Documented units/context: bpm. May be null. */
                    readonly "average"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "min"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "max"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "ending"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "rest"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "recovery"?: ((number | `${bigint}` | string)) | null;
                }) | null;
                /** May be null. */
                readonly "targets"?: ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "stroke_rate"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "pace"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "watts"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "calories"?: (number | `${bigint}`) | null;
                }) | null;
            })[]) | null;
            /** May be null. */
            readonly "intervals"?: (readonly ({
                readonly [field: string]: unknown;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories_total"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "wattminutes_total"?: (number | `${bigint}`) | null;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "rest_time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "rest_distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "machine"?: (string) | null;
                /** May be null. */
                readonly "type"?: (string) | null;
                /** May be null. */
                readonly "heart_rate"?: ({
                    readonly [field: string]: unknown;
                    /** Documented units/context: bpm. May be null. */
                    readonly "average"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "min"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "max"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "ending"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "rest"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "recovery"?: ((number | `${bigint}` | string)) | null;
                }) | null;
                /** May be null. */
                readonly "targets"?: ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "stroke_rate"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "pace"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "watts"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "calories"?: (number | `${bigint}`) | null;
                }) | null;
            })[]) | null;
            /** May be null. */
            readonly "targets"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "pace"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "watts"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories"?: (number | `${bigint}`) | null;
            }) | null;
        }) | null;
    })[]) | null;
    /** May be null. */
    readonly "meta"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "pagination"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "total"?: (number) | null;
            /** May be null. */
            readonly "count"?: (number) | null;
            /** May be null. */
            readonly "per_page"?: (number) | null;
            /** May be null. */
            readonly "current_page"?: (number) | null;
            /** May be null. */
            readonly "total_pages"?: (number) | null;
            /** May be null. */
            readonly "links"?: (readonly (unknown)[]) | null;
        }) | null;
    }) | null;
};
/** Native schema result. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wireresult = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: {
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "user_id"?: (number | `${bigint}`) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "date"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "timezone"?: ((unknown | string)) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "date_utc"?: ((unknown | string)) | null;
        /** May be null. */
        readonly "distance"?: (number) | null;
        /** May be null. */
        readonly "type"?: (string) | null;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time_formatted"?: (string) | null;
        /** May be null. */
        readonly "workout_type"?: (string) | null;
        /** May be null. */
        readonly "source"?: (string) | null;
        /** May be null. */
        readonly "weight_class"?: (string) | null;
        /** May be null. */
        readonly "verified"?: (boolean) | null;
        /** May be null. */
        readonly "ranked"?: (boolean) | null;
        /** May be null. */
        readonly "comments"?: ((unknown | string)) | null;
        /** May be null. */
        readonly "privacy"?: (string) | null;
        /** May be null. */
        readonly "verification_code"?: (string) | null;
        /** May be null. */
        readonly "stroke_rate"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "stroke_count"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "calories_total"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "wattminutes_total"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "drag_factor"?: (number | `${bigint}`) | null;
        /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "rest_time"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "rest_distance"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "heart_rate"?: ({
            readonly [field: string]: unknown;
            /** Documented units/context: bpm. May be null. */
            readonly "average"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "min"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "max"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "ending"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "rest"?: ((number | `${bigint}` | string)) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "recovery"?: ((number | `${bigint}` | string)) | null;
        }) | null;
        /** May be null. */
        readonly "metadata"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "client_version"?: (unknown) | null;
            /** May be null. */
            readonly "pm_version"?: (unknown) | null;
            /** May be null. */
            readonly "firmware_version"?: (unknown) | null;
            /** May be null. */
            readonly "serial_number"?: (unknown) | null;
            /** May be null. */
            readonly "device"?: (unknown) | null;
            /** May be null. */
            readonly "device_os"?: (unknown) | null;
            /** May be null. */
            readonly "device_os_version"?: (unknown) | null;
            /** May be null. */
            readonly "erg_model_type"?: (unknown) | null;
            /** May be null. */
            readonly "hr_type"?: (unknown) | null;
            /** May be null. */
            readonly "other"?: (unknown) | null;
        }) | null;
        /** May be null. */
        readonly "workout"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "splits"?: (readonly ({
                readonly [field: string]: unknown;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories_total"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "wattminutes_total"?: (number | `${bigint}`) | null;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "rest_time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "rest_distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "machine"?: (string) | null;
                /** May be null. */
                readonly "type"?: (string) | null;
                /** May be null. */
                readonly "heart_rate"?: ({
                    readonly [field: string]: unknown;
                    /** Documented units/context: bpm. May be null. */
                    readonly "average"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "min"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "max"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "ending"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "rest"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "recovery"?: ((number | `${bigint}` | string)) | null;
                }) | null;
                /** May be null. */
                readonly "targets"?: ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "stroke_rate"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "pace"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "watts"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "calories"?: (number | `${bigint}`) | null;
                }) | null;
            })[]) | null;
            /** May be null. */
            readonly "intervals"?: (readonly ({
                readonly [field: string]: unknown;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories_total"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "wattminutes_total"?: (number | `${bigint}`) | null;
                /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
                readonly "rest_time"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "rest_distance"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "machine"?: (string) | null;
                /** May be null. */
                readonly "type"?: (string) | null;
                /** May be null. */
                readonly "heart_rate"?: ({
                    readonly [field: string]: unknown;
                    /** Documented units/context: bpm. May be null. */
                    readonly "average"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "min"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "max"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "ending"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "rest"?: ((number | `${bigint}` | string)) | null;
                    /** Documented units/context: bpm. May be null. */
                    readonly "recovery"?: ((number | `${bigint}` | string)) | null;
                }) | null;
                /** May be null. */
                readonly "targets"?: ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "stroke_rate"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "pace"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "watts"?: (number | `${bigint}`) | null;
                    /** May be null. */
                    readonly "calories"?: (number | `${bigint}`) | null;
                }) | null;
            })[]) | null;
            /** May be null. */
            readonly "targets"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "pace"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "watts"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories"?: (number | `${bigint}`) | null;
            }) | null;
        }) | null;
    };
};
/** Native schema strokes. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wirestrokes = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "data"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "t"?: (number) | null;
        /** May be null. */
        readonly "d"?: (number) | null;
        /** May be null. */
        readonly "p"?: (number) | null;
        /** May be null. */
        readonly "spm"?: (number) | null;
        /** May be null. */
        readonly "hr"?: (number) | null;
    })[]) | null;
    /** May be null. */
    readonly "message"?: (string) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "status_code"?: (number) | null;
};
/** Native schema result_record. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wireresult_record = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "date"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "timezone"?: ((unknown | string)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "date_utc"?: ((unknown | string)) | null;
    /** May be null. */
    readonly "distance"?: (number) | null;
    /** May be null. */
    readonly "type"?: (string) | null;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "time"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "time_formatted"?: (string) | null;
    /** May be null. */
    readonly "workout_type"?: (string) | null;
    /** May be null. */
    readonly "source"?: (string) | null;
    /** May be null. */
    readonly "weight_class"?: (string) | null;
    /** May be null. */
    readonly "verified"?: (boolean) | null;
    /** May be null. */
    readonly "ranked"?: (boolean) | null;
    /** May be null. */
    readonly "comments"?: ((unknown | string)) | null;
    /** May be null. */
    readonly "privacy"?: (string) | null;
    /** May be null. */
    readonly "verification_code"?: (string) | null;
    /** May be null. */
    readonly "stroke_rate"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "stroke_count"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "calories_total"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "wattminutes_total"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "drag_factor"?: (number | `${bigint}`) | null;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "rest_time"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "rest_distance"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "heart_rate"?: ({
        readonly [field: string]: unknown;
        /** Documented units/context: bpm. May be null. */
        readonly "average"?: ((number | `${bigint}` | string)) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "min"?: ((number | `${bigint}` | string)) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "max"?: ((number | `${bigint}` | string)) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "ending"?: ((number | `${bigint}` | string)) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "rest"?: ((number | `${bigint}` | string)) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "recovery"?: ((number | `${bigint}` | string)) | null;
    }) | null;
    /** May be null. */
    readonly "metadata"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "client_version"?: (unknown) | null;
        /** May be null. */
        readonly "pm_version"?: (unknown) | null;
        /** May be null. */
        readonly "firmware_version"?: (unknown) | null;
        /** May be null. */
        readonly "serial_number"?: (unknown) | null;
        /** May be null. */
        readonly "device"?: (unknown) | null;
        /** May be null. */
        readonly "device_os"?: (unknown) | null;
        /** May be null. */
        readonly "device_os_version"?: (unknown) | null;
        /** May be null. */
        readonly "erg_model_type"?: (unknown) | null;
        /** May be null. */
        readonly "hr_type"?: (unknown) | null;
        /** May be null. */
        readonly "other"?: (unknown) | null;
    }) | null;
    /** May be null. */
    readonly "workout"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "splits"?: (readonly ({
            readonly [field: string]: unknown;
            /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "time"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "distance"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "stroke_rate"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "calories_total"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "wattminutes_total"?: (number | `${bigint}`) | null;
            /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "rest_time"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "rest_distance"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "machine"?: (string) | null;
            /** May be null. */
            readonly "type"?: (string) | null;
            /** May be null. */
            readonly "heart_rate"?: ({
                readonly [field: string]: unknown;
                /** Documented units/context: bpm. May be null. */
                readonly "average"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "min"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "max"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "ending"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "rest"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "recovery"?: ((number | `${bigint}` | string)) | null;
            }) | null;
            /** May be null. */
            readonly "targets"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "pace"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "watts"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories"?: (number | `${bigint}`) | null;
            }) | null;
        })[]) | null;
        /** May be null. */
        readonly "intervals"?: (readonly ({
            readonly [field: string]: unknown;
            /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "time"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "distance"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "stroke_rate"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "calories_total"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "wattminutes_total"?: (number | `${bigint}`) | null;
            /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "rest_time"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "rest_distance"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "machine"?: (string) | null;
            /** May be null. */
            readonly "type"?: (string) | null;
            /** May be null. */
            readonly "heart_rate"?: ({
                readonly [field: string]: unknown;
                /** Documented units/context: bpm. May be null. */
                readonly "average"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "min"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "max"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "ending"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "rest"?: ((number | `${bigint}` | string)) | null;
                /** Documented units/context: bpm. May be null. */
                readonly "recovery"?: ((number | `${bigint}` | string)) | null;
            }) | null;
            /** May be null. */
            readonly "targets"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "stroke_rate"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "pace"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "watts"?: (number | `${bigint}`) | null;
                /** May be null. */
                readonly "calories"?: (number | `${bigint}`) | null;
            }) | null;
        })[]) | null;
        /** May be null. */
        readonly "targets"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "stroke_rate"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "heart_rate_zone"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "pace"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "watts"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "calories"?: (number | `${bigint}`) | null;
        }) | null;
    }) | null;
};
/** Native schema challenge. @see https://log.concept2.com/developers/documentation/ */
export type Concept2Wirechallenge = {
    readonly [field: string]: unknown;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native season field; preserve its source meaning. */
    readonly "season"?: number;
    /** Native start field; preserve its source meaning. */
    readonly "start"?: string;
    /** Native end field; preserve its source meaning. */
    readonly "end"?: string;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: string;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native short description field; preserve its source meaning. */
    readonly "short_description"?: ((((string | boolean) | boolean) | boolean) | string);
    /** Native link field; preserve its source meaning. */
    readonly "link"?: string;
    /** Native image field; preserve its source meaning. */
    readonly "image"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface Concept2WireModels {
    readonly "user": Concept2Wireuser;
    readonly "results": Concept2Wireresults;
    readonly "result": Concept2Wireresult;
    readonly "strokes": Concept2Wirestrokes;
    readonly "result_record": Concept2Wireresult_record;
    readonly "challenge": Concept2Wirechallenge;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface Concept2WireResponses {
    /** GET /user; preserve native fields. */
    readonly "user": Concept2Wireuser;
    /** GET /results; preserve native fields. */
    readonly "results": Concept2Wireresults;
    /** GET /result; preserve native fields. */
    readonly "result": Concept2Wireresult;
    /** GET /strokes; preserve native fields. */
    readonly "strokes": Concept2Wirestrokes;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface Concept2WireGetResponses {
    /** @see https://log.concept2.com/developers/documentation/ */
    readonly "/user": Concept2WireResponses["user"];
    /** @see https://log.concept2.com/developers/documentation/ */
    readonly "/results": Concept2WireResponses["results"];
    /** @see https://log.concept2.com/developers/documentation/ */
    readonly "/result": Concept2WireResponses["result"];
    /** @see https://log.concept2.com/developers/documentation/ */
    readonly "/strokes": Concept2WireResponses["strokes"];
}
