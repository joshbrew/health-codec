import { type BiopacClient, type BiopacClientOptions } from "./types.js";
/** One explicit endpoint, one operation at a time. Only caller-driven latest-value requests are paced; there is no background polling.
 * No mutations are present unless allowMutations:true. No operation is invoked automatically or retried after a fault/timeout. */
export declare function createBiopacClient<const Writes extends boolean = false>(options: BiopacClientOptions<Writes>): BiopacClient<Writes>;
