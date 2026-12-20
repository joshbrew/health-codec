import { MrdError, type MrdOptions, type MrdNumericType, type MrdTypedArrays } from "./types.js";
export declare const fail: (code: ConstructorParameters<typeof MrdError>[0]) => never;
export declare const bound: (n: number | undefined, def: number, max: number) => number;
export declare function limits(options: MrdOptions): {
    maxRecordBytes: number;
    maxDecodedBytes: number;
    maxSchemaBytes: number;
    maxStringBytes: number;
    maxValues: number;
    maxChunkBytes: number;
    maxDimensions: number;
    maxDepth: number;
};
export type Limits = ReturnType<typeof limits>;
export type Ref = string | null | readonly (Ref | {
    readonly tag: string;
    readonly type: Ref;
})[] | {
    readonly name?: string;
    readonly typeArguments?: readonly Ref[];
    readonly vector?: {
        readonly items: Ref;
        readonly length?: number;
    };
    readonly map?: {
        readonly keys: Ref;
        readonly values: Ref;
    };
    readonly array?: {
        readonly items: Ref;
        readonly dimensions?: number | readonly {
            readonly name?: string;
            readonly length?: number;
        }[];
    };
};
export interface Definition {
    readonly name: string;
    readonly type?: Ref;
    readonly fields?: readonly {
        readonly name: string;
        readonly type: Ref;
    }[];
    readonly values?: readonly {
        readonly symbol: string;
        readonly value: number;
    }[];
    readonly base?: string;
    readonly typeParameters?: readonly string[];
}
export declare const definitions: Readonly<Record<string, Definition>>;
export type Env = Readonly<Record<string, Ref>>;
export declare const range: Readonly<Record<string, readonly [bigint, bigint]>>;
export declare const numeric: Readonly<Record<MrdNumericType, {
    readonly bytes: number;
    readonly components: 1 | 2;
    readonly ctor: typeof Float32Array | typeof Float64Array | typeof Int8Array | typeof Uint8Array | typeof Int16Array | typeof Uint16Array | typeof Int32Array | typeof Uint32Array | typeof BigInt64Array | typeof BigUint64Array;
}>>;
export declare function substitute(t: Ref, env: Env): Ref;
export declare function argumentsFor(d: Definition, args: readonly Ref[], env: Env): Env;
export declare class Budget {
    readonly limits: Limits;
    values: number;
    bytes: number;
    constructor(limits: Limits);
    add(count: number, bytes?: number): void;
    depth(n: number): void;
    shape(shape: readonly bigint[]): number;
}
/** Flat allocation occurs only after shape/products and the aggregate decoded budget pass. */
export declare function arrayStorage(type: MrdNumericType, count: number, budget: Budget): MrdTypedArrays[MrdNumericType];
export declare const utf8: (bytes: Uint8Array) => string;
