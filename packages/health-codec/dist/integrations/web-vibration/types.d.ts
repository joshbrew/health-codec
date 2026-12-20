/** Alternating vibration/pause milliseconds,starting with vibration. Owned calls accept dense arrays or a scalar;no WebIDL coercion. */
export type WebVibrationPattern = number | readonly number[];
export interface WebVibrationRequest {
    readonly pattern: WebVibrationPattern;
}
export interface WebVibrationNavigator {
    vibrate(pattern: WebVibrationPattern): boolean;
    readonly userActivation?: {
        readonly hasBeenActive: boolean;
    };
}
export interface WebVibrationEnvironment<N extends WebVibrationNavigator = Navigator> {
    readonly navigator: N;
    readonly document: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
    readonly events: Pick<EventTarget, "addEventListener" | "removeEventListener">;
}
export interface WebVibrationOptions<N extends WebVibrationNavigator = Navigator> {
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Default current Window's native objects;no global access until connect. Explicit environment is trusted host infrastructure. */ readonly environment?: WebVibrationEnvironment<N>;
    /** Default10,max99. W3C2026 specifies10;the pinned Chromium implementation uses99. Other browsers can truncate differently. */ readonly maxPatternEntries?: number;
    /** Default/max10000 integer milliseconds per requested segment;no silent clamp. */ readonly maxSegmentMs?: number;
    /** Default10000,max60000ms sum of requested entries,including pauses/trailing pause. This is not measured native duration. */ readonly maxTotalMs?: number;
    /** Default1000,max10000ms owned wrapper/reset/close budget. Native vibrate itself is synchronous and cannot be forcibly interrupted. */ readonly settleTimeoutMs?: number;
    /** Default4,max64 outstanding owned calls;no application pattern queue. */ readonly maxPendingPatterns?: number;
}
export interface WebVibrationSource {
    readonly transport: "web-vibration";
    readonly targetUserId: string;
    readonly connectionId: string;
}
export interface WebVibrationProfile {
    readonly source: WebVibrationSource;
    readonly documentVisibility: string;
    /** Presence is not hardware/enabled-state detection. No native completion or amplitude API exists here. */ readonly capabilities: {
        readonly vibrate: true;
        readonly hardwareAvailable: "unknown";
        readonly amplitudeControl: false;
        readonly completionEvents: false;
        readonly stickyActivationObserved?: boolean;
    };
    readonly limits: {
        readonly maxPatternEntries: number;
        readonly maxSegmentMs: number;
        readonly maxTotalMs: number;
        readonly settleTimeoutMs: number;
        readonly maxPendingPatterns: number;
    };
    readonly referenceLimits: {
        readonly w3cPatternEntries: 10;
        readonly chromiumPatternEntries: 99;
        readonly segmentMs: 10000;
    };
}
export interface WebVibrationReceipt {
    readonly operation: "play" | "stop";
    readonly source: WebVibrationSource;
    readonly request?: WebVibrationRequest;
    /** Verbatim synchronous native boolean,not measured physical output/completion. */ readonly result: boolean;
    readonly raw: boolean;
}
export interface WebVibrationClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    /** Boolean is the native vibrate(0) receipt;true does not measure physical stop. */ readonly reset: boolean | "not-needed" | "failed" | "deadline";
}
export declare class WebVibrationError extends Error {
    readonly code: "input" | "unavailable" | "unsupported" | "identity" | "busy" | "closed" | "aborted" | "deadline" | "native";
    constructor(code: "input" | "unavailable" | "unsupported" | "identity" | "busy" | "closed" | "aborted" | "deadline" | "native", cause?: unknown);
}
export interface WebVibrationConnection<N extends WebVibrationNavigator = Navigator> {
    readonly closed: boolean;
    readonly source: WebVibrationSource;
    readonly closeResult: WebVibrationClose | undefined;
    /** Original navigator and its full concrete host type. Direct calls bypass owned limits/lifecycle and common authorization. */ readonly api: {
        readonly navigator: N;
    };
    profile(): WebVibrationProfile;
    /** Dispatches native vibrate synchronously before the first await;the returned promise wraps its boolean only. */ play(request: WebVibrationRequest, signal?: AbortSignal): Promise<WebVibrationReceipt>;
    /** Explicit captured native vibrate(0),not an effect-completion wait. */ stop(signal?: AbortSignal): Promise<WebVibrationReceipt>;
    close(): Promise<WebVibrationClose>;
    stats(): Readonly<{
        closed: boolean;
        pendingNativeRequests: number;
        pendingWaiters: number;
        ownedEffectMayBeActive: boolean;
    }>;
}
