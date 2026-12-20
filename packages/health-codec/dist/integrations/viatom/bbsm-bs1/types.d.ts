import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomA5ReadonlyFrame } from "../a5-readonly.js";
import type { ViatomSdkInfo38 } from "../sdk-info.js";
import type { viatomBs1Access } from "./access.js";
import type { ViatomBs1FileData, ViatomBs1FileList, ViatomBs1FileName, ViatomBs1FileOptions, ViatomBs1FileDownload, ViatomBs1FileContent } from "./record-types.js";
/** BBSM BS1 / SDK185 / target1187. This is not BBSM S1 / SDK64. */
export interface ViatomBs1Frame extends ViatomA5ReadonlyFrame<"bbsm-bs1"> {
}
/** Full shared38-byte source INFO prefix, available capped serial and extensions. */
export interface ViatomBs1Info extends ViatomSdkInfo38 {
}
export interface ViatomBs1Battery {
    readonly kind: "battery";
    readonly raw: Uint8Array;
    /** Source0 normal,1 charging,2 charged,3 low battery; other values remain unknown. */
    readonly stateRaw: number;
    readonly state: "normal" | "charging" | "charged" | "low-battery" | null;
    /** Original unsigned percentage; no clamping or validity inferred. */
    readonly percentRaw: number;
    readonly millivoltsRaw: number;
    readonly volts: number;
    /** Source float32 division, separate from exact JS /1000. */
    readonly sdkVolts: number;
    readonly extensions: Uint8Array;
}
export interface ViatomBs1Switch {
    readonly raw: number;
    readonly kickQuiltOn: boolean;
    readonly tempOn: boolean;
    readonly rrOn: boolean;
    readonly lieDownSleepOn: boolean;
    readonly unknownBitsRaw: number;
}
export interface ViatomBs1Config {
    readonly kind: "config";
    readonly raw: Uint8Array;
    readonly lampSwitch: ViatomBs1Switch;
    readonly beepSwitch: ViatomBs1Switch;
    readonly remindSwitch: ViatomBs1Switch;
    /** Configuration thresholds are unsignedLE16 /10 Celsius, unlike signed live temperature. */
    readonly tempLowRaw: number;
    readonly tempHighRaw: number;
    readonly tempLowCelsius: number;
    readonly tempHighCelsius: number;
    readonly sdkTempLowCelsius: number;
    readonly sdkTempHighCelsius: number;
    /** Source unsigned bytes, breaths/minute; no advertised-range clamping. */
    readonly rrLowRaw: number;
    readonly rrHighRaw: number;
    /** Documented1..3; unknown values remain available. */
    readonly warningSensitiveRaw: number;
    /** 0 always on,255 off,1..254 minutes. */
    readonly lampWorkTimeRaw: number;
    readonly lampWorkTime: {
        readonly mode: "always-on" | "off";
        readonly minutes: null;
    } | {
        readonly mode: "minutes";
        readonly minutes: number;
    };
    /** Source unscaled byte, documented Celsius. */
    readonly dropTempCelsiusRaw: number;
    readonly extensions: Uint8Array;
}
export interface ViatomBs1Realtime {
    readonly kind: "realtime";
    readonly raw: Uint8Array;
    /** UnsignedLE32 source duration seconds; not a timestamp. */
    readonly durationSecondsRaw: number;
    readonly sdkDuration: number;
    /** 0 not worn,1 worn,2 charging,0x70 test,0x80 abnormal; others remain raw. */
    readonly deviceStatusRaw: number;
    /** 0 supine,1 right,2 left,3 prone,4 sitting. This is categorical posture, not accelerometer samples. */
    readonly attitudeRaw: number;
    /** SDK derived exactly attitude===3, not a separate alarm byte. */
    readonly attitudeAlarm: boolean;
    readonly leadOffRaw: number;
    /** Source true only for byte1. Unknown codes remain in leadOffRaw. */
    readonly leadOff: boolean;
    readonly respiratoryRateRaw: number;
    readonly respiratoryRateUnit: "breaths/min";
    /** Documented0 normal,1 low,2 high; no medical interpretation supplied. */
    readonly breathAlarmRaw: number;
    /** SignedLE16 /10 Celsius, with exact and source-f32 views. */
    readonly temperatureRaw: number;
    readonly temperatureCelsius: number;
    readonly sdkTemperatureCelsius: number;
    readonly temperatureFlagsRaw: number;
    readonly tempAlarmRaw: number;
    /** Source DTO calls bit2 kickQuiltAlarm; README describes a >3C/15min drop. Raw bit is authoritative. */
    readonly temperatureBit2: boolean;
    readonly sdkKickQuiltAlarm: boolean;
    readonly unknownTemperatureBitsRaw: number;
    readonly battery: ViatomBs1Battery;
    /** Additional LE32 startup counter omitted by README. Units/meaning not established; not a timestamp. */
    readonly startupRaw: number;
    readonly sdkStartup: number;
    readonly validity: "not-established";
    readonly extensions: Uint8Array;
}
export interface ViatomBs1QueryData {
    readonly "file-list": ViatomBs1FileList;
    readonly info: ViatomBs1Info;
    readonly battery: ViatomBs1Battery;
    readonly config: ViatomBs1Config;
    readonly realtime: ViatomBs1Realtime;
}
export type ViatomBs1Data = ViatomBs1FileData | ViatomBs1QueryData[keyof ViatomBs1QueryData] | {
    readonly kind: "response-error";
    readonly command: number;
    readonly packageTypeRaw: number;
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly reason: "short-known-prefix" | "unsupported-command" | "incomplete-file-list";
};
export interface ViatomBs1Reading<D extends ViatomBs1Data = ViatomBs1Data> {
    readonly kind: "bbsm-bs1-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: D;
    readonly frame: ViatomBs1Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomBs1Options {
    /** Explicit selected plaintext profile. No encrypted bootstrap or firmware guessing. */
    readonly profile: "bbsm-bs1-sdk139-plaintext-readonly";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default8192,hard65535 payload bytes. */ readonly maxPayloadBytes?: number;
    /** Default128,hard4096 unsolicited frames. */ readonly maxBufferedFrames?: number;
    /** Default1MiB,hard64MiB retained-array and generated-text budget. */ readonly maxBufferedBytes?: number;
    /** Default/hard255 directory entries; checked before per-name allocation. */ readonly maxFiles?: number;
}
export type ViatomBs1DeviceOptions = Omit<ViatomBs1Options, "signal">;
export interface ViatomBs1Metadata {
    readonly profile: "bbsm-bs1-sdk139-plaintext-readonly";
    readonly model: "BBSM BS1";
    readonly sdkModelId: 185;
    readonly deviceId: string;
    readonly identity: "selected-link-no-native-identity";
    readonly payloadMode: "explicit-plaintext";
    /** Audited plaintext contract and explicit unimplemented native-encryption requirements. */ readonly security: typeof viatomBs1Access;
    readonly mode: "readonly-passive-setup";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly maxPayloadBytes: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
    readonly maxFiles: number;
    /** null before transfer; true only after acknowledged native END, independent of transport closure. */ readonly fileReadClosed: boolean | null;
}
export interface ViatomBs1Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Empty0xF1 directory query; all unsigned count entries, signed SDK count/text views, complete raw/header/suffix retained. */
    getFileList(): Promise<ViatomBs1Reading<ViatomBs1FileList>>;
    /** Exact16-byte source name plus zero initial offset; absolute byte offsets and acknowledged END. Raw directory entries round-trip without text coercion. */
    readFile(name: ViatomBs1FileName, options?: ViatomBs1FileOptions): Promise<ViatomBs1FileDownload>;
    /** Same single download with source FileContent DTO. Content remains uninterpreted bytes; no stored sensor/clock schema is supplied by SDK. */
    readFileContent(name: ViatomBs1FileName, options?: ViatomBs1FileOptions): Promise<{
        readonly download: ViatomBs1FileDownload;
        readonly data: ViatomBs1FileContent;
    }>;
    /** One empty0xE1 query, no extra battery query or clock write. Header packageType retained without source gate. Reported serial is not authenticated. */
    getInfo(): Promise<ViatomBs1Reading<ViatomBs1Info>>;
    /** One empty0xE4 query; only packageType1 accepted as data. */
    getBattery(): Promise<ViatomBs1Reading<ViatomBs1Battery>>;
    /** One empty0x00 query, complete12-byte prefix and packageType1; no configuration writes. */
    getConfig(): Promise<ViatomBs1Reading<ViatomBs1Config>>;
    /** One empty0x02 query, complete20-byte prefix. Header packageType retained, not gated by source dispatcher. */
    getRtData(): Promise<ViatomBs1Reading<ViatomBs1Realtime>>;
    /** Nonblocking FIFO of unsolicited complete records, including errors/unknown bodies. */
    read(): Promise<ViatomBs1Reading | null>;
    /** Same cursor; default64, range1..256. */
    readBatch(limit?: number): Promise<readonly ViatomBs1Reading[]>;
    metadata(): ViatomBs1Metadata;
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
