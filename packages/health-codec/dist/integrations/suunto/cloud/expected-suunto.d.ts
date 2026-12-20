/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://apizone.suunto.com/

 */
/** Native schema activity-and-sleep-data-api__ActivityData. @see https://apizone.suunto.com/ */
export type SuuntoWireactivity_and_sleep_data_api__ActivityData = {
    readonly [field: string]: unknown;
    /** Native Name field; preserve its source meaning. */
    readonly "Name"?: string;
    /** Native Samples field; preserve its source meaning. */
    readonly "Samples"?: readonly (SuuntoWireactivity_and_sleep_data_api__ActivitySample)[];
};
/** Native schema activity-and-sleep-data-api__AggregatedActivityData. @see https://apizone.suunto.com/ */
export type SuuntoWireactivity_and_sleep_data_api__AggregatedActivityData = {
    readonly [field: string]: unknown;
    /** Native Name field; preserve its source meaning. */
    readonly "Name"?: string;
    /** Native Aggregation field; preserve its source meaning. */
    readonly "Aggregation"?: string;
    /** Native Sources field; preserve its source meaning. */
    readonly "Sources"?: readonly (SuuntoWireactivity_and_sleep_data_api__ActivityData)[];
};
/** Native schema activity-and-sleep-data-api__ActivitySample. @see https://apizone.suunto.com/ */
export type SuuntoWireactivity_and_sleep_data_api__ActivitySample = {
    readonly [field: string]: unknown;
    /** Native Value field; preserve its source meaning. */
    readonly "Value"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "TimeISO8601"?: string;
};
/** Native schema activity-and-sleep-data-api__AggregatedActivityDataArray. @see https://apizone.suunto.com/ */
export type SuuntoWireactivity_and_sleep_data_api__AggregatedActivityDataArray = readonly (SuuntoWireactivity_and_sleep_data_api__AggregatedActivityData)[];
/** Native schema new-247-api__ActivityData. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__ActivityData = {
    readonly [field: string]: unknown;
    /** Native Name field; preserve its source meaning. */
    readonly "Name"?: string;
    /** Native Samples field; preserve its source meaning. */
    readonly "Samples"?: readonly (SuuntoWirenew_247_api__ActivitySample)[];
};
/** Native schema new-247-api__AggregatedActivityData. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__AggregatedActivityData = {
    readonly [field: string]: unknown;
    /** Native Name field; preserve its source meaning. */
    readonly "Name"?: string;
    /** Native Aggregation field; preserve its source meaning. */
    readonly "Aggregation"?: string;
    /** Native Sources field; preserve its source meaning. */
    readonly "Sources"?: readonly (SuuntoWirenew_247_api__ActivityData)[];
};
/** Native schema new-247-api__ActivitySample. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__ActivitySample = {
    readonly [field: string]: unknown;
    /** Native Value field; preserve its source meaning. */
    readonly "Value"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "TimeISO8601"?: string;
};
/** Native schema new-247-api__AggregatedActivityDataArray. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__AggregatedActivityDataArray = readonly (SuuntoWirenew_247_api__AggregatedActivityData)[];
/** Native schema new-247-api__DailyActivitySample. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__DailyActivitySample = {
    readonly [field: string]: unknown;
    /** Native Step field; preserve its source meaning. */
    readonly "Step"?: number | `${bigint}`;
    /** Native Energy field; preserve its source meaning. */
    readonly "Energy"?: number | `${bigint}`;
    /** Documented units/context: bpm. */
    readonly "HR"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "SampleTimeISO8601"?: string;
};
/** Native schema new-247-api__DailyActivityDataArray. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__DailyActivityDataArray = readonly (SuuntoWirenew_247_api__DailyActivitySample)[];
/** Native schema new-247-api__DailyActivityEntry. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__DailyActivityEntry = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native entryData field; preserve its source meaning. */
    readonly "entryData"?: SuuntoWirenew_247_api__DailyActivityEntryData;
};
/** Native schema new-247-api__DailyActivityEntryDataArray. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__DailyActivityEntryDataArray = readonly (SuuntoWirenew_247_api__DailyActivityEntry)[];
/** Native schema new-247-api__SleepEntry. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__SleepEntry = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native entryData field; preserve its source meaning. */
    readonly "entryData"?: SuuntoWirenew_247_api__SleepEntryData;
};
/** Native schema new-247-api__SleepEntryArray. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__SleepEntryArray = readonly (SuuntoWirenew_247_api__SleepEntry)[];
/** Native schema new-247-api__DailyActivityEntryData. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__DailyActivityEntryData = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: bpm. */
    readonly "HR"?: number;
    /** Native int32 representation. */
    readonly "StepCount"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "EnergyConsumption"?: number;
    /** Native float representation. */
    readonly "SpO2"?: number;
    /** Native float representation. */
    readonly "Altitude"?: number;
    /** Documented units/context: bpm. */
    readonly "HRExt"?: SuuntoWirenew_247_api__MinMax;
    /** Native int32 representation. */
    readonly "HRV"?: number | `${bigint}`;
};
/** Native schema new-247-api__MinMax. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__MinMax = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "Min"?: number;
    /** Native float representation. */
    readonly "Max"?: number;
};
/** Native schema new-247-api__SleepEntryData. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__SleepEntryData = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: second. */
    readonly "DeepSleepDuration"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "LightSleepDuration"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "REMSleepDuration"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "Duration"?: number;
    /** Native int32 representation. */
    readonly "Feeling"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: bpm. */
    readonly "HRAvg"?: number;
    /** Native float representation. Documented units/context: bpm. */
    readonly "HRMin"?: number;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "SleepQualityScore"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "BodyResourcesInsightId"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "SleepId"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "BedtimeStart"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "BedtimeEnd"?: string;
    /** Native float representation. */
    readonly "MaxSpo2"?: number;
    /** Native float representation. */
    readonly "Altitude"?: number;
    /** Native float representation. */
    readonly "AvgHRV"?: number;
    /** Native int32 representation. */
    readonly "AvgHRVSampleCount"?: number | `${bigint}`;
    /** Native IsNap field; preserve its source meaning. */
    readonly "IsNap"?: boolean;
    /** Native float representation. Documented units/context: second. */
    readonly "SleepOnsetLatencyDuration"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "WakeAfterSleepOnsetDuration"?: number;
    /** Native float representation. Documented units/context: second. */
    readonly "WakeBeforeOffBedDuration"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "DateTime"?: string;
};
/** Native schema new-247-api__RecoveryEntryData. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__RecoveryEntryData = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "Balance"?: number;
    /** Native int32 representation. */
    readonly "StressState"?: number | `${bigint}`;
};
/** Native schema new-247-api__RecoveryEntry. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__RecoveryEntry = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
    /** Native entryData field; preserve its source meaning. */
    readonly "entryData"?: SuuntoWirenew_247_api__RecoveryEntryData;
};
/** Native schema new-247-api__RecoveryEntryArray. @see https://apizone.suunto.com/ */
export type SuuntoWirenew_247_api__RecoveryEntryArray = readonly (SuuntoWirenew_247_api__RecoveryEntry)[];
/** Native schema oauth2-api__OauthAuthorizeGetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthAuthorizeGetRequest = "code" | (string & {});
/** Native schema oauth2-api__OauthAuthorizeGetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthAuthorizeGetRequest_1 = string;
/** Native schema oauth2-api__OauthAuthorizeGetRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthAuthorizeGetRequest_2 = string;
/** Native schema oauth2-api__OauthTokenPostRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthTokenPostRequest = "authorization_code" | "refresh_token" | (string & {});
/** Native schema oauth2-api__OauthTokenPostRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthTokenPostRequest_1 = string;
/** Native schema oauth2-api__OauthTokenPostRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthTokenPostRequest_2 = string;
/** Native schema oauth2-api__OauthTokenPostRequest-3. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthTokenPostRequest_3 = string;
/** Native schema oauth2-api__OauthTokenPostRequest-4. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthTokenPostRequest_4 = string;
/** Native schema oauth2-api__OauthDeauthorizeGetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthDeauthorizeGetRequest = string;
/** Native schema oauth2-api__OauthDeauthorizeGetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireoauth2_api__OauthDeauthorizeGetRequest_1 = string;
/** Native schema route-api__activities. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__activities = readonly (0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 | 59 | 60 | 61 | 62 | 63 | 64 | 65 | 66 | 67 | 68 | 69 | 70 | 71 | 72 | 73 | 74 | 75 | 76 | 77 | 78 | 79 | 80 | 81 | 82 | 83 | 84 | 85 | 86 | 87 | 88 | 89 | 90 | 91 | 92 | 93)[];
/** Native schema route-api__PartnerRoute. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__PartnerRoute = {
    readonly [field: string]: unknown;
    /** Native activityIds field; preserve its source meaning. */
    readonly "activityIds": readonly (number | `${bigint}`)[];
    /** Native float representation. */
    readonly "averageSpeed"?: number;
    /** Native centerPoint field; preserve its source meaning. */
    readonly "centerPoint"?: SuuntoWireroute_api__PartnerRoutePoint;
    /** Native int64 representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native endPoint field; preserve its source meaning. */
    readonly "endPoint"?: SuuntoWireroute_api__PartnerRoutePoint;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native int64 representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native startPoint field; preserve its source meaning. */
    readonly "startPoint"?: SuuntoWireroute_api__PartnerRoutePoint;
    /** Native float representation. */
    readonly "totalDistance"?: number;
    /** Native turnWaypointsEnabled field; preserve its source meaning. */
    readonly "turnWaypointsEnabled"?: boolean;
    /** Native visibility field; preserve its source meaning. */
    readonly "visibility": string;
    /** Native watchEnabled field; preserve its source meaning. */
    readonly "watchEnabled": boolean;
};
/** Native schema route-api__PartnerRoutePoint. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__PartnerRoutePoint = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "altitude"?: number;
    /** Native float representation. */
    readonly "latitude"?: number;
    /** Native float representation. */
    readonly "longitude"?: number;
};
/** Native schema route-api__ImportPostRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__ImportPostRequest = string;
/** Native schema route-api__ImportPostRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__ImportPostRequest_1 = string;
/** Native schema route-api__ImportPostRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__ImportPostRequest_2 = string;
/** Native schema route-api__GetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__GetRequest = number | `${bigint}`;
/** Native schema route-api__GetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__GetRequest_1 = number | `${bigint}`;
/** Native schema route-api__GetRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__GetRequest_2 = number | `${bigint}`;
/** Native schema route-api__GetRequest-3. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__GetRequest_3 = string;
/** Native schema route-api__GetRequest-4. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__GetRequest_4 = string;
/** Native schema route-api__Get200ApplicationJsonResponse. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__Get200ApplicationJsonResponse = readonly (SuuntoWireroute_api__PartnerRoute)[];
/** Native schema route-api__oid-GetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_GetRequest = string;
/** Native schema route-api__oid-GetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_GetRequest_1 = string;
/** Native schema route-api__oid-PutRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_PutRequest = string;
/** Native schema route-api__oid-PutRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_PutRequest_1 = string;
/** Native schema route-api__oid-Put200ApplicationGpx-xmlResponse. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_Put200ApplicationGpx_xmlResponse = string;
/** Native schema route-api__oid-ExportGetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_ExportGetRequest = string;
/** Native schema route-api__oid-ExportGetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_ExportGetRequest_1 = string;
/** Native schema route-api__oid-ExportGetRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_ExportGetRequest_2 = "" | (string & {});
/** Native schema route-api__oid-ExportGet200ApplicationGpx-xmlResponse. @see https://apizone.suunto.com/ */
export type SuuntoWireroute_api__oid_ExportGet200ApplicationGpx_xmlResponse = string;
/** Native schema suunto-guides-api__STTError. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_guides_api__STTError = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
};
/** Native schema suunto-guides-api__STTResponse«GuideSuuntoplusPlugin». @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_guides_api__STTResponse_GuideSuuntoplusPlugin_ = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWiresuunto_guides_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: SuuntoWiresuunto_guides_api__GuideSuuntoplusPlugin;
};
/** Native schema suunto-guides-api__ActivityId. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_guides_api__ActivityId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 | 59 | 60 | 61 | 62 | 63 | 64 | 65 | 66 | 67 | 68 | 69 | 70 | 71 | 72 | 73 | 74 | 75 | 76 | 77 | 78 | 79 | 80 | 81 | 82 | 83 | 84 | 85 | 86 | 87 | 88 | 90 | 91 | 92 | 93 | 94 | 95 | 96 | 97 | 98 | 99 | 100 | 101 | 102;
/** Native schema suunto-guides-api__GuideSuuntoplusPlugin. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_guides_api__GuideSuuntoplusPlugin = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native username field; preserve its source meaning. */
    readonly "username"?: string;
    /** Native int64 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "modificationTime"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "fileModificationTime"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native shortDescription field; preserve its source meaning. */
    readonly "shortDescription"?: string;
    /** Native richText field; preserve its source meaning. */
    readonly "richText"?: string;
    /** Native owner field; preserve its source meaning. */
    readonly "owner"?: string;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native iconUrl field; preserve its source meaning. */
    readonly "iconUrl"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "SEQUENCE" | (string & {});
    /** Native activities field; preserve its source meaning. */
    readonly "activities"?: readonly (SuuntoWiresuunto_guides_api__ActivityId)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "localDate"?: string;
    /** Native usage field; preserve its source meaning. */
    readonly "usage"?: "WORKOUT" | (string & {});
    /** Native pinned field; preserve its source meaning. */
    readonly "pinned"?: boolean;
    /** Native externalId field; preserve its source meaning. */
    readonly "externalId"?: string;
};
/** Native schema suunto-guides-api__Binary. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_guides_api__Binary = string;
/** Native schema suunto-point-of-interest-api__PointOfInterestCreateRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__PointOfInterestCreateRequest = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "creation"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native point field; preserve its source meaning. */
    readonly "point": SuuntoWiresuunto_point_of_interest_api__RemotePoint;
    /** Native int32 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native locality field; preserve its source meaning. */
    readonly "locality"?: string;
    /** Native watchEnabled field; preserve its source meaning. */
    readonly "watchEnabled": true;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
};
/** Native schema suunto-point-of-interest-api__PointOfInterestUpsertRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__PointOfInterestUpsertRequest = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "creation"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native point field; preserve its source meaning. */
    readonly "point": SuuntoWiresuunto_point_of_interest_api__RemotePoint;
    /** Native int32 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native locality field; preserve its source meaning. */
    readonly "locality"?: string;
    /** Native watchEnabled field; preserve its source meaning. */
    readonly "watchEnabled": true;
    /** Native key field; preserve its source meaning. */
    readonly "key": string;
};
/** Native schema suunto-point-of-interest-api__PointOfInterest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__PointOfInterest = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "creation"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "modified"?: number | `${bigint}`;
    /** Native point field; preserve its source meaning. */
    readonly "point"?: SuuntoWiresuunto_point_of_interest_api__RemotePoint;
    /** Native int32 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native country field; preserve its source meaning. */
    readonly "country"?: string;
    /** Native locality field; preserve its source meaning. */
    readonly "locality"?: string;
    /** Native watchEnabled field; preserve its source meaning. */
    readonly "watchEnabled"?: boolean;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
};
/** Native schema suunto-point-of-interest-api__PointOfInterestResult. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__PointOfInterestResult = {
    readonly [field: string]: unknown;
    /** Native pointOfInterest field; preserve its source meaning. */
    readonly "pointOfInterest"?: SuuntoWiresuunto_point_of_interest_api__PointOfInterest;
    /** Native int32 representation. */
    readonly "errorCode"?: number | `${bigint}`;
};
/** Native schema suunto-point-of-interest-api__RemotePoint. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__RemotePoint = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "x": number;
    /** Native double representation. */
    readonly "y": number;
    /** Native double representation. */
    readonly "z"?: number;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type": SuuntoWiresuunto_point_of_interest_api__PoiType;
};
/** Native schema suunto-point-of-interest-api__PoiType. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__PoiType = -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 64 | 65 | 66 | 67 | 68 | 69 | 70 | 71 | 72 | 73 | 74 | 75 | 76 | 77;
/** Native schema suunto-point-of-interest-api__GetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__GetRequest = number | `${bigint}`;
/** Native schema suunto-point-of-interest-api__GetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__GetRequest_1 = number | `${bigint}`;
/** Native schema suunto-point-of-interest-api__GetRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__GetRequest_2 = string;
/** Native schema suunto-point-of-interest-api__GetRequest-3. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__GetRequest_3 = string;
/** Native schema suunto-point-of-interest-api__Get200ApplicationJsonResponse. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__Get200ApplicationJsonResponse = readonly (SuuntoWiresuunto_point_of_interest_api__PointOfInterestResult)[];
/** Native schema suunto-point-of-interest-api__DetailGetRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__DetailGetRequest = string;
/** Native schema suunto-point-of-interest-api__DetailGetRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__DetailGetRequest_1 = string;
/** Native schema suunto-point-of-interest-api__DetailGetRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__DetailGetRequest_2 = string;
/** Native schema suunto-point-of-interest-api__poiKey-PutRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest = string;
/** Native schema suunto-point-of-interest-api__poiKey-PutRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest_1 = string;
/** Native schema suunto-point-of-interest-api__poiKey-PutRequest-2. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest_2 = string;
/** Native schema suunto-point-of-interest-api__CreatePostRequest. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__CreatePostRequest = string;
/** Native schema suunto-point-of-interest-api__CreatePostRequest-1. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_point_of_interest_api__CreatePostRequest_1 = string;
/** Native schema suunto-upload-api__UploadStatus. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_upload_api__UploadStatus = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native dataType field; preserve its source meaning. */
    readonly "dataType"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native workoutKey field; preserve its source meaning. */
    readonly "workoutKey"?: string;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
    /** Native notifyUser field; preserve its source meaning. */
    readonly "notifyUser"?: boolean;
};
/** Native schema suunto-upload-api__Upload. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_upload_api__Upload = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native headers field; preserve its source meaning. */
    readonly "headers"?: {
        readonly [field: string]: unknown;
        /** Native x ms blob type field; preserve its source meaning. */
        readonly "x-ms-blob-type"?: string;
    };
    /** Native method field; preserve its source meaning. */
    readonly "method"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native dataType field; preserve its source meaning. */
    readonly "dataType"?: string;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
    /** Native notifyUser field; preserve its source meaning. */
    readonly "notifyUser"?: boolean;
    /** Native curlString field; preserve its source meaning. */
    readonly "curlString"?: string;
};
/** Native schema suunto-upload-api__InitUpload. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_upload_api__InitUpload = {
    readonly [field: string]: unknown;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native comment field; preserve its source meaning. */
    readonly "comment"?: string;
    /** Native notifyUser field; preserve its source meaning. */
    readonly "notifyUser"?: boolean;
};
/** Native schema suunto-workout-api__STTError. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__STTError = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
};
/** Native schema suunto-workout-api__STTResponse. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__STTResponse = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWiresuunto_workout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema suunto-workout-api__STTResponse«LimitedWorkouts». @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_ = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWiresuunto_workout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: SuuntoWiresuunto_workout_api__LimitedWorkouts;
};
/** Native schema suunto-workout-api__STTResponse«LimitedWorkout». @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkout_ = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWiresuunto_workout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: SuuntoWiresuunto_workout_api__LimitedWorkout;
};
/** Native schema suunto-workout-api__Point. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__Point = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "x"?: number;
    /** Native double representation. */
    readonly "y"?: number;
};
/** Native schema suunto-workout-api__Cadence. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__Cadence = number;
/** Native schema suunto-workout-api__Hrdata. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__Hrdata = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "userMaxHR"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "workoutAvgHR"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "workoutMaxHR"?: number | `${bigint}`;
};
/** Native schema suunto-workout-api__ObjectID. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__ObjectID = number | `${bigint}`;
/** Native schema suunto-workout-api__Optional«ObjectId». @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__Optional_ObjectId_ = {
    readonly [field: string]: unknown;
    /** Native present field; preserve its source meaning. */
    readonly "present"?: boolean;
};
/** Native schema suunto-workout-api__WorkoutAchievement. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__WorkoutAchievement = {
    readonly [field: string]: unknown;
    /** Native replacedByWorkout field; preserve its source meaning. */
    readonly "replacedByWorkout"?: SuuntoWiresuunto_workout_api__Optional_ObjectId_;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "TIME_FOR_100M" | "TIME_FOR_500M" | "TIME_FOR_1KM" | "TIME_FOR_5KM" | "TIME_FOR_10KM" | "TIME_FOR_HALF_MARATHON" | "TIME_FOR_MARATHON" | "AVERAGE_PACE" | "AVERAGE_SPEED" | "DISTANCE" | (string & {});
    /** Native double representation. */
    readonly "value"?: number;
};
/** Native schema suunto-workout-api__AWorkoutExtensionForm. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__AWorkoutExtensionForm = {
    readonly [field: string]: unknown;
};
/** Native schema suunto-workout-api__Activity. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__Activity = {
    readonly [field: string]: unknown;
    /** Native addedBy field; preserve its source meaning. */
    readonly "addedBy"?: string;
    /** Native approved field; preserve its source meaning. */
    readonly "approved"?: boolean;
    /** Native givenname field; preserve its source meaning. */
    readonly "givenname"?: string;
    /** Native icon field; preserve its source meaning. */
    readonly "icon"?: string;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: unknown;
    /** Native int64 representation. */
    readonly "sttid"?: number | `${bigint}`;
};
/** Native schema suunto-workout-api__OriginalRanking. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__OriginalRanking = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "originalNumberOfWorkouts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "originalRanking"?: number | `${bigint}`;
};
/** Native schema suunto-workout-api__OriginalRankings. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__OriginalRankings = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalTimeOnRouteRanking"?: SuuntoWiresuunto_workout_api__OriginalRanking;
};
/** Native schema suunto-workout-api__LimitedWorkout. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__LimitedWorkout = {
    readonly [field: string]: unknown;
    /** Native accessible field; preserve its source meaning. */
    readonly "accessible"?: boolean;
    /** Native achievements field; preserve its source meaning. */
    readonly "achievements"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "avgPace"?: number;
    /** Native double representation. Documented units/context: hour. */
    readonly "avgSpeed"?: number;
    /** Native cadence field; preserve its source meaning. */
    readonly "cadence"?: SuuntoWiresuunto_workout_api__Cadence;
    /** Native centerPosition field; preserve its source meaning. */
    readonly "centerPosition"?: SuuntoWiresuunto_workout_api__Point;
    /** Native int32 representation. */
    readonly "commentCount"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "cumulativeRecoveryTime"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native int32 representation. */
    readonly "energyConsumption"?: number | `${bigint}`;
    /** Native extensionTypes field; preserve its source meaning. */
    readonly "extensionTypes"?: readonly ("SKI" | "MULTISPORTMARKER" | "SUMMARY" | "EPOCSTREAM" | "VERTICALSPEEDSTREAM" | "CADENCESTREAM" | "DEPTHSTREAM" | "POWERSTREAM" | "SEALEVELPRESSURESTREAM" | "STROKERATESTREAM" | "SWOLFSTREAM" | "TEMPERATURESTREAM" | "SWIMMINGHEADER" | "INTENSITY" | "FITNESS" | "HEARTRATE" | "ALTITUDESTREAM" | "HEARTRATESTREAM" | "LOCATIONSTREAM" | "SPEEDSTREAM" | "PAUSEMARKER" | "MANUALLAP" | "INTERVAL" | "VERTICALLAP" | "DISTANCEDELTA" | "STEPCOUNTDELTA" | "STROKESDELTA" | "SKITURN" | "SKIHEADER" | "APPBUNDLEID" | (string & {}))[];
    /** Native extensions field; preserve its source meaning. */
    readonly "extensions"?: readonly (SuuntoWiresuunto_workout_api__AWorkoutExtensionForm)[];
    /** Native hrdata field; preserve its source meaning. */
    readonly "hrdata"?: SuuntoWiresuunto_workout_api__Hrdata;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
    /** Native float representation. */
    readonly "maxAltitude"?: number;
    /** Native float representation. Documented units/context: hour. */
    readonly "maxSpeed"?: number;
    /** Native float representation. */
    readonly "minAltitude"?: number;
    /** Native int32 representation. */
    readonly "pictureCount"?: number | `${bigint}`;
    /** Native rankings field; preserve its source meaning. */
    readonly "rankings"?: SuuntoWiresuunto_workout_api__OriginalRankings;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recoveryTime"?: number | `${bigint}`;
    /** Native startPosition field; preserve its source meaning. */
    readonly "startPosition"?: SuuntoWiresuunto_workout_api__Point;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "stepCount"?: number | `${bigint}`;
    /** Native stopPosition field; preserve its source meaning. */
    readonly "stopPosition"?: SuuntoWiresuunto_workout_api__Point;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "stopTime"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "totalAscent"?: number;
    /** Native double representation. */
    readonly "totalDescent"?: number;
    /** Native double representation. */
    readonly "totalDistance"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalTime"?: number;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeOffsetInMinutes"?: number | `${bigint}`;
    /** Native workoutAchievements field; preserve its source meaning. */
    readonly "workoutAchievements"?: readonly (SuuntoWiresuunto_workout_api__WorkoutAchievement)[];
    /** Native int32 representation. */
    readonly "workoutId"?: number | `${bigint}`;
    /** Native workoutKey field; preserve its source meaning. */
    readonly "workoutKey"?: string;
    /** Native workoutName field; preserve its source meaning. */
    readonly "workoutName"?: string;
    /** Native isEdited field; preserve its source meaning. */
    readonly "isEdited"?: boolean;
};
/** Native schema suunto-workout-api__LimitedWorkouts. @see https://apizone.suunto.com/ */
export type SuuntoWiresuunto_workout_api__LimitedWorkouts = readonly (SuuntoWiresuunto_workout_api__LimitedWorkout)[];
/** Native schema workout-api__STTError. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__STTError = {
    readonly [field: string]: unknown;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
};
/** Native schema workout-api__STTResponse. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__STTResponse = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWireworkout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema workout-api__STTResponse«LimitedWorkouts». @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__STTResponse_LimitedWorkouts_ = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWireworkout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: SuuntoWireworkout_api__LimitedWorkouts;
};
/** Native schema workout-api__STTResponse«LimitedWorkout». @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__STTResponse_LimitedWorkout_ = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: SuuntoWireworkout_api__STTError;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: string;
    };
    /** Native payload field; preserve its source meaning. */
    readonly "payload"?: SuuntoWireworkout_api__LimitedWorkout;
};
/** Native schema workout-api__Point. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__Point = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "x"?: number;
    /** Native double representation. */
    readonly "y"?: number;
};
/** Native schema workout-api__Cadence. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__Cadence = number;
/** Native schema workout-api__Hrdata. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__Hrdata = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "userMaxHR"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "workoutAvgHR"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "workoutMaxHR"?: number | `${bigint}`;
};
/** Native schema workout-api__ObjectID. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__ObjectID = number | `${bigint}`;
/** Native schema workout-api__Optional«ObjectId». @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__Optional_ObjectId_ = {
    readonly [field: string]: unknown;
    /** Native present field; preserve its source meaning. */
    readonly "present"?: boolean;
};
/** Native schema workout-api__WorkoutAchievement. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__WorkoutAchievement = {
    readonly [field: string]: unknown;
    /** Native replacedByWorkout field; preserve its source meaning. */
    readonly "replacedByWorkout"?: SuuntoWireworkout_api__Optional_ObjectId_;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "TIME_FOR_100M" | "TIME_FOR_500M" | "TIME_FOR_1KM" | "TIME_FOR_5KM" | "TIME_FOR_10KM" | "TIME_FOR_HALF_MARATHON" | "TIME_FOR_MARATHON" | "AVERAGE_PACE" | "AVERAGE_SPEED" | "DISTANCE" | (string & {});
    /** Native double representation. */
    readonly "value"?: number;
};
/** Native schema workout-api__AWorkoutExtensionForm. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__AWorkoutExtensionForm = {
    readonly [field: string]: unknown;
};
/** Native schema workout-api__Activity. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__Activity = {
    readonly [field: string]: unknown;
    /** Native addedBy field; preserve its source meaning. */
    readonly "addedBy"?: string;
    /** Native approved field; preserve its source meaning. */
    readonly "approved"?: boolean;
    /** Native givenname field; preserve its source meaning. */
    readonly "givenname"?: string;
    /** Native icon field; preserve its source meaning. */
    readonly "icon"?: string;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: unknown;
    /** Native int64 representation. */
    readonly "sttid"?: number | `${bigint}`;
};
/** Native schema workout-api__OriginalRanking. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__OriginalRanking = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "originalNumberOfWorkouts"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "originalRanking"?: number | `${bigint}`;
};
/** Native schema workout-api__OriginalRankings. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__OriginalRankings = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalTimeOnRouteRanking"?: SuuntoWireworkout_api__OriginalRanking;
};
/** Native schema workout-api__LimitedWorkout. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__LimitedWorkout = {
    readonly [field: string]: unknown;
    /** Native accessible field; preserve its source meaning. */
    readonly "accessible"?: boolean;
    /** Native achievements field; preserve its source meaning. */
    readonly "achievements"?: readonly (string)[];
    /** Native int32 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "avgPace"?: number;
    /** Native double representation. Documented units/context: hour. */
    readonly "avgSpeed"?: number;
    /** Native cadence field; preserve its source meaning. */
    readonly "cadence"?: SuuntoWireworkout_api__Cadence;
    /** Native centerPosition field; preserve its source meaning. */
    readonly "centerPosition"?: SuuntoWireworkout_api__Point;
    /** Native int32 representation. */
    readonly "commentCount"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "created"?: number | `${bigint}`;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "cumulativeRecoveryTime"?: number | `${bigint}`;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native int32 representation. */
    readonly "energyConsumption"?: number | `${bigint}`;
    /** Native extensionTypes field; preserve its source meaning. */
    readonly "extensionTypes"?: readonly ("SKI" | "MULTISPORTMARKER" | "SUMMARY" | "EPOCSTREAM" | "VERTICALSPEEDSTREAM" | "CADENCESTREAM" | "DEPTHSTREAM" | "POWERSTREAM" | "SEALEVELPRESSURESTREAM" | "STROKERATESTREAM" | "SWOLFSTREAM" | "TEMPERATURESTREAM" | "SWIMMINGHEADER" | "INTENSITY" | "FITNESS" | "HEARTRATE" | "ALTITUDESTREAM" | "HEARTRATESTREAM" | "LOCATIONSTREAM" | "SPEEDSTREAM" | "PAUSEMARKER" | "MANUALLAP" | "INTERVAL" | "VERTICALLAP" | "DISTANCEDELTA" | "STEPCOUNTDELTA" | "STROKESDELTA" | "SKITURN" | "SKIHEADER" | "APPBUNDLEID" | (string & {}))[];
    /** Native extensions field; preserve its source meaning. */
    readonly "extensions"?: readonly (SuuntoWireworkout_api__AWorkoutExtensionForm)[];
    /** Native hrdata field; preserve its source meaning. */
    readonly "hrdata"?: SuuntoWireworkout_api__Hrdata;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
    /** Native float representation. */
    readonly "maxAltitude"?: number;
    /** Native float representation. Documented units/context: hour. */
    readonly "maxSpeed"?: number;
    /** Native float representation. */
    readonly "minAltitude"?: number;
    /** Native int32 representation. */
    readonly "pictureCount"?: number | `${bigint}`;
    /** Native rankings field; preserve its source meaning. */
    readonly "rankings"?: SuuntoWireworkout_api__OriginalRankings;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recoveryTime"?: number | `${bigint}`;
    /** Native startPosition field; preserve its source meaning. */
    readonly "startPosition"?: SuuntoWireworkout_api__Point;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "stepCount"?: number | `${bigint}`;
    /** Native stopPosition field; preserve its source meaning. */
    readonly "stopPosition"?: SuuntoWireworkout_api__Point;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "stopTime"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "totalAscent"?: number;
    /** Native double representation. */
    readonly "totalDescent"?: number;
    /** Native double representation. */
    readonly "totalDistance"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalTime"?: number;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeOffsetInMinutes"?: number | `${bigint}`;
    /** Native workoutAchievements field; preserve its source meaning. */
    readonly "workoutAchievements"?: readonly (SuuntoWireworkout_api__WorkoutAchievement)[];
    /** Native int32 representation. */
    readonly "workoutId"?: number | `${bigint}`;
    /** Native workoutKey field; preserve its source meaning. */
    readonly "workoutKey"?: string;
    /** Native workoutName field; preserve its source meaning. */
    readonly "workoutName"?: string;
    /** Native isEdited field; preserve its source meaning. */
    readonly "isEdited"?: boolean;
};
/** Native schema workout-api__LimitedWorkouts. @see https://apizone.suunto.com/ */
export type SuuntoWireworkout_api__LimitedWorkouts = readonly (SuuntoWireworkout_api__LimitedWorkout)[];
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface SuuntoWireModels {
    readonly "activity-and-sleep-data-api__ActivityData": SuuntoWireactivity_and_sleep_data_api__ActivityData;
    readonly "activity-and-sleep-data-api__AggregatedActivityData": SuuntoWireactivity_and_sleep_data_api__AggregatedActivityData;
    readonly "activity-and-sleep-data-api__ActivitySample": SuuntoWireactivity_and_sleep_data_api__ActivitySample;
    readonly "activity-and-sleep-data-api__AggregatedActivityDataArray": SuuntoWireactivity_and_sleep_data_api__AggregatedActivityDataArray;
    readonly "new-247-api__ActivityData": SuuntoWirenew_247_api__ActivityData;
    readonly "new-247-api__AggregatedActivityData": SuuntoWirenew_247_api__AggregatedActivityData;
    readonly "new-247-api__ActivitySample": SuuntoWirenew_247_api__ActivitySample;
    readonly "new-247-api__AggregatedActivityDataArray": SuuntoWirenew_247_api__AggregatedActivityDataArray;
    readonly "new-247-api__DailyActivitySample": SuuntoWirenew_247_api__DailyActivitySample;
    readonly "new-247-api__DailyActivityDataArray": SuuntoWirenew_247_api__DailyActivityDataArray;
    readonly "new-247-api__DailyActivityEntry": SuuntoWirenew_247_api__DailyActivityEntry;
    readonly "new-247-api__DailyActivityEntryDataArray": SuuntoWirenew_247_api__DailyActivityEntryDataArray;
    readonly "new-247-api__SleepEntry": SuuntoWirenew_247_api__SleepEntry;
    readonly "new-247-api__SleepEntryArray": SuuntoWirenew_247_api__SleepEntryArray;
    readonly "new-247-api__DailyActivityEntryData": SuuntoWirenew_247_api__DailyActivityEntryData;
    readonly "new-247-api__MinMax": SuuntoWirenew_247_api__MinMax;
    readonly "new-247-api__SleepEntryData": SuuntoWirenew_247_api__SleepEntryData;
    readonly "new-247-api__RecoveryEntryData": SuuntoWirenew_247_api__RecoveryEntryData;
    readonly "new-247-api__RecoveryEntry": SuuntoWirenew_247_api__RecoveryEntry;
    readonly "new-247-api__RecoveryEntryArray": SuuntoWirenew_247_api__RecoveryEntryArray;
    readonly "oauth2-api__OauthAuthorizeGetRequest": SuuntoWireoauth2_api__OauthAuthorizeGetRequest;
    readonly "oauth2-api__OauthAuthorizeGetRequest-1": SuuntoWireoauth2_api__OauthAuthorizeGetRequest_1;
    readonly "oauth2-api__OauthAuthorizeGetRequest-2": SuuntoWireoauth2_api__OauthAuthorizeGetRequest_2;
    readonly "oauth2-api__OauthTokenPostRequest": SuuntoWireoauth2_api__OauthTokenPostRequest;
    readonly "oauth2-api__OauthTokenPostRequest-1": SuuntoWireoauth2_api__OauthTokenPostRequest_1;
    readonly "oauth2-api__OauthTokenPostRequest-2": SuuntoWireoauth2_api__OauthTokenPostRequest_2;
    readonly "oauth2-api__OauthTokenPostRequest-3": SuuntoWireoauth2_api__OauthTokenPostRequest_3;
    readonly "oauth2-api__OauthTokenPostRequest-4": SuuntoWireoauth2_api__OauthTokenPostRequest_4;
    readonly "oauth2-api__OauthDeauthorizeGetRequest": SuuntoWireoauth2_api__OauthDeauthorizeGetRequest;
    readonly "oauth2-api__OauthDeauthorizeGetRequest-1": SuuntoWireoauth2_api__OauthDeauthorizeGetRequest_1;
    readonly "route-api__activities": SuuntoWireroute_api__activities;
    readonly "route-api__PartnerRoute": SuuntoWireroute_api__PartnerRoute;
    readonly "route-api__PartnerRoutePoint": SuuntoWireroute_api__PartnerRoutePoint;
    readonly "route-api__ImportPostRequest": SuuntoWireroute_api__ImportPostRequest;
    readonly "route-api__ImportPostRequest-1": SuuntoWireroute_api__ImportPostRequest_1;
    readonly "route-api__ImportPostRequest-2": SuuntoWireroute_api__ImportPostRequest_2;
    readonly "route-api__GetRequest": SuuntoWireroute_api__GetRequest;
    readonly "route-api__GetRequest-1": SuuntoWireroute_api__GetRequest_1;
    readonly "route-api__GetRequest-2": SuuntoWireroute_api__GetRequest_2;
    readonly "route-api__GetRequest-3": SuuntoWireroute_api__GetRequest_3;
    readonly "route-api__GetRequest-4": SuuntoWireroute_api__GetRequest_4;
    readonly "route-api__Get200ApplicationJsonResponse": SuuntoWireroute_api__Get200ApplicationJsonResponse;
    readonly "route-api__oid-GetRequest": SuuntoWireroute_api__oid_GetRequest;
    readonly "route-api__oid-GetRequest-1": SuuntoWireroute_api__oid_GetRequest_1;
    readonly "route-api__oid-PutRequest": SuuntoWireroute_api__oid_PutRequest;
    readonly "route-api__oid-PutRequest-1": SuuntoWireroute_api__oid_PutRequest_1;
    readonly "route-api__oid-Put200ApplicationGpx-xmlResponse": SuuntoWireroute_api__oid_Put200ApplicationGpx_xmlResponse;
    readonly "route-api__oid-ExportGetRequest": SuuntoWireroute_api__oid_ExportGetRequest;
    readonly "route-api__oid-ExportGetRequest-1": SuuntoWireroute_api__oid_ExportGetRequest_1;
    readonly "route-api__oid-ExportGetRequest-2": SuuntoWireroute_api__oid_ExportGetRequest_2;
    readonly "route-api__oid-ExportGet200ApplicationGpx-xmlResponse": SuuntoWireroute_api__oid_ExportGet200ApplicationGpx_xmlResponse;
    readonly "suunto-guides-api__STTError": SuuntoWiresuunto_guides_api__STTError;
    readonly "suunto-guides-api__STTResponse«GuideSuuntoplusPlugin»": SuuntoWiresuunto_guides_api__STTResponse_GuideSuuntoplusPlugin_;
    readonly "suunto-guides-api__ActivityId": SuuntoWiresuunto_guides_api__ActivityId;
    readonly "suunto-guides-api__GuideSuuntoplusPlugin": SuuntoWiresuunto_guides_api__GuideSuuntoplusPlugin;
    readonly "suunto-guides-api__Binary": SuuntoWiresuunto_guides_api__Binary;
    readonly "suunto-point-of-interest-api__PointOfInterestCreateRequest": SuuntoWiresuunto_point_of_interest_api__PointOfInterestCreateRequest;
    readonly "suunto-point-of-interest-api__PointOfInterestUpsertRequest": SuuntoWiresuunto_point_of_interest_api__PointOfInterestUpsertRequest;
    readonly "suunto-point-of-interest-api__PointOfInterest": SuuntoWiresuunto_point_of_interest_api__PointOfInterest;
    readonly "suunto-point-of-interest-api__PointOfInterestResult": SuuntoWiresuunto_point_of_interest_api__PointOfInterestResult;
    readonly "suunto-point-of-interest-api__RemotePoint": SuuntoWiresuunto_point_of_interest_api__RemotePoint;
    readonly "suunto-point-of-interest-api__PoiType": SuuntoWiresuunto_point_of_interest_api__PoiType;
    readonly "suunto-point-of-interest-api__GetRequest": SuuntoWiresuunto_point_of_interest_api__GetRequest;
    readonly "suunto-point-of-interest-api__GetRequest-1": SuuntoWiresuunto_point_of_interest_api__GetRequest_1;
    readonly "suunto-point-of-interest-api__GetRequest-2": SuuntoWiresuunto_point_of_interest_api__GetRequest_2;
    readonly "suunto-point-of-interest-api__GetRequest-3": SuuntoWiresuunto_point_of_interest_api__GetRequest_3;
    readonly "suunto-point-of-interest-api__Get200ApplicationJsonResponse": SuuntoWiresuunto_point_of_interest_api__Get200ApplicationJsonResponse;
    readonly "suunto-point-of-interest-api__DetailGetRequest": SuuntoWiresuunto_point_of_interest_api__DetailGetRequest;
    readonly "suunto-point-of-interest-api__DetailGetRequest-1": SuuntoWiresuunto_point_of_interest_api__DetailGetRequest_1;
    readonly "suunto-point-of-interest-api__DetailGetRequest-2": SuuntoWiresuunto_point_of_interest_api__DetailGetRequest_2;
    readonly "suunto-point-of-interest-api__poiKey-PutRequest": SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest;
    readonly "suunto-point-of-interest-api__poiKey-PutRequest-1": SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest_1;
    readonly "suunto-point-of-interest-api__poiKey-PutRequest-2": SuuntoWiresuunto_point_of_interest_api__poiKey_PutRequest_2;
    readonly "suunto-point-of-interest-api__CreatePostRequest": SuuntoWiresuunto_point_of_interest_api__CreatePostRequest;
    readonly "suunto-point-of-interest-api__CreatePostRequest-1": SuuntoWiresuunto_point_of_interest_api__CreatePostRequest_1;
    readonly "suunto-upload-api__UploadStatus": SuuntoWiresuunto_upload_api__UploadStatus;
    readonly "suunto-upload-api__Upload": SuuntoWiresuunto_upload_api__Upload;
    readonly "suunto-upload-api__InitUpload": SuuntoWiresuunto_upload_api__InitUpload;
    readonly "suunto-workout-api__STTError": SuuntoWiresuunto_workout_api__STTError;
    readonly "suunto-workout-api__STTResponse": SuuntoWiresuunto_workout_api__STTResponse;
    readonly "suunto-workout-api__STTResponse«LimitedWorkouts»": SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_;
    readonly "suunto-workout-api__STTResponse«LimitedWorkout»": SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkout_;
    readonly "suunto-workout-api__Point": SuuntoWiresuunto_workout_api__Point;
    readonly "suunto-workout-api__Cadence": SuuntoWiresuunto_workout_api__Cadence;
    readonly "suunto-workout-api__Hrdata": SuuntoWiresuunto_workout_api__Hrdata;
    readonly "suunto-workout-api__ObjectID": SuuntoWiresuunto_workout_api__ObjectID;
    readonly "suunto-workout-api__Optional«ObjectId»": SuuntoWiresuunto_workout_api__Optional_ObjectId_;
    readonly "suunto-workout-api__WorkoutAchievement": SuuntoWiresuunto_workout_api__WorkoutAchievement;
    readonly "suunto-workout-api__AWorkoutExtensionForm": SuuntoWiresuunto_workout_api__AWorkoutExtensionForm;
    readonly "suunto-workout-api__Activity": SuuntoWiresuunto_workout_api__Activity;
    readonly "suunto-workout-api__OriginalRanking": SuuntoWiresuunto_workout_api__OriginalRanking;
    readonly "suunto-workout-api__OriginalRankings": SuuntoWiresuunto_workout_api__OriginalRankings;
    readonly "suunto-workout-api__LimitedWorkout": SuuntoWiresuunto_workout_api__LimitedWorkout;
    readonly "suunto-workout-api__LimitedWorkouts": SuuntoWiresuunto_workout_api__LimitedWorkouts;
    readonly "workout-api__STTError": SuuntoWireworkout_api__STTError;
    readonly "workout-api__STTResponse": SuuntoWireworkout_api__STTResponse;
    readonly "workout-api__STTResponse«LimitedWorkouts»": SuuntoWireworkout_api__STTResponse_LimitedWorkouts_;
    readonly "workout-api__STTResponse«LimitedWorkout»": SuuntoWireworkout_api__STTResponse_LimitedWorkout_;
    readonly "workout-api__Point": SuuntoWireworkout_api__Point;
    readonly "workout-api__Cadence": SuuntoWireworkout_api__Cadence;
    readonly "workout-api__Hrdata": SuuntoWireworkout_api__Hrdata;
    readonly "workout-api__ObjectID": SuuntoWireworkout_api__ObjectID;
    readonly "workout-api__Optional«ObjectId»": SuuntoWireworkout_api__Optional_ObjectId_;
    readonly "workout-api__WorkoutAchievement": SuuntoWireworkout_api__WorkoutAchievement;
    readonly "workout-api__AWorkoutExtensionForm": SuuntoWireworkout_api__AWorkoutExtensionForm;
    readonly "workout-api__Activity": SuuntoWireworkout_api__Activity;
    readonly "workout-api__OriginalRanking": SuuntoWireworkout_api__OriginalRanking;
    readonly "workout-api__OriginalRankings": SuuntoWireworkout_api__OriginalRankings;
    readonly "workout-api__LimitedWorkout": SuuntoWireworkout_api__LimitedWorkout;
    readonly "workout-api__LimitedWorkouts": SuuntoWireworkout_api__LimitedWorkouts;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface SuuntoWireResponses {
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface SuuntoWireGetResponses {
}
