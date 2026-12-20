/** The byte snapshot is bounded and optional; no malformed record is silently changed into a device sample. */
export declare class WeartError extends Error {
    readonly code: "input" | "format" | "capacity" | "truncated" | "closed";
    readonly rawBytes?: Uint8Array | undefined;
    constructor(code: "input" | "format" | "capacity" | "truncated" | "closed", rawBytes?: Uint8Array | undefined);
}
