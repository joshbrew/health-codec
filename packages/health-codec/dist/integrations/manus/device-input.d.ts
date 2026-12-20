export declare class ManusDeviceError extends Error {
    readonly code: "input" | "busy" | "aborted" | "deadline" | "closed" | "source" | "format" | "capacity" | "identity" | "version" | "unsupported" | "superseded";
    constructor(code: "input" | "busy" | "aborted" | "deadline" | "closed" | "source" | "format" | "capacity" | "identity" | "version" | "unsupported" | "superseded");
}
export declare const error: (code: ManusDeviceError["code"]) => never;
export declare const fields: (input: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare const number: (v: unknown, lo: number, hi: number) => number;
/** Internal bounded call. Host cancellation must be honored;late results are observed and never delivered.
 * A failed in-flight operation ends this bridge lifetime rather than allowing a second reader to race it.
 */
export declare function bounded<T>(fn: (signal: AbortSignal) => Promise<T>, signal: AbortSignal | undefined, ms: number): Promise<T>;
