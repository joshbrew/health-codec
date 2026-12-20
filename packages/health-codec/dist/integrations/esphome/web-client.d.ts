import type { EsphomeWebOptions, EsphomeWebEntities, EsphomeWebClient } from "./web-types.js";
export declare const webOptionKeys: string[];
/** Explicit Basic header helper,not auth discovery or a fallback from Digest/Noise. Credentials are never put in URLs or samples. */
export declare function esphomeWebBasicAuthorization(username: string, password: string): string;
/** Current entity-name web format only. Native TCP/Noise,MQTT and SSE are separate routes;no runtime or connection is created here. */
export declare function createEsphomeWebClient<const Entities extends EsphomeWebEntities, F extends typeof fetch = typeof fetch>(entities: Entities, input: EsphomeWebOptions<F>): EsphomeWebClient<Entities, F>;
