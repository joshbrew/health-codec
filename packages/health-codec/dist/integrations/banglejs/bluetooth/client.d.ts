import { type BangleTransport, type BangleDevice, type BangleBluetooth } from './bluetooth.js';
import { type BangleBatch, type BangleStream } from './protocol.js';
export interface BangleOptions {
    targetUserId: string;
    connectionId: string;
    onBatch(batch: BangleBatch): void | Promise<void>;
    onError?(error: unknown): void;
    onDisconnect?(reason: 'requested' | 'aborted' | 'device' | 'error'): void;
    device?: BangleDevice;
    bluetooth?: BangleBluetooth;
    transport?: BangleTransport;
    signal?: AbortSignal;
    clock?: () => number;
    timeoutMs?: number;
}
export declare class BangleBusyError extends Error {
    constructor();
}
export declare class BangleCommandError extends Error {
    readonly opcode: string;
    readonly code: number;
    constructor(opcode: string, code: number, detail: string);
}
export interface BangleCapabilities {
    readonly board: string;
    readonly firmware: string;
    readonly streams: readonly BangleStream[];
    readonly clock: 'system-relative-callback-ms';
    readonly leaseMs: 5000;
}
/** Explicit foreground companion required. Connection only exchanges a hello; start is separate. */
export declare function connectBangle(options: BangleOptions): Promise<Readonly<{
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
    capabilities: BangleCapabilities;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[];
    readonly pendingBatches: 0 | 1;
    start(streams: readonly BangleStream[]): Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
    stop(): Promise<{
        discardedSamples: number;
    }>;
    ping: () => Promise<{
        [key: string]: unknown;
        op?: string;
        code: number;
    }>;
    close(): Promise<void>;
}>>;
export type BangleConnection = Awaited<ReturnType<typeof connectBangle>>;
