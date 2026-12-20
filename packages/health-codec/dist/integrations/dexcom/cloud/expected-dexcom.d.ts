/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developer.dexcom.com/docs/swaggerv3

 */
/** Native schema com.dexcom.partner.api.models.proto.v3.alert.AlertEventWrapper. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEventWrapper = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** Native records field; preserve its source meaning. */
    readonly "records": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEvent)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.alert.AlertEvent. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEvent = {
    readonly [field: string]: unknown;
    /** Native recordId field; preserve its source meaning. */
    readonly "recordId": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "systemTime": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "displayTime": string;
    /** Native alertName field; preserve its source meaning. */
    readonly "alertName": "unknown" | "high" | "low" | "rise" | "fall" | "outOfRange" | "urgentLow" | "urgentLowSoon" | "noReadings" | (string & {});
    /** Native alertState field; preserve its source meaning. */
    readonly "alertState": "unknown" | "inactive" | "activeSnoozed" | "activeAlarming" | (string & {});
    /** Native displayDevice field; preserve its source meaning. */
    readonly "displayDevice": string;
    /** Native transmitterGeneration field; preserve its source meaning. */
    readonly "transmitterGeneration": "unknown" | "g6" | "g6+" | "g6Pro" | "g7" | (string & {});
    /** Native transmitterGenerationVariant field; preserve its source meaning. */
    readonly "transmitterGenerationVariant": string;
    /** Native transmitterId field; preserve its source meaning. */
    readonly "transmitterId": string;
    /** Native displayApp field; preserve its source meaning. */
    readonly "displayApp": string;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.egv.EGVWrapper. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGVWrapper = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** Native records field; preserve its source meaning. */
    readonly "records": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGV)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.egv.EGV. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGV = {
    readonly [field: string]: unknown;
    /** Native recordId field; preserve its source meaning. */
    readonly "recordId": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "systemTime": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "displayTime": string;
    /** May be null. */
    readonly "transmitterId"?: (string) | null;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "transmitterTicks": number | `${bigint}`;
    /** Native int32 representation. May be null. */
    readonly "value"?: (number | `${bigint}`) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "status"?: ("high" | "low" | (string & {})) | null;
    /** May be null. */
    readonly "trend"?: ("none" | "unknown" | "doubleUp" | "singleUp" | "fortyFiveUp" | "flat" | "fortyFiveDown" | "singleDown" | "doubleDown" | "notComputable" | "rateOutOfRange" | (string & {})) | null;
    /** Native double representation. May be null. */
    readonly "trendRate"?: (number) | null;
    /** Native unit field; preserve its source meaning. */
    readonly "unit": string;
    /** Native rateUnit field; preserve its source meaning. */
    readonly "rateUnit": string;
    /** Native displayDevice field; preserve its source meaning. */
    readonly "displayDevice": string;
    /** Native transmitterGeneration field; preserve its source meaning. */
    readonly "transmitterGeneration": "unknown" | "g6" | "g6+" | "g6Pro" | "g7" | (string & {});
    /** Native transmitterGenerationVariant field; preserve its source meaning. */
    readonly "transmitterGenerationVariant": string;
    /** May be null. */
    readonly "displayApp"?: (string) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.event.EventsWrapper. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_event_EventsWrapper = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** Native records field; preserve its source meaning. */
    readonly "records": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_event_Event)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.event.Event. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_event_Event = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "systemTime": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "displayTime": string;
    /** Native recordId field; preserve its source meaning. */
    readonly "recordId": string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "eventStatus": "created" | "updated" | "deleted" | (string & {});
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType": "bloodGlucose" | "carbs" | "exercise" | "health" | "insulin" | "unknown" | (string & {});
    /** May be null. */
    readonly "eventSubType"?: ("unknown" | null | "fastActing" | "longActing" | "light" | "medium" | "heavy" | "illness" | "stress" | "highSymptoms" | "lowSymptoms" | "cycle" | "alcohol" | (string & {})) | null;
    /** Native value field; preserve its source meaning. */
    readonly "value": string;
    /** Documented units/context: minute. May be null. */
    readonly "unit"?: ("unknown" | "grams" | "mg/dL" | "minutes" | "units" | null | (string & {})) | null;
    /** Native transmitterId field; preserve its source meaning. */
    readonly "transmitterId": string;
    /** Native transmitterGeneration field; preserve its source meaning. */
    readonly "transmitterGeneration": "unknown" | "g6" | "g6+" | "g6Pro" | "g7" | (string & {});
    /** Native transmitterGenerationVariant field; preserve its source meaning. */
    readonly "transmitterGenerationVariant": string;
    /** Native displayDevice field; preserve its source meaning. */
    readonly "displayDevice": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "recordedSystemTime"?: (string) | null;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "recordedDisplayTime"?: (string) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.calibration.CalibrationWrapper. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_CalibrationWrapper = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** Native records field; preserve its source meaning. */
    readonly "records": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_Calibration)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.calibration.Calibration. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_Calibration = {
    readonly [field: string]: unknown;
    /** Native recordId field; preserve its source meaning. */
    readonly "recordId": string;
    /** May be null. */
    readonly "unit"?: (string) | null;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "systemTime": string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "displayTime": string;
    /** Native int32 representation. */
    readonly "value": number | `${bigint}`;
    /** Native displayDevice field; preserve its source meaning. */
    readonly "displayDevice": string;
    /** Native transmitterId field; preserve its source meaning. */
    readonly "transmitterId": string;
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "transmitterTicks": number | `${bigint}`;
    /** Native transmitterGeneration field; preserve its source meaning. */
    readonly "transmitterGeneration": "unknown" | "g6" | "g6+" | "g6Pro" | "g7" | (string & {});
    /** Native transmitterGenerationVariant field; preserve its source meaning. */
    readonly "transmitterGenerationVariant": string;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.device.DeviceWrapper. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_device_DeviceWrapper = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** Native records field; preserve its source meaning. */
    readonly "records": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_device_Device)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.device.Device. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_device_Device = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastUploadDate": string;
    /** May be null. */
    readonly "transmitterId"?: (string) | null;
    /** Native transmitterGeneration field; preserve its source meaning. */
    readonly "transmitterGeneration": "unknown" | "g6" | "g6+" | "g6Pro" | "g7" | (string & {});
    /** Native transmitterGenerationVariant field; preserve its source meaning. */
    readonly "transmitterGenerationVariant": string;
    /** Native displayDevice field; preserve its source meaning. */
    readonly "displayDevice": string;
    /** May be null. */
    readonly "displayApp"?: (string) | null;
    /** Native alertSchedules field; preserve its source meaning. */
    readonly "alertSchedules": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSchedule)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertSchedule. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSchedule = {
    readonly [field: string]: unknown;
    /** Native alertScheduleSettings field; preserve its source meaning. */
    readonly "alertScheduleSettings": (DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertScheduleSettings);
    /** Native alertSettings field; preserve its source meaning. */
    readonly "alertSettings": readonly (DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSetting)[];
};
/** Native schema com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertScheduleSettings. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertScheduleSettings = {
    readonly [field: string]: unknown;
    /** Native alertScheduleName field; preserve its source meaning. */
    readonly "alertScheduleName": string;
    /** Native isEnabled field; preserve its source meaning. */
    readonly "isEnabled": boolean;
    /** Native isDefaultSchedule field; preserve its source meaning. */
    readonly "isDefaultSchedule": boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime": string;
    /** Native daysOfWeek field; preserve its source meaning. */
    readonly "daysOfWeek": readonly ("sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | (string & {}))[];
    /** May be null. */
    readonly "isActive"?: (boolean) | null;
    /** May be null. */
    readonly "override"?: ((DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_OverrideSetting)) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.alert_schedule.OverrideSetting. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_OverrideSetting = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "isOverrideEnabled"?: (boolean) | null;
    /** May be null. */
    readonly "mode"?: ("unknown" | "quiet" | "vibrate" | (string & {})) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "endTime"?: (string) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertSetting. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSetting = {
    readonly [field: string]: unknown;
    /** Native alertName field; preserve its source meaning. */
    readonly "alertName": "unknown" | "high" | "low" | "rise" | "fall" | "outOfRange" | "urgentLow" | "urgentLowSoon" | "noReadings" | (string & {});
    /** Native int32 representation. Documented units/context: minute. May be null. */
    readonly "value"?: (number | `${bigint}`) | null;
    /** Documented units/context: minute. May be null. */
    readonly "unit"?: (string) | null;
    /** Native int32 representation. Documented units/context: minute. May be null. */
    readonly "snooze"?: (number | `${bigint}`) | null;
    /** Native enabled field; preserve its source meaning. */
    readonly "enabled": boolean;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "systemTime"?: (string) | null;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "displayTime"?: (string) | null;
    /** Native int32 representation. May be null. */
    readonly "delay"?: (number | `${bigint}`) | null;
    /** Native int32 representation. May be null. */
    readonly "secondaryTriggerCondition"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "soundTheme"?: ("unknown" | "modern" | "classic" | (string & {})) | null;
    /** May be null. */
    readonly "soundOutputMode"?: ("unknown" | "sound" | "vibrate" | "match" | (string & {})) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.data_range.DataRange. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRange = {
    readonly [field: string]: unknown;
    /** Native recordType field; preserve its source meaning. */
    readonly "recordType": string;
    /** Native recordVersion field; preserve its source meaning. */
    readonly "recordVersion": string;
    /** Native userId field; preserve its source meaning. */
    readonly "userId": string;
    /** May be null. */
    readonly "calibrations"?: ((DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeStartAndEnd)) | null;
    /** May be null. */
    readonly "egvs"?: ((DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeStartAndEnd)) | null;
    /** May be null. */
    readonly "events"?: ((DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeStartAndEnd)) | null;
};
/** Native schema com.dexcom.partner.api.models.proto.v3.data_range.DataRangeStartAndEnd. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeStartAndEnd = {
    readonly [field: string]: unknown;
    /** Native start field; preserve its source meaning. */
    readonly "start": (DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeMoment);
    /** Native end field; preserve its source meaning. */
    readonly "end": (DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeMoment);
};
/** Native schema com.dexcom.partner.api.models.proto.v3.data_range.DataRangeMoment. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeMoment = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "systemTime": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "displayTime": string;
};
/** Native schema auth_code. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWireauth_code = {
    readonly [field: string]: unknown;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "authorization_code" | (string & {});
    /** Native code field; preserve its source meaning. */
    readonly "code": string;
    /** Native redirect uri field; preserve its source meaning. */
    readonly "redirect_uri": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native client secret field; preserve its source meaning. */
    readonly "client_secret": string;
};
/** Native schema refresh_token. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWirerefresh_token = {
    readonly [field: string]: unknown;
    /** Native grant type field; preserve its source meaning. */
    readonly "grant_type": "refresh_token" | (string & {});
    /** Native refresh token field; preserve its source meaning. */
    readonly "refresh_token": string;
    /** Native client id field; preserve its source meaning. */
    readonly "client_id": string;
    /** Native client secret field; preserve its source meaning. */
    readonly "client_secret": string;
};
/** Native schema token_response. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWiretoken_response = {
    readonly [field: string]: unknown;
    /** Native access token field; preserve its source meaning. */
    readonly "access_token": string;
    /** Documented units/context: second. */
    readonly "expires_in": number | `${bigint}`;
    /** Native token type field; preserve its source meaning. */
    readonly "token_type": string;
    /** Native refresh token field; preserve its source meaning. */
    readonly "refresh_token": string;
    /** Native refresh expires in field; preserve its source meaning. */
    readonly "refresh_expires_in"?: number | `${bigint}`;
    /** Native not before policy field; preserve its source meaning. */
    readonly "not-before-policy"?: number | `${bigint}`;
    /** Native session state field; preserve its source meaning. */
    readonly "session_state"?: string;
};
/** Native schema oauth_error. @see https://developer.dexcom.com/docs/swaggerv3 */
export type DexcomWireoauth_error = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error": "invalid_client" | "invalid_grant" | "invalid_request" | "unauthorized_client" | "unsupported_grant_type" | (string & {});
    /** Native error description field; preserve its source meaning. */
    readonly "error_description"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface DexcomWireModels {
    readonly "com.dexcom.partner.api.models.proto.v3.alert.AlertEventWrapper": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEventWrapper;
    readonly "com.dexcom.partner.api.models.proto.v3.alert.AlertEvent": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEvent;
    readonly "com.dexcom.partner.api.models.proto.v3.egv.EGVWrapper": DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGVWrapper;
    readonly "com.dexcom.partner.api.models.proto.v3.egv.EGV": DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGV;
    readonly "com.dexcom.partner.api.models.proto.v3.event.EventsWrapper": DexcomWirecom_dexcom_partner_api_models_proto_v3_event_EventsWrapper;
    readonly "com.dexcom.partner.api.models.proto.v3.event.Event": DexcomWirecom_dexcom_partner_api_models_proto_v3_event_Event;
    readonly "com.dexcom.partner.api.models.proto.v3.calibration.CalibrationWrapper": DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_CalibrationWrapper;
    readonly "com.dexcom.partner.api.models.proto.v3.calibration.Calibration": DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_Calibration;
    readonly "com.dexcom.partner.api.models.proto.v3.device.DeviceWrapper": DexcomWirecom_dexcom_partner_api_models_proto_v3_device_DeviceWrapper;
    readonly "com.dexcom.partner.api.models.proto.v3.device.Device": DexcomWirecom_dexcom_partner_api_models_proto_v3_device_Device;
    readonly "com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertSchedule": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSchedule;
    readonly "com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertScheduleSettings": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertScheduleSettings;
    readonly "com.dexcom.partner.api.models.proto.v3.alert_schedule.OverrideSetting": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_OverrideSetting;
    readonly "com.dexcom.partner.api.models.proto.v3.alert_schedule.DeviceAlertSetting": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_schedule_DeviceAlertSetting;
    readonly "com.dexcom.partner.api.models.proto.v3.data_range.DataRange": DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRange;
    readonly "com.dexcom.partner.api.models.proto.v3.data_range.DataRangeStartAndEnd": DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeStartAndEnd;
    readonly "com.dexcom.partner.api.models.proto.v3.data_range.DataRangeMoment": DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRangeMoment;
    readonly "auth_code": DexcomWireauth_code;
    readonly "refresh_token": DexcomWirerefresh_token;
    readonly "token_response": DexcomWiretoken_response;
    readonly "oauth_error": DexcomWireoauth_error;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface DexcomWireResponses {
    /** GET /v3/users/self/alerts; preserve native fields. */
    readonly "getAlertsEventsV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_alert_AlertEventWrapper;
    /** GET /v3/users/self/egvs; preserve native fields. */
    readonly "getEstimatedGlucoseValuesV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGVWrapper;
    /** GET /v3/users/self/events; preserve native fields. */
    readonly "getEventsV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_event_EventsWrapper;
    /** GET /v3/users/self/calibrations; preserve native fields. */
    readonly "getCalibrationsV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_calibration_CalibrationWrapper;
    /** GET /v3/users/self/devices; preserve native fields. */
    readonly "getDevicesV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_device_DeviceWrapper;
    /** GET /v3/users/self/dataRange; preserve native fields. */
    readonly "getDataRangeV3": DexcomWirecom_dexcom_partner_api_models_proto_v3_data_range_DataRange;
    /** GET /v3/oauth2/login; preserve native fields. */
    readonly "getLoginV3": unknown;
    /** POST /v3/oauth2/token; preserve native fields. */
    readonly "postTokenV3": DexcomWiretoken_response;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface DexcomWireGetResponses {
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/alerts": DexcomWireResponses["getAlertsEventsV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/egvs": DexcomWireResponses["getEstimatedGlucoseValuesV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/events": DexcomWireResponses["getEventsV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/calibrations": DexcomWireResponses["getCalibrationsV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/devices": DexcomWireResponses["getDevicesV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/users/self/dataRange": DexcomWireResponses["getDataRangeV3"];
    /** @see https://developer.dexcom.com/docs/swaggerv3 */
    readonly "/v3/oauth2/login": DexcomWireResponses["getLoginV3"];
}
