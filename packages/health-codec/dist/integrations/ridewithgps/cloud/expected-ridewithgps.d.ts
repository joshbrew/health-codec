/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://ridewithgps.com/api/v1/doc

 */
/** Native schema Error. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireError = {
    readonly [field: string]: unknown;
    /** Native errors field; preserve its source meaning. */
    readonly "errors": readonly (string)[];
};
/** Native schema PaginationMeta. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePaginationMeta = {
    readonly [field: string]: unknown;
    /** Native record count field; preserve its source meaning. */
    readonly "record_count": number | `${bigint}`;
    /** Native page count field; preserve its source meaning. */
    readonly "page_count": number | `${bigint}`;
    /** Native page size field; preserve its source meaning. */
    readonly "page_size": number | `${bigint}`;
    /** May be null. */
    readonly "next_page_url"?: (string) | null;
};
/** Native schema UserSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireUserSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema User. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireUser = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native first name field; preserve its source meaning. */
    readonly "first_name"?: string;
    /** Native last name field; preserve its source meaning. */
    readonly "last_name"?: string;
    /** Native display name field; preserve its source meaning. */
    readonly "display_name"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema AuthToken. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireAuthToken = {
    readonly [field: string]: unknown;
    /** Native auth token field; preserve its source meaning. */
    readonly "auth_token"?: string;
    /** Native api key field; preserve its source meaning. */
    readonly "api_key"?: string;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
    /** Native user field; preserve its source meaning. */
    readonly "user"?: RideWithGpsWireUser;
};
/** Native schema Photo. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePhoto = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native highlighted field; preserve its source meaning. */
    readonly "highlighted"?: boolean;
    /** May be null. */
    readonly "caption"?: (string) | null;
    /** Native double representation. May be null. */
    readonly "lat"?: (number) | null;
    /** Native double representation. May be null. */
    readonly "lng"?: (number) | null;
    /** May be null. */
    readonly "elevation"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "location"?: (string) | null;
    /** May be null. */
    readonly "locality"?: (string) | null;
    /** May be null. */
    readonly "administrative_area"?: (string) | null;
    /** May be null. */
    readonly "country_code"?: (string) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
};
/** Native schema PointOfInterestSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePointOfInterestSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native type id field; preserve its source meaning. */
    readonly "type_id"?: number | `${bigint}`;
    /** Native type name field; preserve its source meaning. */
    readonly "type_name"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native lat field; preserve its source meaning. */
    readonly "lat"?: number;
    /** Native lng field; preserve its source meaning. */
    readonly "lng"?: number;
};
/** Native schema PointOfInterest. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePointOfInterest = (RideWithGpsWirePointOfInterestSummary & {
    readonly [field: string]: unknown;
    /** Native distances field; preserve its source meaning. */
    readonly "distances"?: readonly (number)[];
    /** Native tag names field; preserve its source meaning. */
    readonly "tag_names"?: readonly (string)[];
});
/** Native schema PointOfInterestPayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePointOfInterestPayload = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event"?: {
        readonly [field: string]: unknown;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
        /** May be null. */
        readonly "description"?: (string) | null;
        /** Native poi type field; preserve its source meaning. */
        readonly "poi_type"?: string;
        /** May be null. */
        readonly "url"?: (string) | null;
        /** Native lat field; preserve its source meaning. */
        readonly "lat"?: number;
        /** Native lng field; preserve its source meaning. */
        readonly "lng"?: number;
    };
};
/** Native schema Gear. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireGear = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** May be null. */
    readonly "make"?: (string) | null;
    /** May be null. */
    readonly "model"?: (string) | null;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** Native exclude from totals field; preserve its source meaning. */
    readonly "exclude_from_totals"?: boolean;
    /** Native date-time representation. */
    readonly "created_at"?: string;
};
/** Native schema EventParticipantUser. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireEventParticipantUser = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** May be null. */
    readonly "email"?: (string) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema EventParticipant. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireEventParticipant = {
    readonly [field: string]: unknown;
    /** Native user field; preserve its source meaning. */
    readonly "user"?: RideWithGpsWireEventParticipantUser;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema CoursePoint. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireCoursePoint = {
    readonly [field: string]: unknown;
    /** Native x field; preserve its source meaning. */
    readonly "x"?: number;
    /** Native y field; preserve its source meaning. */
    readonly "y"?: number;
    /** Native d field; preserve its source meaning. */
    readonly "d"?: number;
    /** Native i field; preserve its source meaning. */
    readonly "i"?: number | `${bigint}`;
    /** Native t field; preserve its source meaning. */
    readonly "t"?: string;
    /** Native n field; preserve its source meaning. */
    readonly "n"?: string;
    /** Native  e field; preserve its source meaning. */
    readonly "_e"?: boolean;
};
/** Native schema TrackPointRoute. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTrackPointRoute = {
    readonly [field: string]: unknown;
    /** Native x field; preserve its source meaning. */
    readonly "x"?: number;
    /** Native y field; preserve its source meaning. */
    readonly "y"?: number;
    /** Native d field; preserve its source meaning. */
    readonly "d"?: number;
    /** Native e field; preserve its source meaning. */
    readonly "e"?: number;
    /** Native S field; preserve its source meaning. */
    readonly "S"?: number | `${bigint}`;
    /** Native R field; preserve its source meaning. */
    readonly "R"?: number | `${bigint}`;
};
/** Native schema TrackPointTrip. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTrackPointTrip = {
    readonly [field: string]: unknown;
    /** Native x field; preserve its source meaning. */
    readonly "x"?: number;
    /** Native y field; preserve its source meaning. */
    readonly "y"?: number;
    /** Native d field; preserve its source meaning. */
    readonly "d"?: number;
    /** Native e field; preserve its source meaning. */
    readonly "e"?: number | `${bigint}`;
    /** Documented units/context: second. */
    readonly "t"?: number | `${bigint}`;
    /** Documented units/context: hour. */
    readonly "s"?: number;
    /** Native T field; preserve its source meaning. */
    readonly "T"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "h"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "c"?: number | `${bigint}`;
    /** Native p field; preserve its source meaning. */
    readonly "p"?: number | `${bigint}`;
    /** Documented units/context: percent. */
    readonly "pb"?: number | `${bigint}`;
    /** Native lap field; preserve its source meaning. */
    readonly "lap"?: boolean;
    /** Native k field; preserve its source meaning. */
    readonly "k"?: boolean;
    /** Native m field; preserve its source meaning. */
    readonly "m"?: boolean;
};
/** Native schema RouteSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireRouteSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native html url field; preserve its source meaning. */
    readonly "html_url"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** May be null. */
    readonly "locality"?: (string) | null;
    /** May be null. */
    readonly "administrative_area"?: (string) | null;
    /** May be null. */
    readonly "country_code"?: (string) | null;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: number;
    /** Native elevation gain field; preserve its source meaning. */
    readonly "elevation_gain"?: number;
    /** Native elevation loss field; preserve its source meaning. */
    readonly "elevation_loss"?: number;
    /** Native first lat field; preserve its source meaning. */
    readonly "first_lat"?: number;
    /** Native first lng field; preserve its source meaning. */
    readonly "first_lng"?: number;
    /** Native last lat field; preserve its source meaning. */
    readonly "last_lat"?: number;
    /** Native last lng field; preserve its source meaning. */
    readonly "last_lng"?: number;
    /** Native sw lat field; preserve its source meaning. */
    readonly "sw_lat"?: number;
    /** Native sw lng field; preserve its source meaning. */
    readonly "sw_lng"?: number;
    /** Native ne lat field; preserve its source meaning. */
    readonly "ne_lat"?: number;
    /** Native ne lng field; preserve its source meaning. */
    readonly "ne_lng"?: number;
    /** May be null. */
    readonly "track_type"?: (string) | null;
    /** May be null. */
    readonly "terrain"?: (string) | null;
    /** May be null. */
    readonly "difficulty"?: (string) | null;
    /** May be null. */
    readonly "unpaved_pct"?: (number) | null;
    /** May be null. */
    readonly "surface"?: (string) | null;
    /** May be null. */
    readonly "archived"?: (boolean) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema Route. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireRoute = (RideWithGpsWireRouteSummary & {
    readonly [field: string]: unknown;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native activity types field; preserve its source meaning. */
    readonly "activity_types"?: readonly ("cycling:generic" | "cycling:road" | "cycling:gravel" | "cycling:mountain" | "cycling:commute" | "walking:generic" | "walking:hiking" | "running:generic" | "driving:generic" | "motorcycling:generic" | "swimming:generic" | "snow:generic" | (string & {}))[];
    /** Native track points field; preserve its source meaning. */
    readonly "track_points"?: readonly (RideWithGpsWireTrackPointRoute)[];
    /** Native course points field; preserve its source meaning. */
    readonly "course_points"?: readonly (RideWithGpsWireCoursePoint)[];
    /** Native points of interest field; preserve its source meaning. */
    readonly "points_of_interest"?: readonly (RideWithGpsWirePointOfInterest)[];
    /** Native photos field; preserve its source meaning. */
    readonly "photos"?: readonly (RideWithGpsWirePhoto)[];
    /** Native collections field; preserve its source meaning. */
    readonly "collections"?: readonly (RideWithGpsWireCollectionSummary)[];
});
/** Native schema RoutePayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireRoutePayload = {
    readonly [field: string]: unknown;
    /** Native route field; preserve its source meaning. */
    readonly "route": {
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "name"?: (string) | null;
        /** May be null. */
        readonly "description"?: (string) | null;
        /** Native visibility field; preserve its source meaning. */
        readonly "visibility"?: string;
        /** Native activity types field; preserve its source meaning. */
        readonly "activity_types"?: readonly ("cycling:generic" | "cycling:road" | "cycling:gravel" | "cycling:mountain" | "cycling:commute" | "walking:generic" | "walking:hiking" | "running:generic" | "driving:generic" | "motorcycling:generic" | "swimming:generic" | "snow:generic" | (string & {}))[];
        /** Native archived field; preserve its source meaning. */
        readonly "archived"?: boolean;
    };
};
/** Native schema TripSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTripSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native web url field; preserve its source meaning. */
    readonly "web_url"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** Native date-time representation. May be null. */
    readonly "departed_at"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "time_zone"?: (string) | null;
    /** May be null. */
    readonly "locality"?: (string) | null;
    /** May be null. */
    readonly "administrative_area"?: (string) | null;
    /** May be null. */
    readonly "country_code"?: (string) | null;
    /** May be null. */
    readonly "activity_type"?: (string) | null;
    /** May be null. */
    readonly "fit_sport"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "fit_sub_sport"?: (number | `${bigint}`) | null;
    /** Native stationary field; preserve its source meaning. */
    readonly "stationary"?: boolean;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: number;
    /** Documented units/context: second. */
    readonly "duration"?: number;
    /** Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moving_time"?: number;
    /** Native elevation gain field; preserve its source meaning. */
    readonly "elevation_gain"?: number;
    /** Native elevation loss field; preserve its source meaning. */
    readonly "elevation_loss"?: number;
    /** May be null. */
    readonly "first_lat"?: (number) | null;
    /** May be null. */
    readonly "first_lng"?: (number) | null;
    /** May be null. */
    readonly "last_lat"?: (number) | null;
    /** May be null. */
    readonly "last_lng"?: (number) | null;
    /** May be null. */
    readonly "sw_lat"?: (number) | null;
    /** May be null. */
    readonly "sw_lng"?: (number) | null;
    /** May be null. */
    readonly "ne_lat"?: (number) | null;
    /** May be null. */
    readonly "ne_lng"?: (number) | null;
    /** May be null. */
    readonly "track_type"?: (string) | null;
    /** May be null. */
    readonly "terrain"?: (string) | null;
    /** May be null. */
    readonly "difficulty"?: (string) | null;
    /** May be null. */
    readonly "avg_speed"?: (number) | null;
    /** May be null. */
    readonly "max_speed"?: (number) | null;
    /** May be null. */
    readonly "avg_cad"?: (number) | null;
    /** May be null. */
    readonly "min_cad"?: (number) | null;
    /** May be null. */
    readonly "max_cad"?: (number) | null;
    /** May be null. */
    readonly "avg_hr"?: (number) | null;
    /** May be null. */
    readonly "min_hr"?: (number) | null;
    /** May be null. */
    readonly "max_hr"?: (number) | null;
    /** May be null. */
    readonly "avg_watts"?: (number) | null;
    /** May be null. */
    readonly "min_watts"?: (number) | null;
    /** May be null. */
    readonly "max_watts"?: (number) | null;
    /** May be null. */
    readonly "calories"?: (number) | null;
    /** May be null. */
    readonly "device"?: (string) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema Trip. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTrip = (RideWithGpsWireTripSummary & {
    readonly [field: string]: unknown;
    /** Native track points field; preserve its source meaning. */
    readonly "track_points"?: readonly (RideWithGpsWireTrackPointTrip)[];
    /** May be null. */
    readonly "gear"?: (RideWithGpsWireGear) | null;
    /** Native photos field; preserve its source meaning. */
    readonly "photos"?: readonly (RideWithGpsWirePhoto)[];
    /** Native collections field; preserve its source meaning. */
    readonly "collections"?: readonly (RideWithGpsWireCollectionSummary)[];
});
/** Native schema TripPayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTripPayload = {
    readonly [field: string]: unknown;
    /** Native trip field; preserve its source meaning. */
    readonly "trip": {
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "name"?: (string) | null;
        /** May be null. */
        readonly "description"?: (string) | null;
        /** Native visibility field; preserve its source meaning. */
        readonly "visibility"?: string;
        /** Native activity type field; preserve its source meaning. */
        readonly "activity_type"?: "other:generic" | "cycling:generic" | "cycling:road" | "cycling:gravel" | "cycling:cyclocross" | "cycling:mountain" | "cycling:recumbent" | "cycling:hand_cycling" | "cycling:commute" | "cycling:indoor" | "cycling:virtual" | "e_biking:generic" | "e_biking:road" | "e_biking:mountain" | "running:generic" | "running:road" | "running:trail" | "running:indoor" | "walking:generic" | "walking:hiking" | "walking:indoor" | "walking:speed" | "swimming:generic" | "swimming:lap" | "swimming:open_water" | "snow:generic" | "snow:alpine_skiing" | "snow:cross_country_skiing" | "snow:snowboarding" | "snow:snowshoeing" | "driving:generic" | "motorcycling:generic" | "motorcycling:atv" | "motorcycling:motocross" | "training:generic" | "training:strength" | "training:cardio" | "training:breathing" | "training:yoga" | "training:hiit" | (string & {});
    };
};
/** Native schema EventSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireEventSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native html url field; preserve its source meaning. */
    readonly "html_url"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** May be null. */
    readonly "logo_url"?: (string) | null;
    /** May be null. */
    readonly "banner_url"?: (string) | null;
    /** May be null. */
    readonly "location"?: (string) | null;
    /** May be null. */
    readonly "lat"?: (number) | null;
    /** May be null. */
    readonly "lng"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time_zone"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "end_time"?: string;
    /** Native all day field; preserve its source meaning. */
    readonly "all_day"?: boolean;
    /** Native archived field; preserve its source meaning. */
    readonly "archived"?: boolean;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema Event. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireEvent = (RideWithGpsWireEventSummary & {
    readonly [field: string]: unknown;
    /** Native tags field; preserve its source meaning. */
    readonly "tags"?: readonly (string)[];
    /** Native organizers field; preserve its source meaning. */
    readonly "organizers"?: readonly (RideWithGpsWireUserSummary)[];
    /** Native routes field; preserve its source meaning. */
    readonly "routes"?: readonly (RideWithGpsWireRouteSummary)[];
    /** Native photos field; preserve its source meaning. */
    readonly "photos"?: readonly (RideWithGpsWirePhoto)[];
    /** Native participants field; preserve its source meaning. */
    readonly "participants"?: readonly (RideWithGpsWireEventParticipant)[];
});
/** Native schema EventPayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireEventPayload = {
    readonly [field: string]: unknown;
    /** Native event field; preserve its source meaning. */
    readonly "event": {
        readonly [field: string]: unknown;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
        /** May be null. */
        readonly "description"?: (string) | null;
        /** Native visibility field; preserve its source meaning. */
        readonly "visibility"?: string;
        /** Native location field; preserve its source meaning. */
        readonly "location"?: string;
        /** Native lat field; preserve its source meaning. */
        readonly "lat"?: number;
        /** Native lng field; preserve its source meaning. */
        readonly "lng"?: number;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "time_zone"?: (string) | null;
        /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "start_date"?: string;
        /** Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "start_time"?: string;
        /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "end_date"?: string;
        /** Preserve the source clock/offset; no UTC or sampling inference. */
        readonly "end_time"?: string;
        /** Native binary representation. May be null. */
        readonly "logo"?: (string) | null;
        /** Native binary representation. May be null. */
        readonly "banner"?: (string) | null;
        /** Native archived field; preserve its source meaning. */
        readonly "archived"?: boolean;
        /** Native route ids field; preserve its source meaning. */
        readonly "route_ids"?: readonly (number | `${bigint}`)[];
        /** Native organizer ids field; preserve its source meaning. */
        readonly "organizer_ids"?: readonly (number | `${bigint}`)[];
    };
};
/** Native schema CollectionSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireCollectionSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native html url field; preserve its source meaning. */
    readonly "html_url"?: string;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility"?: string;
    /** May be null. */
    readonly "name"?: (string) | null;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** May be null. */
    readonly "cover"?: (string) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema Collection. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireCollection = (RideWithGpsWireCollectionSummary & {
    readonly [field: string]: unknown;
    /** Native routes field; preserve its source meaning. */
    readonly "routes"?: readonly (RideWithGpsWireRouteSummary)[];
    /** Native trips field; preserve its source meaning. */
    readonly "trips"?: readonly (RideWithGpsWireTripSummary)[];
});
/** Native schema Polyline. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWirePolyline = {
    readonly [field: string]: unknown;
    /** Native parent type field; preserve its source meaning. */
    readonly "parent_type": string;
    /** Native parent id field; preserve its source meaning. */
    readonly "parent_id": number | `${bigint}`;
    /** May be null. */
    readonly "data": (string) | null;
};
/** Native schema ClubMember. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireClubMember = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native active field; preserve its source meaning. */
    readonly "active": boolean;
    /** Native admin field; preserve its source meaning. */
    readonly "admin": boolean;
    /** Native manages routes field; preserve its source meaning. */
    readonly "manages_routes": boolean;
    /** Native manages members field; preserve its source meaning. */
    readonly "manages_members": boolean;
    /** Native manages billing field; preserve its source meaning. */
    readonly "manages_billing": boolean;
    /** Native date-time representation. May be null. */
    readonly "approved_at"?: (string) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
    /** Native invited field; preserve its source meaning. */
    readonly "invited": boolean;
    /** May be null. */
    readonly "first_name"?: (string) | null;
    /** May be null. */
    readonly "last_name"?: (string) | null;
    /** May be null. */
    readonly "email"?: (string) | null;
    /** May be null. */
    readonly "invitation"?: ({
        readonly [field: string]: unknown;
        /** Native invite url field; preserve its source meaning. */
        readonly "invite_url"?: string;
        /** Native date-time representation. May be null. */
        readonly "last_sent_at"?: (string) | null;
        /** Native send count field; preserve its source meaning. */
        readonly "send_count"?: number | `${bigint}`;
    }) | null;
    /** May be null. */
    readonly "user"?: (RideWithGpsWireUser) | null;
};
/** Native schema TaskItem. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTaskItem = {
    readonly [field: string]: unknown;
    /** Native item type field; preserve its source meaning. */
    readonly "item_type"?: string;
    /** Native item id field; preserve its source meaning. */
    readonly "item_id"?: number | `${bigint}`;
    /** May be null. */
    readonly "item_url"?: (string) | null;
};
/** Native schema TaskError. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTaskError = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** May be null. */
    readonly "item_type"?: (string) | null;
    /** May be null. */
    readonly "item_id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "item_url"?: (string) | null;
};
/** Native schema Task. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireTask = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: number | `${bigint}`;
    /** Native user id field; preserve its source meaning. */
    readonly "user_id"?: number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
    /** Native items field; preserve its source meaning. */
    readonly "items"?: readonly (RideWithGpsWireTaskItem)[];
    /** Native errors field; preserve its source meaning. */
    readonly "errors"?: readonly (RideWithGpsWireTaskError)[];
};
/** Native schema ExperienceSummary. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceSummary = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url": string;
    /** Native name field; preserve its source meaning. */
    readonly "name": string;
    /** May be null. */
    readonly "description"?: (string) | null;
    /** Native location field; preserve its source meaning. */
    readonly "location"?: string;
    /** Native date representation. May be null. */
    readonly "starts_on"?: (string) | null;
    /** Native date representation. May be null. */
    readonly "ends_on"?: (string) | null;
    /** Native active field; preserve its source meaning. */
    readonly "active": boolean;
    /** Native archived field; preserve its source meaning. */
    readonly "archived": boolean;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "publish_status": "unpublished" | "queued" | "processing" | "updates" | "published" | (string & {});
    /** May be null. */
    readonly "logo_url"?: (string) | null;
    /** May be null. */
    readonly "cover_url"?: (string) | null;
    /** May be null. */
    readonly "expire_after_days"?: (number | `${bigint}`) | null;
    /** Native unlimited field; preserve its source meaning. */
    readonly "unlimited"?: boolean;
    /** Native show routes field; preserve its source meaning. */
    readonly "show_routes"?: boolean;
    /** Native reference id field; preserve its source meaning. */
    readonly "reference_id"?: string;
    /** Native require name field; preserve its source meaning. */
    readonly "require_name"?: boolean;
    /** Native require email field; preserve its source meaning. */
    readonly "require_email"?: boolean;
    /** Native require phone field; preserve its source meaning. */
    readonly "require_phone"?: boolean;
    /** Native require zip code field; preserve its source meaning. */
    readonly "require_zip_code"?: boolean;
    /** Native require reference id field; preserve its source meaning. */
    readonly "require_reference_id"?: boolean;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema Experience. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperience = (RideWithGpsWireExperienceSummary & {
    readonly [field: string]: unknown;
    /** Native tags field; preserve its source meaning. */
    readonly "tags": readonly (string)[];
    /** Native route ids field; preserve its source meaning. */
    readonly "route_ids": readonly (number | `${bigint}`)[];
    /** May be null. */
    readonly "guest_code": (string) | null;
    /** May be null. */
    readonly "guide_code": (string) | null;
});
/** Native schema ExperiencePayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperiencePayload = {
    readonly [field: string]: unknown;
    /** Native experience field; preserve its source meaning. */
    readonly "experience": {
        readonly [field: string]: unknown;
        /** Native source experience id field; preserve its source meaning. */
        readonly "source_experience_id"?: number | `${bigint}`;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
        /** Native description field; preserve its source meaning. */
        readonly "description"?: string;
        /** Native location field; preserve its source meaning. */
        readonly "location"?: string;
        /** Native date representation. */
        readonly "starts_on"?: string;
        /** Native date representation. */
        readonly "ends_on"?: string;
        /** Native active field; preserve its source meaning. */
        readonly "active"?: boolean;
        /** Native archived field; preserve its source meaning. */
        readonly "archived"?: boolean;
        /** May be null. */
        readonly "expire_after_days"?: (number | `${bigint}`) | null;
        /** Native unlimited field; preserve its source meaning. */
        readonly "unlimited"?: boolean;
        /** Native show routes field; preserve its source meaning. */
        readonly "show_routes"?: boolean;
        /** Native reference id field; preserve its source meaning. */
        readonly "reference_id"?: string;
        /** Native require name field; preserve its source meaning. */
        readonly "require_name"?: boolean;
        /** Native require email field; preserve its source meaning. */
        readonly "require_email"?: boolean;
        /** Native require phone field; preserve its source meaning. */
        readonly "require_phone"?: boolean;
        /** Native require zip code field; preserve its source meaning. */
        readonly "require_zip_code"?: boolean;
        /** Native require reference id field; preserve its source meaning. */
        readonly "require_reference_id"?: boolean;
        /** Native route ids field; preserve its source meaning. */
        readonly "route_ids"?: readonly (number | `${bigint}`)[];
        /** Native tags field; preserve its source meaning. */
        readonly "tags"?: readonly (string)[];
        /** Native binary representation. */
        readonly "logo"?: string;
        /** Native binary representation. */
        readonly "cover"?: string;
    };
};
/** Native schema GuidePageBlock. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireGuidePageBlock = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type": "text" | "photo" | "route" | "elevation_profile" | (string & {});
    /** Native markdown field; preserve its source meaning. */
    readonly "markdown"?: string;
    /** Native photo id field; preserve its source meaning. */
    readonly "photo_id"?: number | `${bigint}`;
    /** Native on tap field; preserve its source meaning. */
    readonly "on_tap"?: "none" | "enlarge" | "open_link" | (string & {});
    /** May be null. */
    readonly "link_url"?: (string) | null;
    /** Native route id field; preserve its source meaning. */
    readonly "route_id"?: number | `${bigint}`;
    /** May be null. */
    readonly "url"?: (string) | null;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: number;
    /** Native elevation gain field; preserve its source meaning. */
    readonly "elevation_gain"?: number;
};
/** Native schema ExperienceGuidePage. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceGuidePage = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url": string;
    /** Native experience id field; preserve its source meaning. */
    readonly "experience_id": number | `${bigint}`;
    /** May be null. */
    readonly "parent_id": (number | `${bigint}`) | null;
    /** Native position field; preserve its source meaning. */
    readonly "position": number | `${bigint}`;
    /** Native title field; preserve its source meaning. */
    readonly "title": string;
    /** Native header field; preserve its source meaning. */
    readonly "header": boolean;
    /** Native live field; preserve its source meaning. */
    readonly "live": boolean;
    /** Native blocks field; preserve its source meaning. */
    readonly "blocks": readonly (RideWithGpsWireGuidePageBlock)[];
    /** May be null. */
    readonly "file": ({
        readonly [field: string]: unknown;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
        /** Native filename field; preserve its source meaning. */
        readonly "filename"?: string;
        /** Native content type field; preserve its source meaning. */
        readonly "content_type"?: string;
        /** Native size field; preserve its source meaning. */
        readonly "size"?: number | `${bigint}`;
    }) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema ExperienceGuidePagePayload. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceGuidePagePayload = {
    readonly [field: string]: unknown;
    /** Native guide page field; preserve its source meaning. */
    readonly "guide_page": {
        readonly [field: string]: unknown;
        /** Native title field; preserve its source meaning. */
        readonly "title"?: string;
        /** Native header field; preserve its source meaning. */
        readonly "header"?: boolean;
        /** Native live field; preserve its source meaning. */
        readonly "live"?: boolean;
        /** May be null. */
        readonly "parent_id"?: (number | `${bigint}`) | null;
        /** Native position field; preserve its source meaning. */
        readonly "position"?: number | `${bigint}`;
        /** Native blocks field; preserve its source meaning. */
        readonly "blocks"?: readonly (RideWithGpsWireGuidePageBlock)[];
        /** Native binary representation. */
        readonly "file"?: string;
    };
};
/** Native schema ExperiencePackage. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperiencePackage = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url": string;
    /** Native experience id field; preserve its source meaning. */
    readonly "experience_id": number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status": "queued" | "processing" | "ready" | (string & {});
    /** May be null. */
    readonly "file_size": (number | `${bigint}`) | null;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema ExperienceCode. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceCode = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url": string;
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Native kind field; preserve its source meaning. */
    readonly "kind": "guest" | "guide" | "limited" | (string & {});
    /** Native active field; preserve its source meaning. */
    readonly "active": boolean;
    /** May be null. */
    readonly "access_limit": (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "times_used": number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema ExperienceGuest. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceGuest = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native url field; preserve its source meaning. */
    readonly "url": string;
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Native code kind field; preserve its source meaning. */
    readonly "code_kind": "guest" | "guide" | "limited" | (string & {});
    /** Native details field; preserve its source meaning. */
    readonly "details": {
        readonly [field: string]: unknown;
        /** Native name field; preserve its source meaning. */
        readonly "name"?: string;
        /** Native email field; preserve its source meaning. */
        readonly "email"?: string;
        /** Native phone field; preserve its source meaning. */
        readonly "phone"?: string;
        /** Native zip code field; preserve its source meaning. */
        readonly "zip_code"?: string;
        /** Native reference id field; preserve its source meaning. */
        readonly "reference_id"?: string;
    };
    /** Native can email field; preserve its source meaning. */
    readonly "can_email": boolean;
    /** Native download count field; preserve its source meaning. */
    readonly "download_count": number | `${bigint}`;
    /** Native date-time representation. May be null. */
    readonly "expires_at": (string) | null;
    /** Native removed by guest field; preserve its source meaning. */
    readonly "removed_by_guest": boolean;
    /** Native date-time representation. */
    readonly "joined_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Native schema ExperienceMessage. @see https://ridewithgps.com/api/v1/doc */
export type RideWithGpsWireExperienceMessage = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id": number | `${bigint}`;
    /** Native content field; preserve its source meaning. */
    readonly "content": string;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface RideWithGpsWireModels {
    readonly "Error": RideWithGpsWireError;
    readonly "PaginationMeta": RideWithGpsWirePaginationMeta;
    readonly "UserSummary": RideWithGpsWireUserSummary;
    readonly "User": RideWithGpsWireUser;
    readonly "AuthToken": RideWithGpsWireAuthToken;
    readonly "Photo": RideWithGpsWirePhoto;
    readonly "PointOfInterestSummary": RideWithGpsWirePointOfInterestSummary;
    readonly "PointOfInterest": RideWithGpsWirePointOfInterest;
    readonly "PointOfInterestPayload": RideWithGpsWirePointOfInterestPayload;
    readonly "Gear": RideWithGpsWireGear;
    readonly "EventParticipantUser": RideWithGpsWireEventParticipantUser;
    readonly "EventParticipant": RideWithGpsWireEventParticipant;
    readonly "CoursePoint": RideWithGpsWireCoursePoint;
    readonly "TrackPointRoute": RideWithGpsWireTrackPointRoute;
    readonly "TrackPointTrip": RideWithGpsWireTrackPointTrip;
    readonly "RouteSummary": RideWithGpsWireRouteSummary;
    readonly "Route": RideWithGpsWireRoute;
    readonly "RoutePayload": RideWithGpsWireRoutePayload;
    readonly "TripSummary": RideWithGpsWireTripSummary;
    readonly "Trip": RideWithGpsWireTrip;
    readonly "TripPayload": RideWithGpsWireTripPayload;
    readonly "EventSummary": RideWithGpsWireEventSummary;
    readonly "Event": RideWithGpsWireEvent;
    readonly "EventPayload": RideWithGpsWireEventPayload;
    readonly "CollectionSummary": RideWithGpsWireCollectionSummary;
    readonly "Collection": RideWithGpsWireCollection;
    readonly "Polyline": RideWithGpsWirePolyline;
    readonly "ClubMember": RideWithGpsWireClubMember;
    readonly "TaskItem": RideWithGpsWireTaskItem;
    readonly "TaskError": RideWithGpsWireTaskError;
    readonly "Task": RideWithGpsWireTask;
    readonly "ExperienceSummary": RideWithGpsWireExperienceSummary;
    readonly "Experience": RideWithGpsWireExperience;
    readonly "ExperiencePayload": RideWithGpsWireExperiencePayload;
    readonly "GuidePageBlock": RideWithGpsWireGuidePageBlock;
    readonly "ExperienceGuidePage": RideWithGpsWireExperienceGuidePage;
    readonly "ExperienceGuidePagePayload": RideWithGpsWireExperienceGuidePagePayload;
    readonly "ExperiencePackage": RideWithGpsWireExperiencePackage;
    readonly "ExperienceCode": RideWithGpsWireExperienceCode;
    readonly "ExperienceGuest": RideWithGpsWireExperienceGuest;
    readonly "ExperienceMessage": RideWithGpsWireExperienceMessage;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface RideWithGpsWireResponses {
    /** GET /api/v1/users/current; preserve native fields. */
    readonly "getCurrentUser": {
        readonly [field: string]: unknown;
        /** Native user field; preserve its source meaning. */
        readonly "user": RideWithGpsWireUserSummary;
    };
    /** POST /api/v1/auth_tokens; preserve native fields. */
    readonly "createAuthToken": {
        readonly [field: string]: unknown;
        /** Native auth token field; preserve its source meaning. */
        readonly "auth_token": RideWithGpsWireAuthToken;
    };
    /** GET /api/v1/members.json; preserve native fields. */
    readonly "listClubMembers": {
        readonly [field: string]: unknown;
        /** Native members field; preserve its source meaning. */
        readonly "members": readonly (RideWithGpsWireClubMember)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/members.json; preserve native fields. */
    readonly "createClubMember": {
        readonly [field: string]: unknown;
        /** Native member field; preserve its source meaning. */
        readonly "member": RideWithGpsWireClubMember;
    };
    /** GET /api/v1/members/{id}.json; preserve native fields. */
    readonly "getClubMember": {
        readonly [field: string]: unknown;
        /** Native member field; preserve its source meaning. */
        readonly "member": RideWithGpsWireClubMember;
    };
    /** PUT /api/v1/members/{id}.json; preserve native fields. */
    readonly "updateClubMember": {
        readonly [field: string]: unknown;
        /** Native member field; preserve its source meaning. */
        readonly "member": RideWithGpsWireClubMember;
    };
    /** DELETE /api/v1/members/{id}.json; preserve native fields. */
    readonly "deleteClubMember": null;
    /** GET /api/v1/collections.json; preserve native fields. */
    readonly "listCollections": {
        readonly [field: string]: unknown;
        /** Native collections field; preserve its source meaning. */
        readonly "collections": readonly (RideWithGpsWireCollectionSummary)[];
    };
    /** GET /api/v1/collections/{id}.json; preserve native fields. */
    readonly "getCollection": {
        readonly [field: string]: unknown;
        /** Native collection field; preserve its source meaning. */
        readonly "collection": RideWithGpsWireCollection;
    };
    /** GET /api/v1/collections/pinned.json; preserve native fields. */
    readonly "getPinnedCollection": {
        readonly [field: string]: unknown;
        /** Native collection field; preserve its source meaning. */
        readonly "collection": RideWithGpsWireCollection;
    };
    /** GET /api/v1/events.json; preserve native fields. */
    readonly "listEvents": {
        readonly [field: string]: unknown;
        /** Native events field; preserve its source meaning. */
        readonly "events"?: readonly (RideWithGpsWireEventSummary)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta"?: {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/events.json; preserve native fields. */
    readonly "createEvent": {
        readonly [field: string]: unknown;
        /** Native event field; preserve its source meaning. */
        readonly "event"?: RideWithGpsWireEvent;
    };
    /** GET /api/v1/events/{id}.json; preserve native fields. */
    readonly "getEvent": {
        readonly [field: string]: unknown;
        /** Native event field; preserve its source meaning. */
        readonly "event"?: RideWithGpsWireEvent;
    };
    /** PUT /api/v1/events/{id}.json; preserve native fields. */
    readonly "updateEvent": {
        readonly [field: string]: unknown;
        /** Native event field; preserve its source meaning. */
        readonly "event"?: RideWithGpsWireEvent;
    };
    /** DELETE /api/v1/events/{id}.json; preserve native fields. */
    readonly "deleteEvent": null;
    /** POST /api/v1/photos.json; preserve native fields. */
    readonly "createPhoto": {
        readonly [field: string]: unknown;
        /** Native photo field; preserve its source meaning. */
        readonly "photo": RideWithGpsWirePhoto;
    };
    /** GET /api/v1/experiences/{experience_id}/codes.json; preserve native fields. */
    readonly "listExperienceCodes": {
        readonly [field: string]: unknown;
        /** Native codes field; preserve its source meaning. */
        readonly "codes": readonly (RideWithGpsWireExperienceCode)[];
    };
    /** POST /api/v1/experiences/{experience_id}/codes.json; preserve native fields. */
    readonly "createExperienceCode": {
        readonly [field: string]: unknown;
        /** Native code field; preserve its source meaning. */
        readonly "code": RideWithGpsWireExperienceCode;
    };
    /** GET /api/v1/experiences/{experience_id}/codes/{id}.json; preserve native fields. */
    readonly "getExperienceCode": {
        readonly [field: string]: unknown;
        /** Native code field; preserve its source meaning. */
        readonly "code": RideWithGpsWireExperienceCode;
    };
    /** PATCH /api/v1/experiences/{experience_id}/codes/{id}.json; preserve native fields. */
    readonly "updateExperienceCode": {
        readonly [field: string]: unknown;
        /** Native code field; preserve its source meaning. */
        readonly "code": RideWithGpsWireExperienceCode;
    };
    /** GET /api/v1/experiences/{experience_id}/guests.json; preserve native fields. */
    readonly "listExperienceGuests": {
        readonly [field: string]: unknown;
        /** Native guests field; preserve its source meaning. */
        readonly "guests": readonly (RideWithGpsWireExperienceGuest)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** GET /api/v1/experiences/{experience_id}/guests/{id}.json; preserve native fields. */
    readonly "getExperienceGuest": {
        readonly [field: string]: unknown;
        /** Native guest field; preserve its source meaning. */
        readonly "guest": RideWithGpsWireExperienceGuest;
    };
    /** PATCH /api/v1/experiences/{experience_id}/guests/{id}.json; preserve native fields. */
    readonly "updateExperienceGuest": {
        readonly [field: string]: unknown;
        /** Native guest field; preserve its source meaning. */
        readonly "guest": RideWithGpsWireExperienceGuest;
    };
    /** GET /api/v1/experiences/{experience_id}/guide_pages.json; preserve native fields. */
    readonly "listExperienceGuidePages": {
        readonly [field: string]: unknown;
        /** Native guide pages field; preserve its source meaning. */
        readonly "guide_pages": readonly (RideWithGpsWireExperienceGuidePage)[];
    };
    /** POST /api/v1/experiences/{experience_id}/guide_pages.json; preserve native fields. */
    readonly "createExperienceGuidePage": {
        readonly [field: string]: unknown;
        /** Native guide page field; preserve its source meaning. */
        readonly "guide_page": RideWithGpsWireExperienceGuidePage;
    };
    /** GET /api/v1/experiences/{experience_id}/guide_pages/{id}.json; preserve native fields. */
    readonly "getExperienceGuidePage": {
        readonly [field: string]: unknown;
        /** Native guide page field; preserve its source meaning. */
        readonly "guide_page": RideWithGpsWireExperienceGuidePage;
    };
    /** PATCH /api/v1/experiences/{experience_id}/guide_pages/{id}.json; preserve native fields. */
    readonly "updateExperienceGuidePage": {
        readonly [field: string]: unknown;
        /** Native guide page field; preserve its source meaning. */
        readonly "guide_page": RideWithGpsWireExperienceGuidePage;
    };
    /** DELETE /api/v1/experiences/{experience_id}/guide_pages/{id}.json; preserve native fields. */
    readonly "deleteExperienceGuidePage": null;
    /** GET /api/v1/experiences/{experience_id}/messages.json; preserve native fields. */
    readonly "listExperienceMessages": {
        readonly [field: string]: unknown;
        /** Native messages field; preserve its source meaning. */
        readonly "messages": readonly (RideWithGpsWireExperienceMessage)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/experiences/{experience_id}/messages.json; preserve native fields. */
    readonly "createExperienceMessage": {
        readonly [field: string]: unknown;
        /** Native message field; preserve its source meaning. */
        readonly "message": RideWithGpsWireExperienceMessage;
    };
    /** GET /api/v1/experiences/{experience_id}/packages.json; preserve native fields. */
    readonly "listExperiencePackages": {
        readonly [field: string]: unknown;
        /** Native packages field; preserve its source meaning. */
        readonly "packages": readonly (RideWithGpsWireExperiencePackage)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/experiences/{experience_id}/packages.json; preserve native fields. */
    readonly "createExperiencePackage": {
        readonly [field: string]: unknown;
        /** Native task field; preserve its source meaning. */
        readonly "task": RideWithGpsWireTask;
    };
    /** GET /api/v1/experiences/{experience_id}/packages/{id}.json; preserve native fields. */
    readonly "getExperiencePackage": {
        readonly [field: string]: unknown;
        /** Native package field; preserve its source meaning. */
        readonly "package": RideWithGpsWireExperiencePackage;
    };
    /** GET /api/v1/experiences.json; preserve native fields. */
    readonly "listExperiences": {
        readonly [field: string]: unknown;
        /** Native experiences field; preserve its source meaning. */
        readonly "experiences": readonly (RideWithGpsWireExperienceSummary)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/experiences.json; preserve native fields. */
    readonly "createExperience": {
        readonly [field: string]: unknown;
        /** Native experience field; preserve its source meaning. */
        readonly "experience": RideWithGpsWireExperience;
    };
    /** GET /api/v1/experiences/{id}.json; preserve native fields. */
    readonly "getExperience": {
        readonly [field: string]: unknown;
        /** Native experience field; preserve its source meaning. */
        readonly "experience": RideWithGpsWireExperience;
    };
    /** PATCH /api/v1/experiences/{id}.json; preserve native fields. */
    readonly "updateExperience": {
        readonly [field: string]: unknown;
        /** Native experience field; preserve its source meaning. */
        readonly "experience": RideWithGpsWireExperience;
    };
    /** DELETE /api/v1/experiences/{id}.json; preserve native fields. */
    readonly "deleteExperience": null;
    /** GET /api/v1/points_of_interest.json; preserve native fields. */
    readonly "listPointsOfInterest": {
        readonly [field: string]: unknown;
        /** Native points of interest field; preserve its source meaning. */
        readonly "points_of_interest"?: readonly (RideWithGpsWirePointOfInterestSummary)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta"?: {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/points_of_interest.json; preserve native fields. */
    readonly "createPointOfInterest": {
        readonly [field: string]: unknown;
        /** Native point of interest field; preserve its source meaning. */
        readonly "point_of_interest"?: RideWithGpsWirePointOfInterestSummary;
    };
    /** GET /api/v1/points_of_interest/{id}.json; preserve native fields. */
    readonly "getPointOfInterest": {
        readonly [field: string]: unknown;
        /** Native point of interest field; preserve its source meaning. */
        readonly "point_of_interest"?: RideWithGpsWirePointOfInterest;
    };
    /** PUT /api/v1/points_of_interest/{id}.json; preserve native fields. */
    readonly "updatePointOfInterest": {
        readonly [field: string]: unknown;
        /** Native point of interest field; preserve its source meaning. */
        readonly "point_of_interest"?: RideWithGpsWirePointOfInterest;
    };
    /** DELETE /api/v1/points_of_interest/{id}.json; preserve native fields. */
    readonly "deletePointOfInterest": null;
    /** POST /api/v1/points_of_interest/{id}/routes/{route_id}.json; preserve native fields. */
    readonly "associatePointOfInterestWithRoute": unknown;
    /** DELETE /api/v1/points_of_interest/{id}/routes/{route_id}.json; preserve native fields. */
    readonly "disassociatePointOfInterestFromRoute": null;
    /** GET /api/v1/routes.json; preserve native fields. */
    readonly "listRoutes": {
        readonly [field: string]: unknown;
        /** Native routes field; preserve its source meaning. */
        readonly "routes": readonly (RideWithGpsWireRouteSummary)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/routes.json; preserve native fields. */
    readonly "createRoute": {
        readonly [field: string]: unknown;
        /** Native task field; preserve its source meaning. */
        readonly "task": RideWithGpsWireTask;
    };
    /** GET /api/v1/routes/{id}.json; preserve native fields. */
    readonly "getRoute": {
        readonly [field: string]: unknown;
        /** Native route field; preserve its source meaning. */
        readonly "route": RideWithGpsWireRoute;
    };
    /** PUT /api/v1/routes/{id}.json; preserve native fields. */
    readonly "updateRoute": {
        readonly [field: string]: unknown;
        /** Native route field; preserve its source meaning. */
        readonly "route": RideWithGpsWireRoute;
    };
    /** DELETE /api/v1/routes/{id}.json; preserve native fields. */
    readonly "deleteRoute": null;
    /** GET /api/v1/routes/{id}/polyline.json; preserve native fields. */
    readonly "getRoutePolyline": {
        readonly [field: string]: unknown;
        /** Native polyline field; preserve its source meaning. */
        readonly "polyline": RideWithGpsWirePolyline;
    };
    /** GET /api/v1/routes/{id}.{format}; preserve native fields. */
    readonly "downloadRoute": unknown;
    /** GET /api/v1/sync.json; preserve native fields. */
    readonly "getSyncInfo": {
        readonly [field: string]: unknown;
        /** Native items field; preserve its source meaning. */
        readonly "items": readonly ({
            readonly [field: string]: unknown;
            /** Native item type field; preserve its source meaning. */
            readonly "item_type": "route" | "trip" | (string & {});
            /** Native item id field; preserve its source meaning. */
            readonly "item_id": number | `${bigint}`;
            /** Native item user id field; preserve its source meaning. */
            readonly "item_user_id": number | `${bigint}`;
            /** Native item url field; preserve its source meaning. */
            readonly "item_url": string;
            /** Native action field; preserve its source meaning. */
            readonly "action": "created" | "updated" | "deleted" | "added" | "removed" | (string & {});
            /** Native datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
            readonly "datetime": string;
            /** May be null. */
            readonly "collection"?: ({
                readonly [field: string]: unknown;
                /** Native id field; preserve its source meaning. */
                readonly "id"?: number | `${bigint}`;
                /** Native type field; preserve its source meaning. */
                readonly "type"?: string;
                /** Native name field; preserve its source meaning. */
                readonly "name"?: string;
                /** Native url field; preserve its source meaning. */
                readonly "url"?: string;
            }) | null;
        })[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
            readonly "rwgps_datetime": string;
            /** Native next sync url field; preserve its source meaning. */
            readonly "next_sync_url": string;
        };
    };
    /** GET /api/v1/tasks/{id}.json; preserve native fields. */
    readonly "getTask": {
        readonly [field: string]: unknown;
        /** Native task field; preserve its source meaning. */
        readonly "task": RideWithGpsWireTask;
    };
    /** GET /api/v1/trips.json; preserve native fields. */
    readonly "listTrips": {
        readonly [field: string]: unknown;
        /** Native trips field; preserve its source meaning. */
        readonly "trips": readonly (RideWithGpsWireTripSummary)[];
        /** Native meta field; preserve its source meaning. */
        readonly "meta": {
            readonly [field: string]: unknown;
            /** Native pagination field; preserve its source meaning. */
            readonly "pagination": RideWithGpsWirePaginationMeta;
        };
    };
    /** POST /api/v1/trips.json; preserve native fields. */
    readonly "createTrip": {
        readonly [field: string]: unknown;
        /** Native task field; preserve its source meaning. */
        readonly "task": RideWithGpsWireTask;
    };
    /** GET /api/v1/trips/{id}.json; preserve native fields. */
    readonly "getTrip": {
        readonly [field: string]: unknown;
        /** Native trip field; preserve its source meaning. */
        readonly "trip": RideWithGpsWireTrip;
    };
    /** PUT /api/v1/trips/{id}.json; preserve native fields. */
    readonly "updateTrip": {
        readonly [field: string]: unknown;
        /** Native trip field; preserve its source meaning. */
        readonly "trip": RideWithGpsWireTrip;
    };
    /** DELETE /api/v1/trips/{id}.json; preserve native fields. */
    readonly "deleteTrip": null;
    /** GET /api/v1/trips/{id}/polyline.json; preserve native fields. */
    readonly "getTripPolyline": {
        readonly [field: string]: unknown;
        /** Native polyline field; preserve its source meaning. */
        readonly "polyline": RideWithGpsWirePolyline;
    };
    /** GET /api/v1/trips/{id}.{format}; preserve native fields. */
    readonly "downloadTrip": unknown;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface RideWithGpsWireGetResponses {
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/users/current": RideWithGpsWireResponses["getCurrentUser"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/members.json": RideWithGpsWireResponses["listClubMembers"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/members/{id}.json": RideWithGpsWireResponses["getClubMember"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/collections.json": RideWithGpsWireResponses["listCollections"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/collections/{id}.json": RideWithGpsWireResponses["getCollection"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/collections/pinned.json": RideWithGpsWireResponses["getPinnedCollection"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/events.json": RideWithGpsWireResponses["listEvents"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/events/{id}.json": RideWithGpsWireResponses["getEvent"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/codes.json": RideWithGpsWireResponses["listExperienceCodes"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/codes/{id}.json": RideWithGpsWireResponses["getExperienceCode"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/guests.json": RideWithGpsWireResponses["listExperienceGuests"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/guests/{id}.json": RideWithGpsWireResponses["getExperienceGuest"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/guide_pages.json": RideWithGpsWireResponses["listExperienceGuidePages"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/guide_pages/{id}.json": RideWithGpsWireResponses["getExperienceGuidePage"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/messages.json": RideWithGpsWireResponses["listExperienceMessages"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/packages.json": RideWithGpsWireResponses["listExperiencePackages"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{experience_id}/packages/{id}.json": RideWithGpsWireResponses["getExperiencePackage"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences.json": RideWithGpsWireResponses["listExperiences"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/experiences/{id}.json": RideWithGpsWireResponses["getExperience"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/points_of_interest.json": RideWithGpsWireResponses["listPointsOfInterest"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/points_of_interest/{id}.json": RideWithGpsWireResponses["getPointOfInterest"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/routes.json": RideWithGpsWireResponses["listRoutes"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/routes/{id}.json": RideWithGpsWireResponses["getRoute"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/routes/{id}/polyline.json": RideWithGpsWireResponses["getRoutePolyline"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/routes/{id}.{format}": RideWithGpsWireResponses["downloadRoute"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/sync.json": RideWithGpsWireResponses["getSyncInfo"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/tasks/{id}.json": RideWithGpsWireResponses["getTask"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/trips.json": RideWithGpsWireResponses["listTrips"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/trips/{id}.json": RideWithGpsWireResponses["getTrip"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/trips/{id}/polyline.json": RideWithGpsWireResponses["getTripPolyline"];
    /** @see https://ridewithgps.com/api/v1/doc */
    readonly "/api/v1/trips/{id}.{format}": RideWithGpsWireResponses["downloadTrip"];
}
