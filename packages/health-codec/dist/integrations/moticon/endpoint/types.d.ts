import type { SourceIdentity } from "../../../core/index.js";
import type { BytePortErrorCode } from "../../../local/ports.js";
import type { ReadOnlyBytePort, ByteSessionCloseReport } from "../../../local/byte-session.js";
export declare class MoticonEndpointError extends Error {
    readonly code: BytePortErrorCode | "format" | "sequence";
    constructor(code: BytePortErrorCode | "format" | "sequence");
}
/** Exact framing documented in OpenGo Programmer's Guide3.4. This pin does not
 * attest the mobile app's protobuf schema,firmware or physical device identity. */
export interface MoticonEndpointDecoderOptions {
    readonly profile: "opengo-guide-3.4-u16be";
    /** Payload bytes only;default/hard maximum65535. Zero allows empty envelopes only. */
    readonly maxMessageBytes?: number;
}
export interface MoticonEndpointFrame {
    readonly profile: "opengo-guide-3.4-u16be";
    readonly length: number;
    /** Complete exact prefix+payload,owned by the consumer. */
    readonly raw: Uint8Array;
    /** Shared subview of raw after the2-byte prefix. No protobuf fields are dropped/decoded. */
    readonly payload: Uint8Array;
}
export interface MoticonEndpointDiagnostics {
    readonly closed: boolean;
    readonly messages: number;
    readonly consumedBytes: number;
    readonly pendingBytes: number;
    readonly declaredLength: number | null;
    readonly workspaceBytes: number;
}
export interface MoticonEndpointDecoder {
    /** One fixed workspace,not a message history. False from emit stops at one
     * complete frame;retain the unconsumed suffix and feed it on next demand. */
    feed(bytes: Uint8Array, emit: (frame: MoticonEndpointFrame) => boolean | void): number;
    stats(): Readonly<MoticonEndpointDiagnostics>;
    /** Finite capture check only:reject partial prefix/body. Not a live EOF receipt. */
    finish(): void;
    close(): void;
}
export interface MoticonEndpointOptions extends MoticonEndpointDecoderOptions {
    readonly source: SourceIdentity;
    /** Explicit already-authorized byte source. Browser core opens no TCP socket
     * or BLE chooser,performs no writes and never discovers devices. */
    readonly openPort: (signal: AbortSignal) => ReadOnlyBytePort | Promise<ReadOnlyBytePort>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxChunkBytes?: number;
}
export interface MoticonEndpointMetadata {
    readonly profile: "opengo-guide-3.4-u16be";
    readonly framing: "uint16-big-endian-payload-length";
    readonly maxMessageBytes: number;
    readonly payload: "opaque-protobuf";
    readonly schema: "not-provided";
}
export interface MoticonEndpointReading {
    readonly source: Readonly<SourceIdentity>;
    /** Host receipt of the chunk completing this envelope,not device/acquisition time. */
    readonly receivedTimeMs: number;
    /** Local arrival order only. No insole sequence,side,sample clock or loss inference. */
    readonly receivedPacketIndex: number;
    readonly diagnostics: Readonly<MoticonEndpointDiagnostics>;
    readonly frame: MoticonEndpointFrame;
}
export interface MoticonEndpointSession {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    metadata(): MoticonEndpointMetadata;
    read(): Promise<MoticonEndpointReading>;
    stats(): Readonly<MoticonEndpointDiagnostics>;
    /** Closes the owned byte source;never claims the app or sensor acquisition stopped. */
    close(): Promise<ByteSessionCloseReport>;
}
