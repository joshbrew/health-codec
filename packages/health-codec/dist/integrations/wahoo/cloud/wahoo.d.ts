import type { CloudTypedClient } from '../../../cloud/types.js';
import type { WahooWireResponses } from './expected-wahoo.js';
export type * from './expected-wahoo.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export declare const wahooReadScopes: readonly string[];
export interface WahooClientOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    /** Expected verified subject. API routes themselves are scoped to the bearer account. */
    readonly providerUserId?: string;
}
/** All eleven public read-only health/training GETs. Host owns origin/quota/byte/deadline/authorization policy. */
export declare function createWahooDataClient(options: WahooClientOptions): CloudTypedClient<Readonly<{
    user(): Promise<Obj>;
    workouts(input?: {
        readonly page?: number;
        readonly perPage?: number;
    }): Promise<Obj>;
    workout(value: string | number): Promise<Obj>;
    workoutSummary(value: string | number): Promise<Obj | null>;
    plans: (externalId?: string) => Promise<Obj[]>;
    plan(value: string | number): Promise<Obj>;
    plansForWorkout: (value: string | number) => Promise<Obj[]>;
    routes: (externalId?: string) => Promise<Obj[]>;
    route(value: string | number): Promise<Obj>;
    powerZones: () => Promise<Obj[]>;
    powerZone(value: string | number): Promise<Obj>;
}>, {
    "plan": WahooWireResponses['plan'];
    "plans": WahooWireResponses['plans'];
    "plansForWorkout": WahooWireResponses['plansForWorkout'];
    "powerZone": WahooWireResponses['powerZone'];
    "powerZones": WahooWireResponses['powerZones'];
    "route": WahooWireResponses['route'];
    "routes": WahooWireResponses['routes'];
    "user": WahooWireResponses['user'];
    "workout": WahooWireResponses['workout'];
    "workouts": WahooWireResponses['workouts'];
    "workoutSummary": WahooWireResponses['workoutSummary'] | null;
}>;
/** Explicit remote revocation. Portal flags can also delete upcoming workouts or app-owned plans. */
export declare function revokeWahooAccess(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
}): Promise<void>;
export interface WahooOptions {
    readonly clientId: string;
    readonly redirectUri: string;
    readonly environment: 'sandbox' | 'production';
    readonly id?: string;
    /** PKCE is for portal Confidential? No apps. Confidential mode is explicit and never an automatic downgrade. */
    readonly oauthMode?: 'pkce' | 'confidential';
    readonly clientSecret?: string;
    /** Host-only 32-byte sealing key required for PKCE; stable across restarts. Never the storage encryption key. */
    readonly credentialBindingKey?: Uint8Array;
    readonly scopes?: readonly string[];
    readonly rate?: CloudRatePolicy;
    readonly pageSize?: number;
    readonly recentPages?: number;
    readonly maxHistoryPages?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly summarySyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
}
/** Six separately scheduled data branches. No import-time polling, file downloads, writes or trusted webhook payload ingestion. */
export declare function createWahooProvider(options: WahooOptions): CloudProvider;
export interface WahooWebhookHint {
    readonly id: string;
    readonly providerUserId: string;
    readonly workoutId: string;
    readonly summaryId: string;
    readonly updatedAt?: string;
    readonly authentication: 'shared-token-no-signed-freshness';
}
/** Authenticate the portal shared token; return IDs only, never authoritative health data or a VerifiedCloudEvent. */
export declare function parseWahooWebhookHint(input: {
    readonly body: Uint8Array;
    readonly webhookToken: string;
}): Promise<WahooWebhookHint>;
export type WahooFileKind = 'activity-fit' | 'route-fit' | 'plan-json';
export interface WahooFileOptions {
    readonly allowedOrigins: readonly string[];
    readonly maxResponseBytes?: number;
    readonly authorizeFile: (input: {
        readonly url: string;
        readonly kind: WahooFileKind;
    }) => void | Promise<void>;
    /** Host must enforce no redirects/cookies/auth forwarding, DNS/origin policy, byte cap and deadline before buffering. */
    readonly requestBytes: (input: {
        readonly url: string;
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
}
/** Explicit downloads only, using a freshly authorized API record's file.url. OAuth credentials are never forwarded. */
export declare function createWahooFileClient(options: WahooFileOptions): Readonly<{
    download(record: Json, kind: WahooFileKind): Promise<{
        kind: WahooFileKind;
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
/** Wire-preserving bounded JSON reader. Does not expand repeats, calculate prescriptions or execute device controls. */
export declare function readWahooPlan(bytes: Uint8Array): Obj;
