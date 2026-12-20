import type { GarminPersonalWireGetResponses } from './expected-garmin-personal.js';
export type * from './expected-garmin-personal.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';
export declare const garminPersonalReadScope = "garmin.personal.read";
/** Local engine capability label; Garmin's Personal API does not advertise OAuth scope grants. */
export interface GarminRange {
    readonly startDate: string;
    readonly endDate: string;
}
type Scalar = string | number | boolean;
export type GarminQuery = Readonly<Record<string, Scalar | readonly Scalar[] | undefined>>;
declare const routes: {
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
};
export type GarminPersonalOperation = keyof typeof routes;
export declare const garminPersonalRoutes: Readonly<typeof routes>;
export interface GarminPersonalClientOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    /** Host controls auth, fixed origin, redirects, byte/deadline limits, quota and participant authorization. */
    readonly requestBytes?: (input: CloudRequest & {
        readonly maxResponseBytes: number;
    }) => Promise<{
        bytes: Uint8Array;
        contentType: string;
    }>;
    readonly maxExportBytes?: number;
}
/** All 25 documented JSON GETs. No writes, token discovery, redirects or automatic exports. */
export declare function createGarminPersonalClient(options: GarminPersonalClientOptions): Readonly<{
    read<K extends Exclude<GarminPersonalOperation, 'activity-file'>>(operation: K, path?: Readonly<Record<string, string | number>>, query?: GarminQuery): Promise<GarminPersonalWireGetResponses[(typeof routes)[K]] & Json>;
    downloadActivity(activityId: string | number): Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
/** Plain text JWT from Garmin's documented HTTPS token endpoint. Claims only bound cache lifetime, never identity. */
export declare function exchangeGarminPersonalKey(options: {
    apiKey: string;
    request: CloudContext['request'];
    nowMs: number;
}): Promise<Readonly<{
    accessToken: string;
    expiresAtMs: number;
}>>;
export declare const garminPersonalMetrics: readonly string[];
export interface GarminPersonalOptions {
    readonly id?: string;
    readonly historyStartDate: string;
    readonly calendarTimeZone?: string;
    readonly windowDays?: number;
    readonly reconcileDays?: number;
    readonly pollIntervalMs?: number;
    readonly activityPageSize?: number;
    readonly maxActivityPagesPerWindow?: number;
    readonly maxTokenCacheEntries?: number;
    readonly rate?: CloudRatePolicy;
}
/** Personal own-account API-key provider. Tokens are a bounded memory cache; encrypted engine credentials hold the key. */
export declare function createGarminPersonalProvider(options: GarminPersonalOptions): CloudProvider;
