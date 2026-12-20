/** Raw XrResult is signed int32. Positive values are retained, not coerced into success. */
export interface OpenXrPcmResult {
    readonly xrResult: number;
}
export interface OpenXrPcmRate extends OpenXrPcmResult {
    /** Native float Hz, including zero when no compatible bound device is available. */
    readonly sampleRate: number;
}
export interface OpenXrPcmOpened {
    /** Opaque native-owner token, not an OpenXR pointer or a cloud credential. */
    readonly session: string;
    readonly extensionEnabled: true;
    /** App-selected action/subaction identity. Never an automatic left/right guess. */
    readonly binding: string;
    /** Raw XrSessionState numeric value; output requires FOCUSED (5). */
    readonly state: number;
}
export interface OpenXrPcmBlock {
    /** Owned float32 snapshot sent to the host. 1..4000 finite signed samples in [-1,1]. */
    readonly samples: Float32Array;
    /** Finite positive float Hz; the runtime can resample. No automatic rate conversion. */
    readonly sampleRate: number;
    /** False replaces existing feedback; true appends. Never inferred or silently retried. */
    readonly append: boolean;
}
export interface OpenXrPcmSubmitted extends OpenXrPcmResult {
    /** Runtime output before xrApplyHapticFeedback returns. Zero and partial consumption are valid. */
    readonly samplesConsumed: number;
}
export interface OpenXrPcmNativeClose {
    readonly released: boolean;
    readonly possibleOutput: boolean;
    /** Null when no native stop was needed. A nonzero result cannot prove successful stop. */
    readonly stopResult: number | null;
}
export interface OpenXrPcmHost {
    /** Forward actual lifecycle loss; connection abort initiates owned cleanup. Native host also gates output. */
    readonly signal?: AbortSignal;
    open(): Promise<OpenXrPcmOpened>;
    getDeviceSampleRate(session: string): Promise<OpenXrPcmRate>;
    submit(session: string, block: OpenXrPcmBlock, expiresAtMs: number): Promise<OpenXrPcmSubmitted>;
    stop(session: string): Promise<OpenXrPcmResult>;
    close(session: string): Promise<OpenXrPcmNativeClose>;
}
export interface OpenXrPcmOptions<H extends OpenXrPcmHost = OpenXrPcmHost> {
    readonly host: H;
    readonly signal?: AbortSignal;
    /** 1..60000ms; default 5000. Expiry must be checked again on the native owner thread. */
    readonly requestTimeoutMs?: number;
    /** 1..60000ms; default 2000. Failed/late cleanup quarantines ownership. */
    readonly closeTimeoutMs?: number;
    /** Unix epoch milliseconds, shared with native submission expiry; default Date.now. */
    readonly clock?: () => number;
}
export interface OpenXrPcmClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: OpenXrPcmNativeClose | "not-opened" | "failed" | "deadline";
}
export interface OpenXrPcmConnection<H extends OpenXrPcmHost = OpenXrPcmHost> {
    readonly api: {
        readonly host: H;
        readonly opened: OpenXrPcmOpened;
        readonly lastNativeClose: OpenXrPcmNativeClose | undefined;
    };
    readonly closed: boolean;
    readonly closeResult: OpenXrPcmClose | undefined;
    /** Native rate query; zero is preserved rather than replaced by a guessed controller rate. */
    getDeviceSampleRate(signal?: AbortSignal): Promise<OpenXrPcmRate>;
    /** One bounded submission; receipt means accepted into runtime, not physically played. */
    submit(block: OpenXrPcmBlock, signal?: AbortSignal): Promise<OpenXrPcmSubmitted>;
    stop(signal?: AbortSignal): Promise<OpenXrPcmResult>;
    close(): Promise<OpenXrPcmClose>;
}
/** Request/response object tree for existing worker, native-view, HTTP or socket dispatchers.
 * Transport must preserve float32 arrays (or explicitly reconstruct them at its native boundary).
 * Authentication, token scoping, bounded admission and close revocation belong to that dispatcher. */
export interface OpenXrPcmRequests {
    readonly open: Record<string, never>;
    readonly getDeviceSampleRate: {
        readonly session: string;
    };
    readonly submit: {
        readonly session: string;
        readonly block: OpenXrPcmBlock;
        readonly expiresAtMs: number;
    };
    readonly stop: {
        readonly session: string;
    };
    readonly close: {
        readonly session: string;
    };
}
export interface OpenXrPcmReplies {
    readonly open: OpenXrPcmOpened;
    readonly getDeviceSampleRate: OpenXrPcmRate;
    readonly submit: OpenXrPcmSubmitted;
    readonly stop: OpenXrPcmResult;
    readonly close: OpenXrPcmNativeClose;
}
export interface OpenXrPcmRpc {
    readonly signal?: AbortSignal;
    request<M extends keyof OpenXrPcmRequests>(method: M, input: OpenXrPcmRequests[M]): Promise<OpenXrPcmReplies[M]>;
}
