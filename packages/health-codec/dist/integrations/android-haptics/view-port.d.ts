import { type HapticsMessagePort, type HapticsMessagePortHost, type HapticsBootstrapOptions, type HapticsBootstrapCallbacks, type HapticsBootstrap } from "../../local/haptics-port.js";
export interface AndroidViewFeedbackPort extends HapticsMessagePort {
}
export interface AndroidViewFeedbackPortHost<P extends AndroidViewFeedbackPort = AndroidViewFeedbackPort> extends HapticsMessagePortHost<P> {
    readonly protocol: "view-feedback";
}
export interface AndroidViewFeedbackBootstrapOptions extends HapticsBootstrapOptions {
}
export interface AndroidViewFeedbackBootstrapCallbacks extends Omit<HapticsBootstrapCallbacks, "onHost"> {
    readonly onHost: (host: AndroidViewFeedbackPortHost<MessagePort>) => void | Promise<void>;
}
export interface AndroidViewFeedbackBootstrap extends HapticsBootstrap {
}
/** UI-feedback protocol over the canonical bounded native port engine. */
export declare function createAndroidViewFeedbackPortHost<P extends AndroidViewFeedbackPort>(port: P, token: string): AndroidViewFeedbackPortHost<P>;
/** Explicit top-frame UI handoff;no playback replay or idle polling. */
export declare function installAndroidViewFeedbackBootstrap(window: Window, options: AndroidViewFeedbackBootstrapCallbacks): AndroidViewFeedbackBootstrap;
export declare function waitForAndroidViewFeedbackHost(window: Window, options?: AndroidViewFeedbackBootstrapOptions): Promise<AndroidViewFeedbackPortHost<MessagePort>>;
