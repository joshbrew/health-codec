import type { OperationOutcome } from "./r4.js";
export declare class FhirError extends Error {
    readonly code: "input" | "closed" | "aborted" | "deadline" | "capacity" | "protocol" | "http" | "origin" | "state" | "unsupported";
    readonly status?: number | undefined;
    readonly outcome?: OperationOutcome | undefined;
    constructor(code: "input" | "closed" | "aborted" | "deadline" | "capacity" | "protocol" | "http" | "origin" | "state" | "unsupported", status?: number | undefined, outcome?: OperationOutcome | undefined);
}
export interface ClinicalRequest {
    readonly signal?: AbortSignal;
}
export interface ClinicalHttpOptions {
    readonly fetch?: typeof globalThis.fetch;
    readonly timeoutMs?: number;
    readonly maxResponseBytes?: number;
    readonly allowHttpLoopback?: boolean;
    /** Default4 active operations, maximum32. Overflow fails before a request/token callback; no hidden queue. */
    readonly maxConcurrentRequests?: number;
}
export declare function boundedInteger(value: number, min: number, max: number): number;
export declare function cleanText(value: unknown, max?: number): string;
export declare function clinicalUrl(input: string, allowHttpLoopback?: boolean): URL;
export declare function jsonObject(value: unknown): Record<string, unknown>;
export declare function clinicalAbortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T>;
/** Shared bounded JSON HTTP; no redirect/cookie/automatic retry or logging. Error messages contain no URL, token or response body. */
export declare function clinicalHttp(options?: ClinicalHttpOptions): Readonly<{
    request(url: URL, init?: RequestInit, request?: ClinicalRequest, authorize?: (signal: AbortSignal) => Promise<string>, prepare?: (signal: AbortSignal) => Promise<Pick<RequestInit, "body">>): Promise<{
        data: Record<string, unknown>;
        rawText: string;
        status: number;
        etag: string | null;
        lastModified: string | null;
    }>;
    close(): void;
}>;
