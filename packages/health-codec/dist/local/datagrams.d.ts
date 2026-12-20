import { createSource } from "../core/index.js";
import type { SourceIdentity } from "../core/index.js";
export type DatagramErrorCode = "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership";
export interface SourceDatagram {
    readonly bytes: Uint8Array;
    readonly receivedTimeMs: number;
    readonly peer?: {
        readonly address: string;
        readonly port: number;
    };
}
export interface DatagramPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<SourceDatagram>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
/** Fixed-destination datagrams;the host selects the peer before opening. */
export interface DuplexDatagramPort extends DatagramPort {
    write(bytes: Uint8Array): Promise<void>;
}
export interface DatagramCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly nativeAcquisitionStopped: false;
}
export interface DatagramFeedOptions {
    readonly source: SourceIdentity;
    readonly openDatagrams: (signal: AbortSignal) => DatagramPort | Promise<DatagramPort>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxDatagramBytes?: number;
    readonly maxPacketsPerDatagram?: number;
    /** Explicit capability grant. Defaultfalse;read-only feeds never invoke a port writer. */
    readonly allowWrites?: boolean;
}
export interface DatagramFeed<B> {
    readonly closed: boolean;
    read(): Promise<B>;
    /** One bounded writer may run alongside one reader;requires explicit allowWrites. */
    write(bytes: Uint8Array): Promise<void>;
    stats(): {
        readonly datagrams: number;
        readonly packets: number;
    };
    close(): Promise<DatagramCloseReport>;
}
/** One bounded datagram lifecycle shared by source codecs. All sources claim the same feed ownership registry. */
export declare function connectDatagramFeed<B, E extends Error & {
    readonly code: string;
}>(input: DatagramFeedOptions, ErrorType: {
    new (code: DatagramErrorCode): E;
}, project: (datagram: SourceDatagram, context: {
    source: ReturnType<typeof createSource>;
    index: number;
    maxDatagramBytes: number;
    maxPacketsPerDatagram: number;
}) => {
    batch: B;
    packetCount: number;
}): Promise<DatagramFeed<B>>;
