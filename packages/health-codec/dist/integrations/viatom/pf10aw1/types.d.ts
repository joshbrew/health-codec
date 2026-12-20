import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { ViatomFrame, ViatomOxy2Info, ViatomBattery } from "../types.js";
import type { ViatomA5FileDownload, ViatomA5FileOptions } from "../file-transfer.js";
/** Explicit A5 selections. PF-10AW1(model86,without second hyphen) belongs to the classic PF/POD entry. */
export type ViatomPf10Aw1Model = "PF-10AW-1" | "PF-10BWS" | "SA10AW-PU" | "PF10BW-VE" | "PF10AW-ME";
export type ViatomPf10Aw1Frame = ViatomFrame & {
    readonly family: "pf10aw1";
    readonly command: number;
};
export interface ViatomPf10Aw1Info extends Omit<ViatomOxy2Info, "family" | "projectId"> {
    readonly family: "pf10aw1";
    readonly headerProfile: "pf10aw1-sdk139-info38";
    /** Native length byte;SDK caps serial to18 bytes. Truncated selected fields reject. */ readonly serialLengthRaw: number;
    readonly reserved18To19: Uint8Array;
    readonly reserved33To36: Uint8Array;
    readonly extensions: Uint8Array;
}
export interface ViatomPf10Aw1Config {
    readonly kind: "config";
    readonly spo2Low: number;
    readonly pulseHigh: number;
    readonly pulseLow: number;
    readonly alarmSwitchRaw: number;
    readonly alarmEnabled: boolean;
    readonly measureModeRaw: number;
    readonly beepSwitchRaw: number;
    readonly beepEnabled: boolean;
    readonly languageRaw: number;
    readonly bleSwitchRaw: number;
    readonly bleEnabled: boolean;
    readonly energySavingModeRaw: number;
    readonly reserved9To16: Uint8Array;
    /** Byte17;SDK stores a signed byte. Unit/timezone interpretation is unestablished. */
    readonly utcRaw: number;
    readonly sdkUtcSigned: number;
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1Parameters {
    readonly kind: "parameters";
    readonly spo2: number;
    /** Native unsigned byte,not the classic PF/POD16-bit pulse word. */ readonly pulseRate: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly flagsRaw: number;
    readonly probeOff: boolean;
    readonly batteryFlagsRaw: number;
    readonly batteryQuarter: 0 | 1 | 2 | 3;
    readonly validity: "not-specified";
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1Wave {
    readonly kind: "wave";
    readonly sourceSamples: Uint8Array;
    readonly samples: Uint8Array;
    readonly highBits: Uint8Array;
    /** SDK's alternate display projection127-(source&127),alongside unchanged source words. */ readonly sdkInvertedSamples: Uint8Array;
    readonly unit: "native-count";
    readonly sampleRateHz: null;
    readonly cadenceVerified: false;
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1WorkingStatus {
    readonly kind: "working-status";
    readonly modeRaw: number;
    readonly stepRaw: number;
    readonly parameter1LowRaw: number;
    readonly parameter2Raw: number;
    /** LE16 for native modes2/3;byte2 for other modes. */ readonly parameter1: number;
    readonly mode: "spot-check" | "continuous" | "menu" | null;
    readonly step: "prepare" | "measuring" | "saved" | "short-not-saved" | null;
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
export type ViatomPf10Aw1Live = ViatomPf10Aw1Parameters | ViatomPf10Aw1Wave | ViatomPf10Aw1WorkingStatus;
export interface ViatomPf10Aw1FileList {
    readonly count: number;
    readonly entries: readonly {
        readonly index: number;
        readonly rawName: Uint8Array;
        readonly utf8: string;
        /** Safe complete ASCII name with only zero padding;null keeps unsupported names visible without lossy requests. */ readonly requestName: string | null;
    }[];
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1Options {
    readonly profile: "pf10aw1-sdk139";
    readonly model: ViatomPf10Aw1Model;
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Full E1 reply body,including serial/reserved/extensions;snapshotted before I/O. */ readonly expectedInfoPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Explicit reply-counter contract;push counters remain raw and are not interpreted as continuity. */ readonly responseCounter: "echo-request" | "preserve";
    /** Explicit acknowledged controls after identity. Omitted properties send no write. */ readonly streams?: {
        readonly parameters?: boolean;
        readonly wave?: boolean;
    };
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly maxPayloadBytes?: number;
    /** Default128,hard4096 passive packets in one O(1) queue. Overflow is terminal. */ readonly maxBufferedFrames?: number;
}
export type ViatomPf10Aw1DeviceOptions = Omit<ViatomPf10Aw1Options, "signal">;
export interface ViatomPf10Aw1Metadata {
    readonly profile: "pf10aw1-sdk139";
    readonly model: ViatomPf10Aw1Model;
    readonly deviceId: string;
    readonly info: ViatomPf10Aw1Info;
    readonly infoResponse: ViatomPf10Aw1Frame;
    readonly identity: "selected-link-and-full-info";
    readonly responseCounter: "echo-request" | "preserve";
    readonly responseStatus: 1;
    readonly pushStatusPolicy: "preserve-native";
    readonly requestedStreams: ViatomPf10Aw1Options["streams"];
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomPf10Aw1Reading {
    readonly kind: "pf10aw1-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomPf10Aw1Live;
    readonly frame: ViatomPf10Aw1Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Counts host-retained waveform samples only,not device time or loss. */ readonly waveStartIndex?: number;
}
export interface ViatomPf10Aw1Reply<D> {
    readonly data: D;
    readonly frame: ViatomPf10Aw1Frame;
}
export interface ViatomPf10Aw1Close {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly fileReadClosed: boolean | null;
    readonly discardedFrames: number;
    readonly partialBytes: number;
}
export interface ViatomPf10Aw1Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomPf10Aw1Metadata;
    /** E1 re-read,enforcing the original full-body pin. */ getInfo(): Promise<ViatomPf10Aw1Reply<ViatomPf10Aw1Info>>;
    /** E4 native state/percent/LE16 millivolts,full bytes retained. */ getBattery(): Promise<ViatomPf10Aw1Reply<ViatomBattery>>;
    /** 00 read-only18-byte config minimum;no setting writes. */ getConfig(): Promise<ViatomPf10Aw1Reply<ViatomPf10Aw1Config>>;
    /** F1 counted16-byte native UTF-8 slots;unsupported request names stay visible with raw bytes. */ listFiles(): Promise<ViatomPf10Aw1Reply<ViatomPf10Aw1FileList>>;
    /** Known safe ASCII native name;bounded F2/F3/F4 transfer,awaited observers and required END receipt. */ readFile(name: string, options?: ViatomA5FileOptions<"pf10aw1">): Promise<ViatomA5FileDownload<"pf10aw1">>;
    /** Commands02/03 with boolean byte;returned ACK is not evidence of future sample arrival. */ setStreaming(stream: "parameters" | "wave", enabled: boolean): Promise<ViatomPf10Aw1Reply<{
        readonly stream: "parameters" | "wave";
        readonly enabled: boolean;
        readonly raw: Uint8Array;
    }>>;
    /** Nonblocking one shared bounded FIFO;null means no retained packet. */ read(): Promise<ViatomPf10Aw1Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly receivedPushFrames: number;
        readonly deliveredPushFrames: number;
        readonly retainedWaveSamples: number;
        readonly pendingBytes: number;
    };
    close(): Promise<ViatomPf10Aw1Close>;
}
