import type { CallbackDeviceDefinition } from "../../../api/callback.js";
import type { HealthOperationContext, HealthSetupResult } from "../../../api/types.js";
import type { AirthingsPublisherKind, AirthingsPublisherReading, AirthingsPublisherMessage, AirthingsPushQuantity } from "./push-types.js";
export interface AirthingsMqttPacket {
    readonly qos?: number;
    readonly retain?: boolean;
    readonly dup?: boolean;
}
export type AirthingsMqttMessage = (topic: string, payload: Uint8Array, packet: AirthingsMqttPacket) => void;
/** Structural MQTT.js-compatible surface. Install/select a client only in the app that uses MQTT. */
export interface AirthingsMqttClient {
    readonly connected: boolean;
    subscribe(topics: string[], options: {
        qos: 0;
    }, callback: (error?: Error | null, grants?: readonly {
        topic: string;
        qos: number;
    }[]) => void): unknown;
    unsubscribe(topics: string[], callback: (error?: Error | null) => void): unknown;
    on(event: "message", listener: AirthingsMqttMessage): unknown;
    on(event: "close", listener: () => void): unknown;
    on(event: "error", listener: (error: Error) => void): unknown;
    removeListener(event: "message", listener: AirthingsMqttMessage): unknown;
    removeListener(event: "close", listener: () => void): unknown;
    removeListener(event: "error", listener: (error: Error) => void): unknown;
}
export interface AirthingsPublisherOptions<K extends AirthingsPublisherKind, C extends AirthingsMqttClient> {
    readonly kind: K;
    readonly client: C;
    readonly accountId: string;
    readonly locationId: string;
    readonly serialNumber: string;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Native template,default account/location/serial/message_type. Exact subscriptions,never wildcard ownership. */
    readonly topicTemplate?: string;
    readonly clock?: () => number;
    readonly operationTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Retained snapshots are skipped by default. Opt-in retains packet.retain;it does not assert fresh acquisition. */
    readonly allowRetained?: boolean;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
}
export interface AirthingsPublisherClose {
    readonly forced: boolean;
}
export interface AirthingsPublisherConnection<C extends AirthingsMqttClient> {
    readonly client: C;
    readonly closed: boolean;
    readonly topic: string;
    readonly closeResult: AirthingsPublisherClose | undefined;
    stats(): {
        readonly notifications: number;
        readonly ignoredRetained: number;
    };
    /** Detach before unsubscribe. Never ends the shared client. Unsettled native work keeps its exact-topic lease. */
    close(): Promise<AirthingsPublisherClose>;
}
type Route<K extends AirthingsPublisherKind, V> = {
    readonly select: (r: AirthingsPublisherReading<K>) => V;
};
export type AirthingsPublisherRoutes<K extends AirthingsPublisherKind> = {
    readonly events: Route<K, AirthingsPublisherMessage<K>>;
} & (K extends "sample" ? {
    readonly temperature: Route<K, AirthingsPushQuantity>;
    readonly pressure: Route<K, AirthingsPushQuantity>;
} : {
    readonly profile: Route<K, AirthingsPublisherMessage<K>>;
});
export type AirthingsPublisherDefinition<K extends AirthingsPublisherKind, C extends AirthingsMqttClient> = Omit<CallbackDeviceDefinition<Record<string, never>, AirthingsPublisherConnection<C>, AirthingsPublisherReading<K>, AirthingsPublisherRoutes<K>>, "setup" | "api"> & {
    readonly setup: (input: Record<string, never>, context: HealthOperationContext) => Promise<HealthSetupResult<AirthingsPublisherConnection<C>>>;
    readonly api: CallbackDeviceDefinition<Record<string, never>, AirthingsPublisherConnection<C>, AirthingsPublisherReading<K>, AirthingsPublisherRoutes<K>>["api"] & {
        readonly lastCloseResult: AirthingsPublisherClose | undefined;
    };
};
/** Resolve one publisher topic;labels are routing fences,not authentication of the broker's publisher. */
export declare function airthingsPublisherTopic(input: {
    readonly accountId: string;
    readonly locationId: string;
    readonly serialNumber: string;
    readonly kind: AirthingsPublisherKind;
    readonly topicTemplate?: string;
}): string;
/** One selected current Publisher stream. Broker TLS/authentication and publishing ACLs belong to the explicitly supplied host client. */
export declare function airthingsPublisherDevice<const K extends AirthingsPublisherKind, C extends AirthingsMqttClient>(input: AirthingsPublisherOptions<K, C>): AirthingsPublisherDefinition<K, C>;
export {};
