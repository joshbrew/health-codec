/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developers.strava.com/docs/reference/

 */
/** Native schema ActivityStats. @see https://developers.strava.com/docs/reference/ */
export type StravaWireActivityStats = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "biggest_ride_distance"?: number;
    /** Native double representation. */
    readonly "biggest_climb_elevation_gain"?: number;
    /** Native recent ride totals field; preserve its source meaning. */
    readonly "recent_ride_totals"?: StravaWireActivityTotal;
    /** Native recent run totals field; preserve its source meaning. */
    readonly "recent_run_totals"?: StravaWireActivityTotal;
    /** Native recent swim totals field; preserve its source meaning. */
    readonly "recent_swim_totals"?: StravaWireActivityTotal;
    /** Native ytd ride totals field; preserve its source meaning. */
    readonly "ytd_ride_totals"?: StravaWireActivityTotal;
    /** Native ytd run totals field; preserve its source meaning. */
    readonly "ytd_run_totals"?: StravaWireActivityTotal;
    /** Native ytd swim totals field; preserve its source meaning. */
    readonly "ytd_swim_totals"?: StravaWireActivityTotal;
    /** Native all ride totals field; preserve its source meaning. */
    readonly "all_ride_totals"?: StravaWireActivityTotal;
    /** Native all run totals field; preserve its source meaning. */
    readonly "all_run_totals"?: StravaWireActivityTotal;
    /** Native all swim totals field; preserve its source meaning. */
    readonly "all_swim_totals"?: StravaWireActivityTotal;
};
/** Native schema Fault. @see https://developers.strava.com/docs/reference/ */
export type StravaWireFault = {
    readonly [field: string]: unknown;
    /** Native errors field; preserve its source meaning. */
    readonly "errors"?: readonly (StravaWireError)[];
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
};
/** Native schema Error. @see https://developers.strava.com/docs/reference/ */
export type StravaWireError = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native field field; preserve its source meaning. */
    readonly "field"?: string;
    /** Native resource field; preserve its source meaning. */
    readonly "resource"?: string;
};
/** Native schema DetailedAthlete. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedAthlete = (StravaWireSummaryAthlete & {
    readonly [field: string]: unknown;
    /** Native follower count field; preserve its source meaning. */
    readonly "follower_count"?: number | `${bigint}`;
    /** Native friend count field; preserve its source meaning. */
    readonly "friend_count"?: number | `${bigint}`;
    /** Native measurement preference field; preserve its source meaning. */
    readonly "measurement_preference"?: "feet" | "meters" | (string & {});
    /** Native ftp field; preserve its source meaning. */
    readonly "ftp"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "weight"?: number;
    /** Native clubs field; preserve its source meaning. */
    readonly "clubs"?: readonly (StravaWireSummaryClub)[];
    /** Native bikes field; preserve its source meaning. */
    readonly "bikes"?: readonly (StravaWireSummaryGear)[];
    /** Native shoes field; preserve its source meaning. */
    readonly "shoes"?: readonly (StravaWireSummaryGear)[];
});
/** Native schema SummaryAthlete. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummaryAthlete = (StravaWireMetaAthlete & {
    readonly [field: string]: unknown;
    /** Native resource state field; preserve its source meaning. */
    readonly "resource_state"?: number | `${bigint}`;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native profile field; preserve its source meaning. */
    readonly "profile"?: string;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native sex field; preserve its source meaning. */
    readonly "sex"?: "M" | "F" | (string & {});
    /** Native premium field; preserve its source meaning. */
    readonly "premium"?: boolean;
    /** Native summit field; preserve its source meaning. */
    readonly "summit"?: boolean;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
});
/** Native schema ClubAthlete. @see https://developers.strava.com/docs/reference/ */
export type StravaWireClubAthlete = {
    readonly [field: string]: unknown;
    /** Native resource state field; preserve its source meaning. */
    readonly "resource_state"?: number | `${bigint}`;
    /** Native firstname field; preserve its source meaning. */
    readonly "firstname"?: string;
    /** Native lastname field; preserve its source meaning. */
    readonly "lastname"?: string;
    /** Native member field; preserve its source meaning. */
    readonly "member"?: string;
    /** Native admin field; preserve its source meaning. */
    readonly "admin"?: boolean;
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: boolean;
};
/** Native schema MetaAthlete. @see https://developers.strava.com/docs/reference/ */
export type StravaWireMetaAthlete = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
};
/** Native schema Zones. @see https://developers.strava.com/docs/reference/ */
export type StravaWireZones = {
    readonly [field: string]: unknown;
    /** Native heart rate field; preserve its source meaning. */
    readonly "heart_rate"?: StravaWireHeartRateZoneRanges;
    /** Native power field; preserve its source meaning. */
    readonly "power"?: StravaWirePowerZoneRanges;
};
/** Native schema HeartRateZoneRanges. @see https://developers.strava.com/docs/reference/ */
export type StravaWireHeartRateZoneRanges = {
    readonly [field: string]: unknown;
    /** Native custom zones field; preserve its source meaning. */
    readonly "custom_zones"?: boolean;
    /** Native zones field; preserve its source meaning. */
    readonly "zones"?: StravaWireZoneRanges;
};
/** Native schema PowerZoneRanges. @see https://developers.strava.com/docs/reference/ */
export type StravaWirePowerZoneRanges = {
    readonly [field: string]: unknown;
    /** Native zones field; preserve its source meaning. */
    readonly "zones"?: StravaWireZoneRanges;
};
/** Native schema ZoneRanges. @see https://developers.strava.com/docs/reference/ */
export type StravaWireZoneRanges = readonly (StravaWireZoneRange)[];
/** Native schema ZoneRange. @see https://developers.strava.com/docs/reference/ */
export type StravaWireZoneRange = {
    readonly [field: string]: unknown;
    /** Native min field; preserve its source meaning. */
    readonly "min"?: number | `${bigint}`;
    /** Native max field; preserve its source meaning. */
    readonly "max"?: number | `${bigint}`;
};
/** Native schema TimedZoneRange. @see https://developers.strava.com/docs/reference/ */
export type StravaWireTimedZoneRange = (StravaWireZoneRange & {
    readonly [field: string]: unknown;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: number | `${bigint}`;
});
/** Native schema TimedZoneDistribution. @see https://developers.strava.com/docs/reference/ */
export type StravaWireTimedZoneDistribution = readonly (StravaWireTimedZoneRange)[];
/** Native schema ActivityZone. @see https://developers.strava.com/docs/reference/ */
export type StravaWireActivityZone = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: number | `${bigint}`;
    /** Native distribution buckets field; preserve its source meaning. */
    readonly "distribution_buckets"?: StravaWireTimedZoneDistribution;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "heartrate" | "power" | (string & {});
    /** Native sensor based field; preserve its source meaning. */
    readonly "sensor_based"?: boolean;
    /** Native points field; preserve its source meaning. */
    readonly "points"?: number | `${bigint}`;
    /** Native custom zones field; preserve its source meaning. */
    readonly "custom_zones"?: boolean;
    /** Native max field; preserve its source meaning. */
    readonly "max"?: number | `${bigint}`;
};
/** Native schema DetailedSegment. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedSegment = (StravaWireSummarySegment & {
    readonly [field: string]: unknown;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native map field; preserve its source meaning. */
    readonly "map"?: StravaWirePolylineMap;
    /** Native effort count field; preserve its source meaning. */
    readonly "effort_count"?: number | `${bigint}`;
    /** Native athlete count field; preserve its source meaning. */
    readonly "athlete_count"?: number | `${bigint}`;
    /** Native hazardous field; preserve its source meaning. */
    readonly "hazardous"?: boolean;
    /** Native star count field; preserve its source meaning. */
    readonly "star_count"?: number | `${bigint}`;
});
/** Native schema SummarySegment. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummarySegment = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native activity type field; preserve its source meaning. */
    readonly "activity_type"?: "Ride" | "Run" | (string & {});
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. Documented units/context: percent. */
    readonly "average_grade"?: number;
    /** Native float representation. Documented units/context: percent. */
    readonly "maximum_grade"?: number;
    /** Native float representation. */
    readonly "elevation_high"?: number;
    /** Native float representation. */
    readonly "elevation_low"?: number;
    /** Native start latlng field; preserve its source meaning. */
    readonly "start_latlng"?: StravaWireLatLng;
    /** Native end latlng field; preserve its source meaning. */
    readonly "end_latlng"?: StravaWireLatLng;
    /** Native climb category field; preserve its source meaning. */
    readonly "climb_category"?: number | `${bigint}`;
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native private field; preserve its source meaning. */
    readonly "private"?: boolean;
    /** Native athlete pr effort field; preserve its source meaning. */
    readonly "athlete_pr_effort"?: StravaWireSummaryPRSegmentEffort;
    /** Native athlete segment stats field; preserve its source meaning. */
    readonly "athlete_segment_stats"?: StravaWireSummarySegmentEffort;
};
/** Native schema ExplorerResponse. @see https://developers.strava.com/docs/reference/ */
export type StravaWireExplorerResponse = {
    readonly [field: string]: unknown;
    /** Native segments field; preserve its source meaning. */
    readonly "segments"?: readonly (StravaWireExplorerSegment)[];
};
/** Native schema ExplorerSegment. @see https://developers.strava.com/docs/reference/ */
export type StravaWireExplorerSegment = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Documented minimum: 0. Documented maximum: 5. */
    readonly "climb_category"?: number | `${bigint}`;
    /** Native climb category desc field; preserve its source meaning. */
    readonly "climb_category_desc"?: "NC" | "4" | "3" | "2" | "1" | "HC" | (string & {});
    /** Native float representation. Documented units/context: percent. */
    readonly "avg_grade"?: number;
    /** Native start latlng field; preserve its source meaning. */
    readonly "start_latlng"?: StravaWireLatLng;
    /** Native end latlng field; preserve its source meaning. */
    readonly "end_latlng"?: StravaWireLatLng;
    /** Native float representation. */
    readonly "elev_difference"?: number;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native points field; preserve its source meaning. */
    readonly "points"?: string;
};
/** Native schema DetailedSegmentEffort. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedSegmentEffort = (StravaWireSummarySegmentEffort & {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: StravaWireMetaActivity;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireMetaAthlete;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native float representation. */
    readonly "average_watts"?: number;
    /** Native device watts field; preserve its source meaning. */
    readonly "device_watts"?: boolean;
    /** Native float representation. */
    readonly "average_heartrate"?: number;
    /** Native float representation. */
    readonly "max_heartrate"?: number;
    /** Native segment field; preserve its source meaning. */
    readonly "segment"?: StravaWireSummarySegment;
    /** Documented minimum: 1. Documented maximum: 10. */
    readonly "kom_rank"?: number | `${bigint}`;
    /** Documented minimum: 1. Documented maximum: 3. */
    readonly "pr_rank"?: number | `${bigint}`;
    /** Native hidden field; preserve its source meaning. */
    readonly "hidden"?: boolean;
});
/** Native schema SummarySegmentEffort. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummarySegmentEffort = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "activity_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native is kom field; preserve its source meaning. */
    readonly "is_kom"?: boolean;
};
/** Native schema SummaryPRSegmentEffort. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummaryPRSegmentEffort = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "pr_activity_id"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pr_elapsed_time"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "pr_date"?: string;
    /** Native effort count field; preserve its source meaning. */
    readonly "effort_count"?: number | `${bigint}`;
};
/** Native schema DetailedActivity. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedActivity = (StravaWireSummaryActivity & {
    readonly [field: string]: unknown;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native photos field; preserve its source meaning. */
    readonly "photos"?: StravaWirePhotosSummary;
    /** Native gear field; preserve its source meaning. */
    readonly "gear"?: StravaWireSummaryGear;
    /** Native float representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number;
    /** Native segment efforts field; preserve its source meaning. */
    readonly "segment_efforts"?: readonly (StravaWireDetailedSegmentEffort)[];
    /** Native device name field; preserve its source meaning. */
    readonly "device_name"?: string;
    /** Native embed token field; preserve its source meaning. */
    readonly "embed_token"?: string;
    /** Native splits metric field; preserve its source meaning. */
    readonly "splits_metric"?: readonly (StravaWireSplit)[];
    /** Native splits standard field; preserve its source meaning. */
    readonly "splits_standard"?: readonly (StravaWireSplit)[];
    /** Native laps field; preserve its source meaning. */
    readonly "laps"?: readonly (StravaWireLap)[];
    /** Native best efforts field; preserve its source meaning. */
    readonly "best_efforts"?: readonly (StravaWireDetailedSegmentEffort)[];
});
/** Native schema SummaryActivity. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummaryActivity = (StravaWireMetaActivity & {
    readonly [field: string]: unknown;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native int64 representation. */
    readonly "upload_id"?: number | `${bigint}`;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireMetaAthlete;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native float representation. */
    readonly "elev_high"?: number;
    /** Native float representation. */
    readonly "elev_low"?: number;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: StravaWireActivityType;
    /** Native sport type field; preserve its source meaning. */
    readonly "sport_type"?: StravaWireSportType;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone"?: string;
    /** Native start latlng field; preserve its source meaning. */
    readonly "start_latlng"?: StravaWireLatLng;
    /** Native end latlng field; preserve its source meaning. */
    readonly "end_latlng"?: StravaWireLatLng;
    /** Native achievement count field; preserve its source meaning. */
    readonly "achievement_count"?: number | `${bigint}`;
    /** Native kudos count field; preserve its source meaning. */
    readonly "kudos_count"?: number | `${bigint}`;
    /** Native comment count field; preserve its source meaning. */
    readonly "comment_count"?: number | `${bigint}`;
    /** Documented minimum: 1. */
    readonly "athlete_count"?: number | `${bigint}`;
    /** Native photo count field; preserve its source meaning. */
    readonly "photo_count"?: number | `${bigint}`;
    /** Native total photo count field; preserve its source meaning. */
    readonly "total_photo_count"?: number | `${bigint}`;
    /** Native map field; preserve its source meaning. */
    readonly "map"?: StravaWirePolylineMap;
    /** Native device name field; preserve its source meaning. */
    readonly "device_name"?: string;
    /** Native trainer field; preserve its source meaning. */
    readonly "trainer"?: boolean;
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly ("WithPet" | "Recovery" | "Competition" | "ForACause" | "Commute" | (string & {}))[];
    /** Native manual field; preserve its source meaning. */
    readonly "manual"?: boolean;
    /** Native private field; preserve its source meaning. */
    readonly "private"?: boolean;
    /** Native flagged field; preserve its source meaning. */
    readonly "flagged"?: boolean;
    /** Native workout type field; preserve its source meaning. */
    readonly "workout_type"?: number | `${bigint}`;
    /** Native upload id str field; preserve its source meaning. */
    readonly "upload_id_str"?: string;
    /** Native float representation. Documented units/context: second. */
    readonly "average_speed"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "max_speed"?: number;
    /** Native has kudoed field; preserve its source meaning. */
    readonly "has_kudoed"?: boolean;
    /** Native hide from home field; preserve its source meaning. */
    readonly "hide_from_home"?: boolean;
    /** Native gear id field; preserve its source meaning. */
    readonly "gear_id"?: string;
    /** Native float representation. Documented units/context: kilojoule. */
    readonly "kilojoules"?: number;
    /** Native float representation. */
    readonly "average_watts"?: number;
    /** Native device watts field; preserve its source meaning. */
    readonly "device_watts"?: boolean;
    /** Native max watts field; preserve its source meaning. */
    readonly "max_watts"?: number | `${bigint}`;
    /** Native weighted average watts field; preserve its source meaning. */
    readonly "weighted_average_watts"?: number | `${bigint}`;
});
/** Native schema MetaActivity. @see https://developers.strava.com/docs/reference/ */
export type StravaWireMetaActivity = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
};
/** Native schema UpdatableActivity. @see https://developers.strava.com/docs/reference/ */
export type StravaWireUpdatableActivity = {
    readonly [field: string]: unknown;
    /** Native commute field; preserve its source meaning. */
    readonly "commute"?: boolean;
    /** Native trainer field; preserve its source meaning. */
    readonly "trainer"?: boolean;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: {
        readonly [field: string]: unknown;
        /** Native WithPet field; preserve its source meaning. */
        readonly "WithPet"?: boolean;
        /** Native Recovery field; preserve its source meaning. */
        readonly "Recovery"?: boolean;
        /** Native Competition field; preserve its source meaning. */
        readonly "Competition"?: boolean;
        /** Native ForACause field; preserve its source meaning. */
        readonly "ForACause"?: boolean;
        /** Native Commute field; preserve its source meaning. */
        readonly "Commute"?: boolean;
    };
    /** Native hide from home field; preserve its source meaning. */
    readonly "hide_from_home"?: boolean;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: StravaWireActivityType;
    /** Native sport type field; preserve its source meaning. */
    readonly "sport_type"?: StravaWireSportType;
    /** Native gear id field; preserve its source meaning. */
    readonly "gear_id"?: string;
};
/** Native schema ClubActivity. @see https://developers.strava.com/docs/reference/ */
export type StravaWireClubActivity = {
    readonly [field: string]: unknown;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireMetaAthlete;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: StravaWireActivityType;
    /** Native sport type field; preserve its source meaning. */
    readonly "sport_type"?: StravaWireSportType;
    /** Native workout type field; preserve its source meaning. */
    readonly "workout_type"?: number | `${bigint}`;
};
/** Native schema Lap. @see https://developers.strava.com/docs/reference/ */
export type StravaWireLap = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native activity field; preserve its source meaning. */
    readonly "activity"?: StravaWireMetaActivity;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireMetaAthlete;
    /** Native float representation. */
    readonly "average_cadence"?: number;
    /** Native float representation. */
    readonly "average_speed"?: number;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native start index field; preserve its source meaning. */
    readonly "start_index"?: number | `${bigint}`;
    /** Native end index field; preserve its source meaning. */
    readonly "end_index"?: number | `${bigint}`;
    /** Native lap index field; preserve its source meaning. */
    readonly "lap_index"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: second. */
    readonly "max_speed"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native pace zone field; preserve its source meaning. */
    readonly "pace_zone"?: number | `${bigint}`;
    /** Native split field; preserve its source meaning. */
    readonly "split"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date_local"?: string;
    /** Native float representation. */
    readonly "total_elevation_gain"?: number;
};
/** Native schema Comment. @see https://developers.strava.com/docs/reference/ */
export type StravaWireComment = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "activity_id"?: number | `${bigint}`;
    /** Native text field; preserve its source meaning. */
    readonly "text"?: string;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireSummaryAthlete;
    /** Native date-time representation. */
    readonly "created_at"?: string;
};
/** Native schema DetailedClub. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedClub = (StravaWireSummaryClub & {
    readonly [field: string]: unknown;
    /** Native membership field; preserve its source meaning. */
    readonly "membership"?: "member" | "pending" | (string & {});
    /** Native admin field; preserve its source meaning. */
    readonly "admin"?: boolean;
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: boolean;
    /** Native following count field; preserve its source meaning. */
    readonly "following_count"?: number | `${bigint}`;
});
/** Native schema SummaryClub. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummaryClub = (StravaWireMetaClub & {
    readonly [field: string]: unknown;
    /** Native profile medium field; preserve its source meaning. */
    readonly "profile_medium"?: string;
    /** Native cover photo field; preserve its source meaning. */
    readonly "cover_photo"?: string;
    /** Native cover photo small field; preserve its source meaning. */
    readonly "cover_photo_small"?: string;
    /** Native sport type field; preserve its source meaning. */
    readonly "sport_type"?: "cycling" | "running" | "triathlon" | "other" | (string & {});
    /** Native activity types field; preserve its source meaning. */
    readonly "activity_types"?: readonly (StravaWireActivityType)[];
    /** Native city field; preserve its source meaning. */
    readonly "city"?: string;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: string;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native private field; preserve its source meaning. */
    readonly "private"?: boolean;
    /** Native member count field; preserve its source meaning. */
    readonly "member_count"?: number | `${bigint}`;
    /** Native featured field; preserve its source meaning. */
    readonly "featured"?: boolean;
    /** Native verified field; preserve its source meaning. */
    readonly "verified"?: boolean;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
});
/** Native schema MetaClub. @see https://developers.strava.com/docs/reference/ */
export type StravaWireMetaClub = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native resource state field; preserve its source meaning. */
    readonly "resource_state"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema ClubAnnouncement. @see https://developers.strava.com/docs/reference/ */
