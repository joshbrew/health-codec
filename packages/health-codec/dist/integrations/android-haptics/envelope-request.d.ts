import { type AndroidVibratorEffect } from "./vibrator-types.js";
export declare const nativeFloatInput: (v: unknown, min?: number, max?: number) => number;
export declare function captureAdvancedEffect(v: unknown, sdk: number, full: number | undefined, finite: boolean, depth: number, capture: (v: unknown, finite: boolean, depth: number) => AndroidVibratorEffect, spend: (n: number) => void): AndroidVibratorEffect;
export declare function frequencyRequest(v: unknown): Readonly<{
    frequenciesHz?: readonly number[] | undefined;
    minimumOutputAccelerationsGs?: readonly number[] | undefined;
}>;
export declare function presetIds(v: unknown): readonly (1 | 7 | 8)[];
export declare function effectEntries(e: AndroidVibratorEffect): number;
