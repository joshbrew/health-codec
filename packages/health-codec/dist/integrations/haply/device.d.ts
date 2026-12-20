import type { HealthOperationContext } from '../../api/types.js';
import type { HaplyFamily, HaplyMonitoringOptions, HaplyEventsOptions, HaplyMonitoringConnection, HaplyEventsConnection, HaplyObservation } from './connection-types.js';
import type { HaplyEvent } from './types.js';
/** Inert selected monitor. Familiar start/activity/stream/profile/status and the exact native connection on .api.
 * No setup request may retarget identity,endpoint,permissions or enable output.
 */
export declare function haplyDevice<const F extends HaplyFamily>(options: HaplyMonitoringOptions<F>): Readonly<{
    id: string;
    transport: import("../../api/types.js").HealthSourceInfo["transport"];
    setup: (input: Record<string, never> | undefined, context: HealthOperationContext) => Promise<{
        readonly status: "ready";
        readonly session: HaplyMonitoringConnection<F>;
    }>;
    disconnect: (context: HealthOperationContext<HaplyMonitoringConnection<F>>) => Promise<void>;
    api: {
        connection(): HaplyMonitoringConnection<F>;
        stats(): Readonly<{
            pulls: number;
            emptyPulls: number;
            ignored: number;
            delivered: number;
        }>;
        readonly lastCloseResult: import("./connection-types.js").HaplyCloseResult | undefined;
    };
    streams: {
        readonly activity: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<HaplyMonitoringConnection<F>>) => AsyncGenerator<import("../../api/types.js").HealthPayload<Exclude<import("./connection-types.js").HaplyNativeDevice<F>, undefined>, HaplyObservation<F>, import("../../api/types.js").HealthStandardProjection>, any, any>;
    };
    getProfile(request: Record<string, never> | undefined, context: HealthOperationContext<HaplyMonitoringConnection<F>>): import("../../api/types.js").HealthPayload<import("./connection-types.js").HaplyMonitoringProfile<F>, {
        inventory: import("./types.js").HaplyFrame<"inventory">;
        version: import("./types.js").HaplyRawMessage;
    }, never>;
    /** Complete startup inventory snapshot,not a background refresh or current physical-device scan. */
    getDevices(request: Record<string, never> | undefined, context: HealthOperationContext<HaplyMonitoringConnection<F>>): import("../../api/types.js").HealthPayload<import("./native-types.js").HaplyWsInitialInventoryPayload, import("./types.js").HaplyFrame<"inventory">, never>;
    commands: Readonly<{
        status(request: Record<string, never> | undefined, context: HealthOperationContext<HaplyMonitoringConnection<F>>): import("./connection-types.js").HaplyConnectionStatus;
    }>;
    getActivity: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<HaplyMonitoringConnection<F>>) => Promise<import("../../api/types.js").HealthPayload<Exclude<import("./connection-types.js").HaplyNativeDevice<F>, undefined>, HaplyObservation<F>, import("../../api/types.js").HealthStandardProjection>>;
}>;
/** Independent service-wide event handle;never masquerades as participant-scoped selected-device telemetry. */
export declare function haplyEventsDevice(options: HaplyEventsOptions): Readonly<{
    id: string;
    transport: import("../../api/types.js").HealthSourceInfo["transport"];
    setup: (input: Record<string, never> | undefined, context: HealthOperationContext) => Promise<{
        readonly status: "ready";
        readonly session: HaplyEventsConnection;
    }>;
    disconnect: (context: HealthOperationContext<HaplyEventsConnection>) => Promise<void>;
    api: {
        connection(): HaplyEventsConnection;
        stats(): Readonly<{
            pulls: number;
            emptyPulls: number;
            ignored: number;
            delivered: number;
        }>;
        readonly lastCloseResult: import("./connection-types.js").HaplyCloseResult | undefined;
    };
    streams: {
        readonly events: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<HaplyEventsConnection>) => AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").HaplyEventPacket, HaplyEvent, import("../../api/types.js").HealthStandardProjection>, any, any>;
    };
    getProfile(request: Record<string, never> | undefined, context: HealthOperationContext<HaplyEventsConnection>): import("../../api/types.js").HealthPayload<Readonly<{
        protocol: 'haply-inverse-3.5';
        mode: 'service-events';
        endpoint: string;
        serviceEndpoint: string;
        service: import("./native-types.js").HaplyHttpVersionResponse;
        rawScope: 'service-wide';
    }>, import("./types.js").HaplyRawMessage, never>;
    commands: Readonly<{
        status(request: Record<string, never> | undefined, context: HealthOperationContext<HaplyEventsConnection>): import("./connection-types.js").HaplyConnectionStatus;
    }>;
    getEvents: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<HaplyEventsConnection>) => Promise<import("../../api/types.js").HealthPayload<import("./types.js").HaplyEventPacket, HaplyEvent, import("../../api/types.js").HealthStandardProjection>>;
}>;
