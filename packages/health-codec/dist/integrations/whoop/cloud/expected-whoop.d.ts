/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developer.whoop.com/api/

 */
/** Native schema ActivityIdMappingResponse. @see https://developer.whoop.com/api/ */
export type WhoopWireActivityIdMappingResponse = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "v2_activity_id": string;
};
/** Native schema Cycle. @see https://developer.whoop.com/api/ */
export type WhoopWireCycle = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "user_id": number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native date-time representation. */
    readonly "start": string;
    /** Native date-time representation. */
    readonly "end"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone_offset": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_state": "SCORED" | "PENDING_SCORE" | "UNSCORABLE" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: WhoopWireCycleScore;
    /** Native int32 representation. May be null. */
    readonly "step_count"?: (number | `${bigint}`) | null;
};
/** Native schema CycleScore. @see https://developer.whoop.com/api/ */
export type WhoopWireCycleScore = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "strain": number;
    /** Native float representation. Documented units/context: kilojoule. */
    readonly "kilojoule": number;
    /** Native int32 representation. */
    readonly "average_heart_rate": number | `${bigint}`;
    /** Native int32 representation. */
    readonly "max_heart_rate": number | `${bigint}`;
};
/** Native schema PaginatedCycleResponse. @see https://developer.whoop.com/api/ */
export type WhoopWirePaginatedCycleResponse = {
    readonly [field: string]: unknown;
    /** Native records field; preserve its source meaning. */
    readonly "records"?: readonly (WhoopWireCycle)[];
    /** Native next token field; preserve its source meaning. */
    readonly "next_token"?: string;
};
/** Native schema Sleep. @see https://developer.whoop.com/api/ */
export type WhoopWireSleep = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
    /** Native int64 representation. */
    readonly "cycle_id": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "v1_id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "user_id": number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native date-time representation. */
    readonly "start": string;
    /** Native date-time representation. */
    readonly "end": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone_offset": string;
    /** Native nap field; preserve its source meaning. */
    readonly "nap": boolean;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_state": "SCORED" | "PENDING_SCORE" | "UNSCORABLE" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: WhoopWireSleepScore;
};
/** Native schema SleepNeeded. @see https://developer.whoop.com/api/ */
export type WhoopWireSleepNeeded = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "baseline_milli": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "need_from_sleep_debt_milli": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "need_from_recent_strain_milli": number | `${bigint}`;
    /** Native int64 representation. */
    readonly "need_from_recent_nap_milli": number | `${bigint}`;
};
/** Native schema SleepScore. @see https://developer.whoop.com/api/ */
export type WhoopWireSleepScore = {
    readonly [field: string]: unknown;
    /** Native stage summary field; preserve its source meaning. */
    readonly "stage_summary": WhoopWireSleepStageSummary;
    /** Native sleep needed field; preserve its source meaning. */
    readonly "sleep_needed": WhoopWireSleepNeeded;
    /** Native float representation. */
    readonly "respiratory_rate"?: number;
    /** Native float representation. */
    readonly "sleep_performance_percentage"?: number;
    /** Native float representation. */
    readonly "sleep_consistency_percentage"?: number;
    /** Native float representation. */
    readonly "sleep_efficiency_percentage"?: number;
};
/** Native schema SleepStageSummary. @see https://developer.whoop.com/api/ */
export type WhoopWireSleepStageSummary = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_in_bed_time_milli": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_awake_time_milli": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_no_data_time_milli": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_light_sleep_time_milli": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_slow_wave_sleep_time_milli": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "total_rem_sleep_time_milli": number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sleep_cycle_count": number | `${bigint}`;
    /** Native int32 representation. */
    readonly "disturbance_count": number | `${bigint}`;
};
/** Native schema TestDataCreateResponse. @see https://developer.whoop.com/api/ */
export type WhoopWireTestDataCreateResponse = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "requisition_id": string;
};
/** Native schema PartnerDocument. @see https://developer.whoop.com/api/ */
export type WhoopWirePartnerDocument = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
    /** Native document type field; preserve its source meaning. */
    readonly "document_type": string;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native uuid representation. */
    readonly "bundle_id"?: string;
};
/** Shared discriminator base; derived schemas inherit fields without a recursive union. */
export type WhoopWireAppointmentBase = {
    readonly [field: string]: unknown;
    /** Native service request ids field; preserve its source meaning. */
    readonly "service_request_ids": readonly (string)[];
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time": string;
    /** Native type field; preserve its source meaning. */
    readonly "type": string;
};
/** Native schema Appointment. @see https://developer.whoop.com/api/ */
export type WhoopWireAppointment = (WhoopWireUnilabsAppointment | WhoopWireBasicAppointment) & {
    readonly [field: string]: unknown;
    /** Native service request ids field; preserve its source meaning. */
    readonly "service_request_ids": readonly (string)[];
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "start_time": string;
    /** Native type field; preserve its source meaning. */
    readonly "type": string;
};
/** Native schema BasicAppointment. @see https://developer.whoop.com/api/ */
export type WhoopWireBasicAppointment = (WhoopWireAppointmentBase);
/** Native schema LabRequisition. @see https://developer.whoop.com/api/ */
export type WhoopWireLabRequisition = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native service requests field; preserve its source meaning. */
    readonly "service_requests": readonly (WhoopWireServiceRequest)[];
    /** Native patient field; preserve its source meaning. */
    readonly "patient": WhoopWirePatientCore;
    /** Native appointments field; preserve its source meaning. */
    readonly "appointments": readonly (WhoopWireAppointment)[];
};
/** Native schema Patient. @see https://developer.whoop.com/api/ */
export type WhoopWirePatient = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
};
/** Native schema PatientCore. @see https://developer.whoop.com/api/ */
export type WhoopWirePatientCore = (WhoopWirePatient | WhoopWireUnilabsPatient) & {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
};
/** Native schema ServiceRequest. @see https://developer.whoop.com/api/ */
export type WhoopWireServiceRequest = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status": string;
    /** Native intent field; preserve its source meaning. */
    readonly "intent": string;
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "task_business_status"?: string;
    /** Native task description field; preserve its source meaning. */
    readonly "task_description"?: string;
    /** Native based on field; preserve its source meaning. */
    readonly "based_on": readonly (WhoopWireServiceRequestReference)[];
};
/** Native schema ServiceRequestReference. @see https://developer.whoop.com/api/ */
export type WhoopWireServiceRequestReference = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type": string;
    /** Native uuid representation. */
    readonly "id": string;
};
/** Native schema UnilabsAppointment. @see https://developer.whoop.com/api/ */
export type WhoopWireUnilabsAppointment = (WhoopWireAppointmentBase & {
    readonly [field: string]: unknown;
    /** Native slot id field; preserve its source meaning. */
    readonly "slot_id"?: string;
    /** Native collection address field; preserve its source meaning. */
    readonly "collection_address"?: WhoopWireUnilabsCollectionAddress;
});
/** Native schema UnilabsCollectionAddress. @see https://developer.whoop.com/api/ */
export type WhoopWireUnilabsCollectionAddress = {
    readonly [field: string]: unknown;
    /** Native building field; preserve its source meaning. */
    readonly "building": string;
    /** Native area field; preserve its source meaning. */
    readonly "area": string;
    /** Native emirate field; preserve its source meaning. */
    readonly "emirate": string;
    /** Native landmark field; preserve its source meaning. */
    readonly "landmark"?: string;
    /** Native flat no field; preserve its source meaning. */
    readonly "flat_no"?: string;
};
/** Native schema UnilabsPatient. @see https://developer.whoop.com/api/ */
export type WhoopWireUnilabsPatient = {
    readonly [field: string]: unknown;
    /** Native first name field; preserve its source meaning. */
    readonly "first_name": string;
    /** Native last name field; preserve its source meaning. */
    readonly "last_name": string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "birth_date": string;
    /** Native gender field; preserve its source meaning. */
    readonly "gender"?: string;
    /** Native email field; preserve its source meaning. */
    readonly "email"?: string;
    /** Native phone field; preserve its source meaning. */
    readonly "phone"?: string;
    /** Native nationality field; preserve its source meaning. */
    readonly "nationality"?: string;
    /** Native uuid representation. */
    readonly "id": string;
    /** Native emirates id field; preserve its source meaning. */
    readonly "emirates_id"?: string;
    /** Native passport no field; preserve its source meaning. */
    readonly "passport_no"?: string;
};
/** Native schema PartnerTokenResponse. @see https://developer.whoop.com/api/ */
export type WhoopWirePartnerTokenResponse = {
    readonly [field: string]: unknown;
    /** Native access token field; preserve its source meaning. */
    readonly "access_token"?: string;
    /** Native int32 representation. */
    readonly "expires_in"?: number | `${bigint}`;
    /** Native token type field; preserve its source meaning. */
    readonly "token_type"?: string;
};
/** Native schema PartnerTokenRequest. @see https://developer.whoop.com/api/ */
export type WhoopWirePartnerTokenRequest = {
    readonly [field: string]: unknown;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native client secret field; preserve its source meaning. */
    readonly "client_secret": string;
    /** Native scope field; preserve its source meaning. */
    readonly "scope"?: string;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type"?: string;
};
/** Native schema ServiceRequestStatusRequest. @see https://developer.whoop.com/api/ */
export type WhoopWireServiceRequestStatusRequest = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "task_business_status"?: string;
    /** Native reason field; preserve its source meaning. */
    readonly "reason"?: string;
};
/** Native schema CreateObservationRequest. @see https://developer.whoop.com/api/ */
export type WhoopWireCreateObservationRequest = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "value_numeric"?: number;
    /** Native value text field; preserve its source meaning. */
    readonly "value_text"?: string;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native code field; preserve its source meaning. */
    readonly "code"?: string;
    /** Native uuid representation. */
    readonly "bundle_id"?: string;
};
/** Native schema DiagnosticReportCreateRequest. @see https://developer.whoop.com/api/ */
export type WhoopWireDiagnosticReportCreateRequest = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native observations field; preserve its source meaning. */
    readonly "observations"?: readonly (WhoopWireCreateObservationRequest)[];
};
/** Native schema Recovery. @see https://developer.whoop.com/api/ */
export type WhoopWireRecovery = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "cycle_id": number | `${bigint}`;
    /** Native uuid representation. */
    readonly "sleep_id": string;
    /** Native int64 representation. */
    readonly "user_id": number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_state": "SCORED" | "PENDING_SCORE" | "UNSCORABLE" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: WhoopWireRecoveryScore;
};
/** Native schema RecoveryCollection. @see https://developer.whoop.com/api/ */
export type WhoopWireRecoveryCollection = {
    readonly [field: string]: unknown;
    /** Native records field; preserve its source meaning. */
    readonly "records"?: readonly (WhoopWireRecovery)[];
    /** Native next token field; preserve its source meaning. */
    readonly "next_token"?: string;
};
/** Native schema RecoveryScore. @see https://developer.whoop.com/api/ */
export type WhoopWireRecoveryScore = {
    readonly [field: string]: unknown;
    /** Native user calibrating field; preserve its source meaning. */
    readonly "user_calibrating": boolean;
    /** Native float representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "recovery_score": number;
    /** Native float representation. */
    readonly "resting_heart_rate": number;
    /** Native float representation. Documented units/context: millisecond. */
    readonly "hrv_rmssd_milli": number;
    /** Native float representation. */
    readonly "spo2_percentage"?: number;
    /** Native float representation. */
    readonly "skin_temp_celsius"?: number;
};
/** Native schema PaginatedSleepResponse. @see https://developer.whoop.com/api/ */
export type WhoopWirePaginatedSleepResponse = {
    readonly [field: string]: unknown;
    /** Native records field; preserve its source meaning. */
    readonly "records"?: readonly (WhoopWireSleep)[];
    /** Native next token field; preserve its source meaning. */
    readonly "next_token"?: string;
};
/** Native schema UserBodyMeasurement. @see https://developer.whoop.com/api/ */
export type WhoopWireUserBodyMeasurement = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "height_meter": number;
    /** Native float representation. Documented units/context: kilogram. */
    readonly "weight_kilogram": number;
    /** Native int32 representation. */
    readonly "max_heart_rate": number | `${bigint}`;
};
/** Native schema UserBasicProfile. @see https://developer.whoop.com/api/ */
export type WhoopWireUserBasicProfile = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "user_id": number | `${bigint}`;
    /** Native email field; preserve its source meaning. */
    readonly "email": string;
    /** Native first name field; preserve its source meaning. */
    readonly "first_name": string;
    /** Native last name field; preserve its source meaning. */
    readonly "last_name": string;
};
/** Native schema WorkoutScore. @see https://developer.whoop.com/api/ */
export type WhoopWireWorkoutScore = {
    readonly [field: string]: unknown;
    /** Native float representation. */
    readonly "strain": number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "average_heart_rate": number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "max_heart_rate": number | `${bigint}`;
    /** Native float representation. Documented units/context: kilojoule. */
    readonly "kilojoule": number;
    /** Native float representation. */
    readonly "percent_recorded": number;
    /** Native float representation. */
    readonly "distance_meter"?: number;
    /** Native float representation. */
    readonly "altitude_gain_meter"?: number;
    /** Native float representation. */
    readonly "altitude_change_meter"?: number;
    /** Native zone durations field; preserve its source meaning. */
    readonly "zone_durations": WhoopWireZoneDurations;
};
/** Native schema WorkoutV2. @see https://developer.whoop.com/api/ */
export type WhoopWireWorkoutV2 = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "id": string;
    /** Native int64 representation. */
    readonly "v1_id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "user_id": number | `${bigint}`;
    /** Native date-time representation. */
    readonly "created_at": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updated_at": string;
    /** Native date-time representation. */
    readonly "start": string;
    /** Native date-time representation. */
    readonly "end": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezone_offset": string;
    /** Native sport name field; preserve its source meaning. */
    readonly "sport_name": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score_state": "SCORED" | "PENDING_SCORE" | "UNSCORABLE" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "score"?: WhoopWireWorkoutScore;
    /** Native int32 representation. */
    readonly "sport_id"?: number | `${bigint}`;
};
/** Native schema ZoneDurations. @see https://developer.whoop.com/api/ */
export type WhoopWireZoneDurations = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_zero_milli": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_one_milli": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_two_milli": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_three_milli": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_four_milli": number | `${bigint}`;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "zone_five_milli": number | `${bigint}`;
};
/** Native schema WorkoutCollection. @see https://developer.whoop.com/api/ */
export type WhoopWireWorkoutCollection = {
    readonly [field: string]: unknown;
    /** Native records field; preserve its source meaning. */
    readonly "records"?: readonly (WhoopWireWorkoutV2)[];
    /** Native next token field; preserve its source meaning. */
    readonly "next_token"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface WhoopWireModels {
    readonly "ActivityIdMappingResponse": WhoopWireActivityIdMappingResponse;
    readonly "Cycle": WhoopWireCycle;
    readonly "CycleScore": WhoopWireCycleScore;
    readonly "PaginatedCycleResponse": WhoopWirePaginatedCycleResponse;
    readonly "Sleep": WhoopWireSleep;
    readonly "SleepNeeded": WhoopWireSleepNeeded;
    readonly "SleepScore": WhoopWireSleepScore;
    readonly "SleepStageSummary": WhoopWireSleepStageSummary;
    readonly "TestDataCreateResponse": WhoopWireTestDataCreateResponse;
    readonly "PartnerDocument": WhoopWirePartnerDocument;
    readonly "Appointment": WhoopWireAppointment;
    readonly "BasicAppointment": WhoopWireBasicAppointment;
    readonly "LabRequisition": WhoopWireLabRequisition;
    readonly "Patient": WhoopWirePatient;
    readonly "PatientCore": WhoopWirePatientCore;
    readonly "ServiceRequest": WhoopWireServiceRequest;
    readonly "ServiceRequestReference": WhoopWireServiceRequestReference;
    readonly "UnilabsAppointment": WhoopWireUnilabsAppointment;
    readonly "UnilabsCollectionAddress": WhoopWireUnilabsCollectionAddress;
    readonly "UnilabsPatient": WhoopWireUnilabsPatient;
    readonly "PartnerTokenResponse": WhoopWirePartnerTokenResponse;
    readonly "PartnerTokenRequest": WhoopWirePartnerTokenRequest;
    readonly "ServiceRequestStatusRequest": WhoopWireServiceRequestStatusRequest;
    readonly "CreateObservationRequest": WhoopWireCreateObservationRequest;
    readonly "DiagnosticReportCreateRequest": WhoopWireDiagnosticReportCreateRequest;
    readonly "Recovery": WhoopWireRecovery;
    readonly "RecoveryCollection": WhoopWireRecoveryCollection;
    readonly "RecoveryScore": WhoopWireRecoveryScore;
    readonly "PaginatedSleepResponse": WhoopWirePaginatedSleepResponse;
    readonly "UserBodyMeasurement": WhoopWireUserBodyMeasurement;
    readonly "UserBasicProfile": WhoopWireUserBasicProfile;
    readonly "WorkoutScore": WhoopWireWorkoutScore;
    readonly "WorkoutV2": WhoopWireWorkoutV2;
    readonly "ZoneDurations": WhoopWireZoneDurations;
    readonly "WorkoutCollection": WhoopWireWorkoutCollection;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface WhoopWireResponses {
    /** GET /v1/activity-mapping/{activityV1Id}; preserve native fields. */
    readonly "getActivityMapping": WhoopWireActivityIdMappingResponse;
    /** GET /v2/cycle/{cycleId}; preserve native fields. */
    readonly "getCycleById": WhoopWireCycle;
    /** GET /v2/cycle; preserve native fields. */
    readonly "getCycleCollection": WhoopWirePaginatedCycleResponse;
    /** GET /v2/cycle/{cycleId}/sleep; preserve native fields. */
    readonly "getSleepForCycle": WhoopWireSleep;
    /** POST /v2/partner/development/add-test-data; preserve native fields. */
    readonly "addTestData": WhoopWireTestDataCreateResponse;
    /** GET /v2/partner/document/{id}/content; preserve native fields. */
    readonly "downloadDocument": unknown;
    /** GET /v2/partner/document/{id}; preserve native fields. */
    readonly "getDocumentById": WhoopWirePartnerDocument;
    /** GET /v2/partner/requisition/{id}; preserve native fields. */
    readonly "getLabRequisitionById": WhoopWireLabRequisition;
    /** GET /v2/partner/service-request/{id}; preserve native fields. */
    readonly "getServiceRequestById": WhoopWireServiceRequest;
    /** POST /v2/partner/token; preserve native fields. */
    readonly "requestToken": WhoopWirePartnerTokenResponse;
    /** PATCH /v2/partner/requisition/{id}/status; preserve native fields. */
    readonly "updateLabRequisitionStatus": null;
    /** PATCH /v2/partner/service-request/{id}/status; preserve native fields. */
    readonly "updateServiceRequestStatus": WhoopWireServiceRequest;
    /** POST /v2/partner/service-request/{id}/results; preserve native fields. */
    readonly "uploadDiagnosticReportResults": unknown;
    /** GET /v2/recovery; preserve native fields. */
    readonly "getRecoveryCollection": WhoopWireRecoveryCollection;
    /** GET /v2/cycle/{cycleId}/recovery; preserve native fields. */
    readonly "getRecoveryForCycle": WhoopWireRecovery;
    /** GET /v2/activity/sleep/{sleepId}; preserve native fields. */
    readonly "getSleepById": WhoopWireSleep;
    /** GET /v2/activity/sleep; preserve native fields. */
    readonly "getSleepCollection": WhoopWirePaginatedSleepResponse;
    /** GET /v2/user/measurement/body; preserve native fields. */
    readonly "getBodyMeasurement": WhoopWireUserBodyMeasurement;
    /** GET /v2/user/profile/basic; preserve native fields. */
    readonly "getProfileBasic": WhoopWireUserBasicProfile;
    /** DELETE /v2/user/access; preserve native fields. */
    readonly "revokeUserOAuthAccess": null;
    /** GET /v2/activity/workout/{workoutId}; preserve native fields. */
    readonly "getWorkoutById": WhoopWireWorkoutV2;
    /** GET /v2/activity/workout; preserve native fields. */
    readonly "getWorkoutCollection": WhoopWireWorkoutCollection;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface WhoopWireGetResponses {
    /** @see https://developer.whoop.com/api/ */
    readonly "/v1/activity-mapping/{activityV1Id}": WhoopWireResponses["getActivityMapping"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/cycle/{cycleId}": WhoopWireResponses["getCycleById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/cycle": WhoopWireResponses["getCycleCollection"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/cycle/{cycleId}/sleep": WhoopWireResponses["getSleepForCycle"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/partner/document/{id}/content": WhoopWireResponses["downloadDocument"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/partner/document/{id}": WhoopWireResponses["getDocumentById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/partner/requisition/{id}": WhoopWireResponses["getLabRequisitionById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/partner/service-request/{id}": WhoopWireResponses["getServiceRequestById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/recovery": WhoopWireResponses["getRecoveryCollection"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/cycle/{cycleId}/recovery": WhoopWireResponses["getRecoveryForCycle"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/activity/sleep/{sleepId}": WhoopWireResponses["getSleepById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/activity/sleep": WhoopWireResponses["getSleepCollection"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/user/measurement/body": WhoopWireResponses["getBodyMeasurement"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/user/profile/basic": WhoopWireResponses["getProfileBasic"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/activity/workout/{workoutId}": WhoopWireResponses["getWorkoutById"];
    /** @see https://developer.whoop.com/api/ */
    readonly "/v2/activity/workout": WhoopWireResponses["getWorkoutCollection"];
}
