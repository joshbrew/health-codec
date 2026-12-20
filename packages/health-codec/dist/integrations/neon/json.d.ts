import { type NeonJson, type NeonObject } from './models.js';
/** Bounded independent JSON parser. Unsafe integer literals become bigint; duplicate keys fail rather than changing identity/timing silently. */
export declare function parseNeonJson(source: string): NeonJson;
/** No toJSON/accessor execution; bigint is written as an exact numeric literal accepted by the vendor API. */
export declare function stringifyNeonJson(input: unknown): string;
export declare function neonObject(value: unknown): asserts value is NeonObject;
