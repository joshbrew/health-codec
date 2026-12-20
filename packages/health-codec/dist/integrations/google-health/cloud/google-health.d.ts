import type * as Native from './expected-google-health.js';
import type * as Beta from './expected-google-health-beta.js';
import type { CloudTypedClient } from '../../../cloud/types.js';
export type * from './expected-google-health.js';
export type * from './expected-google-health-beta.js';
import { googleHealthDataTypes } from './google-health-types.js';
import type { GoogleHealthDataType } from './google-health-types.js';
import type { CloudContext, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json } from '../../../cloud/types.js';
export { googleHealthDataTypes };
export type { GoogleHealthDataType };
type Obj = {
    [key: string]: Json;
};
export declare const googleHealthReadScopes: readonly string[];
export declare const googleHealthRedactedKeys: readonly string[];
export type GoogleHealthSourceFamily = 'all-sources' | 'google-wearables' | 'google-sources' | 'self-sources';
export interface GoogleHealthRange {
    readonly clock: 'physical' | 'civil';
    readonly start: string;
    readonly end?: string;
}
export interface GoogleHealthQuery {
    readonly range?: GoogleHealthRange;
    readonly pageSize?: number;
    readonly pageToken?: string;
    readonly sourceFamily?: GoogleHealthSourceFamily;
}
export interface GoogleHealthClientOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly scopes: readonly string[];
    readonly providerUserId?: string;
    readonly includeBeta?: boolean;
}
/** Point fields follow the selected Google data type. Native units, source family and physical/civil clocks remain unchanged. */
type GoogleNativePoint = Native.GoogleHealthWireDataPoint & Beta.GoogleHealthBetaWireDataPoint;
type GoogleReconciledPoint = Native.GoogleHealthWireReconciledDataPoint & Beta.GoogleHealthBetaWireReconciledDataPoint;
type GoogleSelectedField<M extends GoogleHealthDataType> = (typeof googleHealthDataTypes)[M]['field'];
export type GoogleHealthPoint<M extends GoogleHealthDataType> = GoogleNativePoint & {
    readonly [K in GoogleSelectedField<M>]: NonNullable<GoogleNativePoint[K]>;
};
export type GoogleHealthReconciledPoint<M extends GoogleHealthDataType> = GoogleReconciledPoint & {
    readonly [K in GoogleSelectedField<M>]: NonNullable<GoogleReconciledPoint[K]>;
};
export interface GoogleHealthPointPage<Point> {
    readonly [field: string]: unknown;
    readonly dataPoints?: readonly Point[];
    readonly nextPageToken?: string;
}
/** Full raw envelopes. The host provides bounded fixed-origin HTTP; no arbitrary endpoint/filter strings. */
export declare function createGoogleHealthDataClient(options: GoogleHealthClientOptions): CloudTypedClient<Readonly<{
    identity(): Promise<Obj>;
    profile: () => Promise<Obj>;
    settings: () => Promise<Obj>;
    irnProfile: () => Promise<Obj>;
    list: <M extends GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<GoogleHealthPointPage<GoogleHealthPoint<M>> & Obj>;
    reconcile: <M extends GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<GoogleHealthPointPage<GoogleHealthReconciledPoint<M>> & Obj>;
    get<M extends GoogleHealthDataType>(type: M, name: string): Promise<Native.GoogleHealthWireDataPoint & Beta.GoogleHealthBetaWireDataPoint & { readonly [K in GoogleSelectedField<M>]: NonNullable<GoogleNativePoint[K]>; } & Obj>;
    rollUp(type: GoogleHealthDataType, input: GoogleHealthQuery & {
        readonly range: GoogleHealthRange;
        readonly windowSize?: string;
    }): Promise<Obj>;
    dailyRollUp(type: GoogleHealthDataType, input: GoogleHealthQuery & {
        readonly range: GoogleHealthRange;
        readonly windowSizeDays?: number;
    }): Promise<Obj>;
    devices: Readonly<{
        list(input?: {
            readonly pageSize?: number;
            readonly pageToken?: string;
        }): Promise<Obj>;
        get(deviceId: string): Promise<Obj>;
    }>;
}>, {
    identity: Native.GoogleHealthWireIdentity;
    profile: Native.GoogleHealthWireProfile;
    settings: Native.GoogleHealthWireSettings;
    irnProfile: Native.GoogleHealthWireIrnProfile;
    rollUp: Native.GoogleHealthWireRollUpDataPointsResponse;
    dailyRollUp: Native.GoogleHealthWireDailyRollUpDataPointsResponse;
    devices: {
        list: Native.GoogleHealthWireListPairedDevicesResponse;
        get: Native.GoogleHealthWirePairedDevice;
    };
}>;
export declare function createGoogleHealthFileClient(options: GoogleHealthClientOptions & {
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
    exerciseTcx(name: string, partialData?: boolean): Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
/** Explicit remote token revocation. Never called by local disconnect or purge. */
export declare function revokeGoogleHealthAccess(options: {
    readonly request: CloudContext['request'];
    readonly token: string;
}): Promise<void>;
export interface GoogleHealthProviderOptions {
    readonly id?: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly scopes: readonly string[];
    readonly dataTypes?: readonly GoogleHealthDataType[];
    readonly includeBeta?: boolean;
    readonly includeFoodCatalogs?: boolean;
    readonly historyStart?: string;
    readonly overlapDays?: number;
    readonly pageSize?: number;
    readonly maxPagesPerCycle?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly rate?: CloudRatePolicy;
    /** Request consent only when obtaining offline access or changing scopes. */
    readonly promptConsent?: boolean;
}
/** Window pages plus completion manifests preserve unnamed samples and deletion-by-requery without inventing sample IDs. */
export declare function createGoogleHealthProvider(options: GoogleHealthProviderOptions): CloudProvider;
/** Select only completed matching-cycle pages; superseded trailing pages never contribute after a shrink/delete. */
export declare function assembleGoogleHealthWindows(records: readonly CloudProviderRecord[]): ({
    windowId: string;
    status: 'updating';
    dataType: string;
    range: Json;
    points: Json[];
    view?: undefined;
} | {
    windowId: string;
    status: 'complete';
    dataType: string;
    range: Json;
    view: string;
    points: Json[];
})[];
