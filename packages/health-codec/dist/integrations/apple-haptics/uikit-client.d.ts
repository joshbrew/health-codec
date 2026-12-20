import { type UIKitFeedbackOptions, type UIKitFeedbackBridge, type UIKitFeedbackConnection } from "./uikit-types.js";
export declare const uikitFeedbackFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
/** Explicit optional UIKit host. Native discrete cues have no completion/cancellation API. */
export declare function connectUIKitFeedback<B extends UIKitFeedbackBridge>(input: UIKitFeedbackOptions<B>, signal?: AbortSignal): Promise<UIKitFeedbackConnection<B>>;
