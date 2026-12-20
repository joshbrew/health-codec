import type { HealthOperationContext, HealthSetupResult } from "../../api/types.js";
import { type WebVibrationNavigator, type WebVibrationOptions, type WebVibrationConnection, type WebVibrationClose, type WebVibrationRequest } from "./types.js";
/** Inert browser vibration registration. Canonical profile/play/stop/disconnect;native .api remains available. */
export declare function webVibrationDevice<N extends WebVibrationNavigator = Navigator>(input: WebVibrationOptions<N>): Readonly<{
    id: "web-vibration";
    transport: "web-vibration";
    api: Readonly<{
        connection: () => WebVibrationConnection<N>;
        readonly lastCloseResult: WebVibrationClose | undefined;
    }>;
    setup(input: Record<string, never>, context: HealthOperationContext): Promise<HealthSetupResult<WebVibrationConnection<N>>>;
    disconnect(context: HealthOperationContext<WebVibrationConnection<N>>): Promise<void>;
    getProfile(request: Record<string, never> | undefined, context: HealthOperationContext<WebVibrationConnection<N>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").WebVibrationProfile, N, never>>;
    commands: Readonly<{
        play: (request: WebVibrationRequest, context: HealthOperationContext<WebVibrationConnection<N>>) => Promise<import("./types.js").WebVibrationReceipt>;
        stop: (request: Record<string, never> | undefined, context: HealthOperationContext<WebVibrationConnection<N>>) => Promise<import("./types.js").WebVibrationReceipt>;
    }>;
}>;
