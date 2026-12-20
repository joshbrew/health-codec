import type { EsphomeWebEntities } from "./web-types.js";
import type { EsphomeStreamOptions, EsphomeStreamCallbacks, EsphomeStreamConnection } from "./event-types.js";
export declare const eventOptionKeys: string[];
/** Own one fetch/SSE session;ready means an initial native configuration was received,not that every selected entity exists. No native EventSource/reconnect/poller/server is loaded. */
export declare function connectEsphomeEvents<const Entities extends EsphomeWebEntities, F extends typeof fetch = typeof fetch, const L extends boolean = false>(entities: Entities, input: EsphomeStreamOptions<F, L>, callbacks?: EsphomeStreamCallbacks<Entities, L>): Promise<EsphomeStreamConnection<Entities, F, L>>;
