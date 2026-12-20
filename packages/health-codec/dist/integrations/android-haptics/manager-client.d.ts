import type { AndroidVibratorManagerOptions, AndroidVibratorManagerBridge, AndroidVibratorManagerConnection } from "./manager-types.js";
/** Explicit manager owner, no SDK or native transport installed. Opening discovers targets without output. */
export declare function connectAndroidVibratorManager<B extends AndroidVibratorManagerBridge>(input: AndroidVibratorManagerOptions<B>, signal?: AbortSignal): Promise<AndroidVibratorManagerConnection<B>>;
