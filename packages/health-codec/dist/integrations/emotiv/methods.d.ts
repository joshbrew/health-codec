/** Published method/parameter catalog; no executable vendor SDK dependency. */
export declare const cortexMethods: {
    readonly authorize: {
        readonly parameters: readonly ["clientId", "clientSecret", "license", "debit"];
        readonly required: readonly ["clientId", "clientSecret"];
    };
    readonly configMapping: {
        readonly parameters: readonly ["cortexToken", "status", "uuid", "name", "mappings"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly configOptOut: {
        readonly parameters: readonly ["cortexToken", "status", "newOptOut"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly controlDevice: {
        readonly parameters: readonly ["command", "headset", "mappings", "connectionType", "flexConfigName"];
        readonly required: readonly ["command"];
    };
    readonly createRecord: {
        readonly parameters: readonly ["cortexToken", "session", "title", "description", "subjectName", "tags", "experimentId"];
        readonly required: readonly ["cortexToken", "session", "title"];
    };
    readonly createSession: {
        readonly parameters: readonly ["cortexToken", "status", "headset"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly createSubject: {
        readonly parameters: readonly ["cortexToken", "subjectName", "dateOfBirth", "sex", "countryCode", "state", "city", "attributes"];
        readonly required: readonly ["cortexToken", "subjectName"];
    };
    readonly deleteRecord: {
        readonly parameters: readonly ["cortexToken", "records"];
        readonly required: readonly ["cortexToken", "records"];
    };
    readonly deleteSubjects: {
        readonly parameters: readonly ["cortexToken", "subjects"];
        readonly required: readonly ["cortexToken", "subjects"];
    };
    readonly exportRecord: {
        readonly parameters: readonly ["cortexToken", "recordIds", "folder", "streamTypes", "format", "version", "licenseIds", "includeDemographics", "includeSurvey", "includeMarkerExtraInfos", "includeDeprecatedPM"];
        readonly required: readonly ["cortexToken", "recordIds", "folder", "streamTypes", "format"];
    };
    readonly facialExpressionSignatureType: {
        readonly parameters: readonly ["cortexToken", "status", "profile", "session", "signature"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly facialExpressionThreshold: {
        readonly parameters: readonly ["cortexToken", "status", "action", "profile", "session", "value"];
        readonly required: readonly ["cortexToken", "status", "action"];
    };
    readonly generateNewToken: {
        readonly parameters: readonly ["cortexToken", "clientId", "clientSecret"];
        readonly required: readonly ["cortexToken", "clientId", "clientSecret"];
    };
    readonly getCortexInfo: {
        readonly parameters: readonly [];
        readonly required: readonly [];
    };
    readonly getCurrentProfile: {
        readonly parameters: readonly ["cortexToken", "headset"];
        readonly required: readonly ["cortexToken", "headset"];
    };
    readonly getDemographicAttributes: {
        readonly parameters: readonly ["cortexToken"];
        readonly required: readonly ["cortexToken"];
    };
    readonly getDetectionInfo: {
        readonly parameters: readonly ["detection"];
        readonly required: readonly ["detection"];
    };
    readonly getLicenseInfo: {
        readonly parameters: readonly ["cortexToken"];
        readonly required: readonly ["cortexToken"];
    };
    readonly getRecordInfos: {
        readonly parameters: readonly ["cortexToken", "recordIds"];
        readonly required: readonly ["cortexToken", "recordIds"];
    };
    readonly getTrainedSignatureActions: {
        readonly parameters: readonly ["cortexToken", "detection", "profile", "session"];
        readonly required: readonly ["cortexToken", "detection"];
    };
    readonly getTrainingTime: {
        readonly parameters: readonly ["cortexToken", "detection", "session"];
        readonly required: readonly ["cortexToken", "detection", "session"];
    };
    readonly getUserInformation: {
        readonly parameters: readonly ["cortexToken"];
        readonly required: readonly ["cortexToken"];
    };
    readonly getUserLogin: {
        readonly parameters: readonly [];
        readonly required: readonly [];
    };
    readonly hasAccessRight: {
        readonly parameters: readonly ["clientId", "clientSecret"];
        readonly required: readonly ["clientId", "clientSecret"];
    };
    readonly injectMarker: {
        readonly parameters: readonly ["cortexToken", "session", "time", "value", "label", "port", "extras"];
        readonly required: readonly ["cortexToken", "session", "time", "value", "label"];
    };
    readonly loadGuestProfile: {
        readonly parameters: readonly ["cortexToken", "headset"];
        readonly required: readonly ["cortexToken", "headset"];
    };
    readonly mentalCommandActionSensitivity: {
        readonly parameters: readonly ["cortexToken", "status", "profile", "session", "values"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly mentalCommandActiveAction: {
        readonly parameters: readonly ["cortexToken", "status", "profile", "session", "actions"];
        readonly required: readonly ["cortexToken", "status"];
    };
    readonly mentalCommandBrainMap: {
        readonly parameters: readonly ["cortexToken", "profile", "session"];
        readonly required: readonly ["cortexToken"];
    };
    readonly mentalCommandGetSkillRating: {
        readonly parameters: readonly ["cortexToken", "profile", "session", "action"];
        readonly required: readonly ["cortexToken"];
    };
    readonly mentalCommandTrainingThreshold: {
        readonly parameters: readonly ["cortexToken", "profile", "session"];
        readonly required: readonly ["cortexToken"];
    };
    readonly queryHeadsets: {
        readonly parameters: readonly ["id", "includeFlexMappings"];
        readonly required: readonly [];
    };
    readonly queryProfile: {
        readonly parameters: readonly ["cortexToken"];
        readonly required: readonly ["cortexToken"];
    };
    readonly queryRecords: {
        readonly parameters: readonly ["cortexToken", "query", "orderBy", "limit", "offset", "includeMarkers", "includeSyncStatusInfo"];
        readonly required: readonly ["cortexToken", "query", "orderBy"];
    };
    readonly querySessions: {
        readonly parameters: readonly ["cortexToken"];
        readonly required: readonly ["cortexToken"];
    };
    readonly querySubjects: {
        readonly parameters: readonly ["cortexToken", "query", "orderBy", "limit", "offset"];
        readonly required: readonly ["cortexToken", "query", "orderBy"];
    };
    readonly requestAccess: {
        readonly parameters: readonly ["clientId", "clientSecret"];
        readonly required: readonly ["clientId", "clientSecret"];
    };
    readonly requestToDownloadRecordData: {
        readonly parameters: readonly ["cortexToken", "recordIds"];
        readonly required: readonly ["cortexToken", "recordIds"];
    };
    readonly setupProfile: {
        readonly parameters: readonly ["cortexToken", "status", "profile", "headset", "newProfileName"];
        readonly required: readonly ["cortexToken", "status", "profile"];
    };
    readonly stopRecord: {
        readonly parameters: readonly ["cortexToken", "session"];
        readonly required: readonly ["cortexToken", "session"];
    };
    readonly subscribe: {
        readonly parameters: readonly ["cortexToken", "session", "streams"];
        readonly required: readonly ["cortexToken", "session", "streams"];
    };
    readonly syncWithHeadsetClock: {
        readonly parameters: readonly ["headset", "monotonicTime", "systemTime"];
        readonly required: readonly ["headset", "monotonicTime", "systemTime"];
    };
    readonly training: {
        readonly parameters: readonly ["cortexToken", "session", "detection", "status", "action"];
        readonly required: readonly ["cortexToken", "session", "detection", "status", "action"];
    };
    readonly unsubscribe: {
        readonly parameters: readonly ["cortexToken", "session", "streams"];
        readonly required: readonly ["cortexToken", "session", "streams"];
    };
    readonly updateHeadset: {
        readonly parameters: readonly ["cortexToken", "headset", "setting"];
        readonly required: readonly ["cortexToken", "headset", "setting"];
    };
    readonly updateHeadsetCustomInfo: {
        readonly parameters: readonly ["cortexToken", "headsetId", "headbandPosition"];
        readonly required: readonly ["cortexToken", "headsetId", "headbandPosition"];
    };
    readonly updateMarker: {
        readonly parameters: readonly ["cortexToken", "session", "markerId", "time", "extras"];
        readonly required: readonly ["cortexToken", "session", "markerId", "time"];
    };
    readonly updateRecord: {
        readonly parameters: readonly ["cortexToken", "record", "title", "description", "tags"];
        readonly required: readonly ["cortexToken", "record"];
    };
    readonly updateSession: {
        readonly parameters: readonly ["cortexToken", "session", "status"];
        readonly required: readonly ["cortexToken", "session", "status"];
    };
    readonly updateSubject: {
        readonly parameters: readonly ["cortexToken", "subjectName", "dateOfBirth", "sex", "countryCode", "state", "city", "attributes"];
        readonly required: readonly ["cortexToken", "subjectName"];
    };
};
