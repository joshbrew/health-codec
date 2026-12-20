import type { SourceIdentity } from "../../core/index.js";
export declare class BertecError extends Error {
    readonly code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "ownership" | "backend-missing" | "backend-version" | "backend" | "device";
    readonly nativeStatus?: number | undefined;
    constructor(code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "capacity" | "ownership" | "backend-missing" | "backend-version" | "backend" | "device", nativeStatus?: number | undefined);
}
export declare const bertecProfile: "bertec-2.57-le-pack8";
export type BertecProfile = typeof bertecProfile;
/** Exact public2.57 DeviceInfo fields. Native nominal sampling frequency is not delivered frequency. */
export interface BertecDeviceInfo {
    readonly index: number;
    readonly firmwareVersion: number;
    readonly protocolMajor: number;
    readonly protocolMinor: number;
    readonly status: number;
    readonly nativeSamplingHz: number;
    readonly hardwareId: number;
    readonly serial: string;
    readonly model: string;
    readonly channelCount: number;
    readonly has64BitTimestamp: boolean;
    readonly hasAuxSyncPins: boolean;
    readonly dimensionWidthMm: number;
    readonly dimensionHeightMm: number;
    readonly offsetXM: number;
    readonly offsetYM: number;
    readonly offsetZM: number;
    readonly channelNames: readonly string[];
    readonly raw: Uint8Array;
}
/** Checked SDK2.57 readback,not a physical synchronization acknowledgment. */
export interface BertecStreamControl {
    readonly size: 24;
    readonly syncPinMode: number;
    readonly auxPinMode: number;
    readonly internalClockSource: number;
    readonly internalClockFrequency: number;
    readonly deviceFilterBitmask: number;
}
/** Exact native settings;averaging can reduce delivery rate,lowpass smooths samples.
 * Disabling values are reported as returned by the SDK,not normalized. */
export interface BertecSettings {
    readonly averaging: number;
    readonly lowpassFiltering: number;
    readonly autozeroEnabled: number;
    readonly computedChannelsFlags: number;
    readonly maxBufferedFrames: number;
}
export interface BertecMetadata {
    readonly profile: BertecProfile;
    readonly libraryVersion: 0x257;
    readonly devices: readonly BertecDeviceInfo[];
    /** Full native startup control readback,including pins/filter mask. Does not establish synchronization. */
    readonly control: BertecStreamControl;
    readonly settings: BertecSettings;
    readonly memorySnapshot: "defined-fields-zero-padding" | "host-owned";
}
/** SDK data,not USB packets. One row is an SDK-delivered frame;devices may be interpolated/averaged/resampled by its current mode. */
export interface BertecDeviceSamples {
    readonly info: BertecDeviceInfo;
    readonly rows: number;
    readonly channels: readonly {
        readonly index: number;
        readonly name: string;
        readonly values: Float32Array;
        readonly finite: Uint8Array;
    }[];
    /** Exact UInt64 values;hardware timestamp provenance depends on info.has64BitTimestamp. No UTC epoch inferred. */
    readonly timestamps: BigUint64Array;
    readonly eventCounters: BigUint64Array;
    readonly frameCounters: BigUint64Array;
    readonly auxData: Uint8Array;
    readonly syncData: Uint8Array;
}
export interface BertecBatch {
    readonly kind: "samples";
    readonly rows: number;
    readonly devices: readonly BertecDeviceSamples[];
    readonly raw: Uint8Array;
}
export type BertecPacket = BertecBatch | {
    readonly kind: "profile";
    readonly metadata: BertecMetadata;
};
export interface BertecReading {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
    readonly packet: BertecPacket;
}
export interface BertecCloseReport {
    readonly forced: boolean;
    readonly processExited?: boolean;
    readonly streamStopped: boolean;
    readonly acquisitionStopped: boolean;
    readonly handleClosed: boolean;
    readonly nativeStatus?: number;
}
export interface BertecCommands {
    status: Record<string, never>;
    bufferedFrames: Record<string, never>;
    lastBufferedFrameCounter: Record<string, never>;
    autozeroState: Record<string, never>;
    zeroNow: Record<string, never>;
    deviceDataRate: {
        readonly deviceIndex: number;
    };
    syncPulseRate: {
        readonly deviceIndex: number;
    };
    effectiveDataRate: Record<string, never>;
    /** Re-read the SDK control block. Does not reconfigure or advance samples. */
    currentControl: Record<string, never>;
    /** Re-read native filter/autozero/computed/buffer settings;metadata() remains the startup snapshot. */
    settings: Record<string, never>;
    /** Zero-based native indexes. Does not initiate zeroing. Negative results retain native no-zero/error meaning. */
    zeroLevelNoise: {
        readonly deviceIndex: number;
        readonly channelIndex: number;
    };
    /** Read limits for the selected device's SYNC pin (native pin0). Does not enable an output or change its frequency. */
    frequencyGenerationLimits: {
        readonly deviceIndex: number;
    };
}
export interface BertecCommandResults {
    status: number;
    bufferedFrames: number;
    lastBufferedFrameCounter: bigint;
    autozeroState: number;
    zeroNow: {
        readonly nativeStatus: 0;
    };
    deviceDataRate: {
        readonly hz: number;
        readonly updatedWhen: bigint;
    };
    syncPulseRate: {
        readonly hz: number;
        readonly updatedWhen: bigint;
    };
    effectiveDataRate: {
        readonly hz: number;
        readonly updatedWhen: bigint;
    };
    currentControl: BertecStreamControl;
    settings: BertecSettings;
    /** Native Float32 result. No unit is inferred;negative/nonfinite values are retained. */
    zeroLevelNoise: number;
    /** Exact native Float32 limits in Hz after successful native status. Not an output capability guarantee. */
    frequencyGenerationLimits: {
        readonly minimumHz: number;
        readonly maximumHz: number;
    };
}
export interface BertecConnection {
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    read(): Promise<BertecReading | null>;
    metadata(): BertecMetadata;
    command<K extends keyof BertecCommands>(method: K, args: BertecCommands[K]): Promise<BertecCommandResults[K]>;
    close(): Promise<BertecCloseReport>;
}
export interface BertecSourceOptions<C extends BertecConnection = BertecConnection> {
    readonly source: SourceIdentity;
    /** Host pins the entire SDK-visible device set. No first-device or name-substring matching. */
    readonly serialNumbers: readonly string[];
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}
export interface BertecBinding {
    readonly serial: string;
    readonly channel: number;
    readonly unit: string;
    readonly axis?: string;
}
export interface BertecMapping {
    readonly force?: readonly BertecBinding[];
    readonly torque?: readonly BertecBinding[];
    readonly activity?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface BertecSignal {
    readonly rows: number;
    readonly channels: readonly {
        readonly serial: string;
        readonly channel: number;
        readonly nativeName: string;
        readonly unit: string;
        readonly axis?: string;
        readonly values: Float32Array;
        readonly finite: Uint8Array;
        readonly timestamps: BigUint64Array;
        readonly frameCounters: BigUint64Array;
        readonly hardwareTimestamp: boolean;
    }[];
}
