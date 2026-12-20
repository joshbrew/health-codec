import { type AndroidVibratorBridge, type AndroidVibratorHost } from "./vibrator-types.js";
/** Caller supplies a frame-authenticated or trusted native transport. Does not install a global bridge. */
export declare function createAndroidVibratorBridge<H extends AndroidVibratorHost>(host: H): AndroidVibratorBridge & {
    readonly host: H;
};
