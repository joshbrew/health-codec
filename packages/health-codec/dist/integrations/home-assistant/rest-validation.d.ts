export declare const object: (v: unknown) => Record<string, unknown>;
export declare const text: (v: unknown, max?: number) => string;
export declare const integer: (v: unknown, min: number, max: number) => number;
export declare function fields(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare const entityId: (v: unknown) => string;
export declare function selection(v: unknown, allowed?: ReadonlySet<string>): readonly string[];
export declare function range(start: unknown, end: unknown): {
    start: string;
    end: string;
};
export declare function json(text: string, empty?: boolean): unknown;
export declare function state(v: unknown, history?: boolean): Record<string, unknown>;
export declare function config(v: unknown): unknown;
export declare function services(v: unknown): any[];
