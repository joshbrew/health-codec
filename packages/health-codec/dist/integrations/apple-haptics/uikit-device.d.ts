import type { HealthOperationContext } from "../../api/types.js";
import { type UIKitFeedbackBridge, type UIKitFeedbackOptions, type UIKitFeedbackConnection, type UIKitFeedbackClose, type UIKitFeedbackCue, type UIKitFeedbackGenerator } from "./uikit-types.js";
/** Optional native UIKit cues. Source-specific methods stay on the concrete .api bridge. */
export declare function uikitFeedbackDevice<B extends UIKitFeedbackBridge>(options: UIKitFeedbackOptions<B>): Readonly<{
    id: "apple-uikit-feedback";
    transport: "apple-uikit";
    api: Readonly<{
        connection(): UIKitFeedbackConnection<B>;
        readonly lastCloseResult: UIKitFeedbackClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: UIKitFeedbackConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<UIKitFeedbackConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<UIKitFeedbackConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./uikit-types.js").UIKitFeedbackOpened, import("./uikit-types.js").UIKitFeedbackOpened, never>>;
    commands: Readonly<{
        play: (r: UIKitFeedbackCue, c: HealthOperationContext<UIKitFeedbackConnection<B>>) => Promise<import("./uikit-types.js").UIKitFeedbackReceipt>;
        prepare: (r: UIKitFeedbackGenerator, c: HealthOperationContext<UIKitFeedbackConnection<B>>) => Promise<import("./uikit-types.js").UIKitFeedbackReceipt>;
        release: (r: UIKitFeedbackGenerator, c: HealthOperationContext<UIKitFeedbackConnection<B>>) => Promise<import("./uikit-types.js").UIKitFeedbackReceipt>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<UIKitFeedbackConnection<B>>) => Promise<import("./uikit-types.js").UIKitFeedbackSnapshot>;
    }>;
}>;
