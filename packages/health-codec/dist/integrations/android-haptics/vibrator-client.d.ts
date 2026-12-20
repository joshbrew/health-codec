import { type AndroidVibratorBridge, type AndroidVibratorOptions, type AndroidVibratorConnection } from "./vibrator-types.js";
/** Opens an explicit, native-authorized owner. No output during setup and no Android/backend import. */
export declare function connectAndroidVibrator<B extends AndroidVibratorBridge>(input: AndroidVibratorOptions<B>, signal?: AbortSignal): Promise<AndroidVibratorConnection<B>>;
