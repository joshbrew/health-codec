import type { HealthOperationContext, HealthSetupResult } from "../../api/types.js";
import { type CapacitorHapticsPlugin, type CapacitorHapticsOptions, type CapacitorHapticsConnection, type CapacitorHapticsSetup, type CapacitorHapticsPlayRequest, type CapacitorHapticsClose } from "./types.js";
/** Optional host-supplied/lazy Capacitor plugin. No SDK import or physical output on registration/setup. */
export declare function capacitorHapticsDevice<P extends CapacitorHapticsPlugin = CapacitorHapticsPlugin>(input: CapacitorHapticsOptions<P>): Readonly<{
    id: "capacitor-haptics";
    transport: "capacitor-haptics";
    api: Readonly<{
        connection: () => CapacitorHapticsConnection<P>;
        readonly lastCloseResult: CapacitorHapticsClose | undefined;
    }>;
    setup(input: CapacitorHapticsSetup<P>, context: HealthOperationContext): Promise<HealthSetupResult<CapacitorHapticsConnection<P>>>;
    disconnect(context: HealthOperationContext<CapacitorHapticsConnection<P>>): Promise<void>;
    getProfile(request: Record<string, never> | undefined, context: HealthOperationContext<CapacitorHapticsConnection<P>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").CapacitorHapticsProfile, P, never>>;
    commands: Readonly<{
        play: <const R extends CapacitorHapticsPlayRequest>(request: R, context: HealthOperationContext<CapacitorHapticsConnection<P>>) => Promise<import("./types.js").CapacitorHapticsReceipt<P, R["kind"]>>;
        selectionStart: (request: Record<string, never> | undefined, context: HealthOperationContext<CapacitorHapticsConnection<P>>) => Promise<{
            readonly operation: "selectionStart";
            readonly source: import("./types.js").CapacitorHapticsSource;
            readonly outcome: "resolved";
            readonly request?: undefined;
            readonly raw: Awaited<ReturnType<P["selectionStart"]>>;
        }>;
        selectionChanged: (request: Record<string, never> | undefined, context: HealthOperationContext<CapacitorHapticsConnection<P>>) => Promise<{
            readonly operation: "selectionChanged";
            readonly source: import("./types.js").CapacitorHapticsSource;
            readonly outcome: "resolved";
            readonly request?: undefined;
            readonly raw: Awaited<ReturnType<P["selectionChanged"]>>;
        }>;
        selectionEnd: (request: Record<string, never> | undefined, context: HealthOperationContext<CapacitorHapticsConnection<P>>) => Promise<{
            readonly operation: "selectionEnd";
            readonly source: import("./types.js").CapacitorHapticsSource;
            readonly outcome: "resolved";
            readonly request?: undefined;
            readonly raw: Awaited<ReturnType<P["selectionEnd"]>>;
        }>;
    }>;
}>;
