import { type AndroidVibratorPlay } from "./vibrator-types.js";
export { vibratorFields, vibratorInteger, vibratorArray, vibratorIds, } from "./vibrator-fields.js";
export declare function vibratorPlay(input: unknown, sdk: number, sdkFull?: number): AndroidVibratorPlay;
export declare function vibratorAttributes(input: unknown, sdk: number, minimumSdk?: number): import("./vibrator-types.js").AndroidVibratorAttributes;
