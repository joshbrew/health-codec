/** Fixed current Sensor Bio/Biostrap read routes; source/omissions: evidence/coverage/biostrap-coverage.json. */
export const biostrapReads=Object.freeze({
  "getActivities": {
    "path": "/v1/activities",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getBiometrics": {
    "path": "/v1/biometrics",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getCalorieDetails": {
    "path": "/v1/calorie/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "user_timezone_offset_in_mins": {
        "location": "query",
        "type": "integer",
        "required": false
      },
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getUserDeviceInfo": {
    "path": "/v1/device-info",
    "organization": false,
    "retired": false,
    "parameters": {}
  },
  "getInsights": {
    "path": "/v1/insights",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getMonitoringInfo": {
    "path": "/v1/monitoring",
    "organization": false,
    "retired": false,
    "parameters": {}
  },
  "getDeviceSubscriptions": {
    "path": "/v1/organizations/device-subscriptions/all",
    "organization": true,
    "retired": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1,
        "maximum": 100
      },
      "status": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "preorder",
          "pending",
          "active",
          "cancelled",
          "payment_failed",
          "expired",
          "removed",
          "revoked"
        ]
      }
    }
  },
  "getDeviceSubscription": {
    "path": "/v1/organizations/device-subscriptions/subscription/{lookupID}",
    "organization": true,
    "retired": false,
    "parameters": {
      "lookupID": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "client_subscription_id": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "subscription_purchaser_email": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getDataDownloadJobStatus": {
    "path": "/v1/organizations/job-status",
    "organization": true,
    "retired": false,
    "parameters": {
      "job_id": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getOrganizationUsers": {
    "path": "/v1/organizations/users",
    "organization": true,
    "retired": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": true,
        "minimum": 1
      },
      "items_per_page": {
        "location": "query",
        "type": "integer",
        "required": true,
        "minimum": 1,
        "maximum": 100
      },
      "q": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getOrganizationUserIDs": {
    "path": "/v1/organizations/users/ids",
    "organization": true,
    "retired": false,
    "parameters": {}
  },
  "getScores": {
    "path": "/v1/scores",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getRecoveryScoreDetails": {
    "path": "/v1/scores/recovery/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getSleepStats": {
    "path": "/v1/sleep",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getDailySleepDetails": {
    "path": "/v1/sleep/details/day",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getGranularSleepDetails": {
    "path": "/v1/sleep/details/granular",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getStepDetails": {
    "path": "/v1/step/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getSteps": {
    "path": "/v1/steps",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getTimeseriesActivityNormalized": {
    "path": "/v1/timeseries/activity-normalized",
    "organization": false,
    "retired": true,
    "parameters": {
      "start_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "end_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "timezone_offset_mins": {
        "location": "query",
        "type": "integer",
        "required": false
      }
    }
  },
  "getTimeseriesBiometricsContinuousMode": {
    "path": "/v1/timeseries/biometrics/cm",
    "organization": false,
    "retired": true,
    "parameters": {
      "start_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "end_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "metric_filter": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "heart_rate",
          "hrv",
          "spo2",
          "resp_rate",
          "ibi"
        ]
      }
    }
  },
  "getUser": {
    "path": "/v1/user",
    "organization": false,
    "retired": false,
    "parameters": {}
  }
} as const);
export type BiostrapOperation=keyof typeof biostrapReads;
export interface BiostrapParameters {
"getActivities":{readonly "last-timestamp":number;readonly "limit":number};
"getBiometrics":{readonly "last-timestamp":number;readonly "limit":number};
"getCalorieDetails":{readonly "user_timezone_offset_in_mins"?:number;readonly "date":string;readonly "granularity":"day"|"week"|"month"|"year"};
"getUserDeviceInfo":{};
"getInsights":{readonly "date":string};
"getMonitoringInfo":{};
"getDeviceSubscriptions":{readonly "page"?:number;readonly "limit"?:number;readonly "status"?:"preorder"|"pending"|"active"|"cancelled"|"payment_failed"|"expired"|"removed"|"revoked"};
"getDeviceSubscription":{readonly "lookupID":string;readonly "client_subscription_id"?:string;readonly "subscription_purchaser_email"?:string};
"getDataDownloadJobStatus":{readonly "job_id":string};
"getOrganizationUsers":{readonly "page":number;readonly "items_per_page":number;readonly "q"?:string};
"getOrganizationUserIDs":{};
"getScores":{readonly "date":string};
"getRecoveryScoreDetails":{readonly "date":string;readonly "granularity":"day"|"week"|"month"|"year"};
"getSleepStats":{readonly "date":string};
"getDailySleepDetails":{readonly "date":string};
"getGranularSleepDetails":{readonly "date":string;readonly "granularity":"week"|"month"|"year"};
"getStepDetails":{readonly "date":string;readonly "granularity":"day"|"week"|"month"|"year"};
"getSteps":{readonly "last-timestamp":number;readonly "limit":number};
"getTimeseriesActivityNormalized":{readonly "start_timestamp_ms":number;readonly "end_timestamp_ms":number;readonly "timezone_offset_mins"?:number};
"getTimeseriesBiometricsContinuousMode":{readonly "start_timestamp_ms":number;readonly "end_timestamp_ms":number;readonly "metric_filter"?:"heart_rate"|"hrv"|"spo2"|"resp_rate"|"ibi"};
"getUser":{};
}
