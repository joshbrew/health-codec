import { type AndroidViewFeedbackBridge, type AndroidViewFeedbackOptions, type AndroidViewFeedbackConnection } from "./view-types.js";
export declare const androidViewFeedbackFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
/** Explicit Android/Wear native UI host. Setup owns a session without dispatching a cue. */
export declare function connectAndroidViewFeedback<B extends AndroidViewFeedbackBridge>(input: AndroidViewFeedbackOptions<B>, signal?: AbortSignal): Promise<AndroidViewFeedbackConnection<B>>;
