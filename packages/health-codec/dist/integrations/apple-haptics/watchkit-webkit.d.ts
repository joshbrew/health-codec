import { type WatchKitFeedbackBridge } from "./watchkit-types.js";
export interface WatchKitFeedbackWebKitHost {
    readonly webkit?: {
        readonly messageHandlers: {
            readonly healthCodecWatchKitFeedback: {
                postMessage(message: unknown): Promise<unknown>;
            };
        };
    };
}
/** Phone WKWebView relay only. Apple Watch has no browser/WebKit runtime. */
export declare function createWebKitWatchKitFeedbackBridge(host: WatchKitFeedbackWebKitHost | Window): WatchKitFeedbackBridge;
