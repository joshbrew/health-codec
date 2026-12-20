import type { Json } from "../../cloud/types.js";
import type { SourceIdentity } from "../../core/index.js";
export type HomeAssistantCode = "input" | "protocol" | "capacity" | "unauthorized" | "forbidden" | "closed" | "deadline" | "transport";
/** Sanitized errors never contain server messages,URLs,tokens or state payloads. */
export declare class HomeAssistantError extends Error {
    readonly code: HomeAssistantCode;
    readonly closeResult?: HomeAssistantClose;
    constructor(code: HomeAssistantCode);
}
export interface HomeAssistantContext {
    readonly id: string;
    readonly parent_id: string | null;
    readonly user_id: string | null;
}
export interface HomeAssistantState {
    readonly entity_id: string;
    readonly state: string;
    readonly attributes: Readonly<Record<string, Json>>;
    /** Native ISO clock text from get_states;not the compressed subscription's lc seconds. */
    readonly last_changed: string;
    readonly last_updated: string;
    readonly last_reported?: string;
    readonly context: HomeAssistantContext;
}
export interface HomeAssistantCompressedState {
    readonly s: string;
    readonly a: Readonly<Record<string, Json>>;
    readonly c: string | HomeAssistantContext;
    readonly lc: number;
    readonly lu?: number;
}
export interface HomeAssistantDelta {
    readonly "+"?: {
        readonly s?: string;
        readonly a?: Readonly<Record<string, Json>>;
        readonly c?: string | Partial<HomeAssistantContext>;
        readonly lc?: number;
        readonly lu?: number;
    };
    readonly "-"?: {
        readonly a?: readonly string[];
    };
}
export interface HomeAssistantEntityEvent {
    readonly a?: Readonly<Record<string, HomeAssistantCompressedState>>;
    readonly c?: Readonly<Record<string, HomeAssistantDelta>>;
    readonly r?: readonly string[];
}
export interface HomeAssistantWireEvent {
    readonly id: number;
    readonly type: "event";
    readonly event: HomeAssistantEntityEvent;
}
export interface HomeAssistantUser {
    readonly id: string;
    readonly name: string | null;
    readonly is_owner: boolean;
    readonly is_admin: boolean;
    readonly credentials: readonly {
        readonly auth_provider_type: string;
        readonly auth_provider_id: string | null;
    }[];
    readonly mfa_modules: readonly {
        readonly id: string;
        readonly name: string;
        readonly enabled: boolean;
    }[];
}
export interface HomeAssistantConfig {
    readonly version: string;
    readonly time_zone: string;
    readonly unit_system: Readonly<Record<string, string>>;
    readonly components: readonly string[];
    readonly state?: string;
    readonly location_name?: string;
    readonly latitude?: number;
    readonly longitude?: number;
    readonly elevation?: number;
}
export interface HomeAssistantServiceField {
    readonly name?: string;
    readonly description?: string;
    readonly required?: boolean;
    readonly example?: Json;
    readonly default?: Json;
    readonly selector?: Json;
}
export type HomeAssistantServices = Readonly<Record<string, Readonly<Record<string, {
    readonly name?: string;
    readonly description?: string;
    readonly fields?: Readonly<Record<string, HomeAssistantServiceField>>;
    readonly target?: Json;
    readonly response?: {
        readonly optional?: boolean;
    };
}>>>>;
/** Expanded current view of the compressed wire. Seconds are not converted to ISO or truncated to milliseconds. */
export interface HomeAssistantEntity {
    readonly entityId: string;
    readonly state: string;
    readonly attributes: Readonly<Record<string, Json>>;
    readonly context: HomeAssistantContext;
    readonly lastChangedSeconds: number;
    readonly lastUpdatedSeconds: number;
}
export interface HomeAssistantFrame {
    /** Exact received text,including unknown native fields. Never includes the outbound auth frame. */
    readonly text: string;
    readonly message: HomeAssistantWireEvent;
    readonly retainedBytes: number;
}
export interface HomeAssistantObservation {
    readonly entityId: string;
    readonly status: "present" | "not-present" | "removed";
    readonly entity: HomeAssistantEntity | null;
    /** Host receipt clock;zero is valid. Unchanged entities keep the receipt of their last own update. */
    readonly receivedTimeMs: number;
    readonly frame: HomeAssistantFrame;
}
export interface HomeAssistantBatch {
    readonly kind: "initial" | "update" | "cache-replay";
    readonly source: Readonly<SourceIdentity>;
    readonly observations: readonly HomeAssistantObservation[];
    readonly retainedBytes: number;
}
/** Direct native callbacks. Filtering affects delivery only;the selected native cache still receives every valid delta. */
export interface HomeAssistantCallbacks {
    /** Optional synchronous predicate,run before charging asynchronous push credit. No raw frame is cloned. */
    readonly filter?: (batch: HomeAssistantBatch) => boolean;
    /** Awaitable downstream work is bounded by maxPendingBatches and maxCacheBytes;WebSocket cannot pause the server. */
    readonly push?: (batch: HomeAssistantBatch) => unknown;
    /** Sanitized source failure. Cleanup is automatic and bounded;no native messages or credentials are included. */
    readonly fail?: (error: HomeAssistantError) => void;
}
/** Explicit host semantic binding. HA state strings do not prove a physiological waveform or clinical measurement. */
export interface HomeAssistantValue {
    readonly entityId: string;
    readonly state: string | null;
    readonly status: "available" | "unknown" | "unavailable" | "not-present" | "removed";
    /** Strict finite decimal/exponent conversion only;state text is always authoritative. */
    readonly value: number | undefined;
    /** Native attributes.unit_of_measurement;no guessed/default scale or unit. */
    readonly unit: string | undefined;
    readonly attributes: Readonly<Record<string, Json>>;
    readonly lastChangedSeconds: number | undefined;
    readonly lastUpdatedSeconds: number | undefined;
}
export interface HomeAssistantClose {
    /** True when native socket closure could not be confirmed by the close deadline. */
    readonly forced: boolean;
    readonly socketClosed: boolean;
    readonly unsubscribeAcknowledged: boolean;
}
export interface HomeAssistantSocket {
    readonly readyState: number;
    readonly bufferedAmount?: number;
    send(data: string): void;
    close(code?: number, reason?: string): void;
    addEventListener(type: string, listener: (event: any) => void): void;
    removeEventListener(type: string, listener: (event: any) => void): void;
}
export interface HomeAssistantOptions<S extends HomeAssistantSocket = HomeAssistantSocket> {
    readonly url: string;
    /** Native token/provider,called once per start. The host owns acquisition,refresh and consent. */
    readonly accessToken: string | (() => string | Promise<string>);
    /** Host participant label,not proof of HA principal or patient ownership. */
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly entityIds: readonly string[];
    /** Explicit opt-in for local plaintext ws/http. No silent TLS downgrade. */
    readonly allowInsecureLocal?: boolean;
    /** Optional auth/current_user.id assertion,checked before subscribing to entity data. */
    readonly expectedUserId?: string;
    readonly socketFactory?: (url: string) => S;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly operationTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxMessageBytes?: number;
    readonly maxCacheBytes?: number;
    readonly maxPendingRequests?: number;
    /** Outstanding asynchronous push callbacks,default4,max64. WebSocket cannot pause the server;overflow closes. */
    readonly maxPendingBatches?: number;
}
export interface HomeAssistantConnection<S extends HomeAssistantSocket = HomeAssistantSocket> {
    readonly socket: S;
    readonly closed: boolean;
    readonly serverVersion: string;
    readonly source: Readonly<SourceIdentity>;
    readonly closeResult: HomeAssistantClose | undefined;
    /** Fresh cache view;no HTTP polling,acquisition timestamp or read-ahead is manufactured. */
    snapshot(): HomeAssistantBatch;
    /** Latest selected observation. Rejects IDs outside the fixed entity selection;does not initiate a request. */
    entity(entityId: string): HomeAssistantObservation;
    /** Native auth/current_user,including nullable provider IDs,MFA metadata and owner/admin flags. No token is returned. */
    currentUser(): Promise<HomeAssistantUser>;
    /** Native get_config,including units,components,timezone and any permission-visible location fields. Explicit read only. */
    getConfig(): Promise<HomeAssistantConfig>;
    /** Native get_states for ALL entities permitted by this HA principal;does not expand the common selected cache. */
    getStates(): Promise<readonly HomeAssistantState[]>;
    /** Native get_services description/fields/selector catalog. Does not execute any service or actuator. */
    getServices(): Promise<HomeAssistantServices>;
    /** Explicit native ping/pong. No automatic heartbeat or reconnect timer is installed. */
    ping(): Promise<void>;
    /** Stop callbacks,reject pending reads,unsubscribe exact ID and close owned socket,with a bounded explicit receipt. */
    close(): Promise<HomeAssistantClose>;
}
