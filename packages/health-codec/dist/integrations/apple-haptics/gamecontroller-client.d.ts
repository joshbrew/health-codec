import type { GameControllerHapticsBridge, GameControllerHapticsOptions, GameControllerHapticsConnection, GameControllerInfo, GameControllerTarget } from "./gamecontroller-types.js";
export declare const gameControllerFields: (value: unknown, allowed: readonly string[]) => Record<string, unknown>;
export declare function gameControllerTarget(value: unknown): GameControllerTarget;
export declare function discoverGameControllers<B extends GameControllerHapticsBridge>(bridge: B): Promise<readonly GameControllerInfo[]>;
/** Explicit controller/locality binding. Uses the canonical Core Haptics player/ownership implementation. */
export declare function connectGameControllerHaptics<B extends GameControllerHapticsBridge>(input: GameControllerHapticsOptions<B>, signal?: AbortSignal): Promise<GameControllerHapticsConnection<B>>;
