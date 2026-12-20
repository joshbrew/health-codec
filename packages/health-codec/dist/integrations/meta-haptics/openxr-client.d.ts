import type { OpenXrPcmHost, OpenXrPcmOptions, OpenXrPcmConnection, OpenXrPcmBlock } from "./openxr-types.js";
export declare class OpenXrPcmError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported";
    readonly raw?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported", raw?: unknown);
}
export declare const xrFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function captureOpenXrPcmBlock(v: OpenXrPcmBlock): OpenXrPcmBlock;
/** Attach an explicit app-owned native action. No loader discovery, session creation, action binding or output during setup.
 * The host must serialize SDK calls/lifecycle events on its OpenXR owner thread and enforce native expiry.
 * Source-only C++ owner is shipped separately; concrete host extensions remain available on .api.host. */
export declare function connectOpenXrPcm<H extends OpenXrPcmHost>(input: OpenXrPcmOptions<H>, signal?: AbortSignal): Promise<OpenXrPcmConnection<H>>;
