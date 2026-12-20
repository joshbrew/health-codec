import { type AndroidVibratorHost } from "./vibrator-types.js";
import type { AndroidVibratorManagerBridge } from "./manager-types.js";
/** Adapt the same native envelope convention for the explicitly selected manager protocol. */
export declare function createAndroidVibratorManagerBridge<H extends AndroidVibratorHost>(host: H): AndroidVibratorManagerBridge & {
    readonly host: H;
};
