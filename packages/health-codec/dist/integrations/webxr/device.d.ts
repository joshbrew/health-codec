import type { HealthOperationContext, HealthSetupResult } from "../../api/types.js";
import { type WebXrHapticsKind, type WebXrHapticsOptions, type WebXrHapticSession, type WebXrHapticInput, type WebXrHapticsConnection, type WebXrPlayRequest, type WebXrHapticsClose } from "./types.js";
/** Borrow an explicit XR session/input source;inert registration,no session creation/ending and no output on setup. */
export declare function webXrHapticsDevice<const K extends WebXrHapticsKind, S extends WebXrHapticSession, I extends WebXrHapticInput>(kind: K, input: WebXrHapticsOptions<K, S, I>): Readonly<{
    id: "webxr-haptics";
    transport: "webxr";
    api: Readonly<{
        connection: () => WebXrHapticsConnection<K, S, I>;
        discover: () => WebXrHapticInput[];
        readonly lastCloseResult: WebXrHapticsClose<K> | undefined;
    }>;
    setup(input: Record<string, never>, context: HealthOperationContext): Promise<HealthSetupResult<WebXrHapticsConnection<K, S, I>>>;
    disconnect(context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>): Promise<void>;
    getProfile(request: Record<string, never> | undefined, context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").WebXrHapticsProfile<K>, I, never>>;
    commands: Readonly<{
        play: (request: WebXrPlayRequest<K>, context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>) => Promise<import("./types.js").WebXrHapticReceipt<K>>;
        stop: (request: Record<string, never> | undefined, context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>) => Promise<import("./types.js").WebXrHapticReceipt<K>>;
    }>;
}>;
