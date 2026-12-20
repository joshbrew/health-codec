import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** AA01 command/length/data/XOR. C1 and CE use fixed physical lengths despite the declared length byte. */
export interface ViatomAoj20aFrame {
    readonly family: "aoj20a";
    readonly command: number;
    readonly declaredLength: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
export type ViatomAoj20aMode = "adult-forehead" | "child-forehead" | "ear" | "object";
export interface ViatomAoj20aInfo {
    readonly raw: Uint8Array;
    readonly modeRaw: number;
    readonly mode: ViatomAoj20aMode | null;
    readonly batteryByteRaw: number;
    readonly batteryLevelRaw: number;
    readonly batteryUnknownBits: number;
    /** Documented levels1..10 multiplied by10; unknown codes remain null. */
    readonly batteryPercent: number | null;
    readonly versionRaw: number;
    /** SDK dots the decimal digits of a single byte:255 ->2.5.5. Not BCD or semantic firmware version. */
    readonly sdkVersion: string;
    readonly extension: Uint8Array;
}
export interface ViatomAoj20aTemperature {
    readonly kind: "temperature";
    readonly raw: Uint8Array;
    readonly temperatureRaw: number;
    readonly valueCelsius: number;
    readonly sdkValueCelsius: number;
    readonly unit: "degC";
    readonly modeRaw: number;
    readonly mode: ViatomAoj20aMode | null;
}
export interface ViatomAoj20aDeviceError {
    readonly kind: "device-error";
    readonly raw: Uint8Array;
    readonly codeRaw: number;
    readonly reason: "ambient-out-of-range" | "object-below-range" | "object-above-range" | "body-below-range" | "body-above-range" | null;
}
export interface ViatomAoj20aRecord {
    readonly raw: Uint8Array;
    readonly extension: Uint8Array;
    readonly numberRaw: number;
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly calendarValid: boolean;
    readonly clockBasis: "device-civil-minute";
    readonly temperatureRaw: number;
    readonly valueCelsius: number;
    readonly sdkValueCelsius: number;
    readonly unit: "degC";
}
export interface ViatomAoj20aReading {
    readonly kind: "aoj20a-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomAoj20aTemperature | ViatomAoj20aDeviceError;
    readonly frame: ViatomAoj20aFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomAoj20aOptions {
    readonly profile: "aoj20a-sdk139-readonly";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Optional independently known version-byte pin; the protocol has no native serial. */
    readonly expectedVersionRaw?: number;
    /** Exactly one granted disconnected BLE/Capacitor facade or owned host link. No scan/backend download. */
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    /** Default5000ms/hard300000ms, including awaited callbacks/stalled writes. */
    readonly timeoutMs?: number;
    /** Default2000ms/hard30000ms. */
    readonly closeTimeoutMs?: number;
    /** Default0/hard1000ms between bounded native writes. */
    readonly writePauseMs?: number;
    /** Default32/hard4096 complete live/error packets, no overwrite. */
    readonly maxQueuedPackets?: number;
    /** Default64KiB/hard4MiB; raw+payload+decoded snapshot backing stores. */
    readonly maxQueuedBytes?: number;
}
export interface ViatomAoj20aHistoryOptions {
    /** Default256/hard4096 records. Row numbers are preserved, not required unique or sequential. */
    readonly maxRecords?: number;
    /** Default30000ms/hard300000ms for complete D3/C3 transaction including awaited observers. */
    readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Awaited for backpressure; cannot mutate the returned history or native source bytes. */
    readonly onRecord?: (record: ViatomAoj20aRecord, frame: ViatomAoj20aFrame) => void | Promise<void>;
}
export interface ViatomAoj20aHistory {
    readonly source: SourceIdentity;
    readonly model: "AOJ-20A";
    readonly records: readonly ViatomAoj20aRecord[];
    readonly frames: readonly ViatomAoj20aFrame[];
    readonly end: ViatomAoj20aFrame;
    readonly request: Uint8Array;
    readonly complete: true;
    /** Source terminator only, not an attested whole-device snapshot or verified record count. */
    readonly completion: "source-C3-terminator";
}
export interface ViatomAoj20aMetadata {
    readonly model: "AOJ-20A";
    readonly sdkModelId: 18;
    readonly profile: "aoj20a-sdk139-readonly";
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-serial";
    readonly info: ViatomAoj20aInfo;
    readonly infoResponse: ViatomAoj20aFrame;
    readonly mode: "readonly-passive";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
}
export interface ViatomAoj20aConnection {
    /** Subscribe then D5 info only; never SDK automatic D2 clock sync, D4 delete or D1 measurement request. */
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomAoj20aMetadata;
    getInfo(): Promise<ViatomAoj20aInfo>;
    /** Nonblocking bounded FIFO live/error pull. No polling; errors remain typed readings, not fabricated temperatures. */
    read(): Promise<ViatomAoj20aReading | null>;
    /** Explicit D1/body000000 and next C1/CE after request admission. No native request counter/correlation claim. */
    requestTemperature(): Promise<ViatomAoj20aReading>;
    /** Explicit D3; C3 record prefixes8+ until source terminator shorter than8 bytes. No clock write,history deletion or automatic replay. */
    readHistory(options?: ViatomAoj20aHistoryOptions): Promise<ViatomAoj20aHistory>;
    stats(): {
        readonly frames: number;
        readonly receivedPackets: number;
        readonly queuedPackets: number;
        readonly queuedBytes: number;
        readonly discardedPackets: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly nativeAcquisitionStopped: false;
        readonly discardedPackets: number;
    }>;
}
