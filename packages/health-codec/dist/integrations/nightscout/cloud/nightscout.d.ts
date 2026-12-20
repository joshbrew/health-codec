import type * as Native from './expected-nightscout-v3.js';
export type * from './expected-nightscout-v1.js';
export type * from './expected-nightscout-v3.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, Json } from '../../../cloud/types.js';
export declare const nightscoutCollections: readonly ["entries", "treatments", "devicestatus", "profile", "food"];
/** Concrete collection selects its expected native record, including deletion/revision fields. Sanitized credentials are never restored by types. */
export interface NightscoutDocuments {
    readonly entries: Native.NightscoutV3WireEntry;
    readonly treatments: Native.NightscoutV3WireTreatment;
    readonly devicestatus: Native.NightscoutV3WireDeviceStatus;
    readonly profile: Native.NightscoutV3WireProfile;
    readonly food: Native.NightscoutV3WireFood;
}
export interface NightscoutDocumentPage<Document> {
    readonly [field: string]: unknown;
    readonly status: 200;
    readonly result: readonly Document[];
}
export interface NightscoutDocumentResult<Document> {
    readonly [field: string]: unknown;
    readonly status: 200;
    readonly result: Document;
}
export type NightscoutCollection = typeof nightscoutCollections[number];
export declare const nightscoutRedactedKeys: readonly string[];
export declare function nightscoutCollection(v: unknown): NightscoutCollection;
export declare function nightscoutIdentifier(v: unknown): string;
/** The host must approve this server and its DNS/egress policy. No record or callback supplies an endpoint. */
export declare function nightscoutServerUrl(value: string, allowHttpLoopback?: boolean): string;
/** Instance identity, NOT patient identity. Bind it to an explicitly authorized participant in the host. */
export declare function nightscoutInstanceId(serverUrl: string, allowHttpLoopback?: boolean): Promise<string>;
export declare function cleanNightscout(value: Json, depth?: number, budget?: {
    nodes: number;
}): Json;
export interface NightscoutSessionOptions {
    readonly serverUrl: string;
    readonly accessToken: string;
    readonly allowHttpLoopback?: boolean;
}
export interface NightscoutSession {
    readonly serverUrl: string;
    authorize(request: CloudContext['request'], nowMs: number, force?: boolean): Promise<Readonly<Record<string, string>>>;
    clear(): void;
}
/** Subject-token exchange is Nightscout-specific, not OAuth. JWTs stay only in this bounded in-memory session. */
export declare function createNightscoutSession(options: NightscoutSessionOptions): NightscoutSession;
export interface NightscoutFilter {
    readonly field: string;
    readonly operator?: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin';
    readonly value: string | number | boolean | readonly (string | number | boolean)[];
}
export interface NightscoutSearch {
    readonly limit?: number;
    readonly skip?: number;
    readonly sort?: string;
    readonly descending?: boolean;
    readonly fields?: readonly string[];
    readonly filters?: readonly NightscoutFilter[];
}
export interface NightscoutClientOptions {
    readonly request: CloudContext['request'];
    readonly session: NightscoutSession;
    readonly now?: () => number;
}
export type NightscoutLegacyRead = 'entries' | 'entries-spec' | 'treatments' | 'profile' | 'status' | 'devicestatus' | 'food' | 'food-quickpicks' | 'food-regular' | 'activity';
/** Complete sanitized raw envelopes; fixed endpoint tree and host-supplied bounded HTTP. No automatic legacy downgrade. */
export declare function createNightscoutDataClient(options: NightscoutClientOptions): Readonly<{
    search: <C extends NightscoutCollection>(collection: C, input?: NightscoutSearch) => Promise<NightscoutDocumentPage<NightscoutDocuments[C]> & Json>;
    get: <C extends NightscoutCollection>(collection: C, identifier: string) => Promise<NightscoutDocumentResult<NightscoutDocuments[C]> & Json>;
    history: <C extends NightscoutCollection>(collection: C, sinceMs: number, limit?: number) => Promise<NightscoutDocumentPage<NightscoutDocuments[C]> & Json>;
    historySinceHeader: (collection: NightscoutCollection, sinceMs: number, limit?: number) => Promise<Json>;
    version: () => Promise<Native.NightscoutV3WireVersionResult & Json>;
    status: () => Promise<Native.NightscoutV3WireStatusResult & Json>;
    lastModified: () => Promise<Native.NightscoutV3WireLastModifiedResult & Json>;
    legacy: Readonly<{
        read(operation: NightscoutLegacyRead, input?: NightscoutSearch, spec?: 'sgv' | 'mbg' | 'cal'): Promise<Json>;
    }>;
    derived: Readonly<{
        properties(names: readonly string[]): Promise<Json>;
        summary(hours?: number): Promise<Json>;
    }>;
}>;
export interface NightscoutFileOptions extends NightscoutClientOptions {
    readonly requestBytes: (input: {
        readonly url: string;
        readonly headers: Readonly<Record<string, string>>;
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
    readonly maxResponseBytes?: number;
}
export declare function createNightscoutFileClient(options: NightscoutFileOptions): Readonly<{
    download: (collection: NightscoutCollection, format: 'csv' | 'xml', input?: NightscoutSearch) => Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
        format: "csv" | "xml";
    }>;
    get: (collection: NightscoutCollection, identifier: string, format: 'csv' | 'xml') => Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
        format: "csv" | "xml";
    }>;
    history: (collection: NightscoutCollection, sinceMs: number, format: 'csv' | 'xml', limit?: number) => Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
        format: "csv" | "xml";
    }>;
}>;
export interface NightscoutProviderOptions {
    readonly id?: string;
    readonly serverUrl: string;
    readonly allowHttpLoopback?: boolean;
    readonly collections?: readonly NightscoutCollection[];
    readonly pageSize?: number;
    readonly maxHistoryLimit?: number;
    readonly maxPagesPerCycle?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly overlapMs?: number;
    readonly rate?: CloudRatePolicy;
}
/** Five read-only collections. Each instance is a separate host-approved provider configuration. */
export declare function createNightscoutProvider(options: NightscoutProviderOptions): CloudProvider & {
    clearSessions(): void;
};
