import { healthGetters } from "../../api/index.js";
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSetupResult } from "../../api/types.js";
import type { EsphomeWebEntity, EsphomeWebEntities, EsphomeWebClient, EsphomeWebOptions, EsphomeWebRequest, EsphomeWebRaw, EsphomeWebResult, EsphomeWebAuthorization, EsphomeWebClose } from "./web-types.js";
import type { EsphomeWebState } from "./web-schema.js";
export type EsphomeWebBindings = Partial<Readonly<Record<Exclude<HealthMetric, "profile" | "events" | "devices">, EsphomeWebEntity>>>;
export interface EsphomeWebSetup {
    readonly authorization?: EsphomeWebAuthorization;
    /** False yields setup guidance without connecting. Clear it after web_server is enabled;this does not flash firmware. */ readonly webServerReady?: boolean;
}
export interface EsphomeWebSession<B extends EsphomeWebEntities, F extends typeof fetch> {
    readonly client: EsphomeWebClient<B, F>;
    readonly closed: boolean;
    close(): Promise<EsphomeWebClose>;
}
type EntitiesOf<B> = {
    readonly [K in keyof B]-?: Extract<B[K], EsphomeWebEntity>;
};
type Profile<B extends EsphomeWebEntities> = {
    readonly [K in keyof B]: EsphomeWebResult<B[K]["domain"]>;
};
export type EsphomeWebDeviceDefinition<B extends EsphomeWebEntities, F extends typeof fetch> = {
    readonly id: "esphome-web";
    readonly transport: "http";
    readonly setup: (input: EsphomeWebSetup, context: HealthOperationContext) => Promise<HealthSetupResult<EsphomeWebSession<B, F>>>;
    readonly disconnect: (context: HealthOperationContext<EsphomeWebSession<B, F>>) => Promise<void>;
    readonly getProfile: (request: EsphomeWebRequest | undefined, context: HealthOperationContext<EsphomeWebSession<B, F>>) => Promise<HealthPayload<Profile<B>, Profile<B>>>;
    readonly api: {
        connection(): EsphomeWebSession<B, F>;
        readonly lastCloseResult: EsphomeWebClose | undefined;
    };
} & {
    readonly [K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (request: EsphomeWebRequest | undefined, context: HealthOperationContext<EsphomeWebSession<B, F>>) => Promise<HealthPayload<EsphomeWebState<B[K]["domain"]>, EsphomeWebRaw>>;
};
/** One canonical common setup/getters/profile/disconnect workflow. Native chosen-domain tools/fetch remain on .api.connection().client;no polling stream is invented. */
export declare function esphomeWebDevice<const B extends EsphomeWebBindings, F extends typeof fetch = typeof fetch>(bindings: B, input: Omit<EsphomeWebOptions<F>, "signal">): EsphomeWebDeviceDefinition<EntitiesOf<B>, F>;
export {};
