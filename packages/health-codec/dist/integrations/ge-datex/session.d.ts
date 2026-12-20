import { type SourceIdentity } from "../../core/index.js";
import { type ReadOnlyBytePort, type ByteSessionCloseReport } from "../../local/byte-session.js";
import { type DatexDecodeOptions, type DatexSerialFrame } from "./types.js";
export interface DatexFeedOptions extends DatexDecodeOptions {
    readonly mode: "passive-authorized-serial";
    readonly source: SourceIdentity;
    /** Host-selected,already transmitting bytes. No chooser,serial reconfiguration or requests are performed. */
    readonly openPort: (signal: AbortSignal) => ReadOnlyBytePort | Promise<ReadOnlyBytePort>;
    readonly signal?: AbortSignal;
    /** Whole setup/read budget,default15s,max300s. */
    readonly timeoutMs?: number;
    /** Cleanup acknowledgment budget,default2s,max30s;unconfirmed ownership is quarantined. */
    readonly closeTimeoutMs?: number;
    /** Maximum one host chunk,default64KiB,max1MiB. */
    readonly maxChunkBytes?: number;
}
export type DatexFeedMetadata = Required<DatexDecodeOptions> & {
    readonly maxChunkBytes: number;
} & ({
    readonly mode: "passive-authorized-serial";
} | {
    readonly mode: "active-host-reviewed-requests";
    /** Host write fulfillment only,not a native acceptance acknowledgment. */
    readonly readiness: "host-writes-completed";
    readonly startupRequests: number;
    readonly shutdownRequests: number;
    readonly expectedDriLevels: readonly number[];
    readonly expectedPlugIds?: readonly number[];
    /** Host-declared aggregate,not a measured device rate. */
    readonly declaredWaveformSamplesPerSecond: number;
});
export interface DatexReading {
    readonly source: Readonly<SourceIdentity>;
    readonly frame: DatexSerialFrame;
    /** Host receipt of the chunk completing the frame; not a monitor/sample clock. */
    readonly receivedTimeMs: number;
    /** Local monotonic packet index,not the8-bit device record number or a loss estimate. */
    readonly receivedPacketIndex: number;
}
export interface DatexSession {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    metadata(): Readonly<DatexFeedMetadata>;
    /** One native record,without background prefetch or another frame queue. */
    read(): Promise<DatexReading>;
    stats(): Readonly<{
        pendingBytes: number;
        frames: number;
        serialBytes: number;
    }>;
    close(): Promise<ByteSessionCloseReport>;
}
export declare function snapshotDatexSource(value: unknown): Readonly<SourceIdentity>;
export declare function snapshotDatexMetadata(value: unknown): Readonly<DatexFeedMetadata>;
/** Passive feed over the shared byte-port owner. It never writes,starts/stops the monitor or infers patient identity. */
export declare function openOwnedDatexFeed(input: DatexFeedOptions): Promise<{
    session: DatexSession;
    runIo: <T>(fn: () => Promise<T>) => Promise<T>;
}>;
/** Passive connection; no write capability or command plan is acquired. */
export declare function openDatexFeed(input: DatexFeedOptions): Promise<DatexSession>;
