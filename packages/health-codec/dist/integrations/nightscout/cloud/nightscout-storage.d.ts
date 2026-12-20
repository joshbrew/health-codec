import { CloudError } from '../../../cloud/helpers.js';
import type { NightscoutCollection } from './nightscout.js';
import type { Json } from '../../../cloud/types.js';
/** Structural Socket.IO client interface. The application supplies its optional browser/Node library. */
export interface NightscoutSocket {
    on(event: string, listener: (...args: any[]) => void): unknown;
    off(event: string, listener: (...args: any[]) => void): unknown;
    emit(event: string, payload: unknown, ack: (result: unknown) => void): unknown;
    connect(): unknown;
    disconnect(): unknown;
}
export interface NightscoutSocketOptions {
    readonly path: string;
    readonly forceNew: true;
    readonly multiplex: false;
    readonly autoConnect: false;
    readonly transports: readonly ['websocket'];
    readonly reconnection: true;
    readonly reconnectionAttempts: 5;
    readonly reconnectionDelay: 1000;
    readonly reconnectionDelayMax: 30000;
    readonly randomizationFactor: 0.5;
    readonly timeout: number;
}
export interface NightscoutStorageChange {
    readonly kind: 'create' | 'update' | 'delete';
    readonly collection: NightscoutCollection;
    readonly identifier: string;
    /** Arrival clock, never a signed provider event time or physiological observation. */
    readonly receivedTimeMs: number;
    readonly source: {
        readonly transport: 'cloud';
        readonly providerUserId: string;
        readonly targetUserId: string;
        readonly serverUrl: string;
    };
    /** Optional transient preview only. REST exact-object reconciliation remains authoritative. */
    readonly document?: Json;
}
export interface NightscoutStorageOptions {
    readonly serverUrl: string;
    readonly accessToken: string;
    readonly targetUserId: string;
    readonly collections: readonly NightscoutCollection[];
    readonly allowHttpLoopback?: boolean;
    readonly socketFactory: (url: string, options: NightscoutSocketOptions) => NightscoutSocket;
    readonly onChange: (change: NightscoutStorageChange) => void | Promise<void>;
    /** Required after every subscription/reconnection, including initial start. Enqueue host-authorized REST catch-up. */
    readonly onReconcile: (collections: readonly NightscoutCollection[]) => void | Promise<void>;
    readonly onError: (error: CloudError) => void;
    readonly includeDocuments?: boolean;
    readonly maxQueue?: number;
    readonly maxEventBytes?: number;
    readonly acknowledgementTimeoutMs?: number;
    readonly signal?: AbortSignal;
    readonly now?: () => number;
}
/** No connection on import/construction. Dedicated Socket.IO namespace, bounded queue, fail visibly on a gap. */
export declare function createNightscoutStorageStream(options: NightscoutStorageOptions): Readonly<{
    start(): Promise<readonly NightscoutCollection[]>;
    stop: () => void;
    status: () => Readonly<{
        state: "closed" | "connecting" | "idle" | "ready";
        queued: number;
        collections: readonly ("devicestatus" | "entries" | "food" | "profile" | "treatments")[];
    }>;
}>;
