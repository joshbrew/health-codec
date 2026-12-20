import type { HealthOperationContext } from "../../api/types.js";
import { type WatchKitFeedbackBridge, type WatchKitFeedbackOptions, type WatchKitFeedbackConnection, type WatchKitFeedbackClose, type WatchKitFeedbackCue } from "./watchkit-types.js";
/** Native watch cues;no fabricated stop/completion or sensor getters. */
export declare function watchKitFeedbackDevice<B extends WatchKitFeedbackBridge>(options: WatchKitFeedbackOptions<B>): Readonly<{
    id: "apple-watchkit-feedback";
    transport: "apple-watchkit";
    api: Readonly<{
        connection(): WatchKitFeedbackConnection<B>;
        readonly lastCloseResult: WatchKitFeedbackClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: WatchKitFeedbackConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<WatchKitFeedbackConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<WatchKitFeedbackConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./watchkit-types.js").WatchKitFeedbackOpened, import("./watchkit-types.js").WatchKitFeedbackOpened, never>>;
    commands: Readonly<{
        play: (r: WatchKitFeedbackCue, c: HealthOperationContext<WatchKitFeedbackConnection<B>>) => Promise<import("./watchkit-types.js").WatchKitFeedbackReceipt>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<WatchKitFeedbackConnection<B>>) => Promise<import("./watchkit-types.js").WatchKitFeedbackSnapshot>;
    }>;
}>;
