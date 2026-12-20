import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomFrame } from "../types.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
/** ECN model110 only: separate SDK dispatcher, never an ER1/ER2/ER3 alias. */
export interface ViatomEcnOptions {
    readonly profile: "ecn-sdk139-demand";
    readonly source: SourceIdentity;
    /** Granted link id, not a native serial. The SDK has no ECN INFO handshake. */
    readonly expectedDeviceId: string;
    /** Explicit reviewed radio behavior; no heuristic retry/fallback. */
    readonly responseCounter: "echo-request" | "preserve";
    /** Exactly one granted Web Bluetooth/Capacitor facade or owned host link. */
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Default5000ms, hard300000ms per request/setup stage. */
    readonly timeoutMs?: number;
    /** Default2000ms, hard30000ms. */
    readonly closeTimeoutMs?: number;
    /** Default8192, hard65535; checked before payload allocation. */
    readonly maxPayloadBytes?: number;
    /** Default0, hard1000ms between <=20-byte writes. */
    readonly writePauseMs?: number;
    readonly signal?: AbortSignal;
}
/** Native state prefix4; command03 extensions or waveform-reserved bytes survive. */
export interface ViatomEcnState {
    readonly state: number;
    readonly durationRaw: number;
    /** Source does not establish the duration unit. */
    readonly durationUnit: null;
    readonly mode: number;
    readonly reserved: Uint8Array;
    readonly raw: Uint8Array;
}
/** SDK byte[] waveform, channel-major; not ER signed16 ECG or calibrated millivolts. */
export interface ViatomEcnWave {
    readonly channels: number;
    readonly pointsPerChannel: number;
    readonly organization: "channel-major";
    /** Channel i occupies [i*pointsPerChannel,(i+1)*pointsPerChannel). */
    readonly values: Uint8Array;
    /** Zero-copy signed-byte view matching Java byte[], not a calibration claim. */
    readonly sdkSignedValues: Int8Array;
    readonly unit: "native-count";
    readonly sampleRateHz: null;
    readonly raw: Uint8Array;
}
export interface ViatomEcnLive {
    readonly state: ViatomEcnState;
    readonly wave: ViatomEcnWave;
    readonly raw: Uint8Array;
}
export type ViatomEcnJson = null | boolean | number | string | readonly ViatomEcnJson[] | {
    readonly [key: string]: ViatomEcnJson;
};
/** Reported JSON only; no diagnostic interpretation or executable instructions. */
export interface ViatomEcnDiagnosis {
    readonly entries: readonly ViatomEcnJson[];
    /** String-only convenience view, null if a future entry has another JSON shape. */
    readonly diagnoses: readonly string[] | null;
    readonly json: {
        readonly [key: string]: ViatomEcnJson;
    };
    readonly raw: Uint8Array;
}
export interface ViatomEcnFileEntry {
    /** Exact UTF-8 name; no case folding, trimming, truncation or user-prefix guessing. */
    readonly name: string;
    readonly raw: Uint8Array;
}
export interface ViatomEcnReading<T, K extends string> {
    readonly kind: K;
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: T;
    readonly frame: ViatomFrame;
    /** Final host receipt, never acquisition time or a reconstructed sampling clock. */
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export type ViatomEcnLiveReading = ViatomEcnReading<ViatomEcnLive, "ecn-live" | "ecn-collect">;
export type ViatomEcnStateReading = ViatomEcnReading<ViatomEcnState, "ecn-state">;
export type ViatomEcnDiagnosisReading = ViatomEcnReading<ViatomEcnDiagnosis, "ecn-diagnosis">;
export interface ViatomEcnMetadata {
    readonly family: "ecn";
    readonly model: "ECN";
    readonly sdkModelId: 110;
    readonly profile: "ecn-sdk139-demand";
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-serial";
    readonly mode: "readonly-demand";
    readonly responseCounter: ViatomEcnOptions["responseCounter"];
    readonly startupState: ViatomEcnState;
    readonly startupResponse: ViatomFrame;
}
export interface ViatomEcnCloseReport {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly fileReadClosed: boolean | null;
}
export interface ViatomEcnConnection {
    /** Subscribe and request state03 only. No INFO, clock write, start/stop or background poll. */
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomEcnMetadata;
    /** Command06/empty, exact10-byte state +3-byte dimensions +channel-major byte data. */
    read(): Promise<ViatomEcnLiveReading>;
    /** Command08/empty reads the existing collect buffer; never starts a collection. */
    getCollectData(): Promise<ViatomEcnLiveReading>;
    /** Command03/empty, four-byte native state prefix plus preserved extension bytes. */
    getState(): Promise<ViatomEcnStateReading>;
    /** Command07/empty, bounded UTF-8 JSON DiagnosisResult array plus untouched JSON/raw. */
    getDiagnosisResult(): Promise<ViatomEcnDiagnosisReading>;
    /** F1/empty, exact unsigned count +16-byte UTF-8 name slots. */
    listFiles(): Promise<{
        readonly source: SourceIdentity;
        readonly family: "ecn";
        readonly files: readonly ViatomEcnFileEntry[];
        readonly raw: ViatomFrame;
    }>;
    /** F2(name16+zero offset)/F3(absolute byte offset)/F4; opaque complete files only. */
    readFile(name: string, options?: ViatomA5FileOptions<"ecn">): Promise<ViatomA5FileDownload<"ecn">>;
    stats(): {
        readonly frames: number;
        readonly polls: number;
    };
    close(): Promise<ViatomEcnCloseReport>;
}
/** Explicit ECN push/control profile; separate from the read-only demand handle. */
export interface ViatomEcnStreamOptions extends Omit<ViatomEcnOptions, "profile"> {
    readonly profile: "ecn-sdk139-stream";
    /** Optional explicit startup effects, after state03; each true issues its own acknowledged command. */
    readonly startup?: {
        readonly realtime?: true;
        readonly collection?: true;
    };
    /** Default32/hard4096 complete retained packets. Overflow closes, never overwrites. */
    readonly maxQueuedPackets?: number;
    /** Default1MiB/hard64MiB; charges raw frame+payload+decoded snapshot backing bytes. */
    readonly maxQueuedBytes?: number;
}
export type ViatomEcnControlName = "start-rt-data" | "stop-rt-data" | "start-collect" | "stop-collect";
/** Source status1 acknowledgement only; does not establish physical acquisition state. */
export interface ViatomEcnControlReceipt<N extends ViatomEcnControlName = ViatomEcnControlName> {
    readonly kind: "ecn-control";
    readonly source: SourceIdentity;
    readonly control: N;
    readonly acknowledgement: "native-status-1";
    readonly frame: ViatomFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomEcnControls {
    /** Last successful command only, null until explicitly requested. Never a live-state assertion. */
    readonly realtime: ViatomEcnControlReceipt | null;
    readonly collection: ViatomEcnControlReceipt | null;
}
export interface ViatomEcnStreamMetadata extends Omit<ViatomEcnMetadata, "profile" | "mode"> {
    readonly profile: "ecn-sdk139-stream";
    readonly mode: "explicit-push-control";
    readonly controls: ViatomEcnControls;
}
export interface ViatomEcnStreamCloseReport extends ViatomEcnCloseReport {
    readonly controls: ViatomEcnControls;
    readonly discardedPackets: number;
}
export interface ViatomEcnStreamConnection extends Omit<ViatomEcnConnection, "metadata" | "read" | "getCollectData" | "stats" | "close"> {
    /** State03 first, then only explicitly selected startup commands01 and/or04. */
    readonly ready: Promise<void>;
    metadata(): ViatomEcnStreamMetadata;
    /** Nonblocking FIFO pull of pushed06/08 packets, null when empty. No06/08 query or native timer. */
    read(): Promise<ViatomEcnLiveReading | null>;
    /** Command01/empty; retains raw ACK and permits packets before/during/after the acknowledgement. */
    startRtData(): Promise<ViatomEcnControlReceipt<"start-rt-data">>;
    /** Command02/empty; queued/tail packets remain readable. Does not stop collection. */
    stopRtData(): Promise<ViatomEcnControlReceipt<"stop-rt-data">>;
    /** Command04/empty; independent explicit recording/collection control. */
    startCollect(): Promise<ViatomEcnControlReceipt<"start-collect">>;
    /** Command05/empty; does not stop realtime. No inferred file completion or auto-download. */
    stopCollect(): Promise<ViatomEcnControlReceipt<"stop-collect">>;
    stats(): {
        readonly frames: number;
        readonly polls: number;
        readonly pushedPackets: number;
        readonly deliveredPackets: number;
        readonly queuedPackets: number;
        readonly queuedBytes: number;
        readonly discardedPackets: number;
    };
    /** Detaches only; explicit stop commands must be awaited separately when desired. */
    close(): Promise<ViatomEcnStreamCloseReport>;
}
