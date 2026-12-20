import { type SourceIdentity } from "../../core/index.js";
import { type ReadOnlyBytePort, type ByteSessionCloseReport } from "../../local/byte-session.js";
import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import { type MindrayAseriesProfile, type MindrayAseriesSerialFrame } from "./types.js";
import type { MindrayAseriesConnection, MindrayAseriesReading } from "./feed-types.js";
export interface MindrayAseriesSerialFeedOptions<P extends ReadOnlyBytePort = ReadOnlyBytePort> {
    readonly profile: MindrayAseriesProfile;
    readonly mode: "passive-authorized-serial";
    /** Host-owned routing attribution,not a patient association inferred from serial bytes. */
    readonly source: SourceIdentity;
    readonly openPort: (signal: AbortSignal) => P | Promise<P>;
    readonly signal?: AbortSignal;
    /** Setup/whole-read deadline,default15s,max300s. No timer remains during consumer pauses. */
    readonly timeoutMs?: number;
    /** Cleanup confirmation budget,default2s,max30s. Forced/unsettled transports stay leased. */
    readonly closeTimeoutMs?: number;
    /** Default1MiB,max16MiB-4;payload only,not the CRC suffix/boundaries. */
    readonly maxMessageBytes?: number;
    /** One native host chunk,default64KiB,max1MiB. */
    readonly maxChunkBytes?: number;
}
export interface MindrayAseriesSerialDiagnostics {
    readonly pendingBytes: number;
    readonly capacityBytes: number;
    readonly failed: boolean;
    readonly closed: boolean;
}
export interface MindrayAseriesSerialReport {
    readonly kind: "serial";
    /** Opaque optimized message and exact verified wire bytes. No Ethernet fields/measurement meaning is synthesized. */
    readonly frame: MindrayAseriesSerialFrame;
}
export interface MindrayAseriesSerialReceipt {
    readonly source: Readonly<SourceIdentity>;
    readonly frame: MindrayAseriesSerialFrame;
    /** Host receipt for the chunk completing this frame,never device/acquisition time. */
    readonly receivedTimeMs: number;
    readonly receivedPacketIndex: number;
    readonly diagnostics: MindrayAseriesSerialDiagnostics;
}
export type MindrayAseriesSerialReading = MindrayAseriesReading<MindrayAseriesSerialReceipt, MindrayAseriesSerialReport>;
export interface MindrayAseriesSerialSession<P extends ReadOnlyBytePort = ReadOnlyBytePort> extends MindrayAseriesConnection<MindrayAseriesSerialReceipt, MindrayAseriesSerialReport> {
    readonly source: Readonly<SourceIdentity>;
    readonly api: {
        readonly port: () => P;
        readonly lastCloseResult: ByteSessionCloseReport | undefined;
    };
    read(): Promise<MindrayAseriesSerialReading>;
    stats(): MindrayAseriesSerialDiagnostics;
    close(): Promise<ByteSessionCloseReport>;
}
/** Read-only serial CRC acquisition on the shared byte-session owner. Host selects/authorizes/configures the port.
 * No chooser,writes,ACK,start/stop command,background read,successor-frame predecode or synthetic EOF. */
export declare function openMindrayAseriesSerialFeed<P extends ReadOnlyBytePort>(input: MindrayAseriesSerialFeedOptions<P>): Promise<MindrayAseriesSerialSession<P>>;
type SerialRoute<P extends ReadOnlyBytePort> = PullRoute<MindrayAseriesSerialSession<P>, MindrayAseriesSerialReading> & {
    readonly select: (r: MindrayAseriesSerialReading) => MindrayAseriesSerialReading;
};
export type MindrayAseriesSerialDefinition<P extends ReadOnlyBytePort = ReadOnlyBytePort> = PullDeviceDefinition<MindrayAseriesSerialFeedOptions<P>, MindrayAseriesSerialSession<P>, MindrayAseriesSerialReading, {
    readonly events: SerialRoute<P>;
}>;
/** Only common events are advertised for opaque optimized serial payloads. Exact native methods/port remain on .api.connection(). */
export declare function mindrayAseriesSerialDevice<P extends ReadOnlyBytePort = ReadOnlyBytePort>(): MindrayAseriesSerialDefinition<P>;
export {};
