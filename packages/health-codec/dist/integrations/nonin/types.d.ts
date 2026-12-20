import type { SourceIdentity } from "../../core/index.js";
/** OEM III 4518-001-10 Rev J UART modes; other models/revisions need their own specification. */
export type NoninFormat = 1 | 2 | 7;
export declare class NoninError extends Error {
    readonly code: "input" | "format" | "checksum" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "transport" | "ownership";
    constructor(code: "input" | "format" | "checksum" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "transport" | "ownership");
}
export interface NoninPulseRate {
    /** Native 9-bit beats/min value. 511 is missing, retained verbatim. */
    readonly value: number;
    readonly unit: "beats/min";
    readonly missing: boolean;
    /** Published display range only; does not establish clinical validity. */
    readonly inDocumentedRange: boolean;
}
export interface NoninSaturation {
    /** Native 7-bit percent value. 127 is missing, retained verbatim. */
    readonly value: number;
    readonly unit: "%";
    readonly missing: boolean;
    readonly inDocumentedRange: boolean;
}
export interface NoninBasicStatus {
    readonly byte: number;
    readonly sensorDisconnect: boolean;
    readonly outOfTrack: boolean;
    readonly lowPerfusion: boolean;
    readonly marginalPerfusion: boolean;
    readonly artifact: boolean;
}
export interface NoninWaveStatus {
    readonly byte: number;
    readonly sensorDisconnect: boolean;
    readonly artifact: boolean;
    readonly outOfTrack: boolean;
    readonly sensorAlarm: boolean;
    /** Two perfusion bits: 00 unspecified, 01 green, 10 red, 11 yellow. */
    readonly perfusion: "unspecified" | "green" | "red" | "yellow";
    readonly sync: boolean;
}
export interface NoninBasicPacket {
    readonly format: 1;
    readonly raw: Uint8Array;
    readonly status: NoninBasicStatus;
    readonly pulseRate: {
        readonly standard4: NoninPulseRate;
    };
    readonly oxygenSaturation: {
        readonly standard4: NoninSaturation;
    };
    readonly integrity: "framing-only";
}
export interface NoninWavePacket<F extends 2 | 7 = 2 | 7> {
    readonly format: F;
    /** Exact checked 125-byte packet, including reserved fields and checksum bytes. */
    readonly raw: Uint8Array;
    readonly statuses: readonly NoninWaveStatus[];
    /** All 25 floating bytes, including reserved fields and unused high bits. */
    readonly floating: Uint8Array;
    readonly firmwareRevision: number;
    readonly pulseRate: {
        /** Four-beat standard pulse value, updated per beat; not the held display field. */
        readonly standard4: NoninPulseRate;
        /** Eight-beat standard pulse value, distinct from the four-beat estimator. */
        readonly standard8: NoninPulseRate;
        /** Display values may hold prior in-track readings; inspect all statuses. */
        readonly display4: NoninPulseRate;
        /** Eight-beat display pulse; may hold previous in-track output during out-of-track. */
        readonly display8: NoninPulseRate;
    };
    readonly oxygenSaturation: {
        /** Four-beat standard SpO2; native slew/averaging behavior is retained. */
        readonly standard4: NoninSaturation;
        /** Eight-beat standard SpO2, independently reported by the device. */
        readonly standard8: NoninSaturation;
        /** Four-beat display output; may retain previous in-track readings for ten seconds. */
        readonly display4: NoninSaturation;
        /** Eight-beat display output; inspect packet statuses before using a held value. */
        readonly display8: NoninSaturation;
        /** Four-beat average without the native slew-rate limit. */
        readonly fast4: NoninSaturation;
        /** Native unaveraged, non-slew-limited SpO2; not red/IR optical samples. */
        readonly beatToBeat: NoninSaturation;
    };
    readonly ppg: {
        /** Vendor pleth, not separate raw red/IR detector samples or calibrated volts. */
        readonly samples: F extends 2 ? Uint8Array : Uint16Array;
        readonly encoding: F extends 2 ? "vendor-compressed-8bit" : "vendor-pleth-16bit";
        /** Published nominal UART rate, not measured host timing or the separate 250Hz hardware pin. */
        readonly nominalSampleRateHz: 75;
        readonly statuses: readonly NoninWaveStatus[];
    };
    readonly integrity: "additive-checksum-and-packet-phase";
}
export type NoninPacket<F extends NoninFormat = NoninFormat> = F extends 1 ? NoninBasicPacket : F extends 2 | 7 ? NoninWavePacket<F> : never;
export interface NoninDiagnostics {
    readonly receivedBytes: number;
    readonly acceptedPackets: number;
    readonly discardedBytes: number;
    readonly discardedPackets: number;
    readonly checksumErrors: number;
    readonly framingErrors: number;
    readonly pendingBytes: number;
}
/** Owned, explicitly selected UART or host byte tunnel. No writes or device configuration required. */
export interface NoninPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
/** Shared explicitly owned transport/lifecycle options; wire-specific settings are declared by each route. */
export interface NoninLinkOptions {
    readonly source: SourceIdentity;
    /** Host owns port choice and baud/mode configuration. An abort-ignoring callback may finish late; its port is closed on arrival. */
    readonly openPort: (signal: AbortSignal) => NoninPort | Promise<NoninPort>;
    readonly signal?: AbortSignal;
    /** Deadline covers the entire opening/read, not each fragment. Default 15s. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Hard bound per host read, default 64KiB; no unbounded transport stash. */
    readonly maxChunkBytes?: number;
}
export interface NoninOptions<F extends NoninFormat = NoninFormat> extends NoninLinkOptions {
    readonly format: F;
    /** Default fail after initial synchronization. Resync explicitly discards corrupt/incomplete packets. */
    readonly corruption?: "fail" | "resync";
}
export interface NoninBatch<F extends NoninFormat = NoninFormat> {
    readonly source: SourceIdentity;
    readonly packet: NoninPacket<F>;
    /** Host receipt of the chunk completing this packet, not a device/UTC sample timestamp. */
    readonly receivedTimeMs: number;
    /** Accepted local packet order only; native payload has no loss counter or hardware timestamps. */
    readonly receivedPacketIndex: number;
    readonly clock: "host-receipt-no-device-clock";
    readonly lossDetection: "framing-only" | "checksum-and-framing-only-no-sample-counter";
    readonly diagnostics: NoninDiagnostics;
}
export interface NoninCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly partialBytes: number;
    /** Closing the link sends no stop command and cannot prove hardware acquisition stopped. */
    readonly nativeAcquisitionStopped: false;
}
export interface NoninConnection<F extends NoninFormat = NoninFormat> {
    readonly closed: boolean;
    read(): Promise<NoninBatch<F>>;
    stats(): NoninDiagnostics;
    close(): Promise<NoninCloseReport>;
}
