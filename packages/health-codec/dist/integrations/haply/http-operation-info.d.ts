import type { HaplyHttpOperation } from './types.js';
/** Static native route facts;unused HTTP tools can be removed from a state-only bundle. */
export declare const haplyHttpOperations: Readonly<Record<HaplyHttpOperation, Readonly<{
    method: string;
    path: string;
    mutates: boolean;
    deprecated: boolean;
}>>>;
