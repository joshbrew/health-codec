import type { SourceIdentity } from "../../../core/index.js";
import type { BytePortErrorCode } from "../../../local/ports.js";
import type { ByteSessionOptions, ByteSessionCloseReport, ReadOnlyBytePort } from "../../../local/byte-session.js";
/** Host-selected NIC settings, not metadata negotiated or authenticated over TCP. */
export interface NeuroelectricsTcpLayout {
    /** Exact transmitted electrode order; repeated labels remain positional. */
    readonly eeg: readonly {
        readonly label: string;
    }[];
    /** Must match NIC's optional trailing marker-word setting; no autodetection. */
    readonly markers: boolean;
    /** Host-declared nominal EEG Hz, not an observed hardware clock. */
    readonly sampleRateHz: number;
}
export declare class NeuroelectricsTcpError extends Error {
    readonly code: BytePortErrorCode | "format" | "sequence";
    constructor(code: BytePortErrorCode | "format" | "sequence");
}
export interface NeuroelectricsTcpPacket {
    readonly format: "neuroelectrics-nic-tcp-int32be";
    readonly layout: Readonly<NeuroelectricsTcpLayout>;
    /** Connection-local count, starting at zero. No source timestamp/counter/loss indication is transmitted. */
    readonly firstSample: number;
    readonly sampleCount: number;
    /** Owned exact complete frame bytes, including optional signed marker words. */
    readonly bytes: Uint8Array;
    readonly channels: readonly {
        readonly channelIndex: number;
        readonly label: string;
        readonly unit: "nV";
        readonly values: Int32Array;
    }[];
    readonly markers?: Int32Array;
}
export interface NeuroelectricsTcpDiagnostics {
    readonly closed: boolean;
    readonly frames: number;
    readonly pendingBytes: number;
    readonly workspaceBytes: number;
}
export interface NeuroelectricsTcpDecoder {
    readonly layout: Readonly<NeuroelectricsTcpLayout>;
    /** Copies only consumed bytes. Return false from emit for backpressure, then retain the unconsumed suffix. Emits complete frames at the batch cap or end of this feed. */
    feed(bytes: Uint8Array, emit: (packet: NeuroelectricsTcpPacket) => boolean | void): number;
    /** Rejects an incomplete final frame. Live disconnect is not a verified recording EOF. */
    finish(): void;
    close(): void;
    stats(): Readonly<NeuroelectricsTcpDiagnostics>;
}
export interface NeuroelectricsTcpReadOptions {
    /** Default128,max4096 frames; complete frame bytes and owned decoded words together capped at4MiB. */
    readonly batchSamples?: number;
}
export type NeuroelectricsTcpPort<W extends boolean = false> = ReadOnlyBytePort & (W extends true ? {
    write(bytes: Uint8Array): Promise<void>;
} : {});
export interface NeuroelectricsTcpOptions<W extends boolean = false> extends Omit<ByteSessionOptions, "openPort">, NeuroelectricsTcpReadOptions {
    readonly openPort: (signal: AbortSignal) => NeuroelectricsTcpPort<W> | Promise<NeuroelectricsTcpPort<W>>;
    /** Explicit outbound marker grant. No native recording/stimulation commands are available. */
    readonly markerWrites?: W;
}
export interface NeuroelectricsTcpReading {
    readonly source: Readonly<SourceIdentity>;
    /** Host source tuple (target user,connection,device),not a shared clock or hardware identity. Use a fresh connectionId when restarting a counted acquisition. */ readonly clockId: string;
    readonly clock: "connection-local-count-no-source-timestamp";
    readonly sourceLoss: "not-observable";
    /** Host receipt time of the last contributing byte chunk; not acquisition time or synchronization evidence. */
    readonly receivedTimeMs: number;
    readonly receivedPacketIndex: number;
    readonly diagnostics: Readonly<NeuroelectricsTcpDiagnostics>;
    readonly packet: NeuroelectricsTcpPacket;
}
export interface NeuroelectricsTcpBaseSession {
    readonly closed: boolean;
    readonly layout: Readonly<NeuroelectricsTcpLayout>;
    /** Native transport open only, not proof of a NIC device/model/layout or first data. */
    readonly ready: Promise<void>;
    read(): Promise<NeuroelectricsTcpReading>;
    stats(): Readonly<NeuroelectricsTcpDiagnostics>;
    close(): Promise<ByteSessionCloseReport>;
}
export interface NeuroelectricsTcpMarkerReceipt {
    readonly code: number;
    readonly bytes: Uint8Array;
    /** Local transport write completed; NIC provides no acknowledgement in this contract. */
    readonly transportWritten: true;
    readonly nicAcknowledged: false;
}
export type NeuroelectricsTcpSession<W extends boolean = false> = NeuroelectricsTcpBaseSession & (W extends true ? {
    /** Serialized outbound write; code must be nonzero in [-2147483647,2147483647]. No confirmation that NIC recorded or displayed it. */
    writeMarker(code: number): Promise<NeuroelectricsTcpMarkerReceipt>;
} : {});
export interface NeuroelectricsTcpEeg extends Omit<NeuroelectricsTcpReading, "packet"> {
    readonly unit: "nV";
    readonly sampleRateHz: number;
    readonly firstSample: number;
    readonly sampleCount: number;
    /** Shared owned decoded native rows, with no float32 conversion, filtering or clipping. */
    readonly channels: NeuroelectricsTcpPacket["channels"];
}
