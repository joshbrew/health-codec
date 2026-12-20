import type { EsphomeWebEntities, EsphomeWebEntity } from "./web-types.js";
export declare function object(v: unknown): Record<string, unknown>;
export declare function text(v: unknown, max?: number): string;
export declare function fields(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function integer(v: unknown, min: number, max: number): number;
export declare function esphomeWebEntityId(spec: EsphomeWebEntity): string;
export declare function selectors<E extends EsphomeWebEntities>(input: E): Readonly<E>;
export declare function baseUrl(input: string, allow?: boolean): string;
export declare function parse(text: string): {
    value: Record<string, unknown>;
    retainedBytes: number;
};
export declare function validateEsphomeWebState(value: unknown, spec: EsphomeWebEntity): Record<string, unknown>;
