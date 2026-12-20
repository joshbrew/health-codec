import type { CallbackDeviceDefinition, LocalReadRequest } from "../../api/callback.js";
import { healthGetters } from "../../api/index.js";
import type { HealthMetric, HealthOperationContext, HealthSetupResult, HealthPayload } from "../../api/types.js";
import type { EsphomeWebEntities, EsphomeWebEntity, EsphomeWebClose } from "./web-types.js";
import type { EsphomeWebState } from "./web-schema.js";
import type { EsphomeWebSetup, EsphomeWebBindings } from "./web-device.js";
import type { EsphomeStreamOptions, EsphomeStreamConnection, EsphomeStreamEvent, EsphomeStreamSnapshot, EsphomeStateEvent } from "./event-types.js";
type MapOf<B> = {
    readonly [K in keyof B]-?: Extract<B[K], EsphomeWebEntity>;
};
type Reading<B extends EsphomeWebEntities, L extends boolean> = EsphomeStreamEvent<B, L> | EsphomeStreamSnapshot<B>;
type Routes<B extends EsphomeWebEntities, F extends typeof fetch, L extends boolean> = {
    readonly [K in keyof B]: {
        readonly select: (r: Reading<B, L>, c: EsphomeStreamConnection<B, F, L>) => EsphomeWebState<B[K]["domain"]> | undefined;
    };
} & {
    readonly events: {
        readonly select: (r: Reading<B, L>) => readonly EsphomeStreamEvent<B, L>[];
    };
    readonly profile: {
        readonly select: (r: Reading<B, L>, c: EsphomeStreamConnection<B, F, L>) => EsphomeStreamSnapshot<B>;
    };
};
type Base<B extends EsphomeWebEntities, F extends typeof fetch, L extends boolean> = CallbackDeviceDefinition<EsphomeWebSetup, EsphomeStreamConnection<B, F, L>, Reading<B, L>, Routes<B, F, L>>;
type Cached<B extends EsphomeWebEntities, F extends typeof fetch, L extends boolean> = {
    readonly [K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: LocalReadRequest | undefined, c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>) => Promise<HealthPayload<EsphomeWebState<B[K]["domain"]>, EsphomeStateEvent<B[K]["domain"], K & string>>>;
};
export type EsphomeEventDeviceDefinition<B extends EsphomeWebEntities, F extends typeof fetch, L extends boolean> = Omit<Base<B, F, L>, keyof Cached<B, F, L> | "setup" | "api" | "getProfile" | "getEvents"> & Cached<B, F, L> & {
    readonly setup: (input: EsphomeWebSetup, c: HealthOperationContext) => Promise<HealthSetupResult<EsphomeStreamConnection<B, F, L>>>;
    readonly getProfile: (request: LocalReadRequest | undefined, c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>) => Promise<HealthPayload<EsphomeStreamSnapshot<B>, EsphomeStreamSnapshot<B>>>;
    readonly getEvents: (request: LocalReadRequest | undefined, c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>) => Promise<HealthPayload<readonly EsphomeStreamEvent<B, L>[], EsphomeStreamSnapshot<B>>>;
    readonly api: Base<B, F, L>["api"] & {
        readonly lastCloseResult: EsphomeWebClose | undefined;
    };
};
export type EsphomeEventDeviceOptions<F extends typeof fetch = typeof fetch, L extends boolean = false> = Omit<EsphomeStreamOptions<F, L>, "signal"> & {
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
};
/** Familiar cached getters and bounded common streams;full native selected state/config/ping/SSE/fetch tools stay on .api.connection(). No GET polling,EventSource auto-retry or native TCP backend is installed. */
export declare function esphomeEventDevice<const B extends EsphomeWebBindings, F extends typeof fetch = typeof fetch, const L extends boolean = false>(bindings: B, input: EsphomeEventDeviceOptions<F, L>): EsphomeEventDeviceDefinition<MapOf<B>, F, L>;
export {};
