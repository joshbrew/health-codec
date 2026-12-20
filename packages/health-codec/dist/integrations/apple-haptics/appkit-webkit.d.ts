import { type AppKitFeedbackBridge } from "./appkit-types.js";
export interface AppKitFeedbackWebKitHost {
    readonly webkit?: {
        readonly messageHandlers: {
            readonly healthCodecAppKitFeedback: {
                postMessage(message: unknown): Promise<unknown>;
            };
        };
    };
}
export declare function createWebKitAppKitFeedbackBridge(host: AppKitFeedbackWebKitHost | Window): AppKitFeedbackBridge;
