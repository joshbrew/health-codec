import { type AranetModel, type AranetOptions, type AranetConnection } from './types.js';
/** Snapshot config without invoking getters. Prevent credentials/unknown knobs being silently ignored. */
export declare function aranetOptions<M extends AranetModel>(input: AranetOptions<M>): AranetOptions<M>;
/** Owned browser/Capacitor structural GATT session. Explicit model/service/format selection,no scan loop,
 * background read,notification queue,setting write,cloud dependency or silent protocol fallback.
 * A timeout/abort disconnects and fences pending native work;shared ownership is retained until native settlement.
 */
export declare function connectAranet<const M extends AranetModel>(input: AranetOptions<M>): Promise<AranetConnection<M>>;
