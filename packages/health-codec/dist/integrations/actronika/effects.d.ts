import type { ActronikaConnection } from './device-types.js';
import type { ActronikaEffectSdk, ActronikaEffectOptions, ActronikaEffectController, ActronikaEffectFailure } from './effect-types.js';
export declare class ActronikaEffectError extends Error {
    readonly code: ActronikaEffectFailure;
    readonly nativeStatus?: number | undefined;
    constructor(code: ActronikaEffectFailure, nativeStatus?: number | undefined);
}
/** Optional finite policy over explicitly supplied synchronous tools. No SDK is loaded and no native function is called at construction. */
export declare function createActronikaEffectController<S extends ActronikaEffectSdk, C extends ActronikaConnection>(options: ActronikaEffectOptions<S, C>): ActronikaEffectController<S, C>;
