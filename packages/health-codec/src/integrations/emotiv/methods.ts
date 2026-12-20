/** Published method/parameter catalog; no executable vendor SDK dependency. */
export const cortexMethods = {
  "authorize": {
    "parameters": [
      "clientId",
      "clientSecret",
      "license",
      "debit"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "configMapping": {
    "parameters": [
      "cortexToken",
      "status",
      "uuid",
      "name",
      "mappings"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "configOptOut": {
    "parameters": [
      "cortexToken",
      "status",
      "newOptOut"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "controlDevice": {
    "parameters": [
      "command",
      "headset",
      "mappings",
      "connectionType",
      "flexConfigName"
    ],
    "required": [
      "command"
    ]
  },
  "createRecord": {
    "parameters": [
      "cortexToken",
      "session",
      "title",
      "description",
      "subjectName",
      "tags",
      "experimentId"
    ],
    "required": [
      "cortexToken",
      "session",
      "title"
    ]
  },
  "createSession": {
    "parameters": [
      "cortexToken",
      "status",
      "headset"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "createSubject": {
    "parameters": [
      "cortexToken",
      "subjectName",
      "dateOfBirth",
      "sex",
      "countryCode",
      "state",
      "city",
      "attributes"
    ],
    "required": [
      "cortexToken",
      "subjectName"
    ]
  },
  "deleteRecord": {
    "parameters": [
      "cortexToken",
      "records"
    ],
    "required": [
      "cortexToken",
      "records"
    ]
  },
  "deleteSubjects": {
    "parameters": [
      "cortexToken",
      "subjects"
    ],
    "required": [
      "cortexToken",
      "subjects"
    ]
  },
  "exportRecord": {
    "parameters": [
      "cortexToken",
      "recordIds",
      "folder",
      "streamTypes",
      "format",
      "version",
      "licenseIds",
      "includeDemographics",
      "includeSurvey",
      "includeMarkerExtraInfos",
      "includeDeprecatedPM"
    ],
    "required": [
      "cortexToken",
      "recordIds",
      "folder",
      "streamTypes",
      "format"
    ]
  },
  "facialExpressionSignatureType": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "signature"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "facialExpressionThreshold": {
    "parameters": [
      "cortexToken",
      "status",
      "action",
      "profile",
      "session",
      "value"
    ],
    "required": [
      "cortexToken",
      "status",
      "action"
    ]
  },
  "generateNewToken": {
    "parameters": [
      "cortexToken",
      "clientId",
      "clientSecret"
    ],
    "required": [
      "cortexToken",
      "clientId",
      "clientSecret"
    ]
  },
  "getCortexInfo": {
    "parameters": [],
    "required": []
  },
  "getCurrentProfile": {
    "parameters": [
      "cortexToken",
      "headset"
    ],
    "required": [
      "cortexToken",
      "headset"
    ]
  },
  "getDemographicAttributes": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getDetectionInfo": {
    "parameters": [
      "detection"
    ],
    "required": [
      "detection"
    ]
  },
  "getLicenseInfo": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getRecordInfos": {
    "parameters": [
      "cortexToken",
      "recordIds"
    ],
    "required": [
      "cortexToken",
      "recordIds"
    ]
  },
  "getTrainedSignatureActions": {
    "parameters": [
      "cortexToken",
      "detection",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken",
      "detection"
    ]
  },
  "getTrainingTime": {
    "parameters": [
      "cortexToken",
      "detection",
      "session"
    ],
    "required": [
      "cortexToken",
      "detection",
      "session"
    ]
  },
  "getUserInformation": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getUserLogin": {
    "parameters": [],
    "required": []
  },
  "hasAccessRight": {
    "parameters": [
      "clientId",
      "clientSecret"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "injectMarker": {
    "parameters": [
      "cortexToken",
      "session",
      "time",
      "value",
      "label",
      "port",
      "extras"
    ],
    "required": [
      "cortexToken",
      "session",
      "time",
      "value",
      "label"
    ]
  },
  "loadGuestProfile": {
    "parameters": [
      "cortexToken",
      "headset"
    ],
    "required": [
      "cortexToken",
      "headset"
    ]
  },
  "mentalCommandActionSensitivity": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "values"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "mentalCommandActiveAction": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "actions"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "mentalCommandBrainMap": {
    "parameters": [
      "cortexToken",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "mentalCommandGetSkillRating": {
    "parameters": [
      "cortexToken",
      "profile",
      "session",
      "action"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "mentalCommandTrainingThreshold": {
    "parameters": [
      "cortexToken",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "queryHeadsets": {
    "parameters": [
      "id",
      "includeFlexMappings"
    ],
    "required": []
  },
  "queryProfile": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "queryRecords": {
    "parameters": [
      "cortexToken",
      "query",
      "orderBy",
      "limit",
      "offset",
      "includeMarkers",
      "includeSyncStatusInfo"
    ],
    "required": [
      "cortexToken",
      "query",
      "orderBy"
    ]
  },
  "querySessions": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "querySubjects": {
    "parameters": [
      "cortexToken",
      "query",
      "orderBy",
      "limit",
      "offset"
    ],
    "required": [
      "cortexToken",
      "query",
      "orderBy"
    ]
  },
  "requestAccess": {
    "parameters": [
      "clientId",
      "clientSecret"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "requestToDownloadRecordData": {
    "parameters": [
      "cortexToken",
      "recordIds"
    ],
    "required": [
      "cortexToken",
      "recordIds"
    ]
  },
  "setupProfile": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "headset",
      "newProfileName"
    ],
    "required": [
      "cortexToken",
      "status",
      "profile"
    ]
  },
  "stopRecord": {
    "parameters": [
      "cortexToken",
      "session"
    ],
    "required": [
      "cortexToken",
      "session"
    ]
  },
  "subscribe": {
    "parameters": [
      "cortexToken",
      "session",
      "streams"
    ],
    "required": [
      "cortexToken",
      "session",
      "streams"
    ]
  },
  "syncWithHeadsetClock": {
    "parameters": [
      "headset",
      "monotonicTime",
      "systemTime"
    ],
    "required": [
      "headset",
      "monotonicTime",
      "systemTime"
    ]
  },
  "training": {
    "parameters": [
      "cortexToken",
      "session",
      "detection",
      "status",
      "action"
    ],
    "required": [
      "cortexToken",
      "session",
      "detection",
      "status",
      "action"
    ]
  },
  "unsubscribe": {
    "parameters": [
      "cortexToken",
      "session",
      "streams"
    ],
    "required": [
      "cortexToken",
      "session",
      "streams"
    ]
  },
  "updateHeadset": {
    "parameters": [
      "cortexToken",
      "headset",
      "setting"
    ],
    "required": [
      "cortexToken",
      "headset",
      "setting"
    ]
  },
  "updateHeadsetCustomInfo": {
    "parameters": [
      "cortexToken",
      "headsetId",
      "headbandPosition"
    ],
    "required": [
      "cortexToken",
      "headsetId",
      "headbandPosition"
    ]
  },
  "updateMarker": {
    "parameters": [
      "cortexToken",
      "session",
      "markerId",
      "time",
      "extras"
    ],
    "required": [
      "cortexToken",
      "session",
      "markerId",
      "time"
    ]
  },
  "updateRecord": {
    "parameters": [
      "cortexToken",
      "record",
      "title",
      "description",
      "tags"
    ],
    "required": [
      "cortexToken",
      "record"
    ]
  },
  "updateSession": {
    "parameters": [
      "cortexToken",
      "session",
      "status"
    ],
    "required": [
      "cortexToken",
      "session",
      "status"
    ]
  },
  "updateSubject": {
    "parameters": [
      "cortexToken",
      "subjectName",
      "dateOfBirth",
      "sex",
      "countryCode",
      "state",
      "city",
      "attributes"
    ],
    "required": [
      "cortexToken",
      "subjectName"
    ]
  }
} as const;
