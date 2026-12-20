import type { IntervalsWireResponses } from './expected-intervals.js';
export type * from './expected-intervals.js';
import { intervalsRoutes } from './intervals-routes.js';
import type { IntervalsOperation, IntervalsParameters } from './intervals-routes.js';
import type { CloudContext, CloudCredential, CloudProvider, CloudRatePolicy, CloudResponse, Json } from '../../../cloud/types.js';
export { intervalsRoutes };
export type { IntervalsOperation, IntervalsParameters };
export declare const intervalsReadScopes: readonly string[];
/** These documented fields contain credentials or bearer invitations, rather than sensor data. */
export declare const intervalsRedactedKeys: readonly string[];
export type IntervalsAuthentication = {
    readonly kind: 'api-key';
    readonly apiKey: string;
} | {
    readonly kind: 'oauth2';
    readonly accessToken: string;
    readonly scopes: readonly string[];
};
/** Provider supplies a pair: rolling 15-minute quota, UTC-day quota. The 15-minute reset is conservatively bounded. */
export declare function parseIntervalsRateHeaders(values: Readonly<Record<string, string>>, nowMs: number): {
    rolling15Minutes: {
        limit: number;
        remaining: number;
    };
    utcDay: {
        limit: number;
        remaining: number;
    };
    notBeforeMs: number;
} | null;
export interface IntervalsClientOptions {
    readonly request: CloudContext['request'];
    readonly authentication: IntervalsAuthentication;
    /** Exact previously verified token subject. No coach/athlete selector is accepted by own-account routes. */
    readonly providerUserId?: string;
}
/** Fixed own-athlete routes and complete raw JSON. Host supplies bounded authenticated transport and access/quota policy. */
export declare function createIntervalsDataClient(options: IntervalsClientOptions): Readonly<{
    read: <K extends IntervalsOperation>(operation: K, input: IntervalsParameters[K]) => Promise<CloudResponse<IntervalsWireResponses[K] & Json>>;
    athlete: Readonly<{
        get: () => Promise<import("./expected-intervals.js").IntervalsWireWithSportSettings & Json>;
        profile: () => Promise<import("./expected-intervals.js").IntervalsWireAthleteProfile & Json>;
        connections: () => Promise<import("./expected-intervals.js").IntervalsWireAthleteConnections & Json>;
        sportSettings: () => Promise<readonly import("./expected-intervals.js").IntervalsWireSportSettings[] & Json>;
        trainingPlan: () => Promise<import("./expected-intervals.js").IntervalsWireAthleteTrainingPlan & Json>;
        gear: () => Promise<readonly import("./expected-intervals.js").IntervalsWireGear[] & Json>;
        routes: () => Promise<readonly import("./expected-intervals.js").IntervalsWireWithCount[] & Json>;
        customItems: () => Promise<readonly import("./expected-intervals.js").IntervalsWireCustomItem[] & Json>;
    }>;
    activities: Readonly<{
        list: (input: IntervalsParameters['listActivities']) => Promise<readonly import("./expected-intervals.js").IntervalsWireActivity[] & Json>;
        get: (activityId: string) => Promise<(import("./expected-intervals.js").IntervalsWireActivity | import("./expected-intervals.js").IntervalsWireActivityWithIntervals | import("./expected-intervals.js").IntervalsWireHidden) & Json>;
        streams: (activityId: string, input?: Omit<IntervalsParameters['getActivityStreams'], 'id'>) => Promise<readonly import("./expected-intervals.js").IntervalsWireActivityStream[] & Json>;
        intervals: (activityId: string) => Promise<import("./expected-intervals.js").IntervalsWireIntervalsDTO & Json>;
    }>;
    wellness: Readonly<{
        list: (input?: IntervalsParameters['listWellnessRecords']) => Promise<readonly import("./expected-intervals.js").IntervalsWireWellness[] & Json>;
        get: (date: string) => Promise<import("./expected-intervals.js").IntervalsWireWellness & Json>;
    }>;
    calendar: Readonly<{
        list: (input?: IntervalsParameters['listEvents']) => Promise<readonly import("./expected-intervals.js").IntervalsWireEvent[] & Json>;
        get: (eventId: number) => Promise<import("./expected-intervals.js").IntervalsWireEvent & Json>;
        tags: () => Promise<readonly string[] & Json>;
    }>;
    library: Readonly<{
        folders: () => Promise<readonly import("./expected-intervals.js").IntervalsWireFolder[] & Json>;
        workouts: () => Promise<readonly import("./expected-intervals.js").IntervalsWireWorkout[] & Json>;
        workout: (workoutId: number) => Promise<import("./expected-intervals.js").IntervalsWireWorkout & Json>;
        tags: () => Promise<readonly string[] & Json>;
    }>;
}>;
export interface IntervalsBytesRequest {
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly maxResponseBytes: number;
}
export interface IntervalsBytesResponse {
    readonly bytes: Uint8Array;
    readonly contentType: string;
}
export interface IntervalsFileOptions extends IntervalsClientOptions {
    /** Host must enforce no redirects/cookies, byte/deadline limits and quota BEFORE buffering. */
    readonly requestBytes: (input: IntervalsBytesRequest) => Promise<IntervalsBytesResponse>;
    readonly maxResponseBytes?: number;
}
/** Explicit opaque bytes. Never follows vendor links or opens archives/XML/spreadsheets, and never auto-ingests a file. */
export declare function createIntervalsFileClient(options: IntervalsFileOptions): Readonly<{
    download<K extends IntervalsOperation>(operation: K, input: IntervalsParameters[K], format?: 'csv' | 'zwo' | 'mrc' | 'erg' | 'fit'): Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
export interface IntervalsOAuthOptions {
    readonly clientId: string;
    readonly redirectUri: string;
    readonly clientSecret?: string;
}
/** OAuth public/confidential code exchange. S256 verifier is mandatory; no refresh or expiry is fabricated. */
export declare function createIntervalsOAuthClient(input: IntervalsOAuthOptions): Readonly<{
    exchange(options: {
        readonly request: CloudContext['request'];
        readonly code: string;
        readonly verifier: string;
        readonly requestedScopes?: readonly string[];
    }): Promise<CloudCredential>;
}>;
/** Remote disconnect is explicit and separate from local disconnect/purge. */
export declare function revokeIntervalsAccess(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
}): Promise<void>;
export type IntervalsProviderAuthentication = {
    readonly kind: 'api-key';
} | ({
    readonly kind: 'oauth2';
} & IntervalsOAuthOptions & {
    readonly credentialBindingKey?: Uint8Array;
});
export interface IntervalsProviderOptions {
    readonly id?: string;
    readonly authentication: IntervalsProviderAuthentication;
    readonly scopes?: readonly string[];
    /** Explicit lower bound for initial/full scans; default 90 local-calendar days before the cycle. */
    readonly historyStart?: string;
    readonly overlapDays?: number;
    readonly futureCalendarDays?: number;
    readonly windowDays?: number;
    readonly pageSize?: number;
    readonly maxWindowsPerCycle?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly rate?: CloudRatePolicy;
    /** Expensive full activity streams are opt-in; preserve anomalies, data2 and irregular timing. */
    readonly streamTypes?: readonly string[];
}
/** Durable worker-backed own-account acquisition. Snapshots and date windows never infer deletions from a missing collection row. */
export declare function createIntervalsProvider(options: IntervalsProviderOptions): CloudProvider;
export interface IntervalsWebhookHint {
    readonly claimedProviderUserId: string;
    readonly type: string;
    readonly timestamp: string;
    readonly objectIds: readonly string[];
    readonly authentication: 'body-shared-secret';
    readonly authoritative: false;
}
/** Secret-checked hints only: no cryptographic body signature, trusted mutation, deletion or raw callback persistence. */
export declare function parseIntervalsWebhookHints(body: Uint8Array, options: {
    readonly secret: string;
    readonly nowMs: number;
    readonly maxAgeMs?: number;
}): Promise<readonly IntervalsWebhookHint[]>;
