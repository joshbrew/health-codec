import type { CloudTypedClient } from '../../../cloud/types.js';
import type * as Native from './expected-oura.js';
export type * from './expected-oura.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export declare const ouraCollections: Readonly<{
    [k: string]: Readonly<{
        route: "daily_activity" | "daily_cardiovascular_age" | "daily_readiness" | "daily_resilience" | "daily_sleep" | "daily_spo2" | "daily_stress" | "enhanced_tag" | "heartrate" | "rest_mode_period" | "ring_battery_level" | "ring_configuration" | "session" | "sleep" | "sleep_time" | "tag" | "vO2_max" | "workout";
        scope: "" | "daily" | "heart_health" | "heartrate" | "session" | "spo2" | "tag" | "workout";
        mode: "all" | "date" | "series";
        byId: boolean;
        webhookType: "daily_activity" | "daily_cardiovascular_age" | "daily_readiness" | "daily_resilience" | "daily_sleep" | "daily_spo2" | "daily_stress" | "enhanced_tag" | "rest_mode_period" | "ring_configuration" | "session" | "sleep" | "sleep_time" | "tag" | "vo2_max" | "workout" | null;
    }>;
}>;
export declare const ouraScopes: readonly string[];
export interface OuraReadOptions {
    readonly historyStartMs: number;
    /** Date routes use this UTC date as a calendar label, without converting returned local days. */
    readonly windowDays?: number;
    readonly reconciliationDays?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly id?: string;
    readonly rate?: CloudRatePolicy;
}
export interface OuraOptions extends OuraReadOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly scopes?: readonly string[];
    readonly authorizationMode?: 'legacy' | 'universal-link';
    readonly webhookMaxAgeMs?: number;
}
/** Host-only OAuth adapter. No timers/network at construction. */
export declare function createOuraProvider(options: OuraOptions): CloudProvider;
/** Public generated data only; a separate provider/environment prevents mixing it with real accounts. */
export declare function createOuraSandboxProvider(options: OuraReadOptions): CloudProvider;
/** Host-only subscription operations. Supply the coordinator's quota-controlled request, never raw browser fetch. */
export declare function createOuraSubscriptionClient(options: {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly request: (input: CloudRequest) => Promise<{
        data: Json;
    }>;
}): CloudTypedClient<Readonly<{
    list: () => Promise<Json>;
    get: (id: string) => Promise<Json>;
    create: (input: OuraSubscriptionInput) => Promise<Json>;
    update: (id: string, input: OuraSubscriptionInput) => Promise<Json>;
    renew: (id: string) => Promise<Json>;
    delete: (id: string) => Promise<Json>;
}>, {
    list: readonly Native.OuraWireWebhookSubscriptionModel[];
    get: Native.OuraWireWebhookSubscriptionModel;
    create: Native.OuraWireWebhookSubscriptionModel;
    update: Native.OuraWireWebhookSubscriptionModel;
    renew: Native.OuraWireWebhookSubscriptionModel;
    delete: null;
}>;
export interface OuraSubscriptionInput {
    readonly verificationToken: string;
    readonly callbackUrl?: string;
    readonly eventType?: 'create' | 'update' | 'delete';
    readonly dataType?: string;
}
export interface OuraDataQuery {
    readonly start?: string;
    readonly end?: string;
    readonly nextToken?: string;
    readonly fields?: readonly string[];
}
/** Per-collection native document shapes. Sleep stages, scores and local dates retain Oura's definitions. */
export interface OuraDocuments {
    readonly 'daily-activity': Native.OuraWirePublicDailyActivity;
    readonly 'daily-cardiovascular-age': Native.OuraWirePublicDailyCardiovascularAge;
    readonly 'daily-readiness': Native.OuraWirePublicDailyReadiness;
    readonly 'daily-resilience': Native.OuraWireDailyResilienceModel;
    readonly 'daily-sleep': Native.OuraWirePublicDailySleep;
    readonly 'daily-spo2': Native.OuraWirePublicDailySpO2;
    readonly 'daily-stress': Native.OuraWirePublicDailyStress;
    readonly 'enhanced-tags': Native.OuraWireEnhancedTagModel;
    readonly 'heart-rate': Native.OuraWirePublicHeartRateRow;
    readonly 'rest-mode': Native.OuraWirePublicRestModePeriod;
    readonly 'ring-battery': Native.OuraWirePublicRingBatteryLevelRow;
    readonly 'ring-configuration': Native.OuraWirePublicRingConfiguration;
    readonly sessions: Native.OuraWirePublicSession;
    readonly sleep: Native.OuraWirePublicModifiedSleepModel;
    readonly 'sleep-time': Native.OuraWirePublicSleepTime;
    readonly tags: Native.OuraWireTagModel;
    readonly 'vo2-max': Native.OuraWirePublicVO2Max;
    readonly workouts: Native.OuraWirePublicWorkout;
}
/** Native page. Field selection can omit fields; it never makes an omitted value zero. */
export interface OuraCollectionPage<Document> {
    readonly [field: string]: unknown;
    readonly data: readonly Document[];
    readonly next_token?: string | null;
}
/** Explicit low-level reads for host services/custom jobs, using the same mandatory controlled request boundary. */
export declare function createOuraDataClient(options: {
    readonly request: CloudContext['request'];
    readonly accessToken?: string;
    readonly sandbox?: boolean;
}): Readonly<{
    /** One bounded native page; calendar labels for daily collections, offset timestamps for time series. Follow next_token explicitly. @see https://cloud.ouraring.com/v2/docs */
    list<M extends keyof OuraDocuments>(metric: M, input?: OuraDataQuery): Promise<OuraCollectionPage<OuraDocuments[M]> & Obj>;
    /** Exact document ID. Time series have no document-by-ID route. Native nullable fields remain nullable. */
    get<M extends Exclude<keyof OuraDocuments, 'heart-rate' | 'ring-battery'>>(metric: M, objectId: string): Promise<OuraDocuments[M] & Obj>;
    /** Latest native time-series response. A missing sample is not interpolated. */
    latest<M extends 'heart-rate' | 'ring-battery'>(metric: M): Promise<OuraCollectionPage<OuraDocuments[M]> & Obj>;
    /** Production personal information; sandbox does not expose this route. Scope restrictions still apply. */
    personalInfo(): Promise<Native.OuraWirePersonalInfoResponse & Obj>;
}>;
/** GET challenge helper; compare a host-generated independent secret, then return JSON. */
export declare function answerOuraWebhookChallenge(expectedToken: string, verificationToken: string, challenge: string): Promise<{
    challenge: string;
}>;
