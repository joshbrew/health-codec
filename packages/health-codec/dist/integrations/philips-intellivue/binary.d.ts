export declare function fields(input: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function integer(n: unknown, min: number, max: number): number;
export declare class Cursor {
    readonly bytes: Uint8Array;
    readonly budget: {
        remaining: number;
    };
    at: number;
    readonly end: number;
    constructor(bytes: Uint8Array, start: number, end: number, budget: {
        remaining: number;
    });
    take(n: number): Uint8Array<ArrayBufferLike>;
    u8(): number;
    u16(): number;
    u32(): number;
    child(n: number): Cursor;
    done(): void;
    list<T>(minimum: number, parse: (c: Cursor) => T): readonly T[];
}
export declare const absolute: (c: Cursor) => Readonly<{
    rawBcd: Uint8Array<ArrayBufferLike>;
    invalid: boolean;
}>;
export declare const object: (c: Cursor) => Readonly<{
    objectClass: number;
    contextId: number;
    handle: number;
}>;
