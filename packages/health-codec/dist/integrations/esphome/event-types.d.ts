import type { Json } from "../../cloud/types.js";
import type { SourceIdentity } from "../../core/index.js";
import type { EsphomeWebDomain, EsphomeWebState } from "./web-schema.js";
import type { EsphomeWebEntities, EsphomeWebOptions, EsphomeWebClose, EsphomeWebError } from "./web-types.js";
/** Exact owned SSE block. id is present only when this block has a valid id field;lastEventId carries native SSE inheritance. Neither asserts UTC,uniqueness or a resumable cursor. */
export interface EsphomeSseFrame {
    readonly bytes: Uint8Array;
    readonly text: string;
    readonly event: string;
    readonly data: string;
    readonly id: string | undefined;
    readonly lastEventId: string;
    readonly retryText: string | undefined;
    readonly retryMs: number | undefined;
    readonly retainedBytes: number;
}
export interface EsphomeEventRaw extends EsphomeSseFrame {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    /** Exact parsed native JSON,or original log/unknown text. No auth headers are included. */ readonly message: Readonly<Record<string, Json>> | string;
}
export interface EsphomeConfiguration {
    readonly title: string;
    readonly comment: string;
    readonly ota: boolean;
    readonly log: boolean;
    readonly lang: string;
    /** Native uptime seconds,not host UTC. */ readonly uptime: number;
}
export interface EsphomeConfigurationEvent {
    readonly kind: "configuration";
    readonly data: EsphomeConfiguration;
    readonly raw: EsphomeEventRaw;
}
export interface EsphomePingEvent {
    readonly kind: "ping";
    readonly data: {
        readonly uptime: number;
    };
    readonly raw: EsphomeEventRaw;
}
export interface EsphomeSortingEvent {
    readonly kind: "sorting-group";
    readonly data: {
        readonly name: string;
        readonly sorting_weight: number;
    };
    readonly raw: EsphomeEventRaw;
}
export interface EsphomeLogEvent {
    readonly kind: "log";
    /** Original multiline/ANSI text. Firmware does not send separate level/tag fields here. */ readonly data: string;
    readonly raw: EsphomeEventRaw;
}
export interface EsphomeUnknownEvent {
    readonly kind: "unknown";
    readonly event: string;
    readonly data: string;
    readonly raw: EsphomeEventRaw;
}
export interface EsphomeStateEvent<D extends EsphomeWebDomain = EsphomeWebDomain, K extends string = string> {
    readonly kind: "state";
    readonly key: K;
    readonly data: EsphomeWebState<D>;
    readonly raw: EsphomeEventRaw;
}
export type EsphomeSelectedState<E extends EsphomeWebEntities> = {
    [K in keyof E & string]: EsphomeStateEvent<E[K]["domain"], K>;
}[keyof E & string];
export type EsphomeStreamEvent<E extends EsphomeWebEntities, L extends boolean = false> = EsphomeSelectedState<E> | EsphomeConfigurationEvent | EsphomePingEvent | EsphomeSortingEvent | EsphomeUnknownEvent | (L extends true ? EsphomeLogEvent : never);
export interface EsphomeStreamSnapshot<E extends EsphomeWebEntities> {
    readonly kind: "cache-replay";
    readonly configuration: EsphomeConfigurationEvent;
    readonly ping: EsphomePingEvent | undefined;
    readonly entities: {
        readonly [K in keyof E]?: EsphomeStateEvent<E[K]["domain"], K & string>;
    };
    /** Latest detail-bearing event,separate from the latest state. No fields are merged into a later state-only payload. */ readonly metadata: {
        readonly [K in keyof E]?: EsphomeStateEvent<E[K]["domain"], K & string>;
    };
    readonly unobservedKeys: readonly (keyof E & string)[];
    readonly sortingGroups: readonly EsphomeSortingEvent[];
    readonly events: readonly (EsphomeSelectedState<E> | EsphomeConfigurationEvent | EsphomePingEvent | EsphomeSortingEvent)[];
    readonly retainedBytes: number;
}
export interface EsphomeStreamOptions<F extends typeof fetch = typeof fetch, L extends boolean = false> extends Omit<EsphomeWebOptions<F>, "maxPendingRequests" | "maxResponseBytes"> {
    readonly includeLogs?: L;
    readonly includeUnknownEvents?: boolean;
    /** Complete SSE frame,default64KiB,max1MiB. Includes comments/unknown fields and line endings. */ readonly maxFrameBytes?: number;
    /** One host reader chunk,default1MiB,max8MiB. Chunks are not retained by a frame or cache. */ readonly maxChunkBytes?: number;
    /** Expanded selected cache/shared frames,default4MiB,max64MiB. */ readonly maxCacheBytes?: number;
    /** Outstanding asynchronous push callbacks,default4,max64. Overflow closes instead of dropping selected updates. */ readonly maxPendingEvents?: number;
    readonly maxPendingBytes?: number;
    /** Default45s,max300s;0 explicitly disables. Complete dispatched events keep the wire alive;comments do not. No automatic reconnect or client heartbeat. */ readonly idleTimeoutMs?: number;
}
export interface EsphomeStreamCallbacks<E extends EsphomeWebEntities, L extends boolean = false> {
    /** Runs before callback credit. Does not change selected-cache updates or grant data access. */ readonly filter?: (event: EsphomeStreamEvent<E, L>) => boolean;
    readonly push?: (event: EsphomeStreamEvent<E, L>) => unknown;
    readonly fail?: (error: EsphomeWebError) => void;
}
export interface EsphomeStreamConnection<E extends EsphomeWebEntities, F extends typeof fetch = typeof fetch, L extends boolean = false> {
    readonly fetch: F;
    readonly response: Response;
    readonly entities: Readonly<E>;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly closeResult: EsphomeWebClose | undefined;
    /** Latest observed selected state;undefined means not observed,not missing/forbidden/unavailable. */ entity<K extends keyof E & string>(key: K): EsphomeStateEvent<E[K]["domain"], K> | undefined;
    /** Wait for a selected first state or return its cache. Abort/deadline closes acquisition;no HTTP poll occurs. */ current<K extends keyof E & string>(key: K, request?: {
        readonly signal?: AbortSignal;
    }): Promise<EsphomeStateEvent<E[K]["domain"], K>>;
    configuration(): EsphomeConfigurationEvent;
    snapshot(): EsphomeStreamSnapshot<E>;
    stats(): Readonly<{
        bytesReceived: number;
        eventsReceived: number;
        selectedStates: number;
        ignoredStates: number;
        ignoredLogs: number;
        unknownEvents: number;
        cacheBytes: number;
        pendingPushes: number;
    }>;
    close(): Promise<EsphomeWebClose>;
}
