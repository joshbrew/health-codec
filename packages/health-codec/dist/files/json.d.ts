export type JsonValue = null | boolean | number | string | readonly JsonValue[] | {
    readonly [key: string]: JsonValue;
};
/** Explicit metadata mode retains unsafe lexical JSON integers as native bigint;default readers stay strict. */
export type LosslessJsonValue = null | boolean | number | bigint | string | readonly LosslessJsonValue[] | {
    readonly [key: string]: LosslessJsonValue;
};
export declare function parseBoundedJson(text: string, maxValues: number, maxDepth: number, error: (code: "format" | "capacity") => Error): JsonValue;
export declare function parseBoundedJson(text: string, maxValues: number, maxDepth: number, error: (code: "format" | "capacity") => Error, options: {
    readonly unsafeIntegers: "bigint";
    readonly nonFinite?: "number";
}): LosslessJsonValue;
export declare function parseBoundedJson(text: string, maxValues: number, maxDepth: number, error: (code: "format" | "capacity") => Error, options: {
    readonly nonFinite: "number";
} | {
    readonly unsafeIntegers: "number";
}): JsonValue;