export type StravaWireClubAnnouncement = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "club_id"?: number | `${bigint}`;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireSummaryAthlete;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
};
/** Native schema MembershipApplication. @see https://developers.strava.com/docs/reference/ */
export type StravaWireMembershipApplication = {
    readonly [field: string]: unknown;
    /** Native success field; preserve its source meaning. */
    readonly "success"?: boolean;
    /** Native active field; preserve its source meaning. */
    readonly "active"?: boolean;
    /** Native membership field; preserve its source meaning. */
    readonly "membership"?: "member" | "pending" | (string & {});
};
/** Native schema DetailedGear. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDetailedGear = (StravaWireSummaryGear & {
    readonly [field: string]: unknown;
    /** Native brand name field; preserve its source meaning. */
    readonly "brand_name"?: string;
    /** Native model name field; preserve its source meaning. */
    readonly "model_name"?: string;
    /** Native frame type field; preserve its source meaning. */
    readonly "frame_type"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
});
/** Native schema SummaryGear. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSummaryGear = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native resource state field; preserve its source meaning. */
    readonly "resource_state"?: number | `${bigint}`;
    /** Native primary field; preserve its source meaning. */
    readonly "primary"?: boolean;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
};
/** Native schema Route. @see https://developers.strava.com/docs/reference/ */
export type StravaWireRoute = {
    readonly [field: string]: unknown;
    /** Native athlete field; preserve its source meaning. */
    readonly "athlete"?: StravaWireSummaryAthlete;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Native float representation. */
    readonly "elevation_gain"?: number;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native id str field; preserve its source meaning. */
    readonly "id_str"?: string;
    /** Native map field; preserve its source meaning. */
    readonly "map"?: StravaWirePolylineMap;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native private field; preserve its source meaning. */
    readonly "private"?: boolean;
    /** Native starred field; preserve its source meaning. */
    readonly "starred"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: number | `${bigint}`;
    /** Native sub type field; preserve its source meaning. */
    readonly "sub_type"?: number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "estimated_moving_time"?: number | `${bigint}`;
    /** Native segments field; preserve its source meaning. */
    readonly "segments"?: readonly (StravaWireSummarySegment)[];
    /** Native waypoints field; preserve its source meaning. */
    readonly "waypoints"?: readonly (StravaWireWaypoint)[];
};
/** Native schema Upload. @see https://developers.strava.com/docs/reference/ */
export type StravaWireUpload = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native id str field; preserve its source meaning. */
    readonly "id_str"?: string;
    /** Native external id field; preserve its source meaning. */
    readonly "external_id"?: string;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native int64 representation. */
    readonly "activity_id"?: number | `${bigint}`;
};
/** Native schema StreamType. @see https://developers.strava.com/docs/reference/ */
export type StravaWireStreamType = "time" | "distance" | "latlng" | "altitude" | "velocity_smooth" | "heartrate" | "cadence" | "watts" | "temp" | "moving" | "grade_smooth" | (string & {});
/** Native schema BaseStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireBaseStream = {
    readonly [field: string]: unknown;
    /** Native original size field; preserve its source meaning. */
    readonly "original_size"?: number | `${bigint}`;
    /** Native resolution field; preserve its source meaning. */
    readonly "resolution"?: "low" | "medium" | "high" | (string & {});
    /** Native series type field; preserve its source meaning. */
    readonly "series_type"?: "distance" | "time" | (string & {});
};
/** Native schema DistanceStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireDistanceStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (number)[];
});
/** Native schema TimeStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireTimeStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Documented units/context: second. */
    readonly "data"?: readonly (number | `${bigint}`)[];
});
/** Native schema LatLngStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireLatLngStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (StravaWireLatLng)[];
});
/** Native schema AltitudeStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireAltitudeStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (number)[];
});
/** Native schema SmoothVelocityStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSmoothVelocityStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Documented units/context: second. */
    readonly "data"?: readonly (number)[];
});
/** Native schema HeartrateStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireHeartrateStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "data"?: readonly (number | `${bigint}`)[];
});
/** Native schema CadenceStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireCadenceStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "data"?: readonly (number | `${bigint}`)[];
});
/** Native schema PowerStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWirePowerStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (number | `${bigint}`)[];
});
/** Native schema TemperatureStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireTemperatureStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (number | `${bigint}`)[];
});
/** Native schema MovingStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireMovingStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (boolean)[];
});
/** Native schema SmoothGradeStream. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSmoothGradeStream = (StravaWireBaseStream & {
    readonly [field: string]: unknown;
    /** Documented units/context: percent. */
    readonly "data"?: readonly (number)[];
});
/** Native schema StreamSet. @see https://developers.strava.com/docs/reference/ */
export type StravaWireStreamSet = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: StravaWireTimeStream;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: StravaWireDistanceStream;
    /** Native latlng field; preserve its source meaning. */
    readonly "latlng"?: StravaWireLatLngStream;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: StravaWireAltitudeStream;
    /** Native velocity smooth field; preserve its source meaning. */
    readonly "velocity_smooth"?: StravaWireSmoothVelocityStream;
    /** Native heartrate field; preserve its source meaning. */
    readonly "heartrate"?: StravaWireHeartrateStream;
    /** Native cadence field; preserve its source meaning. */
    readonly "cadence"?: StravaWireCadenceStream;
    /** Native watts field; preserve its source meaning. */
    readonly "watts"?: StravaWirePowerStream;
    /** Native temp field; preserve its source meaning. */
    readonly "temp"?: StravaWireTemperatureStream;
    /** Native moving field; preserve its source meaning. */
    readonly "moving"?: StravaWireMovingStream;
    /** Native grade smooth field; preserve its source meaning. */
    readonly "grade_smooth"?: StravaWireSmoothGradeStream;
};
/** Native schema ActivityTotal. @see https://developers.strava.com/docs/reference/ */
export type StravaWireActivityTotal = {
    readonly [field: string]: unknown;
    /** Native count field; preserve its source meaning. */
    readonly "count"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "elevation_gain"?: number;
    /** Native achievement count field; preserve its source meaning. */
    readonly "achievement_count"?: number | `${bigint}`;
};
/** Native schema PolylineMap. @see https://developers.strava.com/docs/reference/ */
export type StravaWirePolylineMap = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native polyline field; preserve its source meaning. */
    readonly "polyline"?: string;
    /** Native summary polyline field; preserve its source meaning. */
    readonly "summary_polyline"?: string;
};
/** Native schema LatLng. @see https://developers.strava.com/docs/reference/ */
export type StravaWireLatLng = readonly (number)[];
/** Native schema PhotosSummary. @see https://developers.strava.com/docs/reference/ */
export type StravaWirePhotosSummary = {
    readonly [field: string]: unknown;
    /** Native count field; preserve its source meaning. */
    readonly "count"?: number | `${bigint}`;
    /** Native primary field; preserve its source meaning. */
    readonly "primary"?: {
        readonly [field: string]: unknown;
        /** Native int64 representation. */
        readonly "id"?: number | `${bigint}`;
        /** Native source field; preserve its source meaning. */
        readonly "source"?: number | `${bigint}`;
        /** Native unique id field; preserve its source meaning. */
        readonly "unique_id"?: string;
        /** Native urls field; preserve its source meaning. */
        readonly "urls"?: {
            readonly [field: string]: string;
        };
    };
};
/** Native schema Split. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSplit = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: second. */
    readonly "average_speed"?: number;
    /** Native float representation. */
    readonly "distance"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "elapsed_time"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "elevation_difference"?: number;
    /** Native pace zone field; preserve its source meaning. */
    readonly "pace_zone"?: number | `${bigint}`;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number | `${bigint}`;
    /** Native split field; preserve its source meaning. */
    readonly "split"?: number | `${bigint}`;
};
/** Native schema ActivityType. @see https://developers.strava.com/docs/reference/ */
export type StravaWireActivityType = "AlpineSki" | "BackcountrySki" | "Canoeing" | "Crossfit" | "EBikeRide" | "Elliptical" | "Golf" | "Handcycle" | "Hike" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "NordicSki" | "Ride" | "RockClimbing" | "RollerSki" | "Rowing" | "Run" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "StairStepper" | "StandUpPaddling" | "Surfing" | "Swim" | "Velomobile" | "VirtualRide" | "VirtualRun" | "Walk" | "WeightTraining" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | (string & {});
/** Native schema SportType. @see https://developers.strava.com/docs/reference/ */
export type StravaWireSportType = "AlpineSki" | "BackcountrySki" | "Badminton" | "Basketball" | "Canoeing" | "Cricket" | "Crossfit" | "Dance" | "EBikeRide" | "Elliptical" | "EMountainBikeRide" | "Golf" | "GravelRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hike" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "NordicSki" | "Padel" | "PhysicalTherapy" | "Pickleball" | "Pilates" | "Racquetball" | "Ride" | "RockClimbing" | "RollerSki" | "Rowing" | "Run" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "Swim" | "TableTennis" | "Tennis" | "TrailRun" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "Volleyball" | "Walk" | "WeightTraining" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | (string & {});
/** Native schema Waypoint. @see https://developers.strava.com/docs/reference/ */
export type StravaWireWaypoint = {
    readonly [field: string]: unknown;
    /** Native latlng field; preserve its source meaning. */
    readonly "latlng"?: StravaWireLatLng;
    /** Native target latlng field; preserve its source meaning. */
    readonly "target_latlng"?: StravaWireLatLng;
    /** Native categories field; preserve its source meaning. */
    readonly "categories"?: readonly (string)[];
    /** Native title field; preserve its source meaning. */
    readonly "title"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native float representation. */
    readonly "distance_into_route"?: number;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface StravaWireModels {
    readonly "ActivityStats": StravaWireActivityStats;
    readonly "Fault": StravaWireFault;
    readonly "Error": StravaWireError;
    readonly "DetailedAthlete": StravaWireDetailedAthlete;
    readonly "SummaryAthlete": StravaWireSummaryAthlete;
    readonly "ClubAthlete": StravaWireClubAthlete;
    readonly "MetaAthlete": StravaWireMetaAthlete;
    readonly "Zones": StravaWireZones;
    readonly "HeartRateZoneRanges": StravaWireHeartRateZoneRanges;
    readonly "PowerZoneRanges": StravaWirePowerZoneRanges;
    readonly "ZoneRanges": StravaWireZoneRanges;
    readonly "ZoneRange": StravaWireZoneRange;
    readonly "TimedZoneRange": StravaWireTimedZoneRange;
    readonly "TimedZoneDistribution": StravaWireTimedZoneDistribution;
    readonly "ActivityZone": StravaWireActivityZone;
    readonly "DetailedSegment": StravaWireDetailedSegment;
    readonly "SummarySegment": StravaWireSummarySegment;
    readonly "ExplorerResponse": StravaWireExplorerResponse;
    readonly "ExplorerSegment": StravaWireExplorerSegment;
    readonly "DetailedSegmentEffort": StravaWireDetailedSegmentEffort;
    readonly "SummarySegmentEffort": StravaWireSummarySegmentEffort;
    readonly "SummaryPRSegmentEffort": StravaWireSummaryPRSegmentEffort;
    readonly "DetailedActivity": StravaWireDetailedActivity;
    readonly "SummaryActivity": StravaWireSummaryActivity;
    readonly "MetaActivity": StravaWireMetaActivity;
    readonly "UpdatableActivity": StravaWireUpdatableActivity;
    readonly "ClubActivity": StravaWireClubActivity;
    readonly "Lap": StravaWireLap;
    readonly "Comment": StravaWireComment;
    readonly "DetailedClub": StravaWireDetailedClub;
    readonly "SummaryClub": StravaWireSummaryClub;
    readonly "MetaClub": StravaWireMetaClub;
    readonly "ClubAnnouncement": StravaWireClubAnnouncement;
    readonly "MembershipApplication": StravaWireMembershipApplication;
    readonly "DetailedGear": StravaWireDetailedGear;
    readonly "SummaryGear": StravaWireSummaryGear;
    readonly "Route": StravaWireRoute;
    readonly "Upload": StravaWireUpload;
    readonly "StreamType": StravaWireStreamType;
    readonly "BaseStream": StravaWireBaseStream;
    readonly "DistanceStream": StravaWireDistanceStream;
    readonly "TimeStream": StravaWireTimeStream;
    readonly "LatLngStream": StravaWireLatLngStream;
    readonly "AltitudeStream": StravaWireAltitudeStream;
    readonly "SmoothVelocityStream": StravaWireSmoothVelocityStream;
    readonly "HeartrateStream": StravaWireHeartrateStream;
    readonly "CadenceStream": StravaWireCadenceStream;
    readonly "PowerStream": StravaWirePowerStream;
    readonly "TemperatureStream": StravaWireTemperatureStream;
    readonly "MovingStream": StravaWireMovingStream;
    readonly "SmoothGradeStream": StravaWireSmoothGradeStream;
    readonly "StreamSet": StravaWireStreamSet;
    readonly "ActivityTotal": StravaWireActivityTotal;
    readonly "PolylineMap": StravaWirePolylineMap;
    readonly "LatLng": StravaWireLatLng;
    readonly "PhotosSummary": StravaWirePhotosSummary;
    readonly "Split": StravaWireSplit;
    readonly "ActivityType": StravaWireActivityType;
    readonly "SportType": StravaWireSportType;
    readonly "Waypoint": StravaWireWaypoint;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface StravaWireResponses {
    /** GET /athletes/{id}/stats; preserve native fields. */
    readonly "getStats": StravaWireActivityStats;
    /** GET /athlete; preserve native fields. */
    readonly "getLoggedInAthlete": StravaWireDetailedAthlete;
    /** PUT /athlete; preserve native fields. */
    readonly "updateLoggedInAthlete": StravaWireDetailedAthlete;
    /** GET /athlete/zones; preserve native fields. */
    readonly "getLoggedInAthleteZones": StravaWireZones;
    /** GET /segments/{id}; preserve native fields. */
    readonly "getSegmentById": StravaWireDetailedSegment;
    /** GET /segments/starred; preserve native fields. */
    readonly "getLoggedInAthleteStarredSegments": readonly (StravaWireSummarySegment)[];
    /** PUT /segments/{id}/starred; preserve native fields. */
    readonly "starSegment": StravaWireDetailedSegment;
    /** GET /segment_efforts; preserve native fields. */
    readonly "getEffortsBySegmentId": readonly (StravaWireDetailedSegmentEffort)[];
    /** GET /segments/explore; preserve native fields. */
    readonly "exploreSegments": StravaWireExplorerResponse;
    /** GET /segment_efforts/{id}; preserve native fields. */
    readonly "getSegmentEffortById": StravaWireDetailedSegmentEffort;
    /** POST /activities; preserve native fields. */
    readonly "createActivity": StravaWireDetailedActivity;
    /** GET /activities/{id}; preserve native fields. */
    readonly "getActivityById": StravaWireDetailedActivity;
    /** PUT /activities/{id}; preserve native fields. */
    readonly "updateActivityById": StravaWireDetailedActivity;
    /** GET /athlete/activities; preserve native fields. */
    readonly "getLoggedInAthleteActivities": readonly (StravaWireSummaryActivity)[];
    /** GET /activities/{id}/laps; preserve native fields. */
    readonly "getLapsByActivityId": readonly (StravaWireLap)[];
    /** GET /activities/{id}/zones; preserve native fields. */
    readonly "getZonesByActivityId": readonly (StravaWireActivityZone)[];
    /** GET /activities/{id}/comments; preserve native fields. */
    readonly "getCommentsByActivityId": readonly (StravaWireComment)[];
    /** GET /activities/{id}/kudos; preserve native fields. */
    readonly "getKudoersByActivityId": readonly (StravaWireSummaryAthlete)[];
    /** GET /clubs/{id}; preserve native fields. */
    readonly "getClubById": StravaWireDetailedClub;
    /** GET /athlete/clubs; preserve native fields. */
    readonly "getLoggedInAthleteClubs": readonly (StravaWireSummaryClub)[];
    /** GET /gear/{id}; preserve native fields. */
    readonly "getGearById": StravaWireDetailedGear;
    /** GET /routes/{id}; preserve native fields. */
    readonly "getRouteById": StravaWireRoute;
    /** GET /athletes/{id}/routes; preserve native fields. */
    readonly "getRoutesByAthleteId": readonly (StravaWireRoute)[];
    /** GET /routes/{id}/export_gpx; preserve native fields. */
    readonly "getRouteAsGPX": unknown;
    /** GET /routes/{id}/export_tcx; preserve native fields. */
    readonly "getRouteAsTCX": unknown;
    /** POST /uploads; preserve native fields. */
    readonly "createUpload": StravaWireUpload;
    /** GET /uploads/{uploadId}; preserve native fields. */
    readonly "getUploadById": StravaWireUpload;
    /** GET /activities/{id}/streams; preserve native fields. */
    readonly "getActivityStreams": StravaWireStreamSet;
    /** GET /segment_efforts/{id}/streams; preserve native fields. */
    readonly "getSegmentEffortStreams": StravaWireStreamSet;
    /** GET /segments/{id}/streams; preserve native fields. */
    readonly "getSegmentStreams": StravaWireStreamSet;
    /** GET /routes/{id}/streams; preserve native fields. */
    readonly "getRouteStreams": StravaWireStreamSet;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface StravaWireGetResponses {
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athletes/{id}/stats": StravaWireResponses["getStats"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athlete": StravaWireResponses["getLoggedInAthlete"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athlete/zones": StravaWireResponses["getLoggedInAthleteZones"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segments/{id}": StravaWireResponses["getSegmentById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segments/starred": StravaWireResponses["getLoggedInAthleteStarredSegments"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segment_efforts": StravaWireResponses["getEffortsBySegmentId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segments/explore": StravaWireResponses["exploreSegments"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segment_efforts/{id}": StravaWireResponses["getSegmentEffortById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}": StravaWireResponses["getActivityById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athlete/activities": StravaWireResponses["getLoggedInAthleteActivities"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}/laps": StravaWireResponses["getLapsByActivityId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}/zones": StravaWireResponses["getZonesByActivityId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}/comments": StravaWireResponses["getCommentsByActivityId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}/kudos": StravaWireResponses["getKudoersByActivityId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/clubs/{id}": StravaWireResponses["getClubById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athlete/clubs": StravaWireResponses["getLoggedInAthleteClubs"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/gear/{id}": StravaWireResponses["getGearById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/routes/{id}": StravaWireResponses["getRouteById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/athletes/{id}/routes": StravaWireResponses["getRoutesByAthleteId"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/routes/{id}/export_gpx": StravaWireResponses["getRouteAsGPX"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/routes/{id}/export_tcx": StravaWireResponses["getRouteAsTCX"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/uploads/{uploadId}": StravaWireResponses["getUploadById"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/activities/{id}/streams": StravaWireResponses["getActivityStreams"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segment_efforts/{id}/streams": StravaWireResponses["getSegmentEffortStreams"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/segments/{id}/streams": StravaWireResponses["getSegmentStreams"];
    /** @see https://developers.strava.com/docs/reference/ */
    readonly "/routes/{id}/streams": StravaWireResponses["getRouteStreams"];
}
