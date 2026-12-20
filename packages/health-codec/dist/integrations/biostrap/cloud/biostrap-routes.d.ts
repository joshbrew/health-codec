/** Fixed current Sensor Bio/Biostrap read routes; source/omissions: evidence/coverage/biostrap-coverage.json. */
export declare const biostrapReads: Readonly<{
    readonly getActivities: {
        readonly path: "/v1/activities";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly "last-timestamp": {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
                readonly maximum: 50;
            };
        };
    };
    readonly getBiometrics: {
        readonly path: "/v1/biometrics";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly "last-timestamp": {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
                readonly maximum: 50;
            };
        };
    };
    readonly getCalorieDetails: {
        readonly path: "/v1/calorie/details";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly user_timezone_offset_in_mins: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
            };
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly granularity: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["day", "week", "month", "year"];
            };
        };
    };
    readonly getUserDeviceInfo: {
        readonly path: "/v1/device-info";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {};
    };
    readonly getInsights: {
        readonly path: "/v1/insights";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getMonitoringInfo: {
        readonly path: "/v1/monitoring";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {};
    };
    readonly getDeviceSubscriptions: {
        readonly path: "/v1/organizations/device-subscriptions/all";
        readonly organization: true;
        readonly retired: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
                readonly maximum: 100;
            };
            readonly status: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["preorder", "pending", "active", "cancelled", "payment_failed", "expired", "removed", "revoked"];
            };
        };
    };
    readonly getDeviceSubscription: {
        readonly path: "/v1/organizations/device-subscriptions/subscription/{lookupID}";
        readonly organization: true;
        readonly retired: false;
        readonly parameters: {
            readonly lookupID: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly client_subscription_id: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly subscription_purchaser_email: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getDataDownloadJobStatus: {
        readonly path: "/v1/organizations/job-status";
        readonly organization: true;
        readonly retired: false;
        readonly parameters: {
            readonly job_id: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getOrganizationUsers: {
        readonly path: "/v1/organizations/users";
        readonly organization: true;
        readonly retired: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
                readonly minimum: 1;
            };
            readonly items_per_page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
                readonly minimum: 1;
                readonly maximum: 100;
            };
            readonly q: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getOrganizationUserIDs: {
        readonly path: "/v1/organizations/users/ids";
        readonly organization: true;
        readonly retired: false;
        readonly parameters: {};
    };
    readonly getScores: {
        readonly path: "/v1/scores";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getRecoveryScoreDetails: {
        readonly path: "/v1/scores/recovery/details";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly granularity: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["day", "week", "month", "year"];
            };
        };
    };
    readonly getSleepStats: {
        readonly path: "/v1/sleep";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getDailySleepDetails: {
        readonly path: "/v1/sleep/details/day";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getGranularSleepDetails: {
        readonly path: "/v1/sleep/details/granular";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly granularity: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["week", "month", "year"];
            };
        };
    };
    readonly getStepDetails: {
        readonly path: "/v1/step/details";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly date: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly granularity: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["day", "week", "month", "year"];
            };
        };
    };
    readonly getSteps: {
        readonly path: "/v1/steps";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {
            readonly "last-timestamp": {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
                readonly maximum: 50;
            };
        };
    };
    readonly getTimeseriesActivityNormalized: {
        readonly path: "/v1/timeseries/activity-normalized";
        readonly organization: false;
        readonly retired: true;
        readonly parameters: {
            readonly start_timestamp_ms: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly end_timestamp_ms: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly timezone_offset_mins: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
            };
        };
    };
    readonly getTimeseriesBiometricsContinuousMode: {
        readonly path: "/v1/timeseries/biometrics/cm";
        readonly organization: false;
        readonly retired: true;
        readonly parameters: {
            readonly start_timestamp_ms: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly end_timestamp_ms: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: true;
            };
            readonly metric_filter: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["heart_rate", "hrv", "spo2", "resp_rate", "ibi"];
            };
        };
    };
    readonly getUser: {
        readonly path: "/v1/user";
        readonly organization: false;
        readonly retired: false;
        readonly parameters: {};
    };
}>;
export type BiostrapOperation = keyof typeof biostrapReads;
export interface BiostrapParameters {
    "getActivities": {
        readonly "last-timestamp": number;
        readonly "limit": number;
    };
    "getBiometrics": {
        readonly "last-timestamp": number;
        readonly "limit": number;
    };
    "getCalorieDetails": {
        readonly "user_timezone_offset_in_mins"?: number;
        readonly "date": string;
        readonly "granularity": "day" | "week" | "month" | "year";
    };
    "getUserDeviceInfo": {};
    "getInsights": {
        readonly "date": string;
    };
    "getMonitoringInfo": {};
    "getDeviceSubscriptions": {
        readonly "page"?: number;
        readonly "limit"?: number;
        readonly "status"?: "preorder" | "pending" | "active" | "cancelled" | "payment_failed" | "expired" | "removed" | "revoked";
    };
    "getDeviceSubscription": {
        readonly "lookupID": string;
        readonly "client_subscription_id"?: string;
        readonly "subscription_purchaser_email"?: string;
    };
    "getDataDownloadJobStatus": {
        readonly "job_id": string;
    };
    "getOrganizationUsers": {
        readonly "page": number;
        readonly "items_per_page": number;
        readonly "q"?: string;
    };
    "getOrganizationUserIDs": {};
    "getScores": {
        readonly "date": string;
    };
    "getRecoveryScoreDetails": {
        readonly "date": string;
        readonly "granularity": "day" | "week" | "month" | "year";
    };
    "getSleepStats": {
        readonly "date": string;
    };
    "getDailySleepDetails": {
        readonly "date": string;
    };
    "getGranularSleepDetails": {
        readonly "date": string;
        readonly "granularity": "week" | "month" | "year";
    };
    "getStepDetails": {
        readonly "date": string;
        readonly "granularity": "day" | "week" | "month" | "year";
    };
    "getSteps": {
        readonly "last-timestamp": number;
        readonly "limit": number;
    };
    "getTimeseriesActivityNormalized": {
        readonly "start_timestamp_ms": number;
        readonly "end_timestamp_ms": number;
        readonly "timezone_offset_mins"?: number;
    };
    "getTimeseriesBiometricsContinuousMode": {
        readonly "start_timestamp_ms": number;
        readonly "end_timestamp_ms": number;
        readonly "metric_filter"?: "heart_rate" | "hrv" | "spo2" | "resp_rate" | "ibi";
    };
    "getUser": {};
}
