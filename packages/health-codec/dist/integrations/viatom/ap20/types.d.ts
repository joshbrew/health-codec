import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type * as Shared from "../pc-oximetry/types.js";
/** Explicit SDK selections41/100,not physical/current-firmware acceptance or discovery aliases. */
export type ViatomAp20Model = "AP-20" | "AP-20-WPS";
export type ViatomAp20Frame = Shared.PcOximetryFrame<"ap20">;
export interface ViatomAp20Info extends Shared.PcOximetryInfo {
    readonly format: "f0";
    readonly versionEncoding: "hex-nibble-text";
}
export type ViatomAp20Parameters = Shared.PcOximetryParameters;
export interface ViatomAp20Wave extends Shared.PcOximetryWave {
    /** SDK alternate display projection;not calibrated PPG. */ readonly sdkInvertedSamples: Uint8Array;
}
/** Native nasal rate/sign prefix. No-breathing is a source flag,not an apnea diagnosis. */
export interface ViatomAp20BreathParameters {
    readonly kind: "breath-parameters";
    readonly raw: Uint8Array;
    /** Native byte0,documented6..60 breaths/min;zero is invalid but retained. */
    readonly respirationRate: number;
    readonly respirationInvalid: boolean;
    readonly respirationOutsideDocumentedRange: boolean;
    /** Complete native byte1;only bit0 has a verified meaning. */
    readonly flagsRaw: number;
    /** Native byte1 bit0:0 normal breathing,1 no breathing. Not a diagnosis. */
    readonly signRaw: 0 | 1;
    readonly noBreathing: boolean;
    readonly extensions: Uint8Array;
    readonly unit: "breaths/min";
    readonly documentedNominalRateHz: 1;
}
/** Two full unsigned LE16 words. SDK describes0..4095;high bits are retained,never masked. */
export interface ViatomAp20BreathWave {
    readonly kind: "breath-wave";
    readonly raw: Uint8Array;
    readonly flowBytes: Uint8Array;
    readonly snoreBytes: Uint8Array;
    /** Native bytes0..1,unsigned LE16,not masked to documented12bit range. */
    readonly flowRaw: number;
    /** Native bytes2..3,unsigned LE16;no verified dB calibration. */
    readonly snoreRaw: number;
    readonly flowOutsideDocumentedRange: boolean;
    readonly snoreOutsideDocumentedRange: boolean;
    readonly extensions: Uint8Array;
    /** No verified L/min,dB or physical calibration. */ readonly unit: "native-count";
    readonly documentedNominalRateHz: 50;
    readonly cadenceVerified: false;
}
export type ViatomAp20Stream = "oxygenParameters" | "oxygenWave" | "breathParameters" | "breathWave";
/** Read-only SDK selectors:0 backlight(F0/84),1 alarm,2 SpO2 low,3 pulse low,4 pulse high(0F/91). */
export type ViatomAp20ConfigType = 0 | 1 | 2 | 3 | 4;
export interface ViatomAp20Config {
    readonly kind: "config";
    readonly raw: Uint8Array;
    readonly typeRaw: number;
    readonly valueRaw: number;
    readonly setting: "backlight" | "alarm-switch" | "spo2-low" | "pulse-low" | "pulse-high" | null;
    readonly documentedRange: readonly [number, number] | null;
    readonly outsideDocumentedRange: boolean | null;
    readonly extensions: Uint8Array;
}
export interface ViatomAp20Battery {
    readonly kind: "battery";
    readonly raw: Uint8Array;
    /** Exact SDK little-endian OR/32-bit shift view;bytes beyond four fold as Java shifts do. Raw bytes remain authoritative. */
    readonly sdkValueSigned: number;
    readonly valueRaw: number;
    readonly percentRange: readonly [number, number] | null;
}
export type ViatomAp20Data = ViatomAp20Info | ViatomAp20Parameters | ViatomAp20Wave | ViatomAp20BreathParameters | ViatomAp20BreathWave | ViatomAp20Config | ViatomAp20Battery | {
    readonly kind: "serial";
    readonly raw: Uint8Array;
    readonly printableAscii: string | null;
    readonly sdkText: string;
} | {
    readonly kind: "stream-ack";
    readonly stream: ViatomAp20Stream;
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly typeRaw: number;
    readonly messageRaw: number;
    readonly raw: Uint8Array;
};
export interface ViatomAp20Options {
    readonly profile: "ap20-sdk139";
    readonly model: ViatomAp20Model;
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Complete native bodies,not host Bluetooth names;snapshotted before I/O and rechecked on query. */
    readonly expectedInfoPayload: Uint8Array;
    readonly expectedSerialPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Explicit acknowledged feeds after identity. No default acquisition-control write. */ readonly streams?: Readonly<Partial<Record<ViatomAp20Stream, boolean>>>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default128,hard4096 passive packets retained in one O(1) queue. */ readonly maxBufferedFrames?: number;
    /** Total retained typed-array backing bytes,default1MiB,hard64MiB;overflow fails closed. */ readonly maxBufferedBytes?: number;
}
export type ViatomAp20DeviceOptions = Omit<ViatomAp20Options, "signal">;
export interface ViatomAp20Metadata {
    readonly profile: "ap20-sdk139";
    readonly model: ViatomAp20Model;
    readonly sdkModelId: 41 | 100;
    readonly deviceId: string;
    readonly info: ViatomAp20Info;
    readonly infoResponse: ViatomAp20Frame;
    readonly serialResponse: ViatomAp20Frame;
    readonly identity: "selected-link-info-and-serial";
    readonly requestedStreams: ViatomAp20Options["streams"];
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomAp20Reply<D extends ViatomAp20Data = ViatomAp20Data> {
    readonly data: D;
    readonly frame: ViatomAp20Frame;
}
export interface ViatomAp20Reading {
    readonly kind: "ap20-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomAp20Data;
    readonly frame: ViatomAp20Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Retained host waveform samples only,not device loss/continuity evidence. */ readonly waveStartIndex?: number;
    readonly breathWaveStartIndex?: number;
}
export interface ViatomAp20Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomAp20Metadata;
    /** F0/01 re-read,enforcing the original full INFO body pin. */ getInfo(): Promise<ViatomAp20Reply<ViatomAp20Info>>;
    /** F0/02 re-read,enforcing the original full serial body pin. */ getSerial(): Promise<ViatomAp20Reply<Extract<ViatomAp20Data, {
        kind: "serial";
    }>>>;
    /** F0/03 quarter-level battery query,including full native bytes/SDK32-bit view. */ getBattery(): Promise<ViatomAp20Reply<ViatomAp20Battery>>;
    /** Selector0 uses standalone F0/84 backlight query;1..4 use0F/91 and enforce the echoed selector. */ getConfig(type: ViatomAp20ConfigType): Promise<ViatomAp20Reply<ViatomAp20Config>>;
    /** Explicit oxygen0F/84,85 and nasal2D/83,84 feeds. Nasal ACK IDs are swapped:wave03,parameters04. ACK bytes are not acquisition-state proof. */ setStreaming(stream: ViatomAp20Stream, enabled: boolean): Promise<ViatomAp20Reply<Extract<ViatomAp20Data, {
        kind: "stream-ack";
    }>>>;
    /** Nonblocking one shared bounded passive queue;null means no retained packet. */ read(): Promise<ViatomAp20Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly retainedWaveSamples: number;
        readonly pendingBytes: number;
        readonly queuedBytes: number;
        readonly discardedFrames: number;
        readonly retainedBreathWaveSamples: number;
    };
    close(): Promise<Shared.PcOximetryClose>;
}
