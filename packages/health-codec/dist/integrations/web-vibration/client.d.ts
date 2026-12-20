import { type WebVibrationNavigator, type WebVibrationOptions, type WebVibrationConnection } from "./types.js";
export declare const vibrationFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function vibrationOptions<N extends WebVibrationNavigator>(input: WebVibrationOptions<N>): WebVibrationOptions<N> & {
    maxPatternEntries: number;
    maxSegmentMs: number;
    maxTotalMs: number;
    settleTimeoutMs: number;
    maxPendingPatterns: number;
};
/** Own one explicit browser navigator vibration target. No output,activation request or probing on connect. */
export declare function connectWebVibration<N extends WebVibrationNavigator = Navigator>(input: WebVibrationOptions<N>, life?: AbortSignal): WebVibrationConnection<N>;
