/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://cloud-api.wahooligan.com/

 */
/** Native schema plan. @see https://cloud-api.wahooligan.com/ */
export type WahooWireplan = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: ((string) | null | (unknown) | null);
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** Native url field; preserve its source meaning. */
        readonly "url"?: ((string) | null | (unknown) | null);
    }) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_location_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "external_id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "provider_updated_at"?: ((string) | null | (unknown) | null);
    /** May be null. */
    readonly "deleted"?: (boolean) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
};
/** Native schema plans. @see https://cloud-api.wahooligan.com/ */
export type WahooWireplans = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: ((string) | null | (unknown) | null);
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** Native url field; preserve its source meaning. */
        readonly "url"?: ((string) | null | (unknown) | null);
    }) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_location_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "external_id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "provider_updated_at"?: ((string) | null | (unknown) | null);
    /** May be null. */
    readonly "deleted"?: (boolean) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
})[];
/** Native schema plansForWorkout. @see https://cloud-api.wahooligan.com/ */
export type WahooWireplansForWorkout = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** May be null. */
    readonly "description"?: (unknown) | null;
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "url"?: (unknown) | null;
    }) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_location_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "external_id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "provider_updated_at"?: (unknown) | null;
    /** May be null. */
    readonly "deleted"?: (boolean) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
})[];
/** Native schema powerZone. @see https://cloud-api.wahooligan.com/ */
export type WahooWirepowerZone = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "zone_1"?: (number) | null;
    /** May be null. */
    readonly "zone_2"?: (number) | null;
    /** May be null. */
    readonly "zone_3"?: (number) | null;
    /** May be null. */
    readonly "zone_4"?: (number) | null;
    /** May be null. */
    readonly "zone_5"?: (number) | null;
    /** May be null. */
    readonly "zone_6"?: (number) | null;
    /** May be null. */
    readonly "zone_7"?: (number) | null;
    /** May be null. */
    readonly "ftp"?: (number) | null;
    /** May be null. */
    readonly "zone_count"?: (number) | null;
    /** May be null. */
    readonly "workout_type_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_location_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "critical_power"?: (number) | null;
    /** May be null. */
    readonly "originator_type"?: (number) | null;
    /** May be null. */
    readonly "fitness_app_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
};
/** Native schema powerZones. @see https://cloud-api.wahooligan.com/ */
export type WahooWirepowerZones = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "zone_1"?: (number) | null;
    /** May be null. */
    readonly "zone_2"?: (number) | null;
    /** May be null. */
    readonly "zone_3"?: (number) | null;
    /** May be null. */
    readonly "zone_4"?: (number) | null;
    /** May be null. */
    readonly "zone_5"?: (number) | null;
    /** May be null. */
    readonly "zone_6"?: (number) | null;
    /** May be null. */
    readonly "zone_7"?: (number) | null;
    /** May be null. */
    readonly "ftp"?: (number) | null;
    /** May be null. */
    readonly "zone_count"?: (number) | null;
    /** May be null. */
    readonly "workout_type_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "workout_type_location_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "critical_power"?: (number) | null;
    /** May be null. */
    readonly "originator_type"?: (number) | null;
    /** May be null. */
    readonly "fitness_app_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
})[];
/** Native schema route. @see https://cloud-api.wahooligan.com/ */
export type WahooWireroute = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: ((unknown) | null | (string) | null);
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "url"?: (string) | null;
    }) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "external_id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "provider_updated_at"?: (string) | null;
    /** May be null. */
    readonly "deleted"?: (boolean) | null;
    /** May be null. */
    readonly "start_lat"?: (number) | null;
    /** May be null. */
    readonly "start_lng"?: (number) | null;
    /** May be null. */
    readonly "distance"?: (number) | null;
    /** May be null. */
    readonly "ascent"?: (number) | null;
    /** May be null. */
    readonly "descent"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
};
/** Native schema routes. @see https://cloud-api.wahooligan.com/ */
export type WahooWireroutes = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "user_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: ((unknown) | null | (string) | null);
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "url"?: (string) | null;
    }) | null;
    /** May be null. */
    readonly "workout_type_family_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "external_id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "provider_updated_at"?: (string) | null;
    /** May be null. */
    readonly "deleted"?: (boolean) | null;
    /** May be null. */
    readonly "start_lat"?: (number) | null;
    /** May be null. */
    readonly "start_lng"?: (number) | null;
    /** May be null. */
    readonly "distance"?: (number) | null;
    /** May be null. */
    readonly "ascent"?: (number) | null;
    /** May be null. */
    readonly "descent"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
})[];
/** Native schema user. @see https://cloud-api.wahooligan.com/ */
export type WahooWireuser = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "height"?: (string) | null;
    /** Documented units/context: kilogram. May be null. */
    readonly "weight"?: (string) | null;
    /** May be null. */
    readonly "first"?: (string) | null;
    /** May be null. */
    readonly "last"?: (string) | null;
    /** May be null. */
    readonly "email"?: (string) | null;
    /** May be null. */
    readonly "birth"?: (string) | null;
    /** May be null. */
    readonly "gender"?: (number) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
};
/** Native schema workout. @see https://cloud-api.wahooligan.com/ */
export type WahooWireworkout = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "starts"?: (string) | null;
    /** Documented units/context: minute. May be null. */
    readonly "minutes"?: (number) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** May be null. */
    readonly "plan_id"?: (unknown) | null;
    /** May be null. */
    readonly "plan_ids"?: (readonly (unknown)[]) | null;
    /** May be null. */
    readonly "route_id"?: (unknown) | null;
    /** May be null. */
    readonly "workout_token"?: (string) | null;
    /** May be null. */
    readonly "workout_type_id"?: (number | `${bigint}`) | null;
    /** Native workout summary field; preserve its source meaning. */
    readonly "workout_summary"?: ((({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "name"?: (string) | null;
        /** May be null. */
        readonly "ascent_accum"?: (string) | null;
        /** May be null. */
        readonly "cadence_avg"?: (string) | null;
        /** May be null. */
        readonly "calories_accum"?: (string) | null;
        /** May be null. */
        readonly "distance_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_active_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_paused_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_total_accum"?: (string) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "heart_rate_avg"?: (string) | null;
        /** May be null. */
        readonly "power_bike_np_last"?: (string) | null;
        /** May be null. */
        readonly "power_bike_tss_last"?: (string) | null;
        /** May be null. */
        readonly "power_avg"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "speed_avg"?: (string) | null;
        /** May be null. */
        readonly "work_accum"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time_zone"?: (string) | null;
        /** May be null. */
        readonly "manual"?: (boolean) | null;
        /** May be null. */
        readonly "edited"?: (boolean) | null;
        /** May be null. */
        readonly "fitness_app_id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "file"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "url"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "created_at"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "updated_at"?: (string) | null;
    }) | null | (unknown) | null) | {
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "name"?: (string) | null;
        /** May be null. */
        readonly "ascent_accum"?: (string) | null;
        /** May be null. */
        readonly "cadence_avg"?: (string) | null;
        /** May be null. */
        readonly "calories_accum"?: (string) | null;
        /** May be null. */
        readonly "distance_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_active_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_paused_accum"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "duration_total_accum"?: (string) | null;
        /** Documented units/context: bpm. May be null. */
        readonly "heart_rate_avg"?: (string) | null;
        /** May be null. */
        readonly "power_bike_np_last"?: (string) | null;
        /** May be null. */
        readonly "power_bike_tss_last"?: (string) | null;
        /** May be null. */
        readonly "power_avg"?: (string) | null;
        /** Documented units/context: second. May be null. */
        readonly "speed_avg"?: (string) | null;
        /** May be null. */
        readonly "work_accum"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time_zone"?: (string) | null;
        /** May be null. */
        readonly "manual"?: (boolean) | null;
        /** May be null. */
        readonly "edited"?: (boolean) | null;
        /** May be null. */
        readonly "file"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "url"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "fitness_app_id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "created_at"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "updated_at"?: (string) | null;
    });
    /** May be null. */
    readonly "created_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
};
/** Native schema workouts. @see https://cloud-api.wahooligan.com/ */
export type WahooWireworkouts = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "workouts"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "starts"?: (string) | null;
        /** Documented units/context: minute. May be null. */
        readonly "minutes"?: (number) | null;
        /** May be null. */
        readonly "name"?: (string) | null;
        /** May be null. */
        readonly "plan_id"?: (unknown) | null;
        /** May be null. */
        readonly "plan_ids"?: (readonly (unknown)[]) | null;
        /** May be null. */
        readonly "route_id"?: (unknown) | null;
        /** May be null. */
        readonly "workout_token"?: (string) | null;
        /** May be null. */
        readonly "workout_type_id"?: (number | `${bigint}`) | null;
        /** Native workout summary field; preserve its source meaning. */
        readonly "workout_summary"?: ((({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "id"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "name"?: (string) | null;
            /** May be null. */
            readonly "ascent_accum"?: (string) | null;
            /** May be null. */
            readonly "cadence_avg"?: (string) | null;
            /** May be null. */
            readonly "calories_accum"?: (string) | null;
            /** May be null. */
            readonly "distance_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_active_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_paused_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_total_accum"?: (string) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "heart_rate_avg"?: (string) | null;
            /** May be null. */
            readonly "power_bike_np_last"?: (string) | null;
            /** May be null. */
            readonly "power_bike_tss_last"?: (string) | null;
            /** May be null. */
            readonly "power_avg"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "speed_avg"?: (string) | null;
            /** May be null. */
            readonly "work_accum"?: (string) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "time_zone"?: (string) | null;
            /** May be null. */
            readonly "manual"?: (boolean) | null;
            /** May be null. */
            readonly "edited"?: (boolean) | null;
            /** May be null. */
            readonly "fitness_app_id"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "file"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "url"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "created_at"?: (string) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "updated_at"?: (string) | null;
        }) | null | (unknown) | null) | {
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "id"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "name"?: (string) | null;
            /** May be null. */
            readonly "ascent_accum"?: (string) | null;
            /** May be null. */
            readonly "cadence_avg"?: (string) | null;
            /** May be null. */
            readonly "calories_accum"?: (string) | null;
            /** May be null. */
            readonly "distance_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_active_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_paused_accum"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "duration_total_accum"?: (string) | null;
            /** Documented units/context: bpm. May be null. */
            readonly "heart_rate_avg"?: (string) | null;
            /** May be null. */
            readonly "power_bike_np_last"?: (string) | null;
            /** May be null. */
            readonly "power_bike_tss_last"?: (string) | null;
            /** May be null. */
            readonly "power_avg"?: (string) | null;
            /** Documented units/context: second. May be null. */
            readonly "speed_avg"?: (string) | null;
            /** May be null. */
            readonly "work_accum"?: (string) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "time_zone"?: (string) | null;
            /** May be null. */
            readonly "manual"?: (boolean) | null;
            /** May be null. */
            readonly "edited"?: (boolean) | null;
            /** May be null. */
            readonly "file"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "url"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "fitness_app_id"?: (number | `${bigint}`) | null;
            /** May be null. */
            readonly "created_at"?: (string) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "updated_at"?: (string) | null;
        });
        /** May be null. */
        readonly "created_at"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "updated_at"?: (string) | null;
    })[]) | null;
    /** May be null. */
    readonly "total"?: (number) | null;
    /** May be null. */
    readonly "page"?: (number) | null;
    /** May be null. */
    readonly "per_page"?: (number) | null;
    /** May be null. */
    readonly "order"?: (string) | null;
    /** May be null. */
    readonly "sort"?: (string) | null;
};
/** Native schema workoutSummary. @see https://cloud-api.wahooligan.com/ */
export type WahooWireworkoutSummary = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** May be null. */
    readonly "ascent_accum"?: (string) | null;
    /** May be null. */
    readonly "cadence_avg"?: (string) | null;
    /** May be null. */
    readonly "calories_accum"?: (string) | null;
    /** May be null. */
    readonly "distance_accum"?: (string) | null;
    /** Documented units/context: second. May be null. */
    readonly "duration_active_accum"?: (string) | null;
    /** Documented units/context: second. May be null. */
    readonly "duration_paused_accum"?: (string) | null;
    /** Documented units/context: second. May be null. */
    readonly "duration_total_accum"?: (string) | null;
    /** Documented units/context: bpm. May be null. */
    readonly "heart_rate_avg"?: (string) | null;
    /** May be null. */
    readonly "power_bike_np_last"?: (string) | null;
    /** May be null. */
    readonly "power_bike_tss_last"?: (string) | null;
    /** May be null. */
    readonly "power_avg"?: (string) | null;
    /** Documented units/context: second. May be null. */
    readonly "speed_avg"?: (string) | null;
    /** May be null. */
    readonly "work_accum"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "time_zone"?: (string) | null;
    /** May be null. */
    readonly "manual"?: (boolean) | null;
    /** May be null. */
    readonly "edited"?: (boolean) | null;
    /** May be null. */
    readonly "file"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "url"?: (string) | null;
    }) | null;
    /** May be null. */
    readonly "fitness_app_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "created_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "updated_at"?: (string) | null;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface WahooWireModels {
    readonly "plan": WahooWireplan;
    readonly "plans": WahooWireplans;
    readonly "plansForWorkout": WahooWireplansForWorkout;
    readonly "powerZone": WahooWirepowerZone;
    readonly "powerZones": WahooWirepowerZones;
    readonly "route": WahooWireroute;
    readonly "routes": WahooWireroutes;
    readonly "user": WahooWireuser;
    readonly "workout": WahooWireworkout;
    readonly "workouts": WahooWireworkouts;
    readonly "workoutSummary": WahooWireworkoutSummary;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface WahooWireResponses {
    /** GET /plan; preserve native fields. */
    readonly "plan": WahooWireplan;
    /** GET /plans; preserve native fields. */
    readonly "plans": WahooWireplans;
    /** GET /plansForWorkout; preserve native fields. */
    readonly "plansForWorkout": WahooWireplansForWorkout;
    /** GET /powerZone; preserve native fields. */
    readonly "powerZone": WahooWirepowerZone;
    /** GET /powerZones; preserve native fields. */
    readonly "powerZones": WahooWirepowerZones;
    /** GET /route; preserve native fields. */
    readonly "route": WahooWireroute;
    /** GET /routes; preserve native fields. */
    readonly "routes": WahooWireroutes;
    /** GET /user; preserve native fields. */
    readonly "user": WahooWireuser;
    /** GET /workout; preserve native fields. */
    readonly "workout": WahooWireworkout;
    /** GET /workouts; preserve native fields. */
    readonly "workouts": WahooWireworkouts;
    /** GET /workoutSummary; preserve native fields. */
    readonly "workoutSummary": WahooWireworkoutSummary;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface WahooWireGetResponses {
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/plan": WahooWireResponses["plan"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/plans": WahooWireResponses["plans"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/plansForWorkout": WahooWireResponses["plansForWorkout"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/powerZone": WahooWireResponses["powerZone"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/powerZones": WahooWireResponses["powerZones"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/route": WahooWireResponses["route"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/routes": WahooWireResponses["routes"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/user": WahooWireResponses["user"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/workout": WahooWireResponses["workout"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/workouts": WahooWireResponses["workouts"];
    /** @see https://cloud-api.wahooligan.com/ */
    readonly "/workoutSummary": WahooWireResponses["workoutSummary"];
}
