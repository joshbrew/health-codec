import { createSource } from "../core/index.js";
import type { SourceIdentity } from "../core/index.js";
import type { BytePortErrorCode } from "./ports.js";
/** An exclusively owned selected byte transport. No configuration or writes are performed here. */
export interface ReadOnlyBytePort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface ByteSessionOptions {
    readonly source: SourceIdentity;
    readonly openPort: (signal: AbortSignal) => ReadOnlyBytePort | Promise<ReadOnlyBytePort>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxChunkBytes?: number;
}
export interface ByteSessionCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly partialBytes: number;
    readonly nativeAcquisitionStopped: false;
}
/** Internal whole-operation deadline/cancellation fence. Native I/O must still use
 * read() or runByteSessionIo();do not track the task itself as a native resource,
 * since a task may await owned close while its read fails. */
export declare function runByteSessionTask<T>(session: object, fn: () => Promise<T>): Promise<T>;
/** Internal duplex fence for adapters owning a write capability. No write method
 * is added to read-only session handles or exposed by their public device types. */
export declare function runByteSessionIo<T>(session: object, fn: () => Promise<T>): Promise<T>;
/** Shared read-only owner/deadline/lease lifecycle across explicit wire codecs.
 * This private runtime is emitted once so different integrations cannot acquire the same port.
 */
export declare function openByteSession<P, D extends {
    pendingBytes: number;
}, R, E extends Error>(input: ByteSessionOptions, decoder: {
    feed(bytes: Uint8Array, emit: (packet: P) => boolean | void): number;
    stats(): D;
    /** Optional scratch release,after partial-byte accounting during owned close. */
    close?(): void;
}, project: (packet: P, meta: {
    source: ReturnType<typeof createSource>;
    receivedTimeMs: number;
    receivedPacketIndex: number;
    diagnostics: D;
}) => R, minimumChunkBytes: number, ErrorType: new (code: BytePortErrorCode) => E): Promise<Readonly<{
    readonly closed: boolean;
    close: () => Promise<ByteSessionCloseReport>;
    stats: () => D;
    read(): Promise<R>;
}>>;
