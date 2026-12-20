import type { DexcomWireResponses } from './expected-dexcom.js';
export type * from './expected-dexcom.js';
import type { CloudContext, CloudProvider, CloudProviderRecord, Json } from '../../../cloud/types.js';
type ObjectData = {
    [key: string]: Json;
};
declare const temporal: readonly ['egvs', 'events', 'calibrations', 'alerts'];
export type DexcomMetric = typeof temporal[number] | 'devices' | 'data-range';
export type DexcomRegion = 'us' | 'eu' | 'jp';
export interface DexcomConnection {
    readonly environment?: 'sandbox' | 'production';
    readonly region?: DexcomRegion;
}
export interface DexcomWindow {
    readonly startDate: string;
    readonly endDate: string;
}
export interface DexcomEnvelope extends ObjectData {
    recordType: string;
    recordVersion: string;
    userId: string;
    records: Json[];
}
export declare const dexcomReads: Readonly<{
    egvs: "/v3/users/self/egvs";
    events: "/v3/users/self/events";
    calibrations: "/v3/users/self/calibrations";
    alerts: "/v3/users/self/alerts";
    devices: "/v3/users/self/devices";
    'data-range': "/v3/users/self/dataRange";
}>;
export interface DexcomClientOptions extends DexcomConnection {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly providerUserId?: string;
}
/** Fixed official /users/self routes, preserving unknown fields, duplicate rows, native units and clocks. */
export declare function createDexcomDataClient(options: DexcomClientOptions): Readonly<{
    egvs: (w: DexcomWindow) => Promise<DexcomWireResponses['getEstimatedGlucoseValuesV3'] & DexcomEnvelope>;
    events: (w: DexcomWindow) => Promise<DexcomWireResponses['getEventsV3'] & DexcomEnvelope>;
    calibrations: (w: DexcomWindow) => Promise<DexcomWireResponses['getCalibrationsV3'] & DexcomEnvelope>;
    alerts: (w: DexcomWindow) => Promise<DexcomWireResponses['getAlertsEventsV3'] & DexcomEnvelope>;
    devices: () => Promise<DexcomWireResponses['getDevicesV3'] & DexcomEnvelope>;
    dataRange: (p?: {
        readonly lastSyncTime?: string;
    }) => Promise<DexcomWireResponses['getDataRangeV3'] & ObjectData>;
}>;
export interface DexcomProviderOptions extends DexcomConnection {
    readonly id?: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly metrics?: readonly DexcomMetric[];
    readonly historyStartMs?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly uploadOverlapMs?: number;
    readonly recentAlertDays?: number;
    readonly fullReconciliationMs?: number;
    readonly maxPagesPerCycle?: number;
    readonly maxPartBytes?: number;
}
/** Confidential OAuth host only. No browser/native client secret storage or automatic health sharing. */
export declare function createDexcomProvider(options: DexcomProviderOptions): CloudProvider;
/** Supply a complete local read (all pages). Native duplicate rows and deleted event logs are intentionally retained. */
export declare function assembleDexcomWindows(records: readonly CloudProviderRecord[]): ({
    metric?: undefined;
    windowId: Json;
    status: 'updating';
    parts: Json[];
    from?: undefined;
    to?: undefined;
} | {
    windowId: Json;
    status: 'complete';
    metric: Json;
    from: Json;
    to: Json;
    parts: Json[];
})[];
