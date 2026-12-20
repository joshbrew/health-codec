import type { SourceIdentity } from "../../core/index.js";
import type { ReadOnlyBytePort, ByteSessionCloseReport } from "../../local/byte-session.js";
import { DatexError, type DatexDecodeOptions, type DatexErrorCode } from "./types.js";
import type { DatexPhysiologyRequestOptions, DatexWaveformRequestOptions, DatexSerialSettings } from "./control-types.js";
import type { DatexSession, DatexFeedMetadata } from "./session.js";
export type DatexStartupCommand = ({
    readonly kind: "physiology";
} & Omit<DatexPhysiologyRequestOptions, "profile">) | ({
    readonly kind: "waveform";
    readonly requestType: 0;
    /** One positive integer host-reviewed rate per selected ID. Aggregate must not exceed 600 samples/s; not measured or inferred. */
    readonly sampleRatesHz: readonly number[];
} & Omit<DatexWaveformRequestOptions, "profile" | "requestType">);
export type DatexShutdownCommand = ({
    readonly kind: "physiology";
    readonly intervalSeconds: 0;
} & Omit<DatexPhysiologyRequestOptions, "profile" | "intervalSeconds">) | ({
    readonly kind: "waveform";
    readonly requestType: 1;
} & Omit<DatexWaveformRequestOptions, "profile" | "requestType">);
export interface DatexWritePort extends ReadOnlyBytePort {
    /** Fulfillment acknowledges host I/O only, not monitor acceptance. */
    write(bytes: Uint8Array): Promise<void>;
}
export interface DatexOpenPortContext {
    readonly settings: DatexSerialSettings;
    readonly signal: AbortSignal;
    readonly timeoutMs: number;
    readonly closeTimeoutMs: number;
}
export interface DatexActiveOptions extends DatexDecodeOptions {
    /** Explicit selection of observation writes. Use openDatexFeed for a passive feed. */
    readonly mode: "active-host-reviewed-requests";
    readonly source: SourceIdentity;
    /** Trusted host-selected serial endpoint. Apply the supplied settings and native cleanup bound. */
    readonly openPort: (context: DatexOpenPortContext) => DatexWritePort | Promise<DatexWritePort>;
    /** Ordered 1..8 reviewed startup commands. Physiology intervals must be positive; trends require an earlier displayed request at the same level.
     * At most one waveform command; its declared aggregate must fit 600 samples/s. Nothing is implicitly added. */
    readonly startup: readonly DatexStartupCommand[];
    /** Ordered 1..8 explicit stop commands. Each startup kind/level must have a corresponding stop.
     * Native stop scope can cover all output on this exclusive serial endpoint; no acknowledgment is assumed. */
    readonly shutdown: readonly DatexShutdownCommand[];
    /** Native input header levels accepted by this host's reviewed model/software contract. Not inferred from outgoing level. */
    readonly expectedDriLevels: readonly number[];
    /** Optional 1..256 unique native plug IDs, 0..65535; not authentication or an application user identifier. */
    readonly expectedPlugIds?: readonly number[];
    readonly signal?: AbortSignal;
    /** Total open+startup budget and each later read/write operation, default 15 s, maximum 300 s. */
    readonly timeoutMs?: number;
    /** Total stop+port-cleanup budget, default 2 s, range 30..30000 ms. Stop budget = min(500, floor(total/3)) ms. */
    readonly closeTimeoutMs?: number;
    readonly maxChunkBytes?: number;
}
export interface DatexActiveCloseReport extends ByteSessionCloseReport {
    /** Counts native calls actually dispatched, including a rejected or unresolved write. */
    readonly startupWritesAttempted: number;
    readonly startupWritesCompleted: number;
    readonly stopWritesAttempted: number;
    readonly stopWritesCompleted: number;
    readonly stopWritesSkipped: number;
    /** A required stop failure makes forced true, even if the port itself closed cleanly. */
    readonly stopFailure: "none" | "in-flight" | "closed" | "deadline" | "transport";
    /** Host write completion is never promoted to monitor acknowledgment. */
    readonly nativeRequestAcknowledged: false;
}
/** Setup failed before a handle could be returned. Carries the same truthful cleanup
 * receipt used by close(), so common handles/server supervision can retain quarantine. */
export declare class DatexStartupError extends DatexError {
    readonly closeResult: Readonly<DatexActiveCloseReport>;
    constructor(code: DatexErrorCode, closeResult: Readonly<DatexActiveCloseReport>);
}
export interface DatexActiveStats {
    readonly pendingBytes: number;
    readonly frames: number;
    readonly serialBytes: number;
    /** Delivered records passing host DRI/plug filters, distinct from decoded frame count. */
    readonly observedRecords: number;
    readonly startupWritesAttempted: number;
    readonly startupWritesCompleted: number;
    readonly stopWritesAttempted: number;
    readonly stopWritesCompleted: number;
    readonly writing: boolean;
    /** Raw write fulfillment after its phase was fenced; it never changes the saved close receipt. */
    readonly lateWriteCompletions: number;
}
export interface DatexActiveSession extends DatexSession {
    metadata(): Readonly<Extract<DatexFeedMetadata, {
        mode: "active-host-reviewed-requests";
    }>>;
    stats(): Readonly<DatexActiveStats>;
    /** Copies of the reviewed native descriptions. No writable internal byte arrays are exposed. */
    plan(): Readonly<{
        startup: readonly DatexStartupCommand[];
        shutdown: readonly DatexShutdownCommand[];
    }>;
    close(): Promise<DatexActiveCloseReport>;
}
