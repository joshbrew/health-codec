import { type AtellicaOptions, type AtellicaConnection, type AtellicaBatch } from "./client.js";
/** One ordered laboratory-report reader. getEvents/stream('events') yields each complete typed H...L message once.
 * Select every desired result/QC/comment from this same message with atellicaResults;no per-assay polling or hidden replay caches.
 * Full connection/stats/close report remain under .api;source,port,mode and policy are pinned by the host factory.
 */
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type AtellicaDeviceOptions = WithoutSignal<AtellicaOptions>;
export declare function atellicaDevice(input: AtellicaDeviceOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, AtellicaConnection, AtellicaBatch, {
    events: {
        read: (c: AtellicaConnection) => Promise<AtellicaBatch>;
        select: (b: AtellicaBatch) => AtellicaBatch["message"];
    };
}>;
export {};
