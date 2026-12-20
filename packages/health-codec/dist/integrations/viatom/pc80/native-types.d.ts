import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomPc80Feed, ViatomPc80Packet, ViatomPc80Frame } from "./types.js";
import type { ViatomError } from "../types.js";
import type { ViatomPc80RecordHeader } from "./recording.js";
export interface ViatomPc80RecordingChunk {
    /** Zero-based byte offset in the original fixed file, excluding native sequence bytes. */
    readonly offset: number;
    /** Zero-based data chunk index; the terminal AA is not counted as a data chunk. */
    readonly index: number;
    readonly total: number;
    readonly sequence: number;
    readonly bytes: Uint8Array;
    readonly receivedTimeMs: number;
    readonly frame: ViatomPc80Frame;
}
export interface ViatomPc80RecordingTransferOptions {
    readonly profile: "pc80b-scp-fixed-9796-v1";
    readonly waveCodec: "raw12le-centered2048";
    /** Native completion requires verified file and all section CRCs;no preserve fallback. */
    readonly checksum: "require";
    /** Default120000ms,hard3600000ms. Bounds transfer from55 and each readRecording wait. */
    readonly transferTimeoutMs?: number;
    /** Default1024,hard65536 data chunks;no sequence deduplication/reordering. */
    readonly maxChunks?: number;
    /** Default8,hard64 queued callback/ACK jobs,including active work. Overflow closes without ACK. */
    readonly maxPendingChunks?: number;
    /** Awaited before data ACK. Own snapshots;mutating callback data cannot change the accumulated file. */
    readonly onChunk?: (chunk: ViatomPc80RecordingChunk) => void | Promise<void>;
}
export interface ViatomPc80RecordingProgress {
    readonly phase: "armed" | "receiving" | "finishing" | "complete" | "closed";
    readonly receivedBytes: number;
    readonly chunks: number;
    readonly pendingChunks: number;
    readonly total: number;
}
export interface ViatomPc80RecordingDownload {
    readonly bytes: Uint8Array;
    readonly metadata: ViatomPc80RecordHeader & {
        readonly integrity: ViatomPc80RecordHeader["integrity"] & {
            readonly verified: true;
            readonly policy: "require";
        };
    };
    /** Terminal ACK write completed after strict size/structure and all CRC checks;not device/persistence acceptance. */
    readonly transportComplete: true;
    readonly chunks: number;
    readonly transfer: ViatomPc80Frame;
    readonly end: ViatomPc80Frame;
}
export interface ViatomPc80Calendar {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    /** Java Calendar convention:Sunday1..Saturday7. Must agree with the supplied date. No timezone is inferred. */
    readonly weekday: number;
}
export interface ViatomPc80NativeOptions {
    readonly profile: "pc80b-150hz-v1";
    readonly session: "native";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Exact reviewed6/8-byte INFO payload,including hardware/algorithm bytes. Snapshotted before I/O. */
    readonly expectedInfoBytes: Uint8Array;
    /** Exact12 native serial bytes from TRANS_SET55,never the reference's dummy INFO serial. */
    readonly expectedSerialBytes: Uint8Array;
    readonly expectedDeviceType: number;
    readonly expectedFilterMode?: 0 | 1;
    /** Exactly one granted Web Bluetooth/Capacitor-compatible facade or explicit host byte-link. */
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Default5000ms,max300000ms per native request/write/open stage. No speculative retry. */
    readonly timeoutMs?: number;
    /** Default2000ms,max30000ms,including pending native-work fencing. */
    readonly closeTimeoutMs?: number;
    /** Default8,hard64 fully validated packets. Overflow fails closed before an ACK for that packet. */
    readonly maxBufferedFrames?: number;
    /** Default16,hard64 pending native writes,serialized as complete commands. */
    readonly maxPendingWrites?: number;
    /** Disabled by default. Explicit1000 enables the manufacturer's one-second heartbeat after serial verification. */
    readonly heartbeatMs?: false | 1000;
    /** Optional explicit response to device-led clock33 requests,only after INFO+serial verification.
     * Caller supplies the calendar;this package never obtains local time or silently syncs a device.
     */
    readonly timeSync?: (request: ViatomPc80Frame, signal: AbortSignal) => ViatomPc80Calendar | Promise<ViatomPc80Calendar>;
    /** Opt-in one device-led fixed SCP transfer per session. Absent means recording55 is rejected. */
    readonly recording?: ViatomPc80RecordingTransferOptions;
    readonly signal?: AbortSignal;
}
export interface ViatomPc80NativeMetadata {
    readonly profile: "pc80b-150hz-v1";
    readonly deviceId: string;
    readonly info: Extract<ViatomPc80Packet, {
        kind: "info";
    }> | null;
    readonly transfer: Extract<ViatomPc80Packet, {
        kind: "transfer";
    }> | null;
    readonly infoVerified: boolean;
    readonly serialVerified: boolean;
    readonly transferMode: "unknown" | "continuous" | "recording";
    readonly recording: ViatomPc80RecordingProgress | null;
    readonly heartbeatEnabled: boolean;
    readonly nativeAckOwner: "health-codec";
    readonly readyScope: "info-verified";
    /** Sanitized protocol/lifecycle failure code,available from this native snapshot after close. */
    readonly failureCode: ViatomError["code"] | null;
}
export interface ViatomPc80TimeWrite {
    readonly calendar: ViatomPc80Calendar;
    readonly raw: Uint8Array;
    /** Native transport write completed;the wire has no separately established time-accepted receipt. */
    readonly acknowledgement: "transport-write-only";
}
export interface ViatomPc80NativeStats {
    readonly receivedFrames: number;
    readonly deliveredFrames: number;
    readonly bufferedFrames: number;
    readonly pendingBytes: number;
    readonly pendingWrites: number;
    readonly transferAcks: number;
    readonly dataAcks: number;
    readonly rejectedTransfers: number;
    readonly heartbeatWrites: number;
    readonly timeWrites: number;
    readonly discardedFrames: number;
    readonly discardedPartialBytes: number;
}
export interface ViatomPc80NativeClose {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
}
export interface ViatomPc80NativeTools {
    /** Exact INFO11 refresh;rechecks the declared byte pin. */
    getInfo(): Promise<Extract<ViatomPc80Packet, {
        kind: "info";
    }>>;
    /** Explicit readonly FF status request;one pending request at a time. */
    sendHeartbeat(): Promise<Extract<ViatomPc80Packet, {
        kind: "battery";
    }>>;
    /** Explicit binary clock33 write,only after both native pins;never implies device acceptance. */
    syncTime(calendar: ViatomPc80Calendar): Promise<ViatomPc80TimeWrite>;
    /** Wait for the explicitly armed device-led recording;does not initiate a file send on the device. One cached verified file per session. */
    readRecording(options?: {
        readonly signal?: AbortSignal;
    }): Promise<ViatomPc80RecordingDownload>;
    nativeMetadata(): ViatomPc80NativeMetadata;
    nativeStats(): ViatomPc80NativeStats;
}
export interface ViatomPc80NativeFeed extends ViatomPc80Feed, ViatomPc80NativeTools {
    /** Subscribe and read pinned INFO only. Device-led55 must separately verify serial/model/filter before acceptance/data ACKs. */
    readonly ready: Promise<void>;
    close(): Promise<ViatomPc80NativeClose>;
}
