import { type AppKitFeedbackBridge, type AppKitFeedbackOptions, type AppKitFeedbackConnection } from "./appkit-types.js";
export declare const appKitFeedbackFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
/** Optional active Mac UI host. Native policies/settings remain authoritative;no output probe. */
export declare function connectAppKitFeedback<B extends AppKitFeedbackBridge>(input: AppKitFeedbackOptions<B>, signal?: AbortSignal): Promise<AppKitFeedbackConnection<B>>;
