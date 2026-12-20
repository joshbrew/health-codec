import type { Json } from "../../cloud/types.js";
import type { SourceIdentity } from "../../core/index.js";
import type { HomeAssistantState, HomeAssistantConfig, HomeAssistantServices } from "./types.js";
export type HomeAssistantRestCode = "input" | "protocol" | "capacity" | "unauthorized" | "forbidden" | "not-found" | "rate-limit" | "http" | "closed" | "deadline" | "transport";
/** Sanitized transport errors exclude upstream bodies,URLs and credentials. HTTP status is retained,when available. */
export declare class HomeAssistantRestError extends Error {
    readonly code: HomeAssistantRestCode;
    readonly status?: number | undefined;
    constructor(code: HomeAssistantRestCode, status?: number | undefined);
}
export interface HomeAssistantRestClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
}
export interface HomeAssistantHttpOptions<F extends typeof fetch = typeof fetch> {
    /** HA base URL,optionally ending in /api/. Query,userinfo and fragments are rejected. */
    readonly url: string;
    readonly allowInsecureLocal?: boolean;
    /** Optional host fetch;its full type/tools remain available. Redirects/cookies/cache are disabled by request policy. */
    readonly fetch?: F;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    /** Entire token/fetch/body deadline,default10000,max60000ms. Also enforced for a microtask-only body stream. */
    readonly operationTimeoutMs?: number;
    /** Owned-job cleanup deadline,default2000,max10000ms;forced receipts identify unresolved host work. */
    readonly closeTimeoutMs?: number;
    /** Default4MiB,max32MiB. One grown buffer;also a fixed131072 body-read-step/JSON-node bound and24 JSON levels. */
    readonly maxResponseBytes?: number;
    /** Default4,max32;includes pending credential lookup and body reads. No unbounded request queue. */
    readonly maxPendingRequests?: number;
}
export interface HomeAssistantHttpRaw<T> {
    /** Owned exact response bytes. Auth results contain credentials and must stay in the host credential flow. */
    readonly bytes: Uint8Array;
    readonly text: string;
    readonly message: T;
    readonly status: number;
    readonly receivedTimeMs: number;
    readonly retainedBytes: number;
}
export interface HomeAssistantHttpResult<T> {
    readonly data: T;
    readonly raw: HomeAssistantHttpRaw<T>;
}
/** Fixed host participant/connection labels accompany reads;they do not authenticate ownership of an HA account or patient. */
export type HomeAssistantRestRaw<T> = HomeAssistantHttpRaw<T> & {
    readonly source: Readonly<SourceIdentity>;
};
export interface HomeAssistantRestResult<T> {
    readonly data: T;
    readonly raw: HomeAssistantRestRaw<T>;
}
export interface HomeAssistantRequest {
    readonly signal?: AbortSignal;
}
/** Explicit-zone ISO bounds are sent unchanged;fractional seconds and offsets are not rounded or reserialized. */
export interface HomeAssistantRange extends HomeAssistantRequest {
    readonly start: string;
    readonly end: string;
}
/** Native Recorder states differ from current state objects:context and last_reported are not emitted by the reviewed full history serializer. */
export interface HomeAssistantHistoryState {
    readonly entity_id: string;
    readonly state: string;
    readonly attributes: Readonly<Record<string, Json>>;
    readonly last_changed: string;
    readonly last_updated: string;
}
/** Native minimal_response intermediate row. Do not infer missing unit/attributes/context from a previous row. */
export interface HomeAssistantMinimalHistoryState {
    readonly state: string;
    readonly last_changed: string;
    readonly entity_id?: never;
    readonly attributes?: never;
    readonly last_updated?: never;
}
export type HomeAssistantHistoryRow<M extends boolean = false> = M extends true ? HomeAssistantHistoryState | HomeAssistantMinimalHistoryState : HomeAssistantHistoryState;
export interface HomeAssistantHistoryQuery<M extends boolean = false> extends HomeAssistantRange {
    /** Nonempty subset of the client's fixed entities;defaults to that entire fixed set. */
    readonly entityIds?: readonly string[];
    readonly minimalResponse?: M;
    /** Native no_attributes flag;full records may retain an empty attributes object. */
    readonly noAttributes?: boolean;
    /** Explicit false sends significant_changes_only=0. Default follows native significant-only behavior. */
    readonly significantChangesOnly?: boolean;
    readonly skipInitialState?: boolean;
}
/** REST logbook emits ISO when text,unlike its timestamp-based WebSocket variant. Native context provenance can reference another entity. */
export interface HomeAssistantLogbookEntry {
    readonly when: string;
    readonly entity_id?: string | null;
    readonly name?: string | null;
    readonly message?: Json;
    readonly domain?: string | null;
    readonly state?: string | null;
    readonly icon?: string;
    readonly attributes?: Readonly<Record<string, Json>>;
    readonly context_user_id?: string | null;
    readonly context_entity_id?: string | null;
    readonly context_entity_id_name?: string | null;
    readonly context_event_type?: string;
    readonly context_domain?: string | null;
    readonly context_state?: string | null;
    readonly context_source?: string;
    readonly context_service?: string;
    readonly context_name?: string | null;
    readonly context_message?: Json;
}
export type HomeAssistantLogbookQuery = HomeAssistantRange & ({
    readonly entityIds?: readonly string[];
    readonly contextId?: never;
} | {
    readonly contextId: string;
    readonly entityIds?: never;
});
/** Native REST services are an array of domains;the WebSocket catalog is an object. */
export type HomeAssistantRestServices = readonly {
    readonly domain: string;
    readonly services: HomeAssistantServices[string];
}[];
export interface HomeAssistantCoreState {
    readonly state: string;
    readonly recorder_state: {
        readonly migration_in_progress: boolean;
        readonly migration_is_live: boolean;
    };
}
export interface HomeAssistantRestOptions<F extends typeof fetch = typeof fetch> extends HomeAssistantHttpOptions<F> {
    readonly accessToken: string | (() => string | Promise<string>);
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly entityIds: readonly string[];
    /** Explicit privileged native context-query opt-in;common getEvents always keeps its entity fence. Default false. */
    readonly allowContextLogbook?: boolean;
}
export interface HomeAssistantRestClient<F extends typeof fetch = typeof fetch> {
    readonly fetch: F;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly closeResult: HomeAssistantRestClose | undefined;
    /** API status only;requires a valid native token. No all-house state discovery is performed. */
    status(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<{
        readonly message: string;
    }>>;
    /** Native configuration,including permission-visible location/units/timezone. Explicit read. */
    getConfig(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<HomeAssistantConfig>>;
    coreState(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<HomeAssistantCoreState>>;
    components(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<readonly string[]>>;
    /** All native permission-visible states;explicit broad native read,not the common getter's selected request. */
    getStates(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<readonly HomeAssistantState[]>>;
    /** One fixed selected entity;404 remains an error,not a fabricated state or proof of lack of authorization. */
    getState(entityId: string, request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<HomeAssistantState>>;
    getServices(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<HomeAssistantRestServices>>;
    /** Event-listener metadata,not the event bus or historical events. */
    events(request?: HomeAssistantRequest): Promise<HomeAssistantRestResult<readonly {
        readonly event: string;
        readonly listener_count: number;
    }[]>>;
    /** One bounded explicit window. No native pagination/cursor exists;no automatic overlapping page merge is invented. */
    history<const M extends boolean = false>(query: HomeAssistantHistoryQuery<M>): Promise<HomeAssistantRestResult<readonly (readonly HomeAssistantHistoryRow<M>[])[]>>;
    /** Selected-entity logbook,or an explicitly opted-in native context query. Continuous sensors may intentionally have no logbook entries. */
    logbook(query: HomeAssistantLogbookQuery): Promise<HomeAssistantRestResult<readonly HomeAssistantLogbookEntry[]>>;
    close(): Promise<HomeAssistantRestClose>;
}
export interface HomeAssistantTokenSet {
    readonly access_token: string;
    readonly expires_in: number;
    readonly token_type: "Bearer";
    readonly refresh_token: string;
    readonly ha_auth_provider?: string;
}
export interface HomeAssistantRefreshedToken {
    readonly access_token: string;
    readonly expires_in: number;
    readonly token_type: "Bearer";
}
export interface HomeAssistantAuthClient<F extends typeof fetch = typeof fetch> {
    readonly fetch: F;
    readonly closed: boolean;
    /** Build the host-owned login navigation. State verification,PKCE generation and callback consent/storage remain host responsibilities. */
    authorizationUrl(input: {
        readonly clientId: string;
        readonly redirectUri: string;
        readonly state: string;
        readonly codeChallenge?: string;
    }): string;
    /** Exact form-encoded authorization-code exchange. If a challenge was used,the matching verifier is required by HA. */
    exchangeCode(input: {
        readonly clientId: string;
        readonly code: string;
        readonly codeVerifier?: string;
        readonly signal?: AbortSignal;
    }): Promise<HomeAssistantHttpResult<HomeAssistantTokenSet>>;
    /** Native grant;does not invent refresh-token rotation or overwrite your stored refresh token. Host must securely persist credentials. */
    refresh(input: {
        readonly clientId: string;
        readonly refreshToken: string;
        readonly signal?: AbortSignal;
    }): Promise<HomeAssistantHttpResult<HomeAssistantRefreshedToken>>;
    /** Native /auth/revoke returns an empty200 even for an unknown token. Explicit logout action;disconnect does not revoke. */
    revoke(input: {
        readonly refreshToken: string;
        readonly signal?: AbortSignal;
    }): Promise<HomeAssistantHttpResult<null>>;
    close(): Promise<HomeAssistantRestClose>;
}
