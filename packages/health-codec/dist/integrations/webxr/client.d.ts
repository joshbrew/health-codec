import { type WebXrHapticsKind, type WebXrHapticsOptions, type WebXrHapticSession, type WebXrHapticInput, type WebXrHapticsConnection } from "./types.js";
export declare const webXrFields: (value: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function webXrOptions<K extends WebXrHapticsKind, S extends WebXrHapticSession, I extends WebXrHapticInput>(kind: K, input: WebXrHapticsOptions<K, S, I>): WebXrHapticsOptions<K, S, I> & {
    maxEffectMs: number;
    settleTimeoutMs: number;
    maxPendingEffects: number;
};
/** Explicit session discovery. Objects remain original;there is no handedness/first-controller auto-selection. */
export declare function discoverWebXrInputs<S extends WebXrHapticSession>(session: S): WebXrHapticInput[];
export declare function connectWebXrHaptics<const K extends WebXrHapticsKind, S extends WebXrHapticSession, I extends WebXrHapticInput>(kind: K, input: WebXrHapticsOptions<K, S, I>, life?: AbortSignal): WebXrHapticsConnection<K, S, I>;
