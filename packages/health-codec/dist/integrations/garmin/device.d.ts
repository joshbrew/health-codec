import type { createGarminPersonalClient, GarminQuery } from './cloud/garmin-personal.js';
/** Garmin Personal documented reads. Native day labels and raw value arrays remain untouched; no business feed entitlement is inferred. */
export declare function garminPersonalDevice(client: ReturnType<typeof createGarminPersonalClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        read<K extends Exclude<import("./cloud/garmin-personal.js").GarminPersonalOperation, 'activity-file'>>(operation: K, path?: Readonly<Record<string, string | number>>, query?: GarminQuery): Promise<import("./cloud/expected-garmin-personal.js").GarminPersonalWireGetResponses[({
            readonly activity: '/activity-service/activity/{activityId}';
            readonly 'activity-workouts': '/activity-service/activity/{activityId}/workouts';
            readonly activities: '/activitylist-service/activities/search/activities';
            readonly 'heart-rate-zones': '/biometric-service/heartRateZones/v2';
            readonly 'activity-file': '/download-service/files/activity/{activityId}';
            readonly 'fitness-age': '/fitnessage-service/fitnessage/v2/{calendarDate}';
            readonly 'weight-goals': '/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}';
            readonly hrv: '/hrv-service/hrv/{calendarDate}';
            readonly 'hrv-summaries': '/hrv-service/hrv/daily/{fromDate}/{toDate}';
            readonly nutrition: '/nutrition-service/food/logs/{date}';
            readonly 'menstrual-summary': '/periodichealth-service/menstrualcycle/summary/{calendarDate}';
            readonly 'menstrual-day': '/periodichealth-service/menstrualcycle/dayview/{calendarDate}';
            readonly sleep: '/sleep-service/sleep/dailySleep';
            readonly 'sleep-summaries': '/sleep-service/sleep/dailySleepSummariesByDate';
            readonly settings: '/userprofile-service/userprofile/settings';
            readonly hydration: '/usersummary-service/stats/hydration/daily/{startDate}/{endDate}';
            readonly steps: '/usersummary-service/stats/steps/daily/{startDate}/{endDate}';
            readonly stress: '/usersummary-service/stats/stress/daily/{startDate}/{endDate}';
            readonly 'daily-summary': '/usersummary-service/usersummary/daily';
            readonly 'daily-summaries': '/usersummary-service/v2/dailysummaries';
            readonly 'weight-entries': '/weight-service/weight/all/{startDate}/{endDate}';
            readonly 'weight-summaries': '/weight-service/weight/range/{startDate}/{endDate}';
            readonly 'body-battery': '/wellness-service/wellness/bodyBattery/reports/daily';
            readonly spo2: '/wellness-service/wellness/daily/spo2acclimation/{calendarDate}';
            readonly 'heart-rate': '/wellness-service/wellness/dailyHeartRate';
            readonly 'wellness-activities': '/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}';
        })[K]] & import("../../cloud/types.js").Json>;
        downloadActivity(activityId: string | number): Promise<{
            bytes: Uint8Array<ArrayBuffer>;
            contentType: string;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            read<K extends Exclude<import("./cloud/garmin-personal.js").GarminPersonalOperation, 'activity-file'>>(operation: K, path?: Readonly<Record<string, string | number>>, query?: GarminQuery): Promise<import("./cloud/expected-garmin-personal.js").GarminPersonalWireGetResponses[({
                readonly activity: '/activity-service/activity/{activityId}';
                readonly 'activity-workouts': '/activity-service/activity/{activityId}/workouts';
                readonly activities: '/activitylist-service/activities/search/activities';
                readonly 'heart-rate-zones': '/biometric-service/heartRateZones/v2';
                readonly 'activity-file': '/download-service/files/activity/{activityId}';
                readonly 'fitness-age': '/fitnessage-service/fitnessage/v2/{calendarDate}';
                readonly 'weight-goals': '/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}';
                readonly hrv: '/hrv-service/hrv/{calendarDate}';
                readonly 'hrv-summaries': '/hrv-service/hrv/daily/{fromDate}/{toDate}';
                readonly nutrition: '/nutrition-service/food/logs/{date}';
                readonly 'menstrual-summary': '/periodichealth-service/menstrualcycle/summary/{calendarDate}';
                readonly 'menstrual-day': '/periodichealth-service/menstrualcycle/dayview/{calendarDate}';
                readonly sleep: '/sleep-service/sleep/dailySleep';
                readonly 'sleep-summaries': '/sleep-service/sleep/dailySleepSummariesByDate';
                readonly settings: '/userprofile-service/userprofile/settings';
                readonly hydration: '/usersummary-service/stats/hydration/daily/{startDate}/{endDate}';
                readonly steps: '/usersummary-service/stats/steps/daily/{startDate}/{endDate}';
                readonly stress: '/usersummary-service/stats/stress/daily/{startDate}/{endDate}';
                readonly 'daily-summary': '/usersummary-service/usersummary/daily';
                readonly 'daily-summaries': '/usersummary-service/v2/dailysummaries';
                readonly 'weight-entries': '/weight-service/weight/all/{startDate}/{endDate}';
                readonly 'weight-summaries': '/weight-service/weight/range/{startDate}/{endDate}';
                readonly 'body-battery': '/wellness-service/wellness/bodyBattery/reports/daily';
                readonly spo2: '/wellness-service/wellness/daily/spo2acclimation/{calendarDate}';
                readonly 'heart-rate': '/wellness-service/wellness/dailyHeartRate';
                readonly 'wellness-activities': '/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}';
            })[K]] & import("../../cloud/types.js").Json>;
            downloadActivity(activityId: string | number): Promise<{
                bytes: Uint8Array<ArrayBuffer>;
                contentType: string;
            }>;
        }>;
    };
    getSleep: (query: {
        readonly date: string;
    }) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailySleepDTO & import("../../cloud/types.js").Json, import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailySleepDTO & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query: {
        readonly date: string;
    }) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailyHeartRateDTO & import("../../cloud/types.js").Json, import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailyHeartRateDTO & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (query: {
        readonly calendarDate: string;
    }) => Promise<import("../../api/types.js").HealthPayload<(import("./cloud/expected-garmin-personal.js").GarminPersonalWireHrvChartDTO & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, (import("./cloud/expected-garmin-personal.js").GarminPersonalWireHrvChartDTO & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: GarminQuery) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-garmin-personal.js").GarminPersonalWireSummarizedActivityDTO[] & import("../../cloud/types.js").Json, readonly import("./cloud/expected-garmin-personal.js").GarminPersonalWireSummarizedActivityDTO[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-garmin-personal.js").GarminPersonalWireUserSettingsDTO & import("../../cloud/types.js").Json, import("./cloud/expected-garmin-personal.js").GarminPersonalWireUserSettingsDTO & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getNutrition: (query: {
        readonly date: string;
    }) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailyNutritionSummaryDTO & import("../../cloud/types.js").Json, import("./cloud/expected-garmin-personal.js").GarminPersonalWireDailyNutritionSummaryDTO & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
