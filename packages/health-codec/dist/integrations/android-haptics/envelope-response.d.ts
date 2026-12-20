import type { AndroidVibratorFrequencyRequest, AndroidVibratorFrequencyResponse, AndroidVibratorPresetResponse } from "./envelope-types.js";
export declare const nativeFloat: (v: unknown) => boolean;
export declare function nativeLong(v: unknown): boolean;
export declare const fullSdk: (sdk: number, full: unknown) => boolean;
export declare function frequencyResponse(r: AndroidVibratorFrequencyResponse, session: string, request: AndroidVibratorFrequencyRequest): boolean;
export declare function presetResponse(r: AndroidVibratorPresetResponse, session: string, ids: readonly number[]): boolean;
