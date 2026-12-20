export declare const vibratorFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare const vibratorInteger: (v: unknown, min?: number, max?: number) => v is number;
export declare const integer: (v: unknown, min?: number, max?: number) => number;
/** Dense own-data arrays only: no getters, holes, extra properties or caller-owned mutable buffers. */
export declare function vibratorArray<T>(v: unknown, max: number, item: (v: unknown) => T): readonly T[];
export declare function vibratorIds(v: unknown, primitive: boolean): readonly number[];
