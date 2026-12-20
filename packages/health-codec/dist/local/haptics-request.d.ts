import type { GamepadPlayRequest } from "../integrations/gamepad/types.js";
/** Structural AbortSignal support works with browser,Node and injected hosts without a global lookup. */
export declare function assertHapticsSignal(value: unknown, error: () => Error): void;
/** Canonical own-data request validation shared by native Gamepad effects and XR effect drivers. */
export declare function hapticsFields(input: unknown, keys: readonly string[], error: () => Error): Record<string, unknown>;
export declare function hapticsEffectRequest(input: unknown, maxMs: number, error: () => Error): GamepadPlayRequest;
