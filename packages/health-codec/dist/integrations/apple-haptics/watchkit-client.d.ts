import { type WatchKitFeedbackOptions, type WatchKitFeedbackBridge, type WatchKitFeedbackConnection } from "./watchkit-types.js";
export declare const watchKitFeedbackFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
/** Optional direct/WatchConnectivity host;setup does not play output or start a workout. */
export declare function connectWatchKitFeedback<B extends WatchKitFeedbackBridge>(input: WatchKitFeedbackOptions<B>, signal?: AbortSignal): Promise<WatchKitFeedbackConnection<B>>;
