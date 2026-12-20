export type AppKitFeedbackPattern = "generic" | "alignment" | "levelChange";
/** Native scheduling choice,not a duration or completion guarantee. */
export type AppKitPerformanceTime = "default" | "now" | "drawCompleted";
export interface AppKitFeedbackCue {
    readonly pattern: AppKitFeedbackPattern;
    readonly performanceTime: AppKitPerformanceTime;
}
export interface AppKitFeedbackState {
    readonly applicationActive: boolean;
    readonly viewAttached: boolean;
}
export interface AppKitFeedbackCapabilities {
    readonly platform: "macos";
    readonly patterns: readonly AppKitFeedbackPattern[];
    readonly performanceTimes: readonly AppKitPerformanceTime[];
    readonly physicalOutput: "unknown";
    readonly physicalStop: false;
    readonly completion: false;
    readonly requiresHostUserAction: true;
    /** Native-only filter/token API;no asynchronous JSON movement approximation. */ readonly nativeAlignmentFilter: true;
}
export interface AppKitFeedbackOpened {
    readonly session: string;
    readonly capabilities: AppKitFeedbackCapabilities;
    readonly state: AppKitFeedbackState;
}
export interface AppKitFeedbackReceipt extends AppKitFeedbackCue {
    readonly session: string;
    readonly method: "perform";
    readonly accepted: true;
    readonly userActionAuthorized: true;
}
export interface AppKitFeedbackSnapshot {
    readonly session: string;
    readonly state: AppKitFeedbackState;
    readonly alignmentFilterAllocated: boolean;
}
export interface AppKitFeedbackNativeClose {
    readonly session: string;
    readonly released: true;
    readonly releasedAlignmentFilter: boolean;
    readonly outputStop: "unsupported";
}
export interface AppKitFeedbackRequests {
    open: Record<string, never>;
    play: {
        readonly session: string;
        readonly cue: AppKitFeedbackCue;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface AppKitFeedbackResponses {
    open: AppKitFeedbackOpened;
    play: AppKitFeedbackReceipt;
    snapshot: AppKitFeedbackSnapshot;
    close: AppKitFeedbackNativeClose;
}
export interface AppKitFeedbackBridge {
    request<M extends keyof AppKitFeedbackRequests>(method: M, request: AppKitFeedbackRequests[M]): Promise<AppKitFeedbackResponses[M]>;
}
export interface AppKitFeedbackOptions<B extends AppKitFeedbackBridge = AppKitFeedbackBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface AppKitFeedbackClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: AppKitFeedbackNativeClose | "not-opened" | "failed" | "deadline";
}
export interface AppKitFeedbackConnection<B extends AppKitFeedbackBridge = AppKitFeedbackBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: AppKitFeedbackOpened;
    };
    readonly closed: boolean;
    readonly closeResult: AppKitFeedbackClose | undefined;
    profile(): AppKitFeedbackOpened;
    play(cue: AppKitFeedbackCue, signal?: AbortSignal): Promise<AppKitFeedbackReceipt>;
    snapshot(signal?: AbortSignal): Promise<AppKitFeedbackSnapshot>;
    close(): Promise<AppKitFeedbackClose>;
}
export declare class AppKitFeedbackError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", native?: unknown);
}
