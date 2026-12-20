import { type GameControllerHapticsBridge } from "./gamecontroller-types.js";
export interface GameControllerHapticsWebKitHost {
    readonly webkit?: {
        readonly messageHandlers: {
            readonly healthCodecGameControllerHaptics: {
                postMessage(message: unknown): Promise<unknown>;
            };
        };
    };
    addEventListener(type: "health-codec-gamecontroller-haptics", callback: EventListener): void;
    removeEventListener(type: "health-codec-gamecontroller-haptics", callback: EventListener): void;
}
/** Explicit WKWebView host, no global discovery. Does not register native handlers or play output. */
export declare function createWebKitGameControllerHapticsBridge(host: GameControllerHapticsWebKitHost): GameControllerHapticsBridge;
