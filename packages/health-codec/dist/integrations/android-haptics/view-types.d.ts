import type { AndroidViewFeedbackType } from "./view-catalog.js";
export type { AndroidViewFeedbackType } from "./view-catalog.js";
export interface AndroidViewFeedbackConstant {
    readonly name: AndroidViewFeedbackType;
    readonly id: number;
    readonly minSdk: number;
}
export interface AndroidViewFeedbackCue {
    /** Exact Android HapticFeedbackConstants symbol. SDK aliases retain their native names. */
    readonly type: AndroidViewFeedbackType;
    /** Native bits:1 IGNORE_VIEW_SETTING,2 deprecated/privileged IGNORE_GLOBAL_SETTING. Default0.
     * Native host policy must explicitly authorize each cue and its flags;this does not bypass OS policy. */
    readonly flags?: 0 | 1 | 2 | 3;
}
export interface AndroidViewFeedbackState {
    readonly hostActive: boolean;
    readonly viewAttached: boolean;
    readonly shown: boolean;
    readonly windowVisible: boolean;
    readonly windowFocused: boolean;
    readonly hapticFeedbackEnabled: boolean;
}
export interface AndroidViewFeedbackCapabilities {
    readonly platform: "android";
    /** PackageManager.FEATURE_WATCH,not a certification or a particular watch OS/model. */
    readonly watchDevice: boolean;
    readonly sdkInt: number;
    /** Constants available by SDK level,not a per-effect hardware support query. */
    readonly constants: readonly AndroidViewFeedbackConstant[];
    readonly physicalOutput: "unknown";
    readonly physicalStop: false;
    readonly completion: false;
    readonly requiresHostUserAction: true;
    readonly maxPendingRequests: 16;
    readonly maximumFutureDeadlineMs: 60000;
}
export interface AndroidViewFeedbackOpened {
    readonly session: string;
    readonly capabilities: AndroidViewFeedbackCapabilities;
    readonly state: AndroidViewFeedbackState;
    /** Native System.currentTimeMillis(),not physical cue onset. */ readonly nativeTimeMs: number;
}
export interface AndroidViewFeedbackReceipt {
    readonly session: string;
    readonly type: AndroidViewFeedbackType;
    readonly id: number;
    readonly flags: 0 | 1 | 2 | 3;
    readonly method: "performHapticFeedback";
    /** Original SDK return value,false is a valid declined request,not an exception or completion. */
    readonly performed: boolean;
    readonly userActionAuthorized: true;
    readonly nativeTimeMs: number;
}
export interface AndroidViewFeedbackSnapshot {
    readonly session: string;
    readonly state: AndroidViewFeedbackState;
    readonly nativeTimeMs: number;
    /** SystemClock.elapsedRealtime():monotonic ms including deep sleep,not UTC. */ readonly uptimeMs: number;
}
export interface AndroidViewFeedbackNativeClose {
    readonly session: string;
    readonly released: true;
    readonly outputStop: "unsupported";
}
export interface AndroidViewFeedbackRequests {
    open: Record<string, never>;
    play: {
        readonly session: string;
        readonly cue: AndroidViewFeedbackCue;
        readonly expiresAtMs: number;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface AndroidViewFeedbackResponses {
    open: AndroidViewFeedbackOpened;
    play: AndroidViewFeedbackReceipt;
    snapshot: AndroidViewFeedbackSnapshot;
    close: AndroidViewFeedbackNativeClose;
}
export interface AndroidViewFeedbackBridge {
    /** Optional lifetime from an explicitly attached transport;closure aborts its device owner. */
    readonly signal?: AbortSignal;
    request<M extends keyof AndroidViewFeedbackRequests>(method: M, request: AndroidViewFeedbackRequests[M]): Promise<AndroidViewFeedbackResponses[M]>;
}
/** Envelope from the optional Java host. Native exception identity and policy code are retained. */
export type AndroidViewFeedbackEnvelope<T> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly error: {
        readonly domain: string;
        readonly code: number;
        readonly className: string;
        readonly description: string;
    };
};
/** Inject an authenticated,frame-scoped native transport. No global lookup or implicit WebView interface. */
export interface AndroidViewFeedbackHost {
    readonly signal?: AbortSignal;
    request(method: string, request: unknown): Promise<unknown>;
}
export interface AndroidViewFeedbackOptions<B extends AndroidViewFeedbackBridge = AndroidViewFeedbackBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Defaults Date.now. Remote transports must supply a receiver-compatible Unix-ms clock explicitly. */ readonly clock?: () => number;
}
export interface AndroidViewFeedbackClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: AndroidViewFeedbackNativeClose | "not-opened" | "failed" | "deadline";
}
export interface AndroidViewFeedbackConnection<B extends AndroidViewFeedbackBridge = AndroidViewFeedbackBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: AndroidViewFeedbackOpened;
    };
    readonly closed: boolean;
    readonly closeResult: AndroidViewFeedbackClose | undefined;
    profile(): AndroidViewFeedbackOpened;
    play(cue: AndroidViewFeedbackCue, signal?: AbortSignal): Promise<AndroidViewFeedbackReceipt>;
    snapshot(signal?: AbortSignal): Promise<AndroidViewFeedbackSnapshot>;
    close(): Promise<AndroidViewFeedbackClose>;
}
export declare class AndroidViewFeedbackError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", native?: unknown);
}
