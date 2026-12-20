import type { HealthOperationContext } from "../../api/types.js";
import { type WindowsInputHapticsBridge, type WindowsInputHapticsOptions, type WindowsInputHapticsConnection, type WindowsInputHapticsClose, type WindowsInputHapticsPlay } from "./types.js";
/** Inert common device factory. Select only this entry and your app-owned native transport. */
export declare function windowsInputHapticsDevice<B extends WindowsInputHapticsBridge>(options: WindowsInputHapticsOptions<B>): Readonly<{
    id: "windows-input-haptics";
    transport: "windows-input-haptics";
    api: Readonly<{
        connection(): WindowsInputHapticsConnection<B>;
        readonly lastCloseResult: WindowsInputHapticsClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: WindowsInputHapticsConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<WindowsInputHapticsConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<WindowsInputHapticsConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").WindowsInputHapticsOpened, import("./types.js").WindowsInputHapticsOpened, never>>;
    commands: Readonly<{
        play: (r: WindowsInputHapticsPlay, c: HealthOperationContext<WindowsInputHapticsConnection<B>>) => Promise<import("./types.js").WindowsInputHapticsReceipt>;
        stop: (r: Record<string, never> | undefined, c: HealthOperationContext<WindowsInputHapticsConnection<B>>) => Promise<import("./types.js").WindowsInputHapticsStop>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<WindowsInputHapticsConnection<B>>) => Promise<import("./types.js").WindowsInputHapticsOpened>;
    }>;
}>;
