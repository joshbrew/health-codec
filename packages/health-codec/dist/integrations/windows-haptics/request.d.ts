import { type WindowsInputHapticsPlay } from "./types.js";
export declare const windowsHapticsFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare const integer: (v: unknown, min: number, max: number) => v is number;
/** Canonical signed64-bit text only when a number cannot retain the exact native ticks. */
export declare function windowsHapticsTicks(v: unknown, minimum: 0 | 1): boolean;
export declare function windowsHapticsReadTicks(v: unknown): boolean;
export declare function windowsHapticsPlay(input: unknown): WindowsInputHapticsPlay;
