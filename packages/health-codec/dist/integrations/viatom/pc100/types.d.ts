import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** PC100 command at byte2,parameter/state at byte4. No request counter. */
export interface ViatomPc100Frame {
    readonly family: "pc100";
    readonly command: number;
    readonly parameterRaw: number;
    readonly declaredLength: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
export interface ViatomPc100Info {
    readonly kind: "info";
    readonly raw: Uint8Array;
    readonly softwareByte: number;
    readonly hardwareByte: number;
    readonly softwareVersion: string;
    readonly hardwareVersion: string;
    readonly versionEncoding: "hex-nibble-text";
    readonly flagsRaw: number;
    /** Source byte2 low3 bits,not silently restricted to documented0..3. */ readonly batteryLevelRaw: number;
    readonly batteryPercentRange: readonly [number, number] | null;
    /** Source byte2 bits4..5. */ readonly chargingRaw: number;
    readonly charging: "not-charging" | "charging" | "complete" | null;
}
export interface ViatomPc100Identity {
    readonly kind: "identity";
    readonly raw: Uint8Array;
    readonly sdkText: string;
    readonly serial: string;
}
export interface ViatomPc100NativeId {
    readonly kind: "native-id";
    readonly raw: Uint8Array;
    readonly sdkValueSigned: number;
    readonly valueRaw: number;
}
export interface ViatomPc100Oxygen {
    readonly kind: "oxygen";
    readonly raw: Uint8Array;
    readonly spo2: number;
    readonly spo2Invalid: boolean;
    readonly spo2OutsideDocumentedRange: boolean;
    /** Full unsignedLE16 bytes1..2;not masked to documented511. */ readonly pulseRate: number;
    readonly pulseInvalid: boolean;
    readonly pulseOutsideDocumentedRange: boolean;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly perfusionIndexInvalid: boolean;
    readonly flagsRaw: number;
    /** Native byte4 bits1 and2,without substituting PC60 probe semantics. */ readonly detecting: boolean;
    readonly scanning: boolean;
    readonly extensions: Uint8Array;
    readonly documentedNominalRateHz: 1;
}
export interface ViatomPc100Wave {
    readonly kind: "wave";
    readonly raw: Uint8Array;
    /** Every payload byte is a sample,not a fixed five-byte prefix. */ readonly sourceSamples: Uint8Array;
    readonly samples: Uint8Array;
    readonly highBits: Uint8Array;
    readonly sdkInvertedSamples: Uint8Array;
    readonly unit: "native-count";
    readonly documentedNominalRateHz: 50;
    readonly cadenceVerified: false;
}
export interface ViatomPc100BpResult {
    readonly kind: "blood-pressure";
    readonly raw: Uint8Array;
    /** Packed15-bit BE source pressure,byte0 high bit is the separate irregular-pulse flag. */ readonly systolicRaw: number;
    readonly meanRaw: number;
    readonly diastolicRaw: number;
    readonly pulseRate: number;
    readonly flagsRaw: number;
    readonly irregularPulseRaw: 0 | 1;
    readonly extensions: Uint8Array;
    /** Native unit read exists,but numeric unit-code mapping is unestablished. No automatic mmHg/kPa inference. */ readonly pressureUnit: "unestablished";
}
export interface ViatomPc100BpProgress {
    readonly kind: "blood-pressure-progress";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly pulseSignal: 0 | 1;
    readonly pressureRaw: number;
    readonly pressureUnit: "unestablished";
    readonly extensions: Uint8Array;
}
export interface ViatomPc100BpError {
    readonly kind: "blood-pressure-error";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly errorTypeRaw: 0 | 1;
    readonly codeRaw: number;
    readonly interpretation: "inflate-timeout" | "overpressure" | "pulse-not-detected" | "motion" | "measurement-failed" | "leak" | "low-battery" | null;
    readonly extensions: Uint8Array;
}
export type ViatomPc100Module = "blood-pressure" | "oxygen" | "temperature" | "glucose";
export type ViatomPc100Data = ViatomPc100Info | ViatomPc100Identity | ViatomPc100NativeId | ViatomPc100Oxygen | ViatomPc100Wave | ViatomPc100BpResult | ViatomPc100BpProgress | ViatomPc100BpError | {
    readonly kind: "bp-unit";
    readonly raw: Uint8Array;
    readonly valueRaw: number;
    readonly unitMapping: "unestablished";
    readonly extensions: Uint8Array;
} | {
    readonly kind: "module-state";
    readonly module: ViatomPc100Module;
    readonly stateRaw: number;
    readonly state: "start-report" | "end-report" | "calibration-report" | null;
    readonly raw: Uint8Array;
} | {
    readonly kind: "module-status";
    readonly module: ViatomPc100Module;
    readonly raw: Uint8Array;
    readonly statusRaw: number;
    readonly softwareVersion: string | null;
    readonly hardwareVersion: string | null;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "module-result";
    readonly module: "glucose";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly sdkTypeRaw: 0 | 8;
    readonly unitCodeRaw: number;
    readonly valueRaw: number;
    readonly units: "unestablished";
    readonly extensions: Uint8Array;
} | {
    readonly kind: "module-result";
    readonly module: "temperature";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly statusRaw: number;
    readonly wordRaw: number;
    readonly valueRaw: number;
    readonly units: "unestablished";
    readonly extensions: Uint8Array;
} | {
    readonly kind: "finger-out-report";
    readonly raw: Uint8Array;
    readonly interpretation: "sdk-non3byte-info-notification";
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly parameterRaw: number;
    readonly raw: Uint8Array;
};
export interface ViatomPc100Options {
    readonly profile: "pc100-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Complete native FF01/FF10/51 bodies,not advertised name. Pins snapshotted before I/O. INFO body exactly3. */ readonly expectedIdentityPayload: Uint8Array;
    readonly expectedNativeIdPayload: Uint8Array;
    readonly expectedInfoPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default128/hard4096 retained frames;overflow closes rather than dropping data. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB typed-array backing-byte budget,independent of packet count. */ readonly maxBufferedBytes?: number;
}
export type ViatomPc100DeviceOptions = Omit<ViatomPc100Options, "signal">;
export interface ViatomPc100Metadata {
    readonly profile: "pc100-sdk139";
    readonly model: "PC-100";
    readonly sdkModelId: 17;
    readonly deviceId: string;
    readonly identity: "selected-link-three-native-pins";
    readonly nativeIdentity: ViatomPc100Identity;
    readonly nativeId: ViatomPc100NativeId;
    readonly info: ViatomPc100Info;
    readonly responses: readonly [
        ViatomPc100Frame,
        ViatomPc100Frame,
        ViatomPc100Frame
    ];
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly automaticMeasurementStart: false;
    readonly continuity: "not-established";
}
export interface ViatomPc100Reading {
    readonly kind: "pc100-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomPc100Data;
    readonly frame: ViatomPc100Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    readonly waveStartIndex?: number;
}
export interface ViatomPc100Reply<D extends ViatomPc100Data = ViatomPc100Data> {
    readonly data: D;
    readonly frame: ViatomPc100Frame;
}
export interface ViatomPc100Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomPc100Metadata;
    /** Re-read FF01 identity,FF10 ID and51 info in SDK order;all original native pins rechecked. No cuff action. */ getInfo(): Promise<ViatomPc100Metadata>;
    /** Read-only4502 query;raw native code only,no unverified mmHg/kPa mapping. */ getBpUnit(): Promise<ViatomPc100Reply<Extract<ViatomPc100Data, {
        kind: "bp-unit";
    }>>>;
    /** Explicit4001/4002 request and matching state report. ACK is not evidence of measurement validity or complete stop. */ startBloodPressure(): Promise<ViatomPc100Reply<Extract<ViatomPc100Data, {
        kind: "module-state";
    }>>>;
    stopBloodPressure(): Promise<ViatomPc100Reply<Extract<ViatomPc100Data, {
        kind: "module-state";
    }>>>;
    /** Shared passive cursor,nonblocking;null means no retained packet. */ read(): Promise<ViatomPc100Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly discardedFrames: number;
        readonly pendingBytes: number;
        readonly retainedWaveSamples: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedFrames: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
