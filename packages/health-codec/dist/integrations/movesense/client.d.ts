import { type SourceIdentity } from '../../core/index.js';
import { MovesenseError } from './protocol.js';
import type { MovesenseHello, MovesenseResource, MovesenseStream, MovesenseReading } from './protocol.js';
/** Exclusive notification-preserving GATT pipe. No arbitrary TCP/JSON stream can substitute for BLE packet boundaries. */
export interface MovesenseLink {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Actual/verified ATT write-value ceiling, default BLE adapter20 bytes. No guessed command fragmentation. */
    readonly maxWriteBytes: number;
    write(packet: Uint8Array): Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface MovesenseResponse<T = Uint8Array> {
    readonly reference: number;
    readonly status: number;
    readonly data: T;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export interface MovesenseCloseReport {
    readonly forced: boolean;
    readonly unsubscribed: number;
    readonly linkClosed: boolean;
}
export interface MovesenseOptions {
    readonly source: SourceIdentity;
    /** Exact HELLO serial number. Names/address suffixes are insufficient identity checks. */
    readonly expectedSerial: string;
    readonly openLink: (signal: AbortSignal, packet: (value: Uint8Array) => void, fail: (error?: unknown) => void) => MovesenseLink | Promise<MovesenseLink>;
    readonly onReading: (reading: MovesenseReading) => void | Promise<void>;
    readonly onError?: (error: MovesenseError) => void;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly fragmentTimeoutMs?: number;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
    readonly maxNotificationBytes?: number;
    readonly clock?: () => number;
}
export interface MovesenseSubscription {
    readonly reference: number;
    readonly path: string;
    readonly response: MovesenseResponse;
    unsubscribe(): Promise<MovesenseResponse>;
}
export interface MovesenseConnection {
    readonly hello: MovesenseHello;
    /** Full original exceptional HELLO reply (status is synthetic200 because the HELLO wire has no status word). */
    readonly helloResponse: MovesenseResponse;
    readonly source: SourceIdentity;
    readonly closed: boolean;
    readonly link: MovesenseLink;
    /** Status and original bytes for any explicitly selected GET resource. No implicit pagination or background polling. */
    getRaw(path: string): Promise<MovesenseResponse>;
    /** Decode an explicitly typed native GET resource; non-2xx rejects with native status. Raw bytes remain alongside data. */
    get<T>(resource: MovesenseResource<T>): Promise<MovesenseResponse<T>>;
    /** Maximum four subscriptions. Each requires the exact firmware's generated SBEM frame length; no format inference. */
    subscribe<T>(stream: MovesenseStream<T>): Promise<MovesenseSubscription>;
    /** One exclusive bounded raw SBEM download; offsets must be contiguous. No end marker means failure, never fabricated success. */
    fetchLog(logId: number, options?: {
        readonly maxBytes?: number;
        readonly timeoutMs?: number;
        readonly expectedBytes?: bigint;
    }): Promise<{
        readonly logId: number;
        readonly bytes: Uint8Array;
        readonly packets: readonly Uint8Array[];
        readonly complete: true;
    }>;
    /** Explicit destructive native operation; never called by setup, reads, downloads or disconnect. */
    clearLogbook(): Promise<MovesenseResponse>;
    /** Explicit recording configuration; all UTF8/NUL paths must fit one negotiated ATT packet. Does not start logging. */
    setLoggerConfig(paths: readonly string[]): Promise<MovesenseResponse>;
    /** Explicit native logger state (ready2/logging3). Disconnect does not stop independent offline logging. */
    setLoggerState(state: 2 | 3): Promise<MovesenseResponse>;
    /** Explicit exact uint64 microseconds since epoch. Does not establish actual clock accuracy. */
    setUtcTime(microseconds: bigint): Promise<MovesenseResponse>;
    /** Explicit native system mode. Can power off/restart/enter DFU depending on firmware; never applied automatically. */
    setSystemMode(mode: number): Promise<MovesenseResponse>;
    stats(): {
        readonly received: number;
        readonly pendingReadings: number;
        readonly retainedBytes: number;
        readonly referencesUsed: number;
    };
    close(): Promise<MovesenseCloseReport>;
}
/** GSPv1 coordinator. One command at a time, no queued polling/retries, no ref reuse that could relabel a late packet. Imports/setup do not acquire samples. */
export declare function connectMovesense(input: MovesenseOptions): Promise<MovesenseConnection>;
