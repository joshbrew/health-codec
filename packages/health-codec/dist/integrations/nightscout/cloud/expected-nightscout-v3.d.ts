/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://github.com/nightscout/cgm-remote-monitor

 */
/** Native schema headerLocation. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireheaderLocation = string;
/** Native schema headerLastModified. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireheaderLastModified = string;
/** Native schema headerLastModifiedMaximum. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireheaderLastModifiedMaximum = string;
/** Native schema headerEtagLastModifiedMaximum. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireheaderEtagLastModifiedMaximum = string;
/** Native schema paramCollection. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireparamCollection = "devicestatus" | "entries" | "food" | "profile" | "settings" | "treatments" | (string & {});
/** Native schema paramIdentifier. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireparamIdentifier = string;
/** Native schema identifierField. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireidentifierField = string;
/** Native schema lastModifiedField. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WirelastModifiedField = number | `${bigint}`;
/** Native schema statusField. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WirestatusField = number | `${bigint}`;
/** Native schema isDeduplicationField. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireisDeduplicationField = boolean;
/** Native schema deduplicatedIdentifierField. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WirededuplicatedIdentifierField = string;
/** Native schema DocumentBase. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDocumentBase = {
    readonly [field: string]: unknown;
    /** Native identifier field; preserve its source meaning. */
    readonly "identifier"?: string;
    /** Native int64 representation. Documented units/context: millisecond, second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date": number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "utcOffset"?: number | `${bigint}`;
    /** Native app field; preserve its source meaning. */
    readonly "app": string;
    /** Native device field; preserve its source meaning. */
    readonly "device"?: string;
    /** Native  id field; preserve its source meaning. */
    readonly "_id"?: string;
    /** Native int64 representation. */
    readonly "srvCreated"?: number | `${bigint}`;
    /** Native subject field; preserve its source meaning. */
    readonly "subject"?: string;
    /** Native int64 representation. */
    readonly "srvModified"?: number | `${bigint}`;
    /** Native modifiedBy field; preserve its source meaning. */
    readonly "modifiedBy"?: string;
    /** Native isValid field; preserve its source meaning. */
    readonly "isValid"?: boolean;
    /** Native isReadOnly field; preserve its source meaning. */
    readonly "isReadOnly"?: boolean;
};
/** Native schema DeviceStatus. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDeviceStatus = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native some property field; preserve its source meaning. */
    readonly "some_property"?: string;
});
/** Native schema Entry. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireEntry = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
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
    /** Native units field; preserve its source meaning. */
    readonly "units"?: string;
});
/** Native schema Food. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireFood = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: string;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: string;
    /** Documented units/context: second. */
    readonly "subcategory"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native portion field; preserve its source meaning. */
    readonly "portion"?: number;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
    /** Native carbs field; preserve its source meaning. */
    readonly "carbs"?: number;
    /** Native fat field; preserve its source meaning. */
    readonly "fat"?: number;
    /** Native protein field; preserve its source meaning. */
    readonly "protein"?: number;
    /** Native energy field; preserve its source meaning. */
    readonly "energy"?: number;
    /** Native gi field; preserve its source meaning. */
    readonly "gi"?: number;
    /** Native hideafteruse field; preserve its source meaning. */
    readonly "hideafteruse"?: boolean;
    /** Native hidden field; preserve its source meaning. */
    readonly "hidden"?: boolean;
    /** Native position field; preserve its source meaning. */
    readonly "position"?: number;
    /** Native portions field; preserve its source meaning. */
    readonly "portions"?: number;
    /** Native foods field; preserve its source meaning. */
    readonly "foods"?: readonly (NightscoutV3WireFood)[];
});
/** Native schema Profile. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireProfile = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native some property field; preserve its source meaning. */
    readonly "some_property"?: string;
});
/** Native schema Settings. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireSettings = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native some property field; preserve its source meaning. */
    readonly "some_property"?: string;
});
/** Native schema Treatment. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireTreatment = (NightscoutV3WireDocumentBase & {
    readonly [field: string]: unknown;
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType"?: string;
    /** Native glucose field; preserve its source meaning. */
    readonly "glucose"?: string;
    /** Native glucoseType field; preserve its source meaning. */
    readonly "glucoseType"?: string;
    /** Native units field; preserve its source meaning. */
    readonly "units"?: string;
    /** Native carbs field; preserve its source meaning. */
    readonly "carbs"?: number;
    /** Native protein field; preserve its source meaning. */
    readonly "protein"?: number;
    /** Native fat field; preserve its source meaning. */
    readonly "fat"?: number;
    /** Native insulin field; preserve its source meaning. */
    readonly "insulin"?: number;
    /** Documented units/context: minute. */
    readonly "duration"?: number;
    /** Documented units/context: minute. */
    readonly "preBolus"?: number;
    /** Documented units/context: percent. */
    readonly "splitNow"?: number;
    /** Documented units/context: percent. */
    readonly "splitExt"?: number;
    /** Documented units/context: percent. */
    readonly "percent"?: number;
    /** Documented units/context: hour. */
    readonly "absolute"?: number;
    /** Native targetTop field; preserve its source meaning. */
    readonly "targetTop"?: number;
    /** Native targetBottom field; preserve its source meaning. */
    readonly "targetBottom"?: number;
    /** Native profile field; preserve its source meaning. */
    readonly "profile"?: string;
    /** Native reason field; preserve its source meaning. */
    readonly "reason"?: string;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native enteredBy field; preserve its source meaning. */
    readonly "enteredBy"?: string;
});
/** Native schema DocumentToPost. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDocumentToPost = (NightscoutV3WireDeviceStatus | NightscoutV3WireEntry | NightscoutV3WireFood | NightscoutV3WireProfile | NightscoutV3WireSettings | NightscoutV3WireTreatment);
/** Native schema Document. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDocument = (NightscoutV3WireDeviceStatus | NightscoutV3WireEntry | NightscoutV3WireFood | NightscoutV3WireProfile | NightscoutV3WireSettings | NightscoutV3WireTreatment);
/** Native schema DeviceStatusArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDeviceStatusArray = readonly (NightscoutV3WireDeviceStatus)[];
/** Native schema EntryArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireEntryArray = readonly (NightscoutV3WireEntry)[];
/** Native schema FoodArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireFoodArray = readonly (NightscoutV3WireFood)[];
/** Native schema ProfileArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireProfileArray = readonly (NightscoutV3WireProfile)[];
/** Native schema SettingsArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireSettingsArray = readonly (NightscoutV3WireSettings)[];
/** Native schema TreatmentArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireTreatmentArray = readonly (NightscoutV3WireTreatment)[];
/** Native schema DocumentArray. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireDocumentArray = (NightscoutV3WireDeviceStatusArray | NightscoutV3WireEntryArray | NightscoutV3WireFoodArray | NightscoutV3WireProfileArray | NightscoutV3WireSettingsArray | NightscoutV3WireTreatmentArray);
/** Native schema Version. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireVersion = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: NightscoutV3WirestatusField;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: NightscoutV3WireVersionResult;
};
/** Native schema VersionResult. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireVersionResult = {
    readonly [field: string]: unknown;
    /** Native version field; preserve its source meaning. */
    readonly "version"?: string;
    /** Native apiVersion field; preserve its source meaning. */
    readonly "apiVersion"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "srvDate"?: number;
    /** Native storage field; preserve its source meaning. */
    readonly "storage"?: NightscoutV3WireVersionResult_storage;
};
/** Native schema Status. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireStatus = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: NightscoutV3WirestatusField;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: NightscoutV3WireStatusResult;
};
/** Native schema StatusResult. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireStatusResult = (NightscoutV3WireVersionResult & {
    readonly [field: string]: unknown;
    /** Native apiPermissions field; preserve its source meaning. */
    readonly "apiPermissions"?: NightscoutV3WireStatusResult_apiPermissions;
});
/** Native schema LastModifiedResult. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireLastModifiedResult = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "srvDate"?: number | `${bigint}`;
    /** Native collections field; preserve its source meaning. */
    readonly "collections"?: NightscoutV3WireLastModifiedResult_collections;
};
/** Native schema inline_response_200. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_200 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: NightscoutV3WireDocumentArray;
};
/** Native schema inline_response_400. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_400 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_401. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_401 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_403. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_403 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_404. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_404 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_406. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_406 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_200_1. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_200_1 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native identifier field; preserve its source meaning. */
    readonly "identifier"?: NightscoutV3WireidentifierField;
    /** Native isDeduplication field; preserve its source meaning. */
    readonly "isDeduplication"?: NightscoutV3WireisDeduplicationField;
    /** Native deduplicatedIdentifier field; preserve its source meaning. */
    readonly "deduplicatedIdentifier"?: NightscoutV3WirededuplicatedIdentifierField;
};
/** Native schema inline_response_201. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_201 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native identifier field; preserve its source meaning. */
    readonly "identifier"?: NightscoutV3WireidentifierField;
    /** Native lastModified field; preserve its source meaning. */
    readonly "lastModified"?: NightscoutV3WirelastModifiedField;
};
/** Native schema inline_response_422. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_422 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_200_2. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_200_2 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: NightscoutV3WireDocument;
};
/** Native schema inline_response_410. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_410 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_200_3. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_200_3 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_412. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_412 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
};
/** Native schema inline_response_200_4. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3Wireinline_response_200_4 = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: NightscoutV3WireLastModifiedResult;
};
/** Native schema VersionResult_storage. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireVersionResult_storage = {
    readonly [field: string]: unknown;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: string;
    /** Native version field; preserve its source meaning. */
    readonly "version"?: string;
};
/** Native schema StatusResult_apiPermissions. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireStatusResult_apiPermissions = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "devicestatus"?: string;
    /** Native entries field; preserve its source meaning. */
    readonly "entries"?: string;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: string;
    /** Native profile field; preserve its source meaning. */
    readonly "profile"?: string;
    /** Native treatments field; preserve its source meaning. */
    readonly "treatments"?: string;
};
/** Native schema LastModifiedResult_collections. @see https://github.com/nightscout/cgm-remote-monitor */
export type NightscoutV3WireLastModifiedResult_collections = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "devicestatus"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "treatments"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "entries"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "profile"?: number | `${bigint}`;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface NightscoutV3WireModels {
    readonly "headerLocation": NightscoutV3WireheaderLocation;
    readonly "headerLastModified": NightscoutV3WireheaderLastModified;
    readonly "headerLastModifiedMaximum": NightscoutV3WireheaderLastModifiedMaximum;
    readonly "headerEtagLastModifiedMaximum": NightscoutV3WireheaderEtagLastModifiedMaximum;
    readonly "paramCollection": NightscoutV3WireparamCollection;
    readonly "paramIdentifier": NightscoutV3WireparamIdentifier;
    readonly "identifierField": NightscoutV3WireidentifierField;
    readonly "lastModifiedField": NightscoutV3WirelastModifiedField;
    readonly "statusField": NightscoutV3WirestatusField;
    readonly "isDeduplicationField": NightscoutV3WireisDeduplicationField;
    readonly "deduplicatedIdentifierField": NightscoutV3WirededuplicatedIdentifierField;
    readonly "DocumentBase": NightscoutV3WireDocumentBase;
    readonly "DeviceStatus": NightscoutV3WireDeviceStatus;
    readonly "Entry": NightscoutV3WireEntry;
    readonly "Food": NightscoutV3WireFood;
    readonly "Profile": NightscoutV3WireProfile;
    readonly "Settings": NightscoutV3WireSettings;
    readonly "Treatment": NightscoutV3WireTreatment;
    readonly "DocumentToPost": NightscoutV3WireDocumentToPost;
    readonly "Document": NightscoutV3WireDocument;
    readonly "DeviceStatusArray": NightscoutV3WireDeviceStatusArray;
    readonly "EntryArray": NightscoutV3WireEntryArray;
    readonly "FoodArray": NightscoutV3WireFoodArray;
    readonly "ProfileArray": NightscoutV3WireProfileArray;
    readonly "SettingsArray": NightscoutV3WireSettingsArray;
    readonly "TreatmentArray": NightscoutV3WireTreatmentArray;
    readonly "DocumentArray": NightscoutV3WireDocumentArray;
    readonly "Version": NightscoutV3WireVersion;
    readonly "VersionResult": NightscoutV3WireVersionResult;
    readonly "Status": NightscoutV3WireStatus;
    readonly "StatusResult": NightscoutV3WireStatusResult;
    readonly "LastModifiedResult": NightscoutV3WireLastModifiedResult;
    readonly "inline_response_200": NightscoutV3Wireinline_response_200;
    readonly "inline_response_400": NightscoutV3Wireinline_response_400;
    readonly "inline_response_401": NightscoutV3Wireinline_response_401;
    readonly "inline_response_403": NightscoutV3Wireinline_response_403;
    readonly "inline_response_404": NightscoutV3Wireinline_response_404;
    readonly "inline_response_406": NightscoutV3Wireinline_response_406;
    readonly "inline_response_200_1": NightscoutV3Wireinline_response_200_1;
    readonly "inline_response_201": NightscoutV3Wireinline_response_201;
    readonly "inline_response_422": NightscoutV3Wireinline_response_422;
    readonly "inline_response_200_2": NightscoutV3Wireinline_response_200_2;
    readonly "inline_response_410": NightscoutV3Wireinline_response_410;
    readonly "inline_response_200_3": NightscoutV3Wireinline_response_200_3;
    readonly "inline_response_412": NightscoutV3Wireinline_response_412;
    readonly "inline_response_200_4": NightscoutV3Wireinline_response_200_4;
    readonly "VersionResult_storage": NightscoutV3WireVersionResult_storage;
    readonly "StatusResult_apiPermissions": NightscoutV3WireStatusResult_apiPermissions;
    readonly "LastModifiedResult_collections": NightscoutV3WireLastModifiedResult_collections;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface NightscoutV3WireResponses {
    /** GET /{collection}; preserve native fields. */
    readonly "SEARCH": NightscoutV3Wireinline_response_200;
    /** POST /{collection}; preserve native fields. */
    readonly "POST /{collection}": NightscoutV3Wireinline_response_200_1 | NightscoutV3Wireinline_response_201;
    /** GET /{collection}/{identifier}; preserve native fields. */
    readonly "GET /{collection}/{identifier}": NightscoutV3Wireinline_response_200_2;
    /** PUT /{collection}/{identifier}; preserve native fields. */
    readonly "PUT /{collection}/{identifier}": NightscoutV3Wireinline_response_200_3 | NightscoutV3Wireinline_response_201;
    /** DELETE /{collection}/{identifier}; preserve native fields. */
    readonly "DELETE /{collection}/{identifier}": NightscoutV3Wireinline_response_200_3;
    /** PATCH /{collection}/{identifier}; preserve native fields. */
    readonly "PATCH /{collection}/{identifier}": NightscoutV3Wireinline_response_200_3;
    /** GET /{collection}/history; preserve native fields. */
    readonly "HISTORY": NightscoutV3Wireinline_response_200;
    /** GET /{collection}/history/{lastModified}; preserve native fields. */
    readonly "HISTORY2": NightscoutV3Wireinline_response_200;
    /** GET /version; preserve native fields. */
    readonly "GET /version": NightscoutV3WireVersion;
    /** GET /status; preserve native fields. */
    readonly "GET /status": NightscoutV3WireStatus;
    /** GET /lastModified; preserve native fields. */
    readonly "LAST-MODIFIED": NightscoutV3Wireinline_response_200_4;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface NightscoutV3WireGetResponses {
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/{collection}": NightscoutV3WireResponses["SEARCH"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/{collection}/{identifier}": NightscoutV3WireResponses["GET /{collection}/{identifier}"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/{collection}/history": NightscoutV3WireResponses["HISTORY"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/{collection}/history/{lastModified}": NightscoutV3WireResponses["HISTORY2"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/version": NightscoutV3WireResponses["GET /version"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/status": NightscoutV3WireResponses["GET /status"];
    /** @see https://github.com/nightscout/cgm-remote-monitor */
    readonly "/lastModified": NightscoutV3WireResponses["LAST-MODIFIED"];
}
