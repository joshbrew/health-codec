import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type * as Shared from "../pc-oximetry/types.js";
/** Explicit SDK selections51/93/99,not physical/current-firmware acceptance or discovery aliases. */
export type ViatomSp20Model = "SP-20" | "SP-20-BLE" | "SP-20-WPS";
export type ViatomSp20Frame = Shared.PcOximetryFrame<"sp20">;
export interface ViatomSp20Info extends Shared.PcOximetryInfo {
    readonly format: "f0";
    readonly versionEncoding: "hex-nibble-text";
}
export interface ViatomSp20Parameters extends Shared.PcOximetryParameters {
    readonly checkProbe: boolean;
    /** SDK also extracts byte4 bits6..7 into a private field. Meaning is unestablished;this is not the battery from byte5. */ readonly statusQuarterRaw: number;
}
export interface ViatomSp20Wave extends Shared.PcOximetryWave {
    readonly sdkInvertedSamples: Uint8Array;
}
export interface ViatomSp20Temperature {
    readonly kind: "temperature";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly resultRaw: number;
    readonly result: "normal" | "low" | "high" | null;
    readonly unitRaw: 0 | 1;
    readonly unit: "°C" | "°F";
    /** Native unsigned BE16 at1 divided by100;no implicit unit conversion or clinical-validity inference. */ readonly valueRaw: number;
    readonly value: number;
    readonly extensions: Uint8Array;
    readonly clockBasis: "host-receipt";
}
/** Native config type2 SpO2 low,3 pulse low,4 pulse high. Only documented read-only selectors are exposed. */
export type ViatomSp20ConfigType = 2 | 3 | 4;
export interface ViatomSp20Config {
    readonly kind: "config";
    readonly raw: Uint8Array;
    readonly typeRaw: number;
    readonly valueRaw: number;
    readonly setting: "spo2-low" | "pulse-low" | "pulse-high" | null;
    readonly documentedRange: readonly [number, number] | null;
    readonly outsideDocumentedRange: boolean | null;
    readonly extensions: Uint8Array;
}
export interface ViatomSp20Battery {
    readonly kind: "battery";
    readonly raw: Uint8Array;
    /** Exact SDK little-endian OR/32-bit shift view;bytes beyond four fold as Java shifts do. Raw bytes remain authoritative. */
    readonly sdkValueSigned: number;
    readonly valueRaw: number;
    readonly percentRange: readonly [number, number] | null;
}
export type ViatomSp20Data = ViatomSp20Info | ViatomSp20Parameters | ViatomSp20Wave | ViatomSp20Temperature | ViatomSp20Config | ViatomSp20Battery | {
    readonly kind: "serial";
    readonly raw: Uint8Array;
    readonly printableAscii: string | null;
    readonly sdkText: string;
} | {
    readonly kind: "stream-ack";
    readonly stream: "parameters" | "wave";
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly typeRaw: number;
    readonly messageRaw: number;
    readonly raw: Uint8Array;
};
export interface ViatomSp20Options {
    readonly profile: "sp20-sdk139";
    readonly model: ViatomSp20Model;
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Complete native bodies,not host Bluetooth names;snapshotted before I/O and rechecked on query. */
    readonly expectedInfoPayload: Uint8Array;
    readonly expectedSerialPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Explicit acknowledged feeds after identity. No default acquisition-control write. */ readonly streams?: {
        readonly parameters?: boolean;
        readonly wave?: boolean;
    };
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default128,hard4096 passive packets retained in one O(1) queue. */ readonly maxBufferedFrames?: number;
}
export type ViatomSp20DeviceOptions = Omit<ViatomSp20Options, "signal">;
export interface ViatomSp20Metadata {
    readonly profile: "sp20-sdk139";
    readonly model: ViatomSp20Model;
    readonly deviceId: string;
    readonly info: ViatomSp20Info;
    readonly infoResponse: ViatomSp20Frame;
    readonly serialResponse: ViatomSp20Frame;
    readonly identity: "selected-link-info-and-serial";
    readonly requestedStreams: ViatomSp20Options["streams"];
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomSp20Reply<D extends ViatomSp20Data = ViatomSp20Data> {
    readonly data: D;
    readonly frame: ViatomSp20Frame;
}
export interface ViatomSp20Reading {
    readonly kind: "sp20-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomSp20Data;
    readonly frame: ViatomSp20Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Retained host waveform samples only,not device loss/continuity evidence. */ readonly waveStartIndex?: number;
}
export interface ViatomSp20Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomSp20Metadata;
    /** F0/01 re-read,enforcing the original full INFO body pin. */ getInfo(): Promise<ViatomSp20Reply<ViatomSp20Info>>;
    /** F0/02 re-read,enforcing the original full serial body pin. */ getSerial(): Promise<ViatomSp20Reply<Extract<ViatomSp20Data, {
        kind: "serial";
    }>>>;
    /** F0/03 quarter-level battery query,including full native bytes/SDK32-bit view. */ getBattery(): Promise<ViatomSp20Reply<ViatomSp20Battery>>;
    /** 0F/91 read-only selector2/3/4. Echoed type must match before returning threshold/value. */ getConfig(type: ViatomSp20ConfigType): Promise<ViatomSp20Reply<ViatomSp20Config>>;
    /** 0F/84 or85 acknowledged explicit boolean feeds. ACK is not evidence of later samples. */ setStreaming(stream: "parameters" | "wave", enabled: boolean): Promise<ViatomSp20Reply<Extract<ViatomSp20Data, {
        kind: "stream-ack";
    }>>>;
    /** Nonblocking one shared bounded passive queue;null means no retained packet. */ read(): Promise<ViatomSp20Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly retainedWaveSamples: number;
        readonly pendingBytes: number;
    };
    close(): Promise<Shared.PcOximetryClose>;
}
