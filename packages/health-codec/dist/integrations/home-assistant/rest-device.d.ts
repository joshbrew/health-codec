import { healthGetters } from "../../api/index.js";
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSetupResult } from "../../api/types.js";
import type { HomeAssistantState, HomeAssistantConfig } from "./types.js";
import type { HomeAssistantRestOptions, HomeAssistantRestClient, HomeAssistantRestClose, HomeAssistantHistoryQuery, HomeAssistantHistoryRow, HomeAssistantRestRaw, HomeAssistantRequest, HomeAssistantRange, HomeAssistantLogbookEntry } from "./rest-types.js";
export type HomeAssistantRestBindings = Partial<Readonly<Record<Exclude<HealthMetric, "events" | "profile" | "devices">, string>>>;
export type HomeAssistantRestDeviceOptions<F extends typeof fetch = typeof fetch> = Omit<HomeAssistantRestOptions<F>, "entityIds" | "accessToken" | "signal"> & {
    readonly accessToken?: HomeAssistantRestOptions["accessToken"];
};
export interface HomeAssistantRestSetup {
    readonly accessToken?: HomeAssistantRestOptions["accessToken"];
}
export type HomeAssistantRestReadRequest = HomeAssistantRequest & ({
    readonly mode?: "current";
} | ({
    readonly mode: "history";
} & Omit<HomeAssistantHistoryQuery<boolean>, "entityIds">));
export type HomeAssistantRestSelection = {
    readonly kind: "current";
    readonly entityId: string;
    readonly record: HomeAssistantState;
} | {
    readonly kind: "history";
    readonly entityId: string;
    readonly records: readonly HomeAssistantHistoryRow<boolean>[];
};
export interface HomeAssistantRestSession<F extends typeof fetch = typeof fetch> {
    readonly client: HomeAssistantRestClient<F>;
    readonly closed: boolean;
    close(): Promise<HomeAssistantRestClose>;
}
type Readers<B extends HomeAssistantRestBindings, F extends typeof fetch> = {
    readonly [K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: HomeAssistantRestReadRequest | undefined, context: HealthOperationContext<HomeAssistantRestSession<F>>) => Promise<HealthPayload<HomeAssistantRestSelection, HomeAssistantRestRaw<HomeAssistantState | readonly (readonly HomeAssistantHistoryRow<boolean>[])[]>>>;
};
export type HomeAssistantRestDeviceDefinition<B extends HomeAssistantRestBindings, F extends typeof fetch> = Readers<B, F> & {
    readonly id: "home-assistant-rest";
    readonly transport: "http";
    readonly setup: (input: HomeAssistantRestSetup, context: HealthOperationContext) => Promise<HealthSetupResult<HomeAssistantRestSession<F>>>;
    readonly disconnect: (context: HealthOperationContext<HomeAssistantRestSession<F>>) => Promise<void>;
    readonly getProfile: (request: HomeAssistantRequest | undefined, context: HealthOperationContext<HomeAssistantRestSession<F>>) => Promise<HealthPayload<HomeAssistantConfig, HomeAssistantRestRaw<HomeAssistantConfig>>>;
    readonly getEvents: (request: HomeAssistantRange, context: HealthOperationContext<HomeAssistantRestSession<F>>) => Promise<HealthPayload<readonly HomeAssistantLogbookEntry[], HomeAssistantRestRaw<readonly HomeAssistantLogbookEntry[]>>>;
    readonly api: {
        connection(): HomeAssistantRestSession<F>;
        readonly lastCloseResult: HomeAssistantRestClose | undefined;
    };
};
/** Demand-driven current/history common getters. No repeated polling stream or WebSocket dependency is advertised. */
export declare function homeAssistantRestDevice<const B extends HomeAssistantRestBindings, F extends typeof fetch = typeof fetch>(bindings: B, input: HomeAssistantRestDeviceOptions<F>): HomeAssistantRestDeviceDefinition<B, F>;
export {};
