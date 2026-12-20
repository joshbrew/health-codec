import type { CloudTypedClient } from '../../../cloud/types.js';
import type { StravaWireResponses } from './expected-strava.js';
export type * from './expected-strava.js';
import type { CloudContext, CloudRequest, CloudResponse, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
type Request = CloudContext['request'];
export declare const stravaReadScopes: readonly ["read", "read_all", "profile:read_all", "activity:read", "activity:read_all"];
export declare const stravaStreamKeys: readonly ["time", "distance", "latlng", "altitude", "velocity_smooth", "heartrate", "cadence", "watts", "temp", "moving", "grade_smooth"];
export type StravaStreamKey = typeof stravaStreamKeys[number];
/** Both overall and non-upload header pairs apply. Returns a deadline, never sleeps/retries. */
export declare function stravaRetryAt(headers: Readonly<Record<string, string>>, nowMs: number, status?: number): number | null;
export interface StravaTransportOptions {
    readonly fetch?: typeof fetch;
    readonly clock?: () => number;
    readonly timeoutMs?: number;
    readonly maxResponseBytes?: number;
    /** Local budget, not a quota increase. Shared hosts must reserve app-wide quota in their own request hook. */
    readonly readLimit15Minutes?: number;
    readonly readLimitPerDay?: number;
}
/** Fixed-origin, single-flight, no-queue transient transport. No data cache, scheduler, logs or automatic retry. */
export declare function createStravaTransport(options?: StravaTransportOptions): Readonly<{
    request: (input: CloudRequest) => Promise<CloudResponse>;
    close(): void;
}>;
export interface StravaCredential {
    readonly accessToken: string;
    readonly refreshToken: string;
    readonly expiresAtMs: number;
    readonly athleteId: string;
    readonly scopes: readonly string[];
}
export interface StravaAuthorizationOptions {
    readonly request: Request;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly clock?: () => number;
}
/** Confidential host flow from the documented contract; PKCE is not advertised, so none is silently invented. */
export declare function createStravaAuthorization(options: StravaAuthorizationOptions): Readonly<{
    begin(input: {
        readonly scopes: readonly string[];
        readonly expectedAthleteId?: string;
        readonly approvalPrompt?: 'auto' | 'force';
    }): {
        url: string;
        state: string;
        expiresAtMs: number;
    };
    complete(callbackUrl: string): Promise<StravaCredential>;
    refresh(previous: StravaCredential): Promise<StravaCredential>;
    revoke(tokenValue: string, hint?: 'access_token' | 'refresh_token'): Promise<void>;
    close(): void;
}>;
export interface StravaPageOptions {
    readonly page?: number;
    readonly perPage?: number;
}
export interface StravaActivitiesOptions extends StravaPageOptions {
    readonly before?: number;
    readonly after?: number;
}
export interface StravaEffortsOptions {
    readonly segmentId: string;
    readonly startDateLocal?: string;
    readonly endDateLocal?: string;
    readonly perPage?: number;
}
export interface StravaClientOptions {
    readonly request: Request;
    readonly credential: StravaCredential;
    readonly clock?: () => number;
    /** Required acknowledgement that subscription-only endpoints may fail without the athlete's entitlement. */
    readonly allowSubscriberEndpoints?: boolean;
}
/** Twenty own-account read operations, one explicitly requested page/object per call. No durable engine provider. */
export declare function createStravaClient(options: StravaClientOptions): CloudTypedClient<Readonly<{
    athlete(): Promise<Obj>;
    stats(): Promise<Obj>;
    zones(): Promise<Obj>;
    activities(input?: StravaActivitiesOptions): Promise<Json[]>;
    activity(activityId: string, includeAllEfforts?: boolean): Promise<Obj>;
    laps(activityId: string): Promise<Json[]>;
    activityZones(activityId: string): Promise<Json[]>;
    activityStreams(activityId: string, keys: readonly StravaStreamKey[]): Promise<Json>;
    starredSegments(input?: StravaPageOptions): Promise<Json[]>;
    segment(segmentId: string): Promise<Obj>;
    segmentStreams(segmentId: string, keys: readonly StravaStreamKey[]): Promise<Json>;
    segmentEfforts(input: StravaEffortsOptions): Promise<Json[]>;
    segmentEffort: (value: string) => Promise<Obj>;
    segmentEffortStreams(effortId: string, keys: readonly StravaStreamKey[]): Promise<Json>;
    gear(gearId: string): Promise<Obj>;
    routes(input?: StravaPageOptions): Promise<Json[]>;
    route: (value: string) => Promise<Obj>;
    routeStreams(routeId: string): Promise<Json>;
    routeGPX(routeId: string): Promise<string>;
    routeTCX(routeId: string): Promise<string>;
    close(): void;
}>, StravaReadOutputs>;
export interface StravaEvent {
    readonly id: string;
    readonly ownerId: string;
    readonly objectId: string;
    readonly subscriptionId: string;
    readonly eventTimeMs: number;
    readonly action: 'purge-account' | 'evict-activity' | 'refresh-activity' | 'athlete-update';
    readonly raw: Json;
}
/** Signed POST only. The independent signing secret is not assumed to be the OAuth secret or GET verify token. */
export declare function verifyStravaWebhook(input: {
    readonly body: Uint8Array;
    readonly signature: string;
    readonly signingSecret: string;
    readonly nowMs: number;
    readonly subscriptionId: string;
    readonly expectedAthleteId: string;
}): Promise<StravaEvent>;
/** HTTP GET subscription challenge; host must send returned JSON within two seconds. */
export declare function stravaWebhookChallenge(query: URLSearchParams, expectedVerifyToken: string): {
    'hub.challenge': string;
};
/** Explicit host administration only. Listing/deletion credentials are query parameters in Strava's contract. */
export declare function createStravaSubscriptionClient(options: {
    readonly request: Request;
    readonly clientId: string;
    readonly clientSecret: string;
}): Readonly<{
    list(): Promise<Json[]>;
    create(callbackUrl: string, verifyToken: string): Promise<Obj>;
    delete(subscriptionId: string): Promise<void>;
}>;
/** Native read outputs; key_by_type stream objects preserve channel-specific arrays and units. */
export interface StravaReadOutputs {
    "athlete": StravaWireResponses["getLoggedInAthlete"];
    "stats": StravaWireResponses["getStats"];
    "zones": StravaWireResponses["getLoggedInAthleteZones"];
    "activities": StravaWireResponses["getLoggedInAthleteActivities"];
    "activity": StravaWireResponses["getActivityById"];
    "laps": StravaWireResponses["getLapsByActivityId"];
    "activityZones": StravaWireResponses["getZonesByActivityId"];
    "activityStreams": StravaWireResponses["getActivityStreams"];
    "starredSegments": StravaWireResponses["getLoggedInAthleteStarredSegments"];
    "segment": StravaWireResponses["getSegmentById"];
    "segmentStreams": StravaWireResponses["getSegmentStreams"];
    "segmentEfforts": StravaWireResponses["getEffortsBySegmentId"];
    "segmentEffort": StravaWireResponses["getSegmentEffortById"];
    "segmentEffortStreams": StravaWireResponses["getSegmentEffortStreams"];
    "gear": StravaWireResponses["getGearById"];
    "routes": StravaWireResponses["getRoutesByAthleteId"];
    "route": StravaWireResponses["getRouteById"];
    "routeStreams": StravaWireResponses["getRouteStreams"];
}
