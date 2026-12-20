import type { CallbackDeviceDefinition, LocalReadRequest } from "../../api/callback.js";
import { healthGetters } from "../../api/index.js";
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSetupResult } from "../../api/types.js";
import type { HomeAssistantBatch, HomeAssistantClose, HomeAssistantConnection, HomeAssistantObservation, HomeAssistantOptions, HomeAssistantSocket, HomeAssistantValue } from "./types.js";
/** Explicit semantics supplied by the host. No device-name,unit or device-class inference. */
export type HomeAssistantBindings = Partial<Readonly<Record<Exclude<HealthMetric, "profile" | "events" | "devices">, string>>>;
export type HomeAssistantDeviceOptions<S extends HomeAssistantSocket = HomeAssistantSocket> = Omit<HomeAssistantOptions<S>, "entityIds" | "accessToken" | "signal"> & {
    /** A token/provider can instead be supplied at setup. Providers are re-evaluated once per new connection. */
    readonly accessToken?: HomeAssistantOptions<S>["accessToken"];
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
};
export interface HomeAssistantSetup {
    readonly accessToken?: HomeAssistantOptions["accessToken"];
}
type Routes<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = {
    readonly [K in keyof B]: {
        readonly select: (b: HomeAssistantBatch, c: HomeAssistantConnection<S>) => HomeAssistantValue | undefined;
        readonly start: (c: HomeAssistantConnection<S>) => void;
    };
} & {
    readonly profile: {
        readonly select: (b: HomeAssistantBatch) => HomeAssistantBatch;
        readonly start: (c: HomeAssistantConnection<S>) => void;
    };
    readonly events: {
        readonly select: (b: HomeAssistantBatch) => HomeAssistantBatch;
        readonly start: (c: HomeAssistantConnection<S>) => void;
    };
};
type Base<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = CallbackDeviceDefinition<HomeAssistantSetup, HomeAssistantConnection<S>, HomeAssistantBatch, Routes<B, S>>;
type Cached<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = {
    readonly [K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: LocalReadRequest | undefined, context: HealthOperationContext<HomeAssistantConnection<S>>) => Promise<HealthPayload<HomeAssistantValue, HomeAssistantObservation>>;
};
export type HomeAssistantDeviceDefinition<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = Omit<Base<B, S>, keyof Cached<B, S> | "setup" | "api" | "getProfile" | "getEvents"> & Cached<B, S> & {
    readonly setup: (input: HomeAssistantSetup, context: HealthOperationContext) => Promise<HealthSetupResult<HomeAssistantConnection<S>>>;
    readonly getProfile: (request: LocalReadRequest | undefined, context: HealthOperationContext<HomeAssistantConnection<S>>) => Promise<HealthPayload<HomeAssistantBatch, HomeAssistantBatch>>;
    readonly getEvents: (request: LocalReadRequest | undefined, context: HealthOperationContext<HomeAssistantConnection<S>>) => Promise<HealthPayload<HomeAssistantBatch, HomeAssistantBatch>>;
    readonly api: Base<B, S>["api"] & {
        readonly lastCloseResult: HomeAssistantClose | undefined;
    };
};
/** Few-line common lifecycle/getters/streams;the full native read tools and original socket remain on .api.connection().
 * Getters read the latest selected cache;streams replay that cache once and then emit changes. A replay never asserts a new acquisition.
 * One common reader per session;push-only WebSocket overflow closes instead of silently dropping changes.
 */
export declare function homeAssistantDevice<const B extends HomeAssistantBindings, S extends HomeAssistantSocket = HomeAssistantSocket>(bindings: B, input: HomeAssistantDeviceOptions<S>): HomeAssistantDeviceDefinition<B, S>;
export {};
