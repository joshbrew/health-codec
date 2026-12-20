import type { CloudTypedClient } from '../../../cloud/types.js';
import type { Concept2WireResponses } from './expected-concept2.js';
export type * from './expected-concept2.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export type Concept2Environment = 'sandbox' | 'production';
/** No implicit write scope, including when the upstream grant has legacy defaults. */
export declare const concept2ReadScopes: readonly string[];
export declare const concept2MachineTypes: readonly ["rower", "skierg", "bike", "dynamic", "slides", "paddle", "water", "snow", "rollerski", "multierg"];
export declare const concept2MetadataHeaders: readonly string[];
export interface Concept2PageOptions {
    readonly page?: number;
    readonly number?: number;
}
export interface Concept2ResultQuery extends Concept2PageOptions {
    readonly from?: string;
    readonly to?: string;
    readonly type?: typeof concept2MachineTypes[number];
    readonly updatedAfter?: string;
}
export type Concept2Include = 'strokes' | 'metadata' | 'user';
export type Concept2Export = 'csv' | 'fit' | 'tcx';
export interface Concept2ClientOptions {
    readonly environment: Concept2Environment;
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly providerUserId?: string;
    /** Only actual host/device facts. No metadata is discovered or fabricated. */
    readonly metadataHeaders?: Readonly<Record<string, string>>;
}
/** Full own-account JSON reads. Raw response envelopes/meta and unknown future fields remain available. */
export declare function createConcept2DataClient(options: Concept2ClientOptions): CloudTypedClient<Readonly<{
    user(): Promise<Obj>;
    results(input?: Concept2ResultQuery): Promise<Obj>;
    result(resultId: string | number, include?: readonly Concept2Include[]): Promise<Obj>;
    strokes(resultId: string | number): Promise<Obj>;
}>, {
    "user": Concept2WireResponses['user'];
    "results": Concept2WireResponses['results'];
    "result": Concept2WireResponses['result'];
    "strokes": Concept2WireResponses['strokes'];
}>;
/** Six public catalog GETs. No bearer token or remote image fetch is attached. */
export interface Concept2PublicPage {
    readonly data: readonly Json[];
    readonly raw: Json;
}
export declare function createConcept2PublicClient(options: {
    readonly environment?: Concept2Environment;
    readonly request: CloudContext['request'];
}): Readonly<{
    all: (input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
    current: (input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
    upcoming: (days?: number, input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
    recent: (days?: number, input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
    season: (season: number, input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
    events: (year: number, input?: Concept2PageOptions) => Promise<Concept2PublicPage>;
}>;
export interface Concept2FileOptions extends Concept2ClientOptions {
    readonly maxResponseBytes?: number;
    /** Host enforces the fixed origin, authorization, no redirect/cookies, byte cap, deadlines and quota before buffering. */
    readonly requestBytes: (input: CloudRequest & {
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
}
/** Explicit bearer-authenticated own-result CSV/FIT/TCX exports; never follow provider-supplied links. */
export declare function createConcept2FileClient(options: Concept2FileOptions): Readonly<{
    download(resultId: string | number, format: Concept2Export): Promise<{
        format: Concept2Export;
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
interface BaseOptions {
    readonly environment: Concept2Environment;
    readonly id?: string;
    readonly scopes?: readonly string[];
    readonly historyStart?: string;
    readonly pageSize?: number;
    readonly maxHistoryPages?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly overlapMs?: number;
    readonly fullReconciliationMs?: number;
    readonly rate?: CloudRatePolicy;
    readonly metadataHeaders?: Readonly<Record<string, string>>;
}
export type Concept2Options = BaseOptions & {
    readonly authentication: {
        readonly kind: 'oauth2';
        readonly clientId: string;
        readonly clientSecret: string;
        readonly redirectUri: string;
    } | {
        readonly kind: 'personal-token';
    };
};
/** Four host-scheduled data branches, independent of public catalogs and explicit file exports. */
export declare function createConcept2Provider(options: Concept2Options): CloudProvider;
export interface Concept2WebhookHint {
    readonly type: 'result-added' | 'result-updated' | 'result-deleted';
    readonly resultId: string;
    readonly claimedProviderUserId?: string;
    readonly authentication: 'none-documented';
    readonly authoritative: false;
}
/** Parse only. No documented signature/token/freshness or owner on delete; never a VerifiedCloudEvent or a deletion command. */
export declare function parseConcept2WebhookHint(body: Uint8Array): Concept2WebhookHint;
