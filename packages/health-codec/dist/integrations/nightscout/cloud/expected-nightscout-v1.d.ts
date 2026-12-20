/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://github.com/nightscout/cgm-remote-monitor

 */
/** Native schema Entry. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireEntry = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "dateString"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: number;
    /** Native sgv field; preserve its source meaning. */
    readonly "sgv"?: number;
    /** Native direction field; preserve its source meaning. */
    readonly "direction"?: string;
    /** Native noise field; preserve its source meaning. */
    readonly "noise"?: number;
    /** Native filtered field; preserve its source meaning. */
    readonly "filtered"?: number;
    /** Native unfiltered field; preserve its source meaning. */
    readonly "unfiltered"?: number;
    /** Native rssi field; preserve its source meaning. */
    readonly "rssi"?: number;
};
/** Native schema Entries. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireEntries = readonly (NightscoutV1WireEntry)[];
/** Native schema Devicestatus. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireDevicestatus = {
    readonly [field: string]: unknown;
    /** Native device field; preserve its source meaning. */
    readonly "device": string;
    /** Native created at field; preserve its source meaning. */
    readonly "created_at": string;
    /** Native openaps field; preserve its source meaning. */
    readonly "openaps"?: string;
    /** Native loop field; preserve its source meaning. */
    readonly "loop"?: string;
    /** Native pump field; preserve its source meaning. */
    readonly "pump"?: NightscoutV1Wirepump;
    /** Native uploader field; preserve its source meaning. */
    readonly "uploader"?: NightscoutV1Wireuploader;
    /** Native xdripjs field; preserve its source meaning. */
    readonly "xdripjs"?: NightscoutV1Wirexdripjs;
};
/** Native schema Devicestatuses. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireDevicestatuses = readonly (NightscoutV1WireDevicestatus)[];
/** Native schema pump. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wirepump = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "clock"?: string;
    /** Native battery field; preserve its source meaning. */
    readonly "battery"?: NightscoutV1Wirepumpbattery;
    /** Native reservoir field; preserve its source meaning. */
    readonly "reservoir"?: number;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: NightscoutV1Wirepumpstatus;
};
/** Native schema pumpbattery. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wirepumpbattery = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native voltage field; preserve its source meaning. */
    readonly "voltage"?: number;
};
/** Native schema pumpstatus. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wirepumpstatus = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native bolusing field; preserve its source meaning. */
    readonly "bolusing"?: boolean;
    /** Native suspended field; preserve its source meaning. */
    readonly "suspended"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: string;
};
/** Native schema uploader. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wireuploader = {
    readonly [field: string]: unknown;
    /** Native batteryVoltage field; preserve its source meaning. */
    readonly "batteryVoltage"?: number;
    /** Native battery field; preserve its source meaning. */
    readonly "battery"?: number;
};
/** Native schema xdripjs. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wirexdripjs = {
    readonly [field: string]: unknown;
    /** Native state field; preserve its source meaning. */
    readonly "state"?: number;
    /** Native stateString field; preserve its source meaning. */
    readonly "stateString"?: string;
    /** Native stateStringShort field; preserve its source meaning. */
    readonly "stateStringShort"?: string;
    /** Native txId field; preserve its source meaning. */
    readonly "txId"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "txStatus"?: number;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "txStatusString"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "txStatusStringShort"?: string;
    /** Documented units/context: millisecond. */
    readonly "txActivation"?: number;
    /** Native mode field; preserve its source meaning. */
    readonly "mode"?: string;
    /** Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestamp"?: number;
    /** Native rssi field; preserve its source meaning. */
    readonly "rssi"?: number;
    /** Native unfiltered field; preserve its source meaning. */
    readonly "unfiltered"?: number;
    /** Native filtered field; preserve its source meaning. */
    readonly "filtered"?: number;
    /** Native noise field; preserve its source meaning. */
    readonly "noise"?: number;
    /** Native noiseString field; preserve its source meaning. */
    readonly "noiseString"?: number;
    /** Native slope field; preserve its source meaning. */
    readonly "slope"?: number;
    /** Native intercept field; preserve its source meaning. */
    readonly "intercept"?: number;
    /** Native calType field; preserve its source meaning. */
    readonly "calType"?: string;
    /** Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastCalibrationDate"?: number;
    /** Documented units/context: millisecond. */
    readonly "sessionStart"?: number;
    /** Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "batteryTimestamp"?: number;
    /** Native voltagea field; preserve its source meaning. */
    readonly "voltagea"?: number;
    /** Native voltageb field; preserve its source meaning. */
    readonly "voltageb"?: number;
    /** Native temperature field; preserve its source meaning. */
    readonly "temperature"?: number;
    /** Native resistance field; preserve its source meaning. */
    readonly "resistance"?: number;
};
/** Native schema Treatment. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireTreatment = {
    readonly [field: string]: unknown;
    /** Native  id field; preserve its source meaning. */
    readonly "_id"?: string;
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType"?: string;
    /** Native created at field; preserve its source meaning. */
    readonly "created_at"?: string;
    /** Native glucose field; preserve its source meaning. */
    readonly "glucose"?: string;
    /** Native glucoseType field; preserve its source meaning. */
    readonly "glucoseType"?: string;
    /** Native carbs field; preserve its source meaning. */
    readonly "carbs"?: number;
    /** Native protein field; preserve its source meaning. */
    readonly "protein"?: number;
    /** Native fat field; preserve its source meaning. */
    readonly "fat"?: number;
    /** Native insulin field; preserve its source meaning. */
    readonly "insulin"?: number;
    /** Native units field; preserve its source meaning. */
    readonly "units"?: string;
    /** Native transmitterId field; preserve its source meaning. */
    readonly "transmitterId"?: string;
    /** Native sensorCode field; preserve its source meaning. */
    readonly "sensorCode"?: string;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native enteredBy field; preserve its source meaning. */
    readonly "enteredBy"?: string;
};
/** Native schema Treatments. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireTreatments = readonly (NightscoutV1WireTreatment)[];
/** Native schema Profile. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireProfile = {
    readonly [field: string]: unknown;
    /** Native sens field; preserve its source meaning. */
    readonly "sens"?: number | `${bigint}`;
    /** Native dia field; preserve its source meaning. */
    readonly "dia"?: number | `${bigint}`;
    /** Native carbratio field; preserve its source meaning. */
    readonly "carbratio"?: number | `${bigint}`;
    /** Native carbs hr field; preserve its source meaning. */
    readonly "carbs_hr"?: number | `${bigint}`;
    /** Native  id field; preserve its source meaning. */
    readonly "_id"?: string;
};
/** Native schema Status. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireStatus = {
    readonly [field: string]: unknown;
    /** Native apiEnabled field; preserve its source meaning. */
    readonly "apiEnabled"?: boolean;
    /** Native careportalEnabled field; preserve its source meaning. */
    readonly "careportalEnabled"?: boolean;
    /** Native head field; preserve its source meaning. */
    readonly "head"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native version field; preserve its source meaning. */
    readonly "version"?: string;
    /** Native settings field; preserve its source meaning. */
    readonly "settings"?: NightscoutV1WireSettings;
    /** Native extendedSettings field; preserve its source meaning. */
    readonly "extendedSettings"?: NightscoutV1WireExtendedSettings;
};
/** Native schema Settings. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireSettings = {
    readonly [field: string]: unknown;
    /** Native units field; preserve its source meaning. */
    readonly "units"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeFormat"?: 12 | 24 | (string & {});
    /** Native customTitle field; preserve its source meaning. */
    readonly "customTitle"?: string;
    /** Native nightMode field; preserve its source meaning. */
    readonly "nightMode"?: boolean;
    /** Native theme field; preserve its source meaning. */
    readonly "theme"?: string;
    /** Native language field; preserve its source meaning. */
    readonly "language"?: string;
    /** Native showPlugins field; preserve its source meaning. */
    readonly "showPlugins"?: string;
    /** Native showRawbg field; preserve its source meaning. */
    readonly "showRawbg"?: string;
    /** Native alarmTypes field; preserve its source meaning. */
    readonly "alarmTypes"?: readonly (string)[];
    /** Native alarmUrgentHigh field; preserve its source meaning. */
    readonly "alarmUrgentHigh"?: boolean;
    /** Native alarmHigh field; preserve its source meaning. */
    readonly "alarmHigh"?: boolean;
    /** Native alarmLow field; preserve its source meaning. */
    readonly "alarmLow"?: boolean;
    /** Native alarmUrgentLow field; preserve its source meaning. */
    readonly "alarmUrgentLow"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "alarmTimeagoWarn"?: boolean;
    /** Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "alarmTimeagoWarnMins"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "alarmTimeagoUrgent"?: boolean;
    /** Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "alarmTimeagoUrgentMins"?: number;
    /** Native enable field; preserve its source meaning. */
    readonly "enable"?: readonly (string)[];
    /** Native thresholds field; preserve its source meaning. */
    readonly "thresholds"?: NightscoutV1WireThreshold;
};
/** Native schema Threshold. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireThreshold = {
    readonly [field: string]: unknown;
    /** Native bg high field; preserve its source meaning. */
    readonly "bg_high"?: number | `${bigint}`;
    /** Native bg target top field; preserve its source meaning. */
    readonly "bg_target_top"?: number | `${bigint}`;
    /** Native bg target bottom field; preserve its source meaning. */
    readonly "bg_target_bottom"?: number | `${bigint}`;
    /** Native bg low field; preserve its source meaning. */
    readonly "bg_low"?: number | `${bigint}`;
};
/** Native schema ExtendedSettings. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireExtendedSettings = unknown;
/** Native schema MongoQuery. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireMongoQuery = unknown;
/** Native schema Error. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireError = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "code"?: number | `${bigint}`;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native fields field; preserve its source meaning. */
    readonly "fields"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema DeleteStatus. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1WireDeleteStatus = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "n"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "deletedCount"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "optime"?: NightscoutV1Wireoptime;
    /** Native electionId field; preserve its source meaning. */
    readonly "electionId"?: string;
    /** Native int32 representation. */
    readonly "ok"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "operationTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "$clusterTime"?: string;
};
/** Native schema optime. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV1Wireoptime = {
    readonly [field: string]: unknown;
    /** Native ts field; preserve its source meaning. */
    readonly "ts"?: string;
    /** Native int32 representation. */
    readonly "t"?: number | `${bigint}`;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface NightscoutV1WireModels {
    readonly "Entry": NightscoutV1WireEntry;
    readonly "Entries": NightscoutV1WireEntries;
    readonly "Devicestatus": NightscoutV1WireDevicestatus;
    readonly "Devicestatuses": NightscoutV1WireDevicestatuses;
    readonly "pump": NightscoutV1Wirepump;
    readonly "pumpbattery": NightscoutV1Wirepumpbattery;
    readonly "pumpstatus": NightscoutV1Wirepumpstatus;
    readonly "uploader": NightscoutV1Wireuploader;
    readonly "xdripjs": NightscoutV1Wirexdripjs;
    readonly "Treatment": NightscoutV1WireTreatment;
    readonly "Treatments": NightscoutV1WireTreatments;
    readonly "Profile": NightscoutV1WireProfile;
    readonly "Status": NightscoutV1WireStatus;
    readonly "Settings": NightscoutV1WireSettings;
    readonly "Threshold": NightscoutV1WireThreshold;
    readonly "ExtendedSettings": NightscoutV1WireExtendedSettings;
    readonly "MongoQuery": NightscoutV1WireMongoQuery;
    readonly "Error": NightscoutV1WireError;
    readonly "DeleteStatus": NightscoutV1WireDeleteStatus;
    readonly "optime": NightscoutV1Wireoptime;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface NightscoutV1WireResponses {
    /** GET /entries/{spec}; preserve native fields. */
    readonly "GET /entries/{spec}": NightscoutV1WireEntries;
    /** GET /slice/{storage}/{field}/{type}/{prefix}/{regex}; preserve native fields. */
    readonly "GET /slice/{storage}/{field}/{type}/{prefix}/{regex}": NightscoutV1WireEntries;
    /** GET /echo/{storage}/{spec}; preserve native fields. */
    readonly "GET /echo/{storage}/{spec}": NightscoutV1WireMongoQuery;
    /** GET /times/echo/{prefix}/{regex}; preserve native fields. */
    readonly "GET /times/echo/{prefix}/{regex}": NightscoutV1WireMongoQuery;
    /** GET /times/{prefix}/{regex}; preserve native fields. */
    readonly "GET /times/{prefix}/{regex}": NightscoutV1WireEntries;
    /** GET /entries; preserve native fields. */
    readonly "GET /entries": NightscoutV1WireEntries;
    /** POST /entries; preserve native fields. */
    readonly "addEntries": unknown;
    /** DELETE /entries; preserve native fields. */
    readonly "remove": unknown;
    /** GET /treatments; preserve native fields. */
    readonly "GET /treatments": NightscoutV1WireTreatments;
    /** POST /treatments; preserve native fields. */
    readonly "addTreatments": unknown;
    /** DELETE /treatments/{spec}; preserve native fields. */
    readonly "DELETE /treatments/{spec}": NightscoutV1WireDeleteStatus;
    /** GET /profile; preserve native fields. */
    readonly "GET /profile": NightscoutV1WireProfile;
    /** GET /status; preserve native fields. */
    readonly "GET /status": NightscoutV1WireStatus;
    /** GET /devicestatus/; preserve native fields. */
    readonly "GET /devicestatus/": NightscoutV1WireDevicestatuses;
    /** POST /devicestatus/; preserve native fields. */
    readonly "addDevicestatuses": unknown;
    /** DELETE /devicestatus/; preserve native fields. */
    readonly "DELETE /devicestatus/": NightscoutV1WireDeleteStatus;
    /** DELETE /devicestatus/{spec}; preserve native fields. */
    readonly "DELETE /devicestatus/{spec}": NightscoutV1WireDeleteStatus;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface NightscoutV1WireGetResponses {
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/entries/{spec}": NightscoutV1WireResponses["GET /entries/{spec}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/slice/{storage}/{field}/{type}/{prefix}/{regex}": NightscoutV1WireResponses["GET /slice/{storage}/{field}/{type}/{prefix}/{regex}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/echo/{storage}/{spec}": NightscoutV1WireResponses["GET /echo/{storage}/{spec}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/times/echo/{prefix}/{regex}": NightscoutV1WireResponses["GET /times/echo/{prefix}/{regex}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/times/{prefix}/{regex}": NightscoutV1WireResponses["GET /times/{prefix}/{regex}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/entries": NightscoutV1WireResponses["GET /entries"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/treatments": NightscoutV1WireResponses["GET /treatments"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/profile": NightscoutV1WireResponses["GET /profile"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/status": NightscoutV1WireResponses["GET /status"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/devicestatus/": NightscoutV1WireResponses["GET /devicestatus/"];
}
