import { type AndroidViewFeedbackBridge, type AndroidViewFeedbackHost } from "./view-types.js";
/** Adapt the native envelope without concealing the concrete caller-owned transport under .api.bridge.host. */
export declare function createAndroidViewFeedbackBridge<H extends AndroidViewFeedbackHost>(host: H): AndroidViewFeedbackBridge & {
    readonly host: H;
};
