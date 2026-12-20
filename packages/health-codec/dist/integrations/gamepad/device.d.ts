import type { HealthOperationContext, HealthSetupResult } from "../../api/types.js";
import { type GamepadHapticsOptions, type GamepadHapticsConnection, type GamepadPlayRequest, type GamepadHapticsClose } from "./types.js";
/** Inert explicit gamepad registration. start selects without output;play/stop use the canonical command authorization/lifecycle path. */
export declare function gamepadHapticsDevice(input: GamepadHapticsOptions): Readonly<{
    id: "gamepad-haptics";
    transport: "browser-gamepad";
    api: Readonly<{
        connection: () => GamepadHapticsConnection;
        discover: () => readonly (import("./types.js").HapticGamepad | null)[];
        readonly lastCloseResult: GamepadHapticsClose | undefined;
    }>;
    setup(input: Record<string, never>, context: HealthOperationContext): Promise<HealthSetupResult<GamepadHapticsConnection>>;
    disconnect(context: HealthOperationContext<GamepadHapticsConnection>): Promise<void>;
    getProfile(_request: Record<string, never> | undefined, context: HealthOperationContext<GamepadHapticsConnection>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").GamepadHapticsProfile, import("./types.js").HapticGamepad, never>>;
    commands: Readonly<{
        play: (request: GamepadPlayRequest, context: HealthOperationContext<GamepadHapticsConnection>) => Promise<import("./types.js").GamepadHapticReceipt>;
        stop: (_request: Record<string, never> | undefined, context: HealthOperationContext<GamepadHapticsConnection>) => Promise<import("./types.js").GamepadHapticReceipt>;
    }>;
}>;
