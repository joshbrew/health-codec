import type { HaplyDecodeOptions, HaplyRawMessage, HaplyJson } from './types.js';
export { HaplyError } from './error.js';
export declare const fail: (code: 'input' | 'format' | 'capacity' | 'unsupported') => never;
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function limits(input?: HaplyDecodeOptions): {
    maxBytes: number;
    maxValues: number;
    maxDepth: number;
    maxValidationSteps: number;
};
export type Limits = ReturnType<typeof limits>;
export declare function readMessage(input: string | Uint8Array, o: Limits): HaplyRawMessage;
/** Defensive own-data snapshot;never executes input getters,toJSON,iterators or constructors. */
export declare function ownJson(input: unknown, o: Limits): HaplyJson;
/** Native JSON spelling preserves negative zero;wire size is checked independently of copied heap estimates. */
export declare function stringify(value: HaplyJson, o: Limits): string;
export declare function object(v: unknown): Record<string, unknown>;
export declare function identifier(v: unknown): string;
