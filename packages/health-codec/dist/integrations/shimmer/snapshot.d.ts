import type { ShimmerValue } from "./types.js";
export declare class ShimmerError extends Error {
    readonly code: "invalid-output" | "identity-changed" | "untrusted-schema" | "sdk-reused" | "capacity" | "closed" | "aborted" | "busy" | "source-error";
    constructor(code: "invalid-output" | "identity-changed" | "untrusted-schema" | "sdk-reused" | "capacity" | "closed" | "aborted" | "busy" | "source-error");
}
export declare const invalid: () => never;
export declare const text: (v: unknown) => v is string;
export declare const integer: (v: unknown, min: number, max: number) => v is number;
/** Copies only own data properties, without invoking getters, to remove ObjectCluster's class prototype.
 * Counts input nodes before recursion and bytes before allocation; supports documented SDK byte arrays.
 */
export declare function snapshot(value: unknown, limit: number, allowRootClass?: boolean): {
    value: ShimmerValue;
    bytes: number;
};
