import type { AndroidVibratorCapabilities, AndroidVibratorOpened, AndroidVibratorCancellation } from "./vibrator-types.js";
export declare const validVibratorCapabilities: (c: AndroidVibratorCapabilities) => boolean;
export declare const validVibratorOpened: (v: AndroidVibratorOpened) => boolean;
export declare const cancelAck: (v: AndroidVibratorCancellation, session: string) => boolean;
export declare const dense: (a: unknown, length: number, check: (value: unknown, index: number) => boolean) => boolean;
export declare const sameIds: (a: readonly number[], b: readonly number[]) => boolean;
