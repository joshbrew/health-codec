export type UIKitImpactStyle = "light" | "medium" | "heavy" | "soft" | "rigid";
export type UIKitNotificationType = "success" | "warning" | "error";
/** UIKit points in the host-bound UIView's coordinate system, not CSS pixels or screen pixels. */
export interface UIKitFeedbackPoint {
    readonly x: number;
    readonly y: number;
}
export type UIKitFeedbackGenerator = {
    readonly kind: "impact";
    readonly style: UIKitImpactStyle;
} | {
    readonly kind: "notification" | "selection" | "canvas";
};
export type UIKitFeedbackCue = {
    readonly kind: "impact";
    readonly style: UIKitImpactStyle;
    /** Native normalized 0..1, including zero. Omitted selects the native overload without intensity. */ readonly intensity?: number;
    readonly at?: UIKitFeedbackPoint;
} | {
    readonly kind: "notification";
    readonly type: UIKitNotificationType;
    readonly at?: UIKitFeedbackPoint;
} | {
    readonly kind: "selection";
    readonly at?: UIKitFeedbackPoint;
} | {
    readonly kind: "canvas";
    readonly event: "alignment" | "pathCompleted";
    readonly at: UIKitFeedbackPoint;
};
export interface UIKitFeedbackCapabilities {
    readonly platform: "ios" | "mac-catalyst";
    /** API availability and view binding only. No actuator/settings/Apple Pencil detection claim. */
    readonly viewBound: boolean;
    readonly location: boolean;
    readonly canvas: boolean;
    readonly impactStyles: readonly UIKitImpactStyle[];
    readonly notificationTypes: readonly UIKitNotificationType[];
    readonly physicalOutput: "unknown";
    readonly physicalStop: false;
    readonly completion: false;
    readonly maxGenerators: number;
}
export interface UIKitFeedbackOpened {
    readonly session: string;
    readonly capabilities: UIKitFeedbackCapabilities;
}
export interface UIKitFeedbackReceipt {
    readonly session: string;
    /** The native method returned;not measured or completed feedback. */ readonly accepted: true;
    readonly method: "prepare" | "impactOccurred" | "notificationOccurred" | "selectionChanged" | "alignmentOccurred" | "pathCompleted" | "release";
    readonly generators: number;
}
export interface UIKitFeedbackSnapshot {
    readonly session: string;
    readonly generators: number;
    readonly generatorKeys: readonly string[];
}
export interface UIKitFeedbackNativeClose {
    readonly session: string;
    readonly releasedGenerators: number;
    readonly released: true;
    /** UIKit has no physical cancellation API. */ readonly outputStop: "unsupported";
}
export interface UIKitFeedbackRequests {
    open: Record<string, never>;
    prepare: {
        readonly session: string;
        readonly generator: UIKitFeedbackGenerator;
    };
    play: {
        readonly session: string;
        readonly cue: UIKitFeedbackCue;
    };
    release: {
        readonly session: string;
        readonly generator: UIKitFeedbackGenerator;
    };
    snapshot: {
        readonly session: string;
    };
    close: {
        readonly session: string;
    };
}
export interface UIKitFeedbackResponses {
    open: UIKitFeedbackOpened;
    prepare: UIKitFeedbackReceipt;
    play: UIKitFeedbackReceipt;
    release: UIKitFeedbackReceipt;
    snapshot: UIKitFeedbackSnapshot;
    close: UIKitFeedbackNativeClose;
}
/** Host bridge. Full concrete extensions remain on .api.bridge. No polling or native callback fiction. */
export interface UIKitFeedbackBridge {
    request<M extends keyof UIKitFeedbackRequests>(method: M, request: UIKitFeedbackRequests[M]): Promise<UIKitFeedbackResponses[M]>;
}
export interface UIKitFeedbackOptions<B extends UIKitFeedbackBridge = UIKitFeedbackBridge> {
    readonly bridge: B;
    readonly signal?: AbortSignal;
    /** Default 5000ms. A timed out request closes and keeps its lease until native work settles. */
    readonly requestTimeoutMs?: number;
    /** Default 2000ms. This bounds waiting,not physical cue duration. */
    readonly closeTimeoutMs?: number;
}
export interface UIKitFeedbackClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: UIKitFeedbackNativeClose | "not-opened" | "failed" | "deadline";
}
export interface UIKitFeedbackConnection<B extends UIKitFeedbackBridge = UIKitFeedbackBridge> {
    readonly api: {
        readonly bridge: B;
        readonly opened: UIKitFeedbackOpened;
    };
    readonly closed: boolean;
    readonly closeResult: UIKitFeedbackClose | undefined;
    profile(): UIKitFeedbackOpened;
    /** Warm the selected native generator without requesting a cue. Preparation is not lasting readiness. */
    prepare(generator: UIKitFeedbackGenerator, signal?: AbortSignal): Promise<UIKitFeedbackReceipt>;
    play(cue: UIKitFeedbackCue, signal?: AbortSignal): Promise<UIKitFeedbackReceipt>;
    /** Release cached generator state;does not cancel a cue already dispatched. */
    release(generator: UIKitFeedbackGenerator, signal?: AbortSignal): Promise<UIKitFeedbackReceipt>;
    snapshot(signal?: AbortSignal): Promise<UIKitFeedbackSnapshot>;
    close(): Promise<UIKitFeedbackClose>;
}
export declare class UIKitFeedbackError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unavailable" | "unsupported", native?: unknown);
}
