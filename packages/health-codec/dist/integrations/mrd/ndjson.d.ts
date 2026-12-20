import { Budget, type Ref, type Env } from "./shared.js";
/** Lossless Yardl JSON dialect: integer lexemes never pass through Number; Python NaN/Infinity tokens are explicit. Duplicate keys reject. */
export declare function parseLine(text: string, b: Budget): unknown;
export declare function object(value: unknown): Record<string, unknown>;
/** Compare the expected inert schema without evaluating it or rounding any numeric token. Object order is irrelevant, array order is significant. */
export declare function schemaEqual(actual: unknown, expected: unknown): boolean;
export declare function jsonValue(value: unknown, t: Ref, b: Budget, env?: Env, depth?: number): unknown;
