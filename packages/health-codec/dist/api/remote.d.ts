import { healthGetters } from "./types.js";
import type { HealthDeviceDefinition, HealthDeviceHandle, HealthFailure, HealthMetric, HealthPayload, HealthReadResult, HealthSetupAction } from "./types.js";
import type { HealthRpcTransport } from "../rpc/types.js";
export type RemoteSetupResult = {
    readonly status: "ready";
} | {
    readonly status: "action-required";
    readonly action: HealthSetupAction;
} | HealthFailure;
type AsyncMethod<F> = F extends (...a: infer A) => infer R ? (...args: A) => Promise<Awaited<R>> : never;
/** Getters keep the exact registered adapter's request/native output types. SDK sessions and native methods remain on the host. */
export type RemoteHealthDevice<D extends HealthDeviceDefinition> = Omit<HealthDeviceHandle<D>, "api" | "setup" | "start" | "beginLogin" | "completeLogin" | "refreshToken" | "capabilities" | "state"> & {
    setup(request?: unknown): Promise<RemoteSetupResult>;
    /** One host roundtrip; ready devices are reused without mapping setup or reopening SDK sessions. */
    start(request?: unknown): Promise<RemoteHealthDevice<D>>;
    beginLogin(request?: unknown): Promise<RemoteSetupResult>;
    completeLogin(request?: unknown): Promise<RemoteSetupResult>;
    refreshToken(request?: unknown): Promise<RemoteSetupResult>;
    capabilities: AsyncMethod<HealthDeviceHandle<D>["capabilities"]>;
    state: AsyncMethod<HealthDeviceHandle<D>["state"]>;
};
export interface RemoteHealthOptions {
    readonly token: string;
    readonly signal?: AbortSignal;
    /** Default35s,max330s. Keep above an explicitly configured host operation budget for long averaged streams. */
    readonly timeoutMs?: number;
}
export interface RemoteHealthApi<Definitions extends Record<string, HealthDeviceDefinition> = Record<string, RemoteDefaultDefinition>> {
    readonly targetUserId: string;
    readonly subject: string;
    readonly devices: {
        readonly [K in keyof Definitions]: RemoteHealthDevice<Definitions[K]>;
    };
    device<K extends keyof Definitions>(key: K): RemoteHealthDevice<Definitions[K]>;
    start<K extends keyof Definitions>(key: K, request?: unknown): Promise<RemoteHealthDevice<Definitions[K]>>;
    close(): Promise<void>;
}
/** Unknown host schema still offers every common getter with unknown native payloads. Supply the host's definitions for exact hints. */
export type RemoteDefaultDefinition = HealthDeviceDefinition & {
    [K in (typeof healthGetters)[HealthMetric]]: (request?: unknown) => HealthPayload<unknown, unknown, unknown>;
} & {
    commands: Readonly<Record<string, (request?: unknown) => unknown>>;
    streams: {
        [K in HealthMetric]: (request?: unknown) => AsyncIterable<HealthPayload<unknown, unknown, unknown>>;
    };
};
/** HTTP request/response transport; no background reads, redirects or cookie authentication. */
export declare function healthHttpTransport(url: string, options: RemoteHealthOptions): HealthRpcTransport;
/** Persistent socket transport. Authentication is the first frame, never part of a URL. One request per demanded batch. */
export declare function healthSocketTransport(url: string, options: RemoteHealthOptions): HealthRpcTransport;
/** Connect once; device(key).setup()/getSleep()/stream('eeg') share the local API vocabulary. No setup/acquisition starts during listing. */
export declare function connectHealthServer<Definitions extends Record<string, HealthDeviceDefinition> = Record<string, RemoteDefaultDefinition>>(url: string, options: RemoteHealthOptions): Promise<RemoteHealthApi<Definitions>>;
export declare function connectHealthServer<Definitions extends Record<string, HealthDeviceDefinition> = Record<string, RemoteDefaultDefinition>>(transport: HealthRpcTransport): Promise<RemoteHealthApi<Definitions>>;
/** Broad client getter output when a host's exact registration types are unavailable. */
export type RemoteUnknownReading<M extends HealthMetric> = HealthReadResult<M, HealthPayload<unknown, unknown, unknown>>;
export {};
