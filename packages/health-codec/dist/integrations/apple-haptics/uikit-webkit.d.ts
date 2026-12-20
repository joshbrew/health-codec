import { type UIKitFeedbackBridge } from "./uikit-types.js";
export interface UIKitFeedbackWebKitHost {
    readonly webkit?: {
        readonly messageHandlers: {
            readonly healthCodecUIKitFeedback: {
                postMessage(message: unknown): Promise<unknown>;
            };
        };
    };
}
/** Explicit main-frame WK host. No registration,framework lookup or output during import. */
export declare function createWebKitUIKitFeedbackBridge(host: UIKitFeedbackWebKitHost | Window): UIKitFeedbackBridge;
