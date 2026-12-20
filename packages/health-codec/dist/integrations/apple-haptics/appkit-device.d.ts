import type { HealthOperationContext } from "../../api/types.js";
import { type AppKitFeedbackBridge, type AppKitFeedbackOptions, type AppKitFeedbackConnection, type AppKitFeedbackClose, type AppKitFeedbackCue } from "./appkit-types.js";
export declare function appKitFeedbackDevice<B extends AppKitFeedbackBridge>(options: AppKitFeedbackOptions<B>): Readonly<{
    id: "apple-appkit-feedback";
    transport: "apple-appkit";
    api: Readonly<{
        connection(): AppKitFeedbackConnection<B>;
        readonly lastCloseResult: AppKitFeedbackClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: AppKitFeedbackConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<AppKitFeedbackConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<AppKitFeedbackConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./appkit-types.js").AppKitFeedbackOpened, import("./appkit-types.js").AppKitFeedbackOpened, never>>;
    commands: Readonly<{
        play: (r: AppKitFeedbackCue, c: HealthOperationContext<AppKitFeedbackConnection<B>>) => Promise<import("./appkit-types.js").AppKitFeedbackReceipt>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<AppKitFeedbackConnection<B>>) => Promise<import("./appkit-types.js").AppKitFeedbackSnapshot>;
    }>;
}>;
