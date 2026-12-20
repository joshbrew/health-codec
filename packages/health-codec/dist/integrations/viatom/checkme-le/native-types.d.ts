import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomFrame } from "../types.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
import type { ViatomCheckmeLeLogKind, ViatomCheckmeLeLogHeader } from "./types.js";
export interface ViatomCheckmeLeInfoPins {
    readonly SN: string;
    readonly Model: string;
    readonly SoftwareVer: string;
    readonly FileVer: string;
    readonly SPCPVer: string;
}
export interface ViatomCheckmeLeInfo extends ViatomCheckmeLeInfoPins {
    readonly HardwareVer?: string;
    readonly Region?: string;
    readonly LanguageVer?: string;
    readonly CurLanguage?: string;
    readonly Application?: string;
    readonly json: Readonly<Record<string, unknown>>;
    readonly raw: Uint8Array;
}
export interface ViatomCheckmeLeCalendarInput {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
}
export interface ViatomCheckmeLeNativeOptions {
    readonly profile: "checkme-le-classic-v1";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly expectedInfo: ViatomCheckmeLeInfoPins;
    /** Explicit contract choice. preserve does not claim reply/request correlation;echo-request additionally requires exact u16 equality. No fallback. */
    readonly responseCounter: "preserve" | "echo-request";
    /** Reviewed four-byte LE start-size reply. Other size-reply dialects are unsupported. */
    readonly sizeReplyBytes: 4;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (e?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Default5000ms,hard300000ms per open/subscribe/write/reply/callback stage. */
    readonly timeoutMs?: number;
    /** Default2000ms,hard30000ms;uncertain close retains native ownership. */
    readonly closeTimeoutMs?: number;
    /** Default8192,hard65535 per native payload;strict framing,not an MTU claim. */
    readonly maxPayloadBytes?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomCheckmeLeDownloadOptions {
    readonly signal?: AbortSignal;
    /** Default4MiB,hard64MiB;allocation follows the declared size check. */ readonly maxBytes?: number;
    /** Default8192,hard65536;04 request counters start0 and do not wrap within a transfer. */ readonly maxChunks?: number;
    /** Default120000ms,hard3600000ms for the entire download including callbacks/END. */ readonly timeoutMs?: number;
    /** Awaited before the next04 request. Receives independent snapshots;file accumulation precedes callback. */
    readonly onChunk?: (chunk: ViatomCheckmeLeNativeChunk) => void | Promise<void>;
}
export interface ViatomCheckmeLeNativeChunk {
    readonly source: SourceIdentity;
    readonly name: string;
    readonly offset: number;
    readonly total: number;
    readonly index: number;
    readonly requestCounter: number;
    readonly done: boolean;
    readonly raw: ViatomFrame;
}
export interface ViatomCheckmeLeDownload {
    readonly source: SourceIdentity;
    readonly name: string;
    readonly bytes: Uint8Array;
    readonly declaredBytes: number;
    readonly chunks: number;
    readonly start: ViatomFrame;
    readonly end: ViatomFrame;
    /** Exact declared byte count and successful05 status reply;whole-file integrity remains unverified. */ readonly complete: true;
    readonly integrity: "unverified";
}
export interface ViatomCheckmeLeNativeMetadata {
    readonly profile: "checkme-le-classic-v1";
    readonly deviceId: string;
    readonly source: SourceIdentity;
    readonly info: ViatomCheckmeLeInfo;
    readonly infoResponse: ViatomFrame;
    readonly responseCounter: "preserve" | "echo-request";
    readonly sizeReplyBytes: 4;
    readonly startup: "info-only";
    readonly fileState: "none" | "possibly-open" | "closed";
}
export interface ViatomCheckmeLeClose {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly fileReadClosed: boolean | null;
    readonly nativeAcquisitionStopped: false;
}
export interface ViatomCheckmeLeNativeConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    getInfo(): Promise<ViatomCheckmeLeInfo>;
    readFile(name: string, options?: ViatomCheckmeLeDownloadOptions): Promise<ViatomCheckmeLeDownload>;
    /** Known-name ecg.dat/oxi.dat/2dlc.dat/temp.dat transfer,then strict existing list reader validation. No speculative07/08/09 commands. */
    readLog<K extends ViatomCheckmeLeLogKind>(kind: K, options?: ViatomCheckmeLogDownloadOptions): Promise<ViatomCheckmeLeDownload & {
        readonly kind: K;
        readonly metadata: ViatomCheckmeLeLogHeader<K>;
    }>;
    /** Caller calendar only;writes SetTIME YYYY-MM-DD,HH:mm:ss after identity pins. No automatic clock read/sync. */
    syncTime(calendar: ViatomCheckmeLeCalendarInput): Promise<{
        readonly calendar: ViatomCheckmeLeCalendarInput;
        readonly text: string;
        readonly response: ViatomFrame;
        readonly acknowledgement: "status-zero";
    }>;
    metadata(): ViatomCheckmeLeNativeMetadata;
    stats(): {
        readonly frames: number;
        readonly requests: number;
        readonly chunks: number;
        readonly downloads: number;
        readonly discardedPartialBytes: number;
    };
    close(): Promise<ViatomCheckmeLeClose>;
}
