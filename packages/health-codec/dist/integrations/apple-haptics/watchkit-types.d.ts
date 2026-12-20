/** Native semantic cues. `stop` is a named cue,not a cancellation command. */
export type WatchKitHapticType = "notification" | "directionUp" | "directionDown" | "success" | "failure" | "retry" | "start" | "stop" | "click" | "navigationGenericManeuver" | "navigationLeftTurn" | "navigationRightTurn" | "underwaterDepthPrompt" | "underwaterDepthCriticalPrompt";
export interface WatchKitFeedbackState {
    readonly applicationState: "active" | "inactive" | "background" | "unknown";
    /** Host policy must confirm an active workout and required background modes;no workout is started here. */
    readonly backgroundWorkoutAllowed: boolean;
    readonly heartRateCollectionActive: boolean;
    readonly heartRateInterruptionAllowed: boolean;
}
export interface WatchKitFeedbackCapabilities {
    readonly platform: "watchos";
    readonly cueTypes: readonly WatchKitHapticType[];
    readonly physicalOutput: "unknown";
    readonly physicalStop: false;
    readonly completion: false;
    readonly heartRatePolicy: "block-while-collecting" | "host-allows-interruption";
    /** Native host pacing,default100ms. Excess cues fail;there is no hidden output queue. */
    readonly minimumIntervalMs: number;
    /** Receiver accepts deadlines at most60000ms into its own wall clock. */
    readonly maximumFutureDeadlineMs: 60000;
}
export interface WatchKitFeedbackOpened {
    readonly session: string;
    readonly capabilities: WatchKitFeedbackCapabilities;
    readonly state: WatchKitFeedbackState;
    /** Receiver's native wall-clock milliseconds since Unix epoch;not a sensor clock mapping. */ readonly nativeTimeMs: number;
}
export interface WatchKitFeedbackCue {
    readonly type: WatchKitHapticType;
}
export interface WatchKitFeedbackReceipt {
    readonly session: string;
    readonly type: WatchKitHapticType;
    readonly accepted: true;
    readonly method: "play";
    readonly state: WatchKitFeedbackState;
    readonly nativeTimeMs: number;
}
export interface WatchKitFeedbackSnapshot {
    readonly session: string;
    readonly state: WatchKitFeedbackState;
    readonly nativeTimeMs: number;
    /** Native ProcessInfo uptime milliseconds. No cross-device/UTC conversion is implied. */ readonly uptimeMs: number;
    readonly lastCueUptimeMs?: number;
}
export interface WatchKitFeedbackNativeClose {
    readonly session: string;
    readonly released: true;
    readonly outputStop: "unsupported";
}
export interface WatchKitFeedbackRequests {
    open: Record<string, never>;
    play: {
        readonly session: string;
        readonly type: WatchKitHapticType;
        /** Sender wall-clock deadline;receiver rechecks before playing. Clock skew can cause early/late rejection. */ readonly expiresAtMs: number;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface WatchKitFeedbackResponses {
    open: WatchKitFeedbackOpened;
    play: WatchKitFeedbackReceipt;
    snapshot: WatchKitFeedbackSnapshot;
    close: WatchKitFeedbackNativeClose;
}
/** Native host/counterpart request API;no browser engine exists on Apple Watch. */
export interface WatchKitFeedbackBridge {
    request<M extends keyof WatchKitFeedbackRequests>(method: M, request: WatchKitFeedbackRequests[M]): Promise<WatchKitFeedbackResponses[M]>;
}
export interface WatchKitFeedbackOptions<B extends WatchKitFeedbackBridge = WatchKitFeedbackBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default Date.now. Unix-ms source for receiver-expiry checks;does not cancel dispatched native work. */
    readonly clock?: () => number;
}
export interface WatchKitFeedbackClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: WatchKitFeedbackNativeClose | "not-opened" | "failed" | "deadline";
}
export interface WatchKitFeedbackConnection<B extends WatchKitFeedbackBridge = WatchKitFeedbackBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: WatchKitFeedbackOpened;
    };
    readonly closed: boolean;
    readonly closeResult: WatchKitFeedbackClose | undefined;
    profile(): WatchKitFeedbackOpened;
    play(cue: WatchKitFeedbackCue, signal?: AbortSignal): Promise<WatchKitFeedbackReceipt>;
    snapshot(signal?: AbortSignal): Promise<WatchKitFeedbackSnapshot>;
    close(): Promise<WatchKitFeedbackClose>;
}
export declare class WatchKitFeedbackError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", native?: unknown);
}
