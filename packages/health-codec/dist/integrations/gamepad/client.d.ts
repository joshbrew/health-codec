import { type GamepadHapticsOptions, type GamepadEnvironment, type GamepadHapticsConnection } from "./types.js";
export declare const gamepadFields: (input: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function gamepadOptions(input: GamepadHapticsOptions): GamepadHapticsOptions & {
    maxEffectMs: number;
    settleTimeoutMs: number;
    maxPendingEffects: number;
};
/** Explicit discovery only;empty native slots/objects are preserved. No output or device chooser is triggered. */
export declare function discoverGamepads(e?: GamepadEnvironment): readonly (import("./types.js").HapticGamepad | null)[];
/** Own one exact ordinary Gamepad actuator. WebXR input sources use a different ownership path. */
export declare function connectGamepadHaptics(input: GamepadHapticsOptions, life?: AbortSignal): GamepadHapticsConnection;
