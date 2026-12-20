import type * as Native from './expected-suunto.js';
import type { CloudTypedClient } from '../../../cloud/types.js';
export type * from './expected-suunto.js';
import { suuntoWorkoutExtensions } from './suunto-extensions.js';
import type { SuuntoWorkoutExtension } from './suunto-extensions.js';
import type { CloudContext, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json } from '../../../cloud/types.js';
export { suuntoWorkoutExtensions };
export type { SuuntoWorkoutExtension };
type Obj = {
    [key: string]: Json;
};
export declare const suuntoReadScopes: readonly string[];
export declare const suuntoRedactedKeys: readonly string[];
export interface SuuntoClientOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly subscriptionKey: string;
    readonly providerUserId?: string;
}
export interface SuuntoWorkoutQuery {
    readonly since?: number;
    readonly until?: number;
    readonly limit?: number;
    readonly offset?: number;
    readonly filterByModificationTime?: boolean;
}
/** Complete native JSON envelopes; no endpoint can select a different user or follow a raw URL. */
export declare function createSuuntoDataClient(options: SuuntoClientOptions): CloudTypedClient<Readonly<{
    workouts: Readonly<{
        list: (input?: SuuntoWorkoutQuery) => Promise<Json>;
        get: (key: string, select?: readonly SuuntoWorkoutExtension[]) => Promise<Json>;
    }>;
    samples: Readonly<{
        activity: (fromMs: number, toMs: number) => Promise<Json[]>;
        sleep: (fromMs: number, toMs: number) => Promise<Json[]>;
        recovery: (fromMs: number, toMs: number) => Promise<Json[]>;
        dailyStatistics: (from: string, to: string) => Promise<Json[]>;
    }>;
    routes: Readonly<{
        list(input?: {
            readonly page?: number;
            readonly size?: number;
            readonly since?: number;
            readonly sort?: 'asc' | 'desc';
        }): Promise<Json[]>;
        get(value: string): Promise<Obj>;
    }>;
    pointsOfInterest: Readonly<{
        list(input?: {
            readonly limit?: number;
            readonly offset?: number;
        }): Promise<Json[]>;
        get(value: string): Promise<Json>;
    }>;
    guides: Readonly<{
        list(input?: {
            readonly limit?: number;
            readonly offset?: number;
            readonly fileSince?: number;
        }): Promise<Json>;
    }>;
    uploadStatus(value: string): Promise<Json>;
    legacy: Readonly<{
        workouts: (input?: SuuntoWorkoutQuery) => Promise<Json>;
        workout: (key: string) => Promise<Json>;
        summary: (key: string) => Promise<Json>;
        dailyStatistics: (from: string, to: string) => Promise<Json[]>;
    }>;
}>, SuuntoReadOutputs>;
export declare function createSuuntoFileClient(options: SuuntoClientOptions & {
    readonly maxResponseBytes?: number;
    readonly requestBytes: (input: {
        readonly url: string;
        readonly headers: Readonly<Record<string, string>>;
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
}): Readonly<{
    workoutFit(key: string | number): Promise<{
        format: "fit" | "gpx" | "zip";
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
    routeGpx(value: string): Promise<{
        format: "fit" | "gpx" | "zip";
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
    guideZip: (value: string) => Promise<{
        format: "fit" | "gpx" | "zip";
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
    legacyWorkoutFit(key: string | number): Promise<{
        format: "fit" | "gpx" | "zip";
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
/** Explicit remote deauthorization per public catalog; live acceptance is unvalidated. */
export declare function deauthorizeSuuntoAccess(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly clientId: string;
}): Promise<void>;
export type SuuntoMetric = 'workouts' | 'activity' | 'sleep' | 'recovery' | 'daily-statistics' | 'routes' | 'points-of-interest' | 'guides';
export interface SuuntoProviderOptions {
    readonly id?: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly subscriptionKey: string;
    readonly metrics?: readonly SuuntoMetric[];
    readonly workoutExtensions?: readonly SuuntoWorkoutExtension[];
    readonly workoutHistoryStartMs?: number;
    readonly sampleHistoryStartMs?: number;
    readonly sampleOverlapMs?: number;
    readonly workoutOverlapMs?: number;
    readonly pageSize?: number;
    readonly maxPagesPerCycle?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly rate?: CloudRatePolicy;
}
export declare function createSuuntoProvider(options: SuuntoProviderOptions): CloudProvider;
/** Matching manifests select the active parts; duplicate/native samples and source-grouped statistics stay raw. */
export declare function assembleSuuntoSampleWindows(records: readonly CloudProviderRecord[]): ({
    windowId: Json;
    status: 'updating';
    metric: Json;
    fromMs: Json;
    toMs: Json;
    parts: Json[];
} | {
    windowId: Json;
    status: 'complete';
    metric: Json;
    fromMs: Json;
    toMs: Json;
    parts: Json[];
})[];
/** Native guide envelope. Published single-item schemas are used per item; the listing payload is an array. */
export interface SuuntoEnvelope<Data> {
    readonly [field: string]: unknown;
    readonly error?: Native.SuuntoWiresuunto_guides_api__STTError | null;
    readonly metadata?: Readonly<Record<string, string>>;
    readonly payload: Data;
}
/** Expected native JSON results, including legacy namespaces. Original keys and clocks remain unchanged. */
export interface SuuntoReadOutputs {
    readonly "workouts": {
        readonly "list": Native.SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_;
        readonly "get": Native.SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkout_;
    };
    readonly "samples": {
        readonly "activity": Native.SuuntoWirenew_247_api__DailyActivityEntryDataArray;
        readonly "sleep": Native.SuuntoWirenew_247_api__SleepEntryArray;
        readonly "recovery": Native.SuuntoWirenew_247_api__RecoveryEntryArray;
        readonly "dailyStatistics": Native.SuuntoWirenew_247_api__AggregatedActivityDataArray;
    };
    readonly "routes": {
        readonly "list": Native.SuuntoWireroute_api__Get200ApplicationJsonResponse;
        readonly "get": Native.SuuntoWireroute_api__PartnerRoute;
    };
    readonly "pointsOfInterest": {
        readonly "list": Native.SuuntoWiresuunto_point_of_interest_api__Get200ApplicationJsonResponse;
        readonly "get": Native.SuuntoWiresuunto_point_of_interest_api__PointOfInterestResult;
    };
    readonly "uploadStatus": Native.SuuntoWiresuunto_upload_api__Upload;
    readonly "guides": {
        readonly "list": SuuntoEnvelope<readonly Native.SuuntoWiresuunto_guides_api__GuideSuuntoplusPlugin[]>;
    };
    readonly "legacy": {
        readonly "workouts": Native.SuuntoWireworkout_api__STTResponse_LimitedWorkouts_;
        readonly "workout": Native.SuuntoWireworkout_api__STTResponse_LimitedWorkout_;
        readonly "summary": Native.SuuntoWireworkout_api__STTResponse_LimitedWorkout_;
        readonly "dailyStatistics": Native.SuuntoWireactivity_and_sleep_data_api__AggregatedActivityDataArray;
    };
}
