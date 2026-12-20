import type { ViatomVentilatorFileData, ViatomVentilatorRecordList, ViatomVentilatorListRequest, ViatomVentilatorFileOptions, ViatomVentilatorFileDownload, ViatomVentilatorStatistics } from "./record-types.js";
import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomA5ReadonlyFrame } from "../a5-readonly.js";
import type { viatomVentilatorAccess } from "./access.js";
import type { ViatomVentilatorMetadataData, ViatomVentilatorInfo, ViatomVentilatorVersionInfo, ViatomVentilatorSystemSetting, ViatomVentilatorMeasureSetting, ViatomVentilatorVentilationSetting, ViatomVentilatorWarningSetting } from "./metadata-types.js";
export declare const viatomVentilatorModels: Readonly<{
    readonly R20: 107;
    readonly R21: 115;
    readonly R10: 116;
    readonly R11: 117;
    readonly LERES: 108;
}>;
export type ViatomVentilatorModel = keyof typeof viatomVentilatorModels;
export interface ViatomVentilatorFrame extends ViatomA5ReadonlyFrame<"ventilator"> {
    /** SDK pkgType:1 success;other source values preserved as responses. */ readonly packageTypeRaw: number;
    /** Native header byte4. Source dispatcher does not verify a transaction echo. */ readonly counterRaw: number;
}
export interface ViatomVentilatorValues {
    readonly pressure: number;
    readonly ipap: number;
    readonly epap: number;
    readonly vt: number;
    readonly mv: number;
    readonly leak: number;
    readonly rr: number;
    readonly ti: number;
    readonly ie: number;
    readonly spo2: number;
    readonly pr: number;
    readonly hr: number;
}
export interface ViatomVentilatorParameters {
    readonly kind: "parameters";
    readonly raw: Uint8Array;
    /** Complete12 unsignedLE16 words,in pressure/ipap/epap/vt/mv/leak/rr/ti/ie/spo2/pr/hr order. */ readonly words: Uint16Array;
    /** Exact JS division;no clamping/sentinel or clinical validity inference. */ readonly values: ViatomVentilatorValues;
    /** Source float32 division for scaled fields,retained separately from exact values. */ readonly sdkValues: ViatomVentilatorValues;
    /** Pressure requires current device settings;cmH2O and hPa cannot be inferred from telemetry. */ readonly pressureUnit: "device-setting-required";
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorState {
    readonly kind: "state";
    readonly raw: Uint8Array;
    readonly ventilationModeRaw: number;
    readonly ventilatedRaw: number;
    /** SDK exactly-one boolean,not truthiness of unknown bytes. */ readonly ventilated: boolean;
    readonly deviceModeRaw: number;
    readonly standardRaw: number;
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorEvent {
    readonly kind: "event";
    readonly raw: Uint8Array;
    /** Original unsignedLE32 source seconds. SDK subtracts host timezone offset;we retain original and infer no epoch/UTC. */ readonly deviceTimestampRaw: number;
    readonly clockBasis: "device-seconds-unspecified-epoch-zone";
    readonly alarmRaw: number;
    readonly alarm: boolean;
    readonly alarmLevelRaw: number;
    readonly eventIdRaw: number;
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorRealtime {
    readonly kind: "realtime";
    readonly raw: Uint8Array;
    /** Source passes first40 bytes into24-byte parameter parser;16-byte suffix remains here. */ readonly parameters: ViatomVentilatorParameters;
    /** Source calls these wave_rate/vt_rate but uses them as array counts. No Hz inferred. */ readonly waveCountRaw: number;
    readonly volumeCountRaw: number;
    readonly pressureRaw: Int16Array;
    readonly pressureSdk: Float32Array;
    readonly flowRaw: Int16Array;
    readonly volumeRaw: Uint16Array;
    readonly sampleRateHz: null;
    readonly continuity: "not-established";
    readonly extensions: Uint8Array;
}
export type ViatomVentilatorData = ViatomVentilatorFileData | ViatomVentilatorMetadataData | ViatomVentilatorParameters | ViatomVentilatorState | ViatomVentilatorEvent | ViatomVentilatorRealtime | {
    readonly kind: "response-error";
    readonly command: number;
    readonly packageTypeRaw: number;
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly reason: "unsupported-command" | "short-known-prefix" | "incomplete-wave-body" | "incomplete-record-list";
};
export interface ViatomVentilatorOptions<M extends ViatomVentilatorModel = ViatomVentilatorModel> {
    readonly profile: "ventilator-sdk139-plaintext-readonly";
    readonly model: M;
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default8192/hard65535 ciphertext-free source payload bytes. */ readonly maxPayloadBytes?: number;
    /** Default4096/hard16384 samples in each declared waveform/volume array,before allocation. */ readonly maxSamples?: number;
    /** Default128/hard4096 queued unsolicited frames. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB retained-array budget. */ readonly maxBufferedBytes?: number;
    /** Default4096/hard6553 list rows; checked before allocating entries. */ readonly maxRecords?: number;
}
export type ViatomVentilatorDeviceOptions<M extends ViatomVentilatorModel = ViatomVentilatorModel> = Omit<ViatomVentilatorOptions<M>, "signal">;
export interface ViatomVentilatorReading<D extends ViatomVentilatorData = ViatomVentilatorData> {
    readonly kind: "ventilator-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: D;
    readonly frame: ViatomVentilatorFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomVentilatorMetadata<M extends ViatomVentilatorModel = ViatomVentilatorModel> {
    readonly profile: "ventilator-sdk139-plaintext-readonly";
    readonly model: M;
    readonly sdkModelId: (typeof viatomVentilatorModels)[M];
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-identity";
    readonly payloadMode: "explicit-plaintext";
    /** Canonical audited access boundary. Encrypted bootstrap is not implemented by this profile. */
    readonly security: typeof viatomVentilatorAccess;
    readonly mode: "readonly-passive-setup";
    readonly pressureUnit: "device-setting-required";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly maxPayloadBytes: number;
    readonly maxSamples: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
    readonly maxRecords: number;
    /** null before any transfer; true only after native END success, independently of transport closure. */ readonly fileReadClosed: boolean | null;
}
export interface ViatomVentilatorConnection<M extends ViatomVentilatorModel = ViatomVentilatorModel> {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Explicit readonly0x31 directory query; full original seconds/type/header/rows/suffix, no host timezone or implicit filename inference. */
    getFileList(request: ViatomVentilatorListRequest): Promise<ViatomVentilatorReading<ViatomVentilatorRecordList>>;
    /** Exact filename, source0x32/33/34, bounded allocation/chunks/deadline and acknowledged END. No resume/cache/deletion. */
    readFile(name: string, options?: ViatomVentilatorFileOptions): Promise<ViatomVentilatorFileDownload>;
    /** Same single transfer, then complete fixed314 statistics parsing, including every aggregate slot and raw bytes. */
    readStatisticsFile(name: string, options?: ViatomVentilatorFileOptions): Promise<{
        readonly download: ViatomVentilatorFileDownload;
        readonly data: ViatomVentilatorStatistics;
    }>;
    /** Explicit readonly0xE1 metadata/serial query. Reported serial is not an authenticated identity pin. */ getInfo(): Promise<ViatomVentilatorReading<ViatomVentilatorInfo>>;
    /** Explicit readonly0x15 five native version fields. */ getVersionInfo(): Promise<ViatomVentilatorReading<ViatomVentilatorVersionInfo>>;
    /** Explicit readonly0x16 system snapshot,including native pressure unit. Never changes/relabels telemetry. */ getSystemSetting(): Promise<ViatomVentilatorReading<ViatomVentilatorSystemSetting>>;
    /** Explicit readonly0x18 complete10-byte measurement configuration,including IPR and raw flags. */ getMeasureSetting(): Promise<ViatomVentilatorReading<ViatomVentilatorMeasureSetting>>;
    /** Explicit readonly0x20 complete14-byte configuration,including unexposed SDK inhale-duration limits. */ getVentilationSetting(): Promise<ViatomVentilatorReading<ViatomVentilatorVentilationSetting>>;
    /** Explicit readonly0x22 source thresholds. No warning/alarm setting write is exposed. */ getWarningSetting(): Promise<ViatomVentilatorReading<ViatomVentilatorWarningSetting>>;
    /** Explicit source0x36 readonly realtime parameter query;no ventilation/feed control. */ getRtParam(): Promise<ViatomVentilatorReading<ViatomVentilatorParameters>>;
    /** Explicit source0x35 readonly state query;no actuation. */ getRtState(): Promise<ViatomVentilatorReading<ViatomVentilatorState>>;
    /** Nonblocking unsolicited FIFO including state/parameters/events/combined data/errors/opaque records. */ read(): Promise<ViatomVentilatorReading | null>;
    /** Same cursor,1..256/default64 currently retained frames,one readiness await. */ readBatch(limit?: number): Promise<readonly ViatomVentilatorReading[]>;
    metadata(): ViatomVentilatorMetadata<M>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly pendingBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
