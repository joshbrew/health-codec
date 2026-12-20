import type { CloudTypedClient } from '../../../cloud/types.js';
import type { PolarAccessLinkWireGetResponses, PolarAccessLinkWireResponses } from './expected-polar-accesslink.js';
export type * from './expected-polar-accesslink.js';
import type { CloudContext, CloudOAuthConfig, CloudProvider, CloudRatePolicy, CloudRequest, CloudTarget, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export declare const polarAccessLinkScope = "accesslink.read_all";
export declare const polarWebhookEvents: readonly string[];
export interface PolarDateRange {
    readonly from?: string;
    readonly to?: string;
}
export interface PolarExerciseOptions {
    readonly samples?: boolean;
    readonly zones?: boolean;
    readonly route?: boolean;
}
export interface PolarActivityOptions extends PolarDateRange {
    readonly steps?: boolean;
    readonly activity_zones?: boolean;
    readonly inactivity_stamps?: boolean;
}
export type PolarExportFormat = 'fit' | 'tcx' | 'gpx';
export type PolarTransactionKind = 'exercise' | 'activity' | 'physical';
export interface PolarAccessLinkClientOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly userId: string;
    /** Host must enforce the same origin/deadline/streaming byte limits, app quotas and participant policy as JSON requests. */
    readonly requestBytes?: (input: CloudRequest & {
        readonly maxResponseBytes: number;
    }) => Promise<{
        bytes: Uint8Array;
        contentType: string;
    }>;
    readonly maxExportBytes?: number;
}
/** Whole declared user read surface; raw JSON retained, all writes/exports are explicit calls. No timers or discovery. */
export declare function createPolarAccessLinkClient(options: PolarAccessLinkClientOptions): CloudTypedClient<Readonly<{
    user: () => Promise<Json>;
    register: (memberId: string) => Promise<Json>;
    unregister: () => Promise<Json>;
    physicalInfo: () => Promise<Json>;
    exercises: (input?: PolarExerciseOptions) => Promise<Json>;
    exercise: (id: string, input?: PolarExerciseOptions) => Promise<Json>;
    exportExercise: (id: string, format: PolarExportFormat) => Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
    activities: (input?: PolarActivityOptions) => Promise<Json>;
    activity: (d: string, input?: Omit<PolarActivityOptions, 'from' | 'to'>) => Promise<Json>;
    activitySamples: (input?: PolarDateRange) => Promise<Json>;
    activitySamplesForDate: (d: string) => Promise<Json>;
    sleep: () => Promise<Json>;
    sleepForDate: (d: string) => Promise<Json>;
    availableSleep: () => Promise<Json>;
    nightlyRecharge: () => Promise<Json>;
    nightlyRechargeForDate: (d: string) => Promise<Json>;
    continuousHeartRate: (input: PolarDateRange) => Promise<Json>;
    continuousHeartRateForDate: (d: string) => Promise<Json>;
    cardioLoad: () => Promise<Json>;
    cardioLoadForDate: (d: string) => Promise<Json>;
    cardioLoadRange: (input: PolarDateRange) => Promise<Json>;
    cardioLoadDays: (days: number) => Promise<Json>;
    cardioLoadMonths: (months: number) => Promise<Json>;
    alertness: (input?: PolarDateRange) => Promise<Json>;
    circadianBedtime: (input?: PolarDateRange) => Promise<Json>;
    bodyTemperature: (input?: PolarDateRange) => Promise<Json>;
    skinTemperature: (input?: PolarDateRange) => Promise<Json>;
    skinContacts: (input?: PolarDateRange) => Promise<Json>;
    ecg: (input?: PolarDateRange) => Promise<Json>;
    spo2: (input?: PolarDateRange) => Promise<Json>;
    legacy: Readonly<{
        create: (kind: PolarTransactionKind) => Promise<Json>;
        list: (kind: PolarTransactionKind, tx: string | number) => Promise<Json>;
        /** Acknowledges consumption upstream. Call only after durable persistence; never used by the poller. */
        commit: (kind: PolarTransactionKind, tx: string | number) => Promise<Json>;
        read: (kind: PolarTransactionKind, tx: string | number, id: string | number) => Promise<Json>;
        activitySteps: (tx: string | number, id: string | number) => Promise<Json>;
        activityZones: (tx: string | number, id: string | number) => Promise<Json>;
        heartRateZones: (tx: string | number, id: string | number) => Promise<Json>;
        availableSamples: (tx: string | number, id: string | number) => Promise<Json>;
        sample: (tx: string | number, id: string | number, type: number) => Promise<Json>;
        export: (tx: string | number, id: string | number, format: PolarExportFormat, includePauseTimes?: boolean) => Promise<{
            bytes: Uint8Array<ArrayBuffer>;
            contentType: string;
        }>;
    }>;
}>, PolarAccessLinkReadOutputs>;
/** Client-wide notifications/webhook administration. Host must authorize these app-wide operations. */
export declare function createPolarAccessLinkAdministration(options: {
    request: CloudContext['request'];
    clientId: string;
    clientSecret: string;
}): CloudTypedClient<Readonly<{
    notifications: () => Promise<Json>;
    webhook: () => Promise<Json>;
    createWebhook: (input: {
        events: readonly string[];
        url: string;
    }) => Promise<Json>;
    updateWebhook: (id: string, input: {
        events?: readonly string[];
        url?: string;
    }) => Promise<Json>;
    activateWebhook: () => Promise<Json>;
    deactivateWebhook: () => Promise<Json>;
    deleteWebhook: (id: string) => Promise<Json>;
}>, {
    notifications: PolarAccessLinkWireResponses['list'];
    webhook: PolarAccessLinkWireResponses['getWebhook'];
    createWebhook: PolarAccessLinkWireResponses['createWebhook'];
    updateWebhook: PolarAccessLinkWireResponses['updateWebhook'];
    activateWebhook: PolarAccessLinkWireResponses['POST /v3/webhooks/activate'];
    deactivateWebhook: PolarAccessLinkWireResponses['POST /v3/webhooks/deactivate'];
    deleteWebhook: PolarAccessLinkWireResponses['deleteWebhook'];
}>;
export interface PolarAccessLinkOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly historyStartDate: string;
    readonly id?: string;
    readonly minimumSyncIntervalMs?: number;
    readonly windowDays?: number;
    readonly reconciliationDays?: number;
    /** Explicit consent to create a missing Polar app registration, with a stable host-owned opaque member ID. */
    readonly registerMemberId?: (target: CloudTarget) => string | Promise<string>;
    readonly webhookSigningSecret?: string;
    readonly webhookMaxAgeMs?: number;
    readonly registeredUsers?: number;
    readonly rate?: CloudRatePolicy;
    /** S256 by default. No automatic downgrade; any host override must carry its documented reason. */
    readonly oauthPkce?: CloudOAuthConfig['pkce'];
}
export declare const polarAccessLinkMetrics: readonly string[];
/** Independent server-side Polar V3 adapter. Nothing registers, polls or uploads at construction. */
export declare function createPolarAccessLinkProvider(options: PolarAccessLinkOptions): CloudProvider;
/** Call for PING before engine ingestion; returns no subject for that app-wide challenge. */
export declare function verifyPolarAccessLinkWebhook(input: {
    headers: Readonly<Record<string, string>>;
    body: Uint8Array;
    nowMs: number;
    signingSecret: string;
    maxAgeMs?: number;
}): Promise<{
    ping: true;
    event: string;
    eventTimeMs: number;
    id: string;
    data: Obj;
    userId?: undefined;
} | {
    ping: false;
    event: string;
    eventTimeMs: number;
    userId: string;
    id: string;
    data: Obj;
}>;
/** Expected native read responses. Transaction controls and binary exports retain their original declarations. */
export interface PolarAccessLinkReadOutputs {
    /** GET /v3/users/{user-id}. Native clocks/units and source-specific score definitions are preserved. */
    readonly user: PolarAccessLinkWireGetResponses["/v3/users/{user-id}"];
    /** GET /v3/users/physical-info. Native clocks/units and source-specific score definitions are preserved. */
    readonly physicalInfo: PolarAccessLinkWireGetResponses["/v3/users/physical-info"];
    /** GET /v3/exercises. Native clocks/units and source-specific score definitions are preserved. */
    readonly exercises: PolarAccessLinkWireGetResponses["/v3/exercises"];
    /** GET /v3/exercises/{exerciseId}. Native clocks/units and source-specific score definitions are preserved. */
    readonly exercise: PolarAccessLinkWireGetResponses["/v3/exercises/{exerciseId}"];
    /** GET /v3/users/activities. Native clocks/units and source-specific score definitions are preserved. */
    readonly activities: PolarAccessLinkWireGetResponses["/v3/users/activities"];
    /** GET /v3/users/activities/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly activity: PolarAccessLinkWireGetResponses["/v3/users/activities/{date}"];
    /** GET /v3/users/activities/samples. Native clocks/units and source-specific score definitions are preserved. */
    readonly activitySamples: PolarAccessLinkWireGetResponses["/v3/users/activities/samples"];
    /** GET /v3/users/activities/samples/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly activitySamplesForDate: PolarAccessLinkWireGetResponses["/v3/users/activities/samples/{date}"];
    /** GET /v3/users/sleep. Native clocks/units and source-specific score definitions are preserved. */
    readonly sleep: PolarAccessLinkWireGetResponses["/v3/users/sleep"];
    /** GET /v3/users/sleep/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly sleepForDate: PolarAccessLinkWireGetResponses["/v3/users/sleep/{date}"];
    /** GET /v3/users/sleep/available. Native clocks/units and source-specific score definitions are preserved. */
    readonly availableSleep: PolarAccessLinkWireGetResponses["/v3/users/sleep/available"];
    /** GET /v3/users/nightly-recharge. Native clocks/units and source-specific score definitions are preserved. */
    readonly nightlyRecharge: PolarAccessLinkWireGetResponses["/v3/users/nightly-recharge"];
    /** GET /v3/users/nightly-recharge/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly nightlyRechargeForDate: PolarAccessLinkWireGetResponses["/v3/users/nightly-recharge/{date}"];
    /** GET /v3/users/continuous-heart-rate. Native clocks/units and source-specific score definitions are preserved. */
    readonly continuousHeartRate: PolarAccessLinkWireGetResponses["/v3/users/continuous-heart-rate"];
    /** GET /v3/users/continuous-heart-rate/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly continuousHeartRateForDate: PolarAccessLinkWireGetResponses["/v3/users/continuous-heart-rate/{date}"];
    /** GET /v3/users/cardio-load. Native clocks/units and source-specific score definitions are preserved. */
    readonly cardioLoad: PolarAccessLinkWireGetResponses["/v3/users/cardio-load"];
    /** GET /v3/users/cardio-load/{date}. Native clocks/units and source-specific score definitions are preserved. */
    readonly cardioLoadForDate: PolarAccessLinkWireGetResponses["/v3/users/cardio-load/{date}"];
    /** GET /v3/users/cardio-load/date. Native clocks/units and source-specific score definitions are preserved. */
    readonly cardioLoadRange: PolarAccessLinkWireGetResponses["/v3/users/cardio-load/date"];
    /** GET /v3/users/cardio-load/period/days/{days}. Native clocks/units and source-specific score definitions are preserved. */
    readonly cardioLoadDays: PolarAccessLinkWireGetResponses["/v3/users/cardio-load/period/days/{days}"];
    /** GET /v3/users/cardio-load/period/months/{months}. Native clocks/units and source-specific score definitions are preserved. */
    readonly cardioLoadMonths: PolarAccessLinkWireGetResponses["/v3/users/cardio-load/period/months/{months}"];
    /** GET /v3/users/sleepwise/alertness. Native clocks/units and source-specific score definitions are preserved. */
    readonly alertness: PolarAccessLinkWireGetResponses["/v3/users/sleepwise/alertness"];
    /** GET /v3/users/sleepwise/circadian-bedtime. Native clocks/units and source-specific score definitions are preserved. */
    readonly circadianBedtime: PolarAccessLinkWireGetResponses["/v3/users/sleepwise/circadian-bedtime"];
    /** GET /v3/users/biosensing/bodytemperature. Native clocks/units and source-specific score definitions are preserved. */
    readonly bodyTemperature: PolarAccessLinkWireGetResponses["/v3/users/biosensing/bodytemperature"];
    /** GET /v3/users/biosensing/skintemperature. Native clocks/units and source-specific score definitions are preserved. */
    readonly skinTemperature: PolarAccessLinkWireGetResponses["/v3/users/biosensing/skintemperature"];
    /** GET /v3/users/biosensing/skincontacts. Native clocks/units and source-specific score definitions are preserved. */
    readonly skinContacts: PolarAccessLinkWireGetResponses["/v3/users/biosensing/skincontacts"];
    /** GET /v3/users/biosensing/ecg. Native clocks/units and source-specific score definitions are preserved. */
    readonly ecg: PolarAccessLinkWireGetResponses["/v3/users/biosensing/ecg"];
    /** GET /v3/users/biosensing/spo2. Native clocks/units and source-specific score definitions are preserved. */
    readonly spo2: PolarAccessLinkWireGetResponses["/v3/users/biosensing/spo2"];
    readonly legacy: {
        readonly activitySteps: PolarAccessLinkWireResponses['getStepSamples'];
        readonly activityZones: PolarAccessLinkWireResponses['getZoneSamples'];
        readonly heartRateZones: PolarAccessLinkWireResponses['getHeartRateZones'];
        readonly availableSamples: PolarAccessLinkWireResponses['getAvailableSamples'];
        readonly sample: PolarAccessLinkWireResponses['getSamples'];
    };
}
