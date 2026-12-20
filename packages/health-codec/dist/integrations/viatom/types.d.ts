import type { ViatomOxy2Ppg } from "./oxy2-models/raw-ppg.js";
import type { SourceIdentity } from "../../core/index.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import type { HidDeviceLike } from "../../local/ports.js";
import type { ViatomRawPpg } from "./oxy-models/raw-ppg.js";
export declare const viatomHid: Readonly<{
    readonly vendorId: 6421;
    readonly productId: 62268;
    readonly reportId: 0;
    readonly reportBytes: 64;
    readonly payloadBytes: 63;
}>;
export interface ViatomHidCollection {
    readonly inputReports?: readonly {
        readonly reportId: number;
        readonly items: readonly {
            readonly reportSize: number;
            readonly reportCount: number;
        }[];
    }[];
    readonly outputReports?: readonly {
        readonly reportId: number;
        readonly items: readonly {
            readonly reportSize: number;
            readonly reportCount: number;
        }[];
    }[];
    readonly children?: readonly ViatomHidCollection[];
}
/** Granted WebHID or explicit host provider. Descriptor-less hosts must meet the same64-byte contract. */
export interface ViatomHidDevice extends HidDeviceLike {
    readonly vendorId: number;
    readonly productId: number;
    readonly productName?: string;
    readonly collections?: readonly ViatomHidCollection[];
}
export interface ViatomHidIdentity {
    readonly kind: "hid";
    readonly deviceId: string;
    readonly vendorId: 0x1915;
    readonly productId: 0xf33c;
    readonly reportId: 0;
    readonly reportBytes: 64;
    readonly payloadBytes: 63;
}
export interface ViatomHidReport {
    readonly direction: "received" | "written";
    readonly reportId: 0;
    readonly raw: Uint8Array;
    readonly bytes: Uint8Array;
    /** Native input receipt or output write acknowledgement;never acquisition time. */ readonly hostTimeMs: number;
}
export interface ViatomHidSelection {
    readonly device: ViatomHidDevice;
    /** Host-assigned route id,not an attested hardware identifier. Must equal expectedDeviceId. */ readonly id: string;
    /** Native manager disconnect events;defaults to navigator.hid when available. */ readonly events?: EventTarget;
    /** Default64,max4096;overflow closes rather than evicting native reports. */ readonly maxQueuedReports?: number;
    /** Awaited unredacted trace,including handshake bytes when enabled;no history retained by default. */ readonly onReport?: (report: ViatomHidReport) => void | Promise<void>;
}
export interface ViatomHidStats {
    readonly receivedReports: number;
    readonly writtenReports: number;
    readonly receivedBytes: number;
    readonly writtenBytes: number;
}
export type ViatomFamily = "oxy" | "oxy2";
/** Shared envelope families;device payloads use separate concrete parsers and factories. */
export type ViatomWireFamily = ViatomFamily | "er1" | "er2" | "er3" | "ecn" | "lepod" | "bp2" | "bp2w" | "lpbp2w" | "bp3" | "pf10aw1" | "oxy-s3" | "oxy-s2" | "oxy-si";
export declare class ViatomError extends Error {
    readonly code: "input" | "format" | "unsupported" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "device" | "access-required";
    readonly nativeStatus?: number | undefined;
    constructor(code: "input" | "format" | "unsupported" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "device" | "access-required", nativeStatus?: number | undefined);
}
export declare const viatomGatt: Readonly<{
    oxy: Readonly<{
        service: "14839ac4-7d7e-415c-9a42-167340cf2339";
        command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
        response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
    oxy2: Readonly<{
        service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
        command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
        response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
export interface ViatomFrame {
    /** Explicitly decrypted bytes;payload/raw always remain unedited wire bytes. */
    readonly decodedPayload?: Uint8Array;
    readonly cipher?: "aes-128-ecb-pkcs7";
    /** Present on session replies:final HID report receipt or GATT callback-completion time,never sensor acquisition time. */
    readonly receivedTimeMs?: number;
    readonly family: ViatomWireFamily;
    readonly sequence: number;
    readonly status: number;
    readonly command?: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomWave {
    /** Original unsigned counts,including native marker bytes156/246. No interpolation. */
    readonly values: Uint8Array;
    /** 1 when the corresponding original value is156/246;0 for a regular sample. */
    readonly marker: Uint8Array;
    /** OxyII native u32 waveform offset,not an unwrapped clock or UTC timestamp. */
    readonly sourceOffset?: number;
    readonly unit: "native-count";
    readonly sampleRateHz: null;
    readonly raw: Uint8Array;
}
/** Sentinel flags are explicit;values are never clipped,smoothed,combined or replaced. */
export interface ViatomLive {
    readonly family: ViatomFamily;
    readonly command: number;
    readonly spo2: number;
    readonly pulseRate: number;
    readonly piRaw: number;
    readonly spo2Invalid: boolean;
    readonly pulseInvalid: boolean;
    readonly piScale: 10;
    readonly batteryPercent: number;
    readonly batteryState: number;
    readonly motion?: number;
    readonly sensor?: number;
    readonly runStatus?: number;
    readonly flags?: number;
    readonly steps?: number;
    readonly leadOn?: boolean;
    readonly reportedDuration?: number;
    readonly wave?: ViatomWave;
    readonly raw: Uint8Array;
}
/** Expected INFO keys;unknown vendor additions stay in the original JSON object. */
export interface ViatomOxyInfo {
    readonly family: "oxy";
    readonly SN?: string | number;
    readonly SoftwareVer?: string | number;
    readonly HardwareVer?: string | number;
    readonly BootloaderVer?: string | number;
    readonly FileVer?: string | number;
    readonly Model?: string | number;
    readonly Region?: string | number;
    readonly SPCPVer?: string | number;
    readonly CurMode?: string | number;
    readonly CurState?: string | number;
    readonly BranchCode?: string | number;
    readonly CurTIME?: string | number;
    readonly CurBAT?: string | number;
    readonly CurBatState?: string | number;
    readonly FileList?: string | number;
    readonly CurOxiThr?: string | number;
    readonly OxiSwitch?: string | number;
    readonly HRSwitch?: string | number;
    readonly HRLowThr?: string | number;
    readonly HRHighThr?: string | number;
    readonly CurMotor?: string | number;
    readonly LightingMode?: string | number;
    readonly LightStr?: string | number;
    readonly json: Readonly<Record<string, unknown>>;
    readonly raw: Uint8Array;
}
export interface ViatomOxy2Info {
    readonly family: "oxy2";
    readonly hardware: number;
    readonly firmware: readonly [number, number, number, number];
    readonly bootloader: readonly [number, number, number, number];
    readonly branchBytes: Uint8Array;
    readonly fileVersion: number;
    readonly projectId: number;
    readonly deviceType: number;
    readonly protocolBytes: readonly [number, number];
    readonly calendar: {
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly hour: number;
        readonly minute: number;
        readonly second: number;
    };
    readonly maxPacketLength: number;
    readonly serial: string;
    readonly serialBytes: Uint8Array;
    readonly raw: Uint8Array;
}
export type ViatomInfo = ViatomOxyInfo | ViatomOxy2Info;
export interface ViatomConfig {
    /** Native configuration snapshot only. This API never writes these settings. */
    readonly switches: number;
    readonly spo2Threshold: number;
    readonly pulseLow: number;
    readonly pulseHigh: number;
    readonly motor: number;
    readonly buzzer: number;
    readonly displayMode: number;
    readonly brightness: number;
    readonly storageInterval: number;
    readonly utcOffsetTenthsRaw: number;
    readonly raw: Uint8Array;
}
export interface ViatomBattery {
    readonly state: number;
    readonly percent: number;
    readonly millivolts: number;
    readonly raw: Uint8Array;
}
export interface ViatomSummary {
    readonly asleepSeconds: number;
    readonly averageSpo2: number;
    readonly minimumSpo2: number;
    readonly drops3: number;
    readonly drops4: number;
    readonly percentBelow90: number;
    readonly secondsBelow90: number;
    readonly dipsBelow90: number;
    readonly oxygenScoreRaw: number;
    readonly steps: number;
    readonly averagePulse?: number;
}
export interface ViatomRecordHeader {
    readonly family: ViatomFamily;
    readonly version: number;
    readonly samples: number;
    readonly stride: 2 | 3 | 5;
    readonly header: Uint8Array;
    readonly trailer?: Uint8Array;
    readonly summary: ViatomSummary;
    readonly integrity: "not-provided" | "sum32-verified" | "sum32-mismatch";
    readonly declaredBytes?: number;
    readonly declaredCount?: number;
    readonly mode?: number;
    /** OxyII header word8;references disagree about its meaning. Preserved without inference. */
    readonly headerTag?: number;
    /** Raw local calendar or ambiguous vendor wall-clock word;neither asserts UTC. */
    readonly timing: {
        readonly kind: "device-calendar";
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly hour: number;
        readonly minute: number;
        readonly second: number;
        readonly durationSeconds: number;
        readonly nominalInterval: {
            readonly numerator: number;
            readonly denominator: number;
            readonly source: "duration/count";
        } | null;
    } | {
        readonly kind: "device-wall-word";
        readonly word8: number;
        readonly intervalSeconds: number;
        readonly interpretation: "source-profile-not-utc";
    };
}
export interface ViatomRecordBlock {
    readonly start: number;
    readonly count: number;
    readonly sampleIndices: Uint32Array;
    readonly spo2: Uint8Array;
    readonly pulseRate: Uint16Array;
    readonly flags: Uint8Array;
    readonly motion: Uint8Array | null;
    readonly spo2Invalid: Uint8Array;
    readonly pulseInvalid: Uint8Array;
    readonly raw: Uint8Array;
    readonly done: boolean;
}
export interface ViatomRecording {
    /** Independent metadata snapshot,including full native header/trailer and source summary. */
    metadata(): ViatomRecordHeader;
    /** Copy at most4096 source samples;start/count never round,merge or resample. */
    readBlock(start: number, count: number): ViatomRecordBlock;
    /** Complete original finalized file,returned as a new copy. */
    bytes(): Uint8Array;
}
export interface ViatomRecordOptions {
    readonly family: ViatomFamily;
    readonly maxBytes?: number;
    readonly maxSamples?: number;
    readonly checksum?: "require" | "preserve";
}
export interface ViatomMetadata<F extends ViatomFamily = ViatomFamily> {
    readonly family: F;
    readonly deviceId: string;
    readonly info: Extract<ViatomInfo, {
        family: F;
    }>;
    readonly infoResponse: ViatomFrame;
    readonly mode: "read-only-plaintext" | "file-sync-plaintext" | "file-sync-encrypted";
    /** Receipt for the selected native preparation contract. Never contains a token/session key. */
    readonly preparation?: ViatomOxy2Preparation;
    readonly hid?: ViatomHidIdentity;
    readonly expectedSerial?: string;
}
export interface ViatomCloseReport {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    /** null=no file open/reset attempted;false=remote file handle cleanup was not acknowledged. */
    readonly fileReadClosed: boolean | null;
    /** Native10/00 command receipt only;does not prove a measurement stopped or restore an unknown prior setting. */
    readonly autoRtSwitch: "not-written" | "possibly-zero" | "zero-acknowledged";
    /** null=no cipher factory invoked;false=provider cleanup not acknowledged. */
    readonly cipherClosed: boolean | null;
}
export interface ViatomOxy2TransportReceipt {
    /** Exact selected native link id,not a model name. */
    readonly deviceId: string;
    /** Host-confirmed negotiated MTU before discovery/handshake. Profile accepts247..517;this field does not negotiate it. */
    readonly attMtu: number;
    readonly notificationMode: "notification";
}
export interface ViatomOxy2NativeAccess {
    readonly mode: "t8520-no-reply";
    /** Exact source firmware branch;unsupported branches are not automatically tried. */
    readonly expectedBranch: "2D010001" | "2D010002";
    /** A confirmed receipt or an awaited host readback after connection/INFO. Negotiation must already be established by the transport. */
    readonly transport: ViatomOxy2TransportReceipt | ((context: {
        readonly deviceId: string;
        readonly signal: AbortSignal;
    }) => ViatomOxy2TransportReceipt | Promise<ViatomOxy2TransportReceipt>);
    /** Explicit request for native AUTO_RT_SWITCH10 with byte00. Its prior value is unknown and is not restored. */
    readonly autoRtSwitch: 0;
    /** Explicit F4 before listing to clear the reported stale-file-handle condition. Defaultfalse;may affect pre-existing remote read state. */
    readonly clearFileReadState?: boolean;
    /** Auth observation window,default1000ms,100..5000ms. No reply is expected;any complete/partial reply fails closed. */
    readonly quietMs?: number;
    /** Protocol token time only,default current Unix seconds. Does not write RTC. */
    readonly unixSeconds?: number;
    /** Exactly four printable ASCII characters,default0000. Not silently extracted/truncated from a serial number. */
    readonly serialPrefix?: string;
}
export type ViatomFileAccess = ViatomOxy2NativeAccess | ViatomHidNativeAccess | ViatomKeyReplyAccess | {
    readonly mode: "host-prepared-plaintext";
    readonly maxChunkBytes: number;
};
/** USB capture profile uses desktop u32 LE token time and does not assert a BLE MTU. */
export interface ViatomHidNativeAccess extends Omit<ViatomOxy2NativeAccess, "mode" | "expectedBranch" | "transport"> {
    readonly mode: "o2rings-hid-no-reply";
    readonly expectedBranch: "2D010001";
}
interface ViatomPreparationBase {
    readonly autoRtSwitch: "zero-acknowledged";
    readonly configuration: ViatomConfig;
    readonly configurationRaw: ViatomFrame;
    readonly fileReadReset?: ViatomFrame;
    /** Host completion time only. */
    readonly completedTimeMs: number;
}
export type ViatomOxy2Preparation = ViatomPreparationBase & ({
    readonly profile: "t8520-no-reply";
    readonly auth: "no-reply-observed";
    readonly quietMs: number;
    readonly branch: "2D010001" | "2D010002";
    readonly transport: ViatomOxy2TransportReceipt & {
        readonly kind: "ble";
    };
} | {
    readonly profile: "o2rings-hid-no-reply";
    readonly auth: "no-reply-observed";
    readonly quietMs: number;
    readonly branch: "2D010001";
    readonly transport: ViatomHidIdentity;
} | ({
    readonly branch: string;
    readonly firmware: readonly [number, number, number, number];
    readonly auth: "key-reply-observed";
    readonly cipher: "aes-128-ecb-pkcs7";
    readonly authEncoding: "sdk-bit-shifts" | "desktop-u32le";
    readonly encryptedReplyCommands: readonly ViatomEncryptedReplyCommand[];
} & ({
    readonly profile: "oxy2-ble-key-reply";
    readonly transport: ViatomOxy2TransportReceipt & {
        readonly kind: "ble";
    };
} | {
    readonly profile: "oxy2-hid-key-reply";
    readonly transport: ViatomHidIdentity;
})));
/** Exactly the implemented read operations that the selected firmware contract may encrypt. */
export type ViatomEncryptedReplyCommand = 0 | 4 | 5 | 225 | 228 | 241 | 242 | 243;
export interface ViatomCipherSession {
    readonly algorithm: "aes-128-ecb-pkcs7";
    readonly closed: boolean;
    /** Encrypt owned/snapshotted plaintext with PKCS7,including a full padding block for aligned input. Return a fresh ciphertext within maxPayloadBytes. */
    encrypt(plain: Uint8Array): Uint8Array | Promise<Uint8Array>;
    /** Decode nonempty block-aligned ciphertext,validate/remove PKCS7,and return a fresh plaintext copy. Reject bad padding;never return undecoded ciphertext. */
    decrypt(wire: Uint8Array): Uint8Array | Promise<Uint8Array>;
    /** Stop admission,drain/cancel owned work,and erase owned key buffers. No raw diagnostic text should escape. */
    close(): void | Promise<void>;
}
/** Factory must take its own key copy before resolving;the supplied temporary buffer is erased after it settles. */
export type ViatomCipherFactory = (key: Uint8Array, context: {
    readonly signal: AbortSignal;
    readonly maxPayloadBytes: number;
}) => ViatomCipherSession | Promise<ViatomCipherSession>;
interface ViatomKeyReplyBase extends Omit<ViatomHidNativeAccess, "mode" | "expectedBranch" | "quietMs"> {
    /** Exact caller-specified branch/firmware pins. This protocol contract does not claim a reviewed product model. */
    readonly expectedBranch: string;
    readonly expectedFirmware: readonly [number, number, number, number];
    readonly authEncoding: "sdk-bit-shifts" | "desktop-u32le";
    readonly createCipher: ViatomCipherFactory;
    /** Default1000ms,max10000ms. No reply is a failure,never plaintext fallback. */
    readonly authTimeoutMs?: number;
    /** Exact per-command policy;default all implemented SDK read opcodes. No block-length-based guessing. */
    readonly encryptedReplyCommands?: readonly ViatomEncryptedReplyCommand[];
}
export type ViatomKeyReplyAccess = ViatomKeyReplyBase & ({
    readonly mode: "oxy2-ble-key-reply";
    readonly transport: ViatomOxy2NativeAccess["transport"];
} | {
    readonly mode: "oxy2-hid-key-reply";
});
export interface ViatomFileEntry {
    /** Exact native name;never truncated,converted to a Date,or used as a filesystem path. */
    readonly name: string;
    readonly index: number;
    /** File listing does not report a size. READ_START supplies it later. */
    readonly size: null;
    /** Original16-byte slot for OxyII;classic names are preserved in raw INFO JSON. */
    readonly rawName?: Uint8Array;
}
export interface ViatomFileList {
    readonly source: SourceIdentity;
    readonly family: ViatomFamily;
    readonly files: readonly ViatomFileEntry[];
    /** Complete INFO(Oxy) or F1(OxyII) response. */
    readonly raw: ViatomFrame;
}
export interface ViatomFileChunk {
    readonly source: SourceIdentity;
    readonly family: ViatomFamily;
    readonly name: string;
    readonly offset: number;
    readonly total: number;
    readonly block: number;
    readonly done: boolean;
    /** Unedited native response including payload and complete envelope. Valid for retention. */
    readonly raw: ViatomFrame;
}
export interface ViatomFileDownload {
    readonly source: SourceIdentity;
    readonly family: ViatomFamily;
    readonly name: string;
    /** Complete unmodified file. No parser,score calculation or filesystem write runs implicitly. */
    readonly bytes: Uint8Array;
    readonly declaredBytes: number;
    readonly chunks: number;
    readonly start: ViatomFrame;
    readonly end: ViatomFrame;
    readonly complete: true;
}
export interface ViatomFileOptions {
    /** Full file allocation cap,default4MiB,max64MiB. Validated before opening the file. */
    readonly maxBytes?: number;
    /** Reply count cap,default8192,max65536;classic block numbers never wrap. */
    readonly maxChunks?: number;
    /** Overall transfer deadline including callback time,default120s,max3600s. Per-command deadline also applies. */
    readonly timeoutMs?: number;
    /** Cancellation closes the session;unacknowledged remote file closure remains explicit. */
    readonly signal?: AbortSignal;
    /** Awaited one chunk at a time with no prefetch. Return promptly or observe the session's cancellation. */
    readonly onChunk?: (chunk: ViatomFileChunk) => void | Promise<void>;
}
export interface ViatomLiveReading {
    readonly kind: "live";
    readonly source: SourceIdentity;
    readonly receivedTimeMs: number;
    readonly index: number;
    readonly readings: readonly ViatomLive[];
    readonly frames: readonly ViatomFrame[];
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomProfileReading {
    readonly kind: "profile";
    readonly source: SourceIdentity;
    readonly profile: ViatomMetadata | ViatomRecordHeader;
}
/** Family-specific classic1C or OxyII05 optical demand response;sample indexes count delivered rows across this session only. */
export interface ViatomRawPpgReading<F extends ViatomFamily = "oxy"> {
    readonly kind: "raw-ppg";
    readonly source: SourceIdentity;
    readonly data: F extends "oxy2" ? ViatomOxy2Ppg : ViatomRawPpg;
    readonly frame: ViatomFrame & {
        readonly family: F;
    };
    readonly receivedTimeMs: number;
    readonly index: number;
    readonly startIndex: number;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomRecordReading {
    readonly kind: "recording";
    readonly source: SourceIdentity;
    readonly metadata: ViatomRecordHeader;
    readonly block: ViatomRecordBlock;
}
export type ViatomReading = ViatomLiveReading | ViatomProfileReading | ViatomRecordReading | ViatomRawPpgReading<ViatomFamily>;
interface ViatomConnectionBase<F extends ViatomFamily> {
    /** Resolves after selected-link ownership,notification subscription,INFO identity readback and any explicitly selected native preparation. */
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Cached INFO snapshot;does not acquire data. Literal family selects its exact INFO type. */
    metadata(): ViatomMetadata<F>;
    /** Demand-only live query. Oxy returns parameters plus optional separate waveform reply;OxyII returns command04. */
    read(): Promise<ViatomLiveReading>;
    /** Refreshes native INFO and rechecks configured serial and configured stable classic/binary INFO pins. */
    getInfo(): Promise<Extract<ViatomInfo, {
        family: F;
    }>>;
    /** OxyII E4 battery fields;classic Oxy17 parameter snapshot including battery. */
    getBattery(): Promise<F extends "oxy2" ? ViatomBattery : ViatomLive>;
    /** Exact INFO/F1 names and raw response. OxyII requires explicit native or host-prepared plaintext fileAccess. */
    listFiles(): Promise<ViatomFileList>;
    /** Owned bounded03/04/05(Oxy) or F2/F3/F4(OxyII) transfer after readiness;no silent tail truncation/retries or automatic clock/alarm writes. */
    readFile(name: string, options?: ViatomFileOptions): Promise<ViatomFileDownload>;
    stats(): {
        readonly frames: number;
        readonly polls: number;
        readonly ignored: number;
        readonly hid?: ViatomHidStats;
    };
    /** Closes only the owned link;never claims the independently running oximeter stopped measuring. */
    close(): Promise<ViatomCloseReport>;
}
export type ViatomConnection<F extends ViatomFamily = ViatomFamily> = ViatomConnectionBase<F> & {
    /** Demand-only raw optical data:classic1C/00 has opaque short acknowledgements;OxyII05/0701 requires exact count/rows,including valid zero-row data.
     * Full unsigned words,zero-copy SDK signed views,raw ciphertext/decoded payload where selected,host-receipt and delivered-row clocks remain available.
     * No automatic feed enable,polling,calibration or inferred acquisition rate/continuity.
     */
    getRawPpg(): Promise<ViatomRawPpgReading<F>>;
} & (F extends "oxy2" ? {
    /** Native OxyII00 readonly configuration;not present on classic Oxy handles. */
    getConfig(): Promise<ViatomConfig>;
} : unknown);
/** Stable classic INFO fields. Exact native JSON scalar types are preserved;no semantic-version or model-ID inference. */
export interface ViatomClassicIdentity {
    readonly SN: string | number;
    readonly SoftwareVer: string | number;
    readonly HardwareVer: string | number;
    readonly BranchCode?: string | number;
    /** Optional exact native Model value,not an SDK registry model ID. */ readonly Model?: string | number;
}
export interface ViatomOptions {
    /** Explicit wire family. Product name/advertisement alone cannot select the correct protocol. */
    readonly family: ViatomFamily;
    readonly source: SourceIdentity;
    /** Exact granted native device/link id;also pins emitted source.deviceId. */
    readonly expectedDeviceId: string;
    /** Optional exact INFO serial pin;device-name matching does not substitute for identity. */
    readonly expectedSerial?: string | number;
    /** Classic Oxy only:stable native INFO pins,checked at setup and each INFO/list refresh. Dynamic time/battery/files are not pinned. */
    readonly expectedInfo?: ViatomClassicIdentity;
    /** OxyII only:independently known native INFO payload;stable hardware/version/branch/file/device/protocol/serial pins,excluding calendar/MTU/reserved bytes. Copied before I/O. */
    readonly expectedInfoPayload?: Uint8Array;
    /** Granted Bluetooth/Capacitor facade. Choose exactly one of device,hid,openLink. */
    readonly device?: DeviceHandle;
    /** Selected O2Ring-S USB HID64/report0 route,OxyII only;same native/common handles. */
    readonly hid?: ViatomHidSelection;
    /** Explicit host BLE/byte bridge. Called only when connection setup starts;no implicit backend load. */
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Classic Oxy only:also query1B waveform. OxyII04 carries its available waveform directly. */
    readonly waveform?: boolean;
    /** OxyII only:explicit BLE/USB no-reply or pinned key-reply setup,or host-owned prepared plaintext. Key-reply requires createCipher;no automatic fallback/model selection. */
    readonly fileAccess?: ViatomFileAccess;
    /** Deadline per setup stage/command,default5000ms,max300000ms. */
    readonly timeoutMs?: number;
    /** Owned cleanup deadline,default2000ms,max30000ms;forced receipts retain uncertainty. */
    readonly closeTimeoutMs?: number;
    /** Fixed decoder payload capacity,default8192,max65535 bytes;notifications max65536 bytes. */
    readonly maxPayloadBytes?: number;
    /** Inter-chunk pause,default20ms classic Oxy/0 OxyII,max1000ms;BLE writes max20 bytes,HID native payload max63 bytes. */
    readonly writePauseMs?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomMapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    /** true selects existing display waveform;raw-optical explicitly selects classic1C IR/red/motion demand data. */
    readonly ppg?: true | "raw-optical";
    readonly activity?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomSignal<K extends "oxygenSaturation" | "heartRate" = "oxygenSaturation" | "heartRate"> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly invalid: Uint8Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly sampleIndices?: Uint32Array;
    readonly clockBasis: "sample-index" | "host-receipt";
}
export {};
