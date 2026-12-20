import type { Json } from "../../cloud/types.js";
import type { SourceIdentity } from "../../core/index.js";
import type { EsphomeWebDomain, EsphomeWebState } from "./web-schema.js";
export type EsphomeWebCode = "input" | "protocol" | "capacity" | "closed" | "deadline" | "transport" | "unauthorized" | "forbidden" | "not-found" | "rate-limit" | "http";
/** No upstream exception text,response body,URL,challenge or credentials are placed in error messages. */
export declare class EsphomeWebError extends Error {
    readonly code: EsphomeWebCode;
    readonly status?: number | undefined;
    constructor(code: EsphomeWebCode, status?: number | undefined);
}
export interface EsphomeWebEntity<D extends EsphomeWebDomain = EsphomeWebDomain> {
    readonly domain: D;
    /** Exact YAML entity name,including spaces/UTF8. No object-ID slug or legacy wire alias. */ readonly name: string;
    /** Optional configured sub-device name. */ readonly device?: string;
}
export type EsphomeWebEntities = Readonly<Record<string, EsphomeWebEntity>>;
export interface EsphomeWebRequest {
    readonly signal?: AbortSignal;
    /** Default all. State requests omit optional metadata;no cache fills missing fields. */ readonly detail?: "state" | "all";
}
export interface EsphomeWebRaw {
    readonly bytes: Uint8Array;
    readonly text: string;
    readonly message: Readonly<Record<string, Json>>;
    readonly source: Readonly<SourceIdentity>;
    /** Host receipt,not an inferred device/acquisition clock. Zero is valid. */ readonly receivedTimeMs: number;
    readonly retainedBytes: number;
    readonly status: number;
}
export interface EsphomeWebResult<D extends EsphomeWebDomain> {
    readonly data: EsphomeWebState<D>;
    readonly raw: EsphomeWebRaw;
}
export interface EsphomeWebClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
}
export interface EsphomeWebAuthorizationRequest {
    readonly url: string;
    readonly method: "GET";
    /** Undefined initially;one bounded401 challenge can be handed to the host provider. */ readonly challenge?: string;
    readonly signal: AbortSignal;
}
export type EsphomeWebAuthorization = string | ((request: EsphomeWebAuthorizationRequest) => string | undefined | Promise<string | undefined>);
export interface EsphomeWebOptions<F extends typeof fetch = typeof fetch> {
    readonly url: string;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Explicit opt-in for private/loopback/.local plaintext HTTP. No credentials in URLs. */ readonly allowInsecureLocal?: boolean;
    /** Optional exact header or host Basic/Digest provider. No auth discovery,downgrade,cookie forwarding or SDK is installed. */ readonly authorization?: EsphomeWebAuthorization;
    readonly fetch?: F;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    /** Entire credential/challenge/fetch/body budget,default10s,max60s. */ readonly operationTimeoutMs?: number;
    /** Default2s,max10s. Forced receipt reports host work that ignored cancellation. */ readonly closeTimeoutMs?: number;
    /** Default256KiB,max4MiB;also bounded to16384 JSON nodes/24levels and131072 body read steps. */ readonly maxResponseBytes?: number;
    /** Default2,max16,including credential lookup. getAll is sequential and deduplicates identical selectors per call. */ readonly maxPendingRequests?: number;
}
export interface EsphomeWebClient<E extends EsphomeWebEntities, F extends typeof fetch = typeof fetch> {
    readonly fetch: F;
    readonly entities: Readonly<E>;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly closeResult: EsphomeWebClose | undefined;
    /** One explicit read-only GET. Never sends an action,POST or firmware/OTA request. Unknown response fields stay in raw.message/text/bytes. */
    getEntity<K extends keyof E & string>(key: K, request?: EsphomeWebRequest): Promise<EsphomeWebResult<E[K]["domain"]>>;
    /** Selected entity snapshots,not all-node discovery or a simultaneous sample. Duplicate bindings share the same native response/receipt within this call. */
    getAll(request?: EsphomeWebRequest): Promise<{
        readonly [K in keyof E]: EsphomeWebResult<E[K]["domain"]>;
    }>;
    close(): Promise<EsphomeWebClose>;
}
