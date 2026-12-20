import type { HealthOperationContext } from "../../api/types.js";
import { type AndroidViewFeedbackBridge, type AndroidViewFeedbackOptions, type AndroidViewFeedbackConnection, type AndroidViewFeedbackClose, type AndroidViewFeedbackCue } from "./view-types.js";
export declare function androidViewFeedbackDevice<B extends AndroidViewFeedbackBridge>(options: AndroidViewFeedbackOptions<B>): Readonly<{
    id: "android-view-feedback";
    transport: "android-view-feedback";
    api: Readonly<{
        connection(): AndroidViewFeedbackConnection<B>;
        readonly lastCloseResult: AndroidViewFeedbackClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: AndroidViewFeedbackConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<AndroidViewFeedbackConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<AndroidViewFeedbackConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./view-types.js").AndroidViewFeedbackOpened, import("./view-types.js").AndroidViewFeedbackOpened, never>>;
    commands: Readonly<{
        play: (r: AndroidViewFeedbackCue, c: HealthOperationContext<AndroidViewFeedbackConnection<B>>) => Promise<import("./view-types.js").AndroidViewFeedbackReceipt>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<AndroidViewFeedbackConnection<B>>) => Promise<import("./view-types.js").AndroidViewFeedbackSnapshot>;
    }>;
}>;
