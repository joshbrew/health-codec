export type EsphomeNativeCode = "input" | "protocol" | "capacity" | "closed" | "deadline" | "transport" | "authentication" | "identity" | "unsupported";
/** Sanitized native protocol failure. No upstream payload,host address or key enters this message. */
export declare class EsphomeNativeError extends Error {
    readonly code: EsphomeNativeCode;
    constructor(code: EsphomeNativeCode);
}
