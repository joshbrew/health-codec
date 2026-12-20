import type { Json, CloudRatePolicy } from '../../../cloud/types.js';
/** Bounded native JSON copy. Rejects executable/accessor values before serialization;no schema payload is loaded. */
export declare function json(input: unknown): Json;
export declare function ratePolicy(input: CloudRatePolicy): CloudRatePolicy;
