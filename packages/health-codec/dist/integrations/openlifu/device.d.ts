import { type PullRoute } from "../../api/pull.js";
import { type OpenLifuComponent } from "./types.js";
import { type OpenLifuQueryName, type OpenLifuQueryObservation } from "./queries.js";
import { type OpenLifuOptions, type OpenLifuConnection, type OpenLifuPort, type OpenLifuReply, type OpenLifuReading } from "./client.js";
export interface OpenLifuMapping<C extends OpenLifuComponent> {
    /** Device/module temperature,not body/patient temperature. No automatic sensor sweep. */
    readonly temperature?: C extends "transmitter" ? "core" | "ambient" : "primary" | "secondary";
    /** Raw version or hardware-ID observation,not an authenticated user/device profile. */
    readonly profile?: "version" | "hardwareId";
}
type Query<C extends OpenLifuComponent, M, K extends keyof M> = Extract<K extends "profile" ? M[K] : M[K] extends string ? `${M[K]}Temperature` : never, OpenLifuQueryName<C>>;
export type OpenLifuRoutes<C extends OpenLifuComponent, P extends OpenLifuPort, M> = {
    readonly [K in keyof M]: PullRoute<OpenLifuConnection<C, P>, OpenLifuReading<C>> & {
        read(c: OpenLifuConnection<C, P>): Promise<OpenLifuReply<C, Query<C, M, K>>>;
        select(r: OpenLifuReply<C, Query<C, M, K>>): OpenLifuQueryObservation<C, Query<C, M, K>>;
    };
};
/** Familiar start({})/getTemperature/getProfile with the complete native session on .api.connection().
 * Only explicitly mapped getters are advertised. All other reviewed reads remain on the native query() API.
 * Setup sends no query;stream demand makes one read request per consumer pull,without interval polling.
 * Host pins source/opener/component here;remote setup/getter input cannot retarget a port or enable control writes. */
export declare function openLifuDevice<const C extends OpenLifuComponent, P extends OpenLifuPort, const M extends OpenLifuMapping<NoInfer<C>>>(input: Omit<OpenLifuOptions<C, P>, "signal">, mapping: M): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, OpenLifuConnection<C, P>, OpenLifuReading<C>, OpenLifuRoutes<C, P, M>>;
export {};
