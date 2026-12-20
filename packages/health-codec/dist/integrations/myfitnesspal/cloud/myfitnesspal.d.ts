export * from './myfitnesspal-models.js';
import type { MyFitnessPalItem, MyFitnessPalItems, MyFitnessPalUser, MyFitnessPalDiary, MyFitnessPalMeasurement, MyFitnessPalExercise, MyFitnessPalSubscription, MyFitnessPalWater } from './myfitnesspal-models.js';
import type { CloudContext, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json } from '../../../cloud/types.js';
export type MyFitnessPalScope = 'diary' | 'measurements' | 'private-exercises' | 'subscriptions';
export declare const myFitnessPalReads: Readonly<{
    user: "/users/:userId";
    measurements: "/measurements";
    measurement: "/measurements/:measurementId";
    diary: "/diary";
    entry: "/diary/:entryId";
    water: "/diary/water";
    exercise: "/exercises/:exerciseId";
    subscriptions: "/subscriptions";
    subscription: "/subscriptions/:subscriptionId";
}>;
export interface MyFitnessPalPage<T = unknown> {
    readonly raw: MyFitnessPalItems<T>;
    readonly nextPageToken?: string;
}
export interface MyFitnessPalCollectionOptions {
    readonly date: string;
    readonly pageToken?: string;
    readonly maxItems?: number;
}
export interface MyFitnessPalClientOptions {
    readonly request: CloudContext['request'];
    readonly clientId: string;
    readonly accessToken: string;
    readonly providerUserId: string;
    readonly scopes: readonly MyFitnessPalScope[];
}
export declare function createMyFitnessPalDataClient(options: MyFitnessPalClientOptions): Readonly<{
    user: () => Promise<MyFitnessPalItem<MyFitnessPalUser>>;
    measurements: (p: MyFitnessPalCollectionOptions) => Promise<MyFitnessPalPage<MyFitnessPalMeasurement>>;
    measurement: (measurementId: string) => Promise<MyFitnessPalItem<MyFitnessPalMeasurement>>;
    diary: (p: MyFitnessPalCollectionOptions) => Promise<MyFitnessPalPage<MyFitnessPalDiary>>;
    entry: (entryId: string) => Promise<MyFitnessPalItem<MyFitnessPalDiary> | MyFitnessPalItems<MyFitnessPalDiary>>;
    water: (d: string) => Promise<MyFitnessPalWater>;
    exercise: (exerciseId: string, version?: string) => Promise<MyFitnessPalItem<MyFitnessPalExercise>>;
    subscriptions: (p?: {
        readonly pageToken?: string;
        readonly maxItems?: number;
    }) => Promise<MyFitnessPalPage<MyFitnessPalSubscription>>;
    subscription: (subscriptionId: string) => Promise<MyFitnessPalItem<MyFitnessPalSubscription>>;
}>;
export type MyFitnessPalMetric = 'profile' | 'diary' | 'measurements' | 'water' | 'subscriptions';
export interface MyFitnessPalProviderOptions {
    readonly id?: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly scopes?: readonly MyFitnessPalScope[];
    readonly metrics?: readonly MyFitnessPalMetric[];
    readonly calendarTimeZone: string;
    readonly historyStartDate?: string;
    readonly recentOverlapDays?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly pageSize?: number;
    readonly maxPagesPerCycle?: number; /** Host/app contractual quota. Default is a conservative local policy, not a documented vendor limit. */
    readonly rate?: CloudRatePolicy;
}
export declare function createMyFitnessPalProvider(options: MyFitnessPalProviderOptions): CloudProvider;
export declare function assembleMyFitnessPalWindows(records: readonly CloudProviderRecord[]): ({
    windowId: Json;
    status: 'updating';
    parts: Json[];
    metric?: undefined;
    date?: undefined;
    zone?: undefined;
} | {
    windowId: Json;
    status: 'complete';
    metric: Json;
    date: Json;
    zone: Json;
    parts: Json[];
})[];
