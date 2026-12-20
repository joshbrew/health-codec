import { type CoreHapticsBridge } from "./native-types.js";
export interface CoreHapticsWebKitHost {
    readonly webkit?: {
        readonly messageHandlers: {
            readonly healthCodecCoreHaptics: {
                postMessage(message: unknown): Promise<unknown>;
            };
        };
    };
    addEventListener(type: "health-codec-core-haptics", callback: EventListener): void;
    removeEventListener(type: "health-codec-core-haptics", callback: EventListener): void;
}
/** Explicit WKWebView host, no global discovery. Does not register native handlers or play output. */
export declare function createWebKitCoreHapticsBridge(host: CoreHapticsWebKitHost): CoreHapticsBridge;
