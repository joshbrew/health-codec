import type { SourceIdentity } from "../../../core/index.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
export interface PcOximetryFrame<F extends string = string> {
    readonly family: F;
    /** Internal matching key:(typeRaw<<8)|messageRaw. It is not a wire counter. */ readonly command: number;
    readonly typeRaw: number;
    readonly messageRaw: number;
    readonly lengthRaw: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
export interface PcOximetryInfo {
    readonly kind: "info";
    readonly format: "f0" | "0f";
    readonly raw: Uint8Array;
    readonly softwareBytes: Uint8Array;
    readonly hardwareByte: number;
    /** SDK nibble strings,including non-decimal nibbles;not semantic versions. */ readonly softwareVersion: string;
    readonly hardwareVersion: string;
    readonly nameBytes: Uint8Array;
    /** Printable ASCII only;native nameBytes are authoritative. No host Bluetooth-name substitution. */ readonly deviceName: string | null;
    /** Exact Java signed-byte-to-char view used by the SDK. */ readonly sdkDeviceName: string;
}
export interface PcOximetryParameters {
    readonly kind: "parameters";
    readonly raw: Uint8Array;
    readonly spo2: number;
    readonly spo2Invalid: boolean;
    readonly spo2OutsideDocumentedRange: boolean;
    /** Complete little-endian16 source word;SDK docs describe0..511 but do not mask the word. */ readonly pulseRate: number;
    readonly pulseInvalid: boolean;
    readonly pulseOutsideDocumentedRange: boolean;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly perfusionIndexInvalid: boolean;
    readonly probeOff: boolean;
    readonly pulseSearching: boolean;
    readonly flagsRaw: number;
    readonly batteryFlagsRaw: number;
    readonly batteryQuarter: 0 | 1 | 2 | 3;
    readonly documentedNominalRateHz: 1;
}
export interface PcOximetryWave {
    readonly kind: "wave";
    readonly raw: Uint8Array;
    /** First five source bytes,including the unestablished high bit. */ readonly sourceSamples: Uint8Array;
    /** SDK amplitude projection:source&127. Full source bytes remain alongside it. */ readonly samples: Uint8Array;
    readonly highBits: Uint8Array;
    readonly extensions: Uint8Array;
    readonly unit: "native-count";
    readonly documentedNominalRateHz: 50;
    readonly cadenceVerified: false;
}
export interface PcOximetryWorkingStatus {
    readonly kind: "working-status";
    readonly raw: Uint8Array;
    readonly modeRaw: number;
    readonly stepRaw: number;
    readonly parameter1Raw: number;
    readonly parameter2Raw: number;
    readonly mode: "spot-check" | "continuous" | "menu" | null;
    /** Mode-dependent words remain raw;not inferred diagnosis,UTC time or a validated measurement. */ readonly interpretation: "native-mode-dependent";
}
export interface PcOximetryOpticalFrequency {
    readonly kind: "optical-frequency";
    readonly raw: Uint8Array;
    readonly wordBytes: 2 | 4;
    readonly redRaw: number;
    readonly infraredRaw: number;
    /** SDK integer views are separate from full unsigned words. No wavelength,unit or NIR inference. */ readonly sdkRedSigned: number;
    readonly sdkInfraredSigned: number;
    readonly unit: "native";
    readonly extensions: Uint8Array;
}
export type PcOximetryData = PcOximetryInfo | PcOximetryParameters | PcOximetryWave | PcOximetryWorkingStatus | PcOximetryOpticalFrequency | {
    readonly kind: "battery";
    readonly raw: Uint8Array;
    readonly quarterRaw: number;
    readonly percentRange: readonly [number, number] | null;
} | {
    readonly kind: "serial";
    readonly raw: Uint8Array;
    readonly printableAscii: string | null;
} | {
    readonly kind: "branch";
    readonly raw: Uint8Array;
    readonly printableAscii: string | null;
} | {
    readonly kind: "heartbeat";
    readonly raw: Uint8Array;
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
export interface PcOximetryReading<F extends string = string> {
    readonly kind: `${F}-data`;
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: PcOximetryData;
    readonly frame: PcOximetryFrame<F>;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Host-retained wave sample index;not a device sequence or evidence of lossless acquisition. */ readonly waveStartIndex?: number;
}
export interface PcOximetryOptions<P extends string = string, N extends string = string> {
    readonly model: N;
    readonly expectedSerialPayload?: Uint8Array;
    readonly profile: P;
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Complete expected INFO body,including native name bytes. Snapshotted before any I/O. */ readonly expectedInfoPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Explicit opt-in acknowledged stream controls after identity reads. Omit for passive device-default behavior. */
    readonly streams?: {
        readonly parameters?: boolean;
        readonly wave?: boolean;
    };
    /** Opt-in owned heartbeat timer,1000..60000ms. Uses reviewed native byte5;busy command ticks skip visibly. Omit for no timer. */
    readonly heartbeatIntervalMs?: number;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default128,hard4096 frames;overflow fails visibly. No silent overwrite or background drain. */ readonly maxBufferedFrames?: number;
}
export interface PcOximetryMetadata<P extends string = string, N extends string = string, F extends string = string> {
    readonly profile: P;
    readonly model: N;
    readonly deviceId: string;
    readonly info: PcOximetryInfo;
    readonly infoResponse: PcOximetryFrame<F>;
    readonly serialResponse: PcOximetryFrame<F> | null;
    readonly identity: "selected-link-and-info" | "selected-link-info-and-serial";
    readonly requestedStreams: PcOximetryOptions<P, N>["streams"];
    readonly automaticPolling: false;
    readonly automaticHeartbeat: boolean;
    readonly continuity: "not-established";
}
export interface PcOximetryReply<D extends PcOximetryData = PcOximetryData, F extends string = string> {
    readonly data: D;
    readonly frame: PcOximetryFrame<F>;
}
export interface PcOximetryClose {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly discardedFrames: number;
    readonly partialBytes: number;
}
export interface PcOximetryConnection<P extends string = string, N extends string = string, F extends string = string> {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): PcOximetryMetadata<P, N, F>;
    /** Re-read selected INFO format and enforce the original full-body pin. */ getInfo(): Promise<PcOximetryReply<PcOximetryInfo, F>>;
    /** Explicit F0/41 branch query;all bytes retained,not used to guess a product decoder. */ getBranch(): Promise<PcOximetryReply<Extract<PcOximetryData, {
        kind: "branch";
    }>, F>>;
    /** F0/02 serial query on selected serial-capable policies;others reject without sending. */ getSerial(): Promise<PcOximetryReply<Extract<PcOximetryData, {
        kind: "serial";
    }>, F>>;
    /** Explicit parameter or waveform enable/disable;retains device ACK,not proof of future samples. */ setStreaming(stream: "parameters" | "wave", enabled: boolean): Promise<PcOximetryReply<Extract<PcOximetryData, {
        kind: "stream-ack";
    }>, F>>;
    /** Manual0F/80 heartbeat with native interval byte(default5). Does not itself create a timer. */ heartbeat(intervalByte?: number): Promise<PcOximetryReply<Extract<PcOximetryData, {
        kind: "heartbeat";
    }>, F>>;
    /** Nonblocking one shared bounded FIFO. No independent getter queues or replay. */ read(): Promise<PcOximetryReading<F> | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly pendingBytes: number;
        readonly retainedWaveSamples: number;
        readonly automaticHeartbeats: number;
        readonly skippedHeartbeatTicks: number;
    };
    close(): Promise<PcOximetryClose>;
}
/** Internal reviewed model policy. Device folders own exact profile/model/service selection. */
export interface PcOximetryPolicy {
    readonly gatt: {
        readonly service: string;
        readonly command: string;
        readonly response: string;
        readonly maxWriteBytes: number;
        readonly maxNotifyBytes: number;
    };
    readonly info: "f0" | "0f";
    readonly serial: boolean;
}
export interface PcOximetryConfiguration<P extends string, N extends string, F extends string> {
    readonly profile: P;
    readonly family: F;
    readonly profiles: Readonly<Record<N, PcOximetryPolicy>>;
}
