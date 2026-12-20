import type { SourceIdentity } from "../../../core/index.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { projectViatomPackedBp } from "../packed-bp.js";
import type { viatomPc300Profiles } from "./profiles.js";
/** One canonical profile table supplies model names,SDK IDs and their literal relationship. */
export type ViatomPc300Model = keyof typeof viatomPc300Profiles;
export type ViatomPc300SdkModelId<M extends ViatomPc300Model = ViatomPc300Model> = (typeof viatomPc300Profiles)[M]["sdkModelId"];
export interface ViatomPc300Frame {
    readonly family: "pc300";
    readonly command: number;
    readonly parameterRaw: number;
    readonly declaredLength: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
/** Source INFO layout depends on exact body length:4 uses two software bytes;2/3/5+ use one. Missing battery stays absent. */
export interface ViatomPc300Info {
    readonly kind: "info";
    readonly raw: Uint8Array;
    readonly softwareBytes: Uint8Array;
    readonly hardwareByte: number;
    readonly softwareVersion: string;
    readonly hardwareVersion: string;
    readonly versionEncoding: "decimal-nibble-text";
    readonly flagsRaw?: number;
    readonly batteryLevelRaw?: number;
    readonly batteryPercentRange: readonly [number, number] | null;
    readonly chargingRaw?: number;
    readonly extensions: Uint8Array;
}
export interface ViatomPc300Identity {
    readonly kind: "identity";
    readonly raw: Uint8Array;
    readonly sdkText: string;
    readonly deviceName: string;
}
export interface ViatomPc300NativeId {
    readonly kind: "native-id";
    readonly raw: Uint8Array;
    readonly sdkValueSigned: number;
    readonly valueRaw: number;
}
export type ViatomPc300BpResult = ReturnType<typeof projectViatomPackedBp>;
export interface ViatomPc300BpError {
    readonly kind: "blood-pressure-error";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly errorTypeRaw: 0 | 1;
    readonly codeRaw: number;
    readonly interpretation: "inflate-timeout" | "overpressure" | "pulse-not-detected" | "motion" | "measurement-failed" | "leak" | "low-battery" | null;
    readonly extensions: Uint8Array;
}
export interface ViatomPc300BpProgress {
    readonly kind: "blood-pressure-progress";
    readonly raw: Uint8Array;
    readonly pressureRaw: number;
    readonly pulseSignal: boolean;
    readonly unitCodeRaw: number;
    readonly pressureUnit: "unestablished";
    readonly flagsRaw: number;
    readonly extensions: Uint8Array;
}
export interface ViatomPc300Oxygen {
    readonly kind: "oxygen";
    readonly raw: Uint8Array;
    readonly spo2: number;
    readonly spo2Invalid: boolean;
    readonly spo2OutsideDocumentedRange: boolean;
    readonly pulseRate: number;
    readonly pulseInvalid: boolean;
    readonly pulseOutsideDocumentedRange: boolean;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly sdkPerfusionIndexPercent: number;
    readonly flagsRaw: number;
    readonly probeOff: boolean;
    readonly pulseSearching: boolean;
    readonly extensions: Uint8Array;
    readonly documentedNominalRateHz: 1;
}
export interface ViatomPc300Ppg {
    readonly kind: "ppg";
    readonly raw: Uint8Array;
    readonly sourceSamples: Uint8Array;
    readonly samples: Uint8Array;
    readonly highBits: Uint8Array;
    readonly sdkInvertedSamples: Uint8Array;
    readonly unit: "native-count";
    readonly documentedNominalRateHz: 50;
    readonly cadenceVerified: false;
}
/** Fixed source53-byte prefix:seq0,wave bytes1..50,reserved51,probe status52. All25 raw BE words survive both SDK projections. */
export interface ViatomPc300Ecg {
    readonly kind: "ecg";
    readonly raw: Uint8Array;
    readonly sequenceRaw: number;
    readonly preparingReport: boolean;
    readonly digit: 0 | 1;
    readonly sampleBytes: Uint8Array;
    readonly sourceWords: Uint16Array;
    readonly counts: Uint16Array;
    readonly centeredCounts: Int16Array;
    /** Exact SDK float32 multiply using0.03508772f or0.002538071f,not a new calibrated gain claim. */ readonly values: Float32Array;
    readonly unit: "mV";
    readonly scaleBasis: "sdk-packet-digit";
    readonly reservedRaw: number;
    readonly statusRaw: number;
    readonly probeOff: boolean;
    readonly extensions: Uint8Array;
    readonly documentedNominalRateHz: 150;
    readonly cadenceVerified: false;
}
export interface ViatomPc300EcgResult {
    readonly kind: "ecg-result";
    readonly raw: Uint8Array;
    readonly analysisCodeRaw: number;
    readonly poorSignalReport: boolean;
    readonly outsideDocumentedCodeRange: boolean;
    readonly reservedRaw: number;
    readonly heartRate: number;
    readonly extensions: Uint8Array;
}
/** mg/dL uses native BE16;mmol/L uses source packed-decimal digits/10. Invalid BCD stays raw/null rather than becoming a fabricated number. */
export interface ViatomPc300Glucose {
    readonly kind: "glucose";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly unitRaw: 0 | 1;
    readonly unit: "mmol/L" | "mg/dL";
    readonly wordRaw: number;
    readonly encoding: "packed-decimal-tenths" | "unsigned-be16";
    readonly value: number | null;
    readonly sdkValue: number | null;
    readonly validEncoding: boolean;
    readonly resultRaw: number;
    readonly result: "normal" | "low" | "high" | null;
    readonly extensions: Uint8Array;
}
export interface ViatomPc300Temperature {
    readonly kind: "temperature";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly resultRaw: number;
    readonly bit4Raw: boolean;
    readonly offsetRaw: number;
    readonly valueCelsius: number;
    readonly sdkValueCelsius: number;
    readonly unit: "°C";
    readonly scaleBasis: "sdk-30-plus-offset-over100";
    readonly extensions: Uint8Array;
}
export type ViatomPc300BpMode = 0 | 1 | 2;
export type ViatomPc300TempMode = 17 | 18 | 33 | 34 | 49 | 50 | 65 | 66;
export type ViatomPc300Data = (Omit<ViatomPc300Info, "kind"> & {
    readonly kind: "module-info";
    readonly module: "ecg" | "oxygen";
}) | ViatomPc300Info | ViatomPc300Identity | ViatomPc300NativeId | ViatomPc300BpResult | ViatomPc300BpError | ViatomPc300BpProgress | ViatomPc300Oxygen | ViatomPc300Ppg | ViatomPc300Ecg | ViatomPc300EcgResult | ViatomPc300Glucose | ViatomPc300Temperature | {
    readonly kind: "analyte";
    readonly analyte: "uric-acid" | "cholesterol";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly wordRaw: number;
    readonly sdkValue: number;
    readonly unit: "unestablished";
    readonly extensions: Uint8Array;
} | {
    readonly kind: "bp-mode";
    readonly raw: Uint8Array;
    readonly valueRaw: number;
    readonly sdkValueSigned: number;
    readonly mode: "adult" | "newborn" | "child" | null;
} | {
    readonly kind: "temperature-mode";
    readonly raw: Uint8Array;
    readonly valueRaw: number;
    readonly sdkValueSigned: number;
    readonly mode: "ear" | "adult-forehead" | "child-forehead" | "object" | null;
    readonly unit: "°C" | "°F" | null;
} | {
    readonly kind: "glucometer-type";
    readonly raw: Uint8Array;
    readonly valueRaw: number;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "ecg-status";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly digit: 0 | 1;
    readonly probeOff: boolean;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "oxygen-status";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly bit5Raw: boolean;
    readonly bit3Raw: boolean;
    readonly bit6Raw: boolean;
    readonly sdkBit6ShiftEqualsOne: boolean;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "config";
    readonly raw: Uint8Array;
    readonly flagsRaw: number;
    readonly bit0Raw: 0 | 1;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "control-report";
    readonly raw: Uint8Array;
    readonly control: "ecg" | "blood-pressure" | "ecg-digit" | "temperature-mode" | "glucometer-type" | "oxygen-wave" | "temperature-module" | "glucose-module" | "config" | "clock";
    readonly selectorRaw: number;
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly parameterRaw: number;
    readonly raw: Uint8Array;
};
export interface ViatomPc300Options<M extends ViatomPc300Model = ViatomPc300Model> {
    readonly profile: "pc300-sdk139";
    readonly model: M;
    readonly infoEdition: "ff02" | "ff04";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Complete nativeFF01 name/FF10 ID/selectedFF02 or04 INFO bodies. No host Bluetooth-name substitution. */ readonly expectedIdentityPayload: Uint8Array;
    readonly expectedNativeIdPayload: Uint8Array;
    readonly expectedInfoPayload: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly maxBufferedFrames?: number;
    readonly maxBufferedBytes?: number;
}
export type ViatomPc300DeviceOptions<M extends ViatomPc300Model = ViatomPc300Model> = Omit<ViatomPc300Options<M>, "signal">;
export interface ViatomPc300Reading {
    readonly kind: "pc300-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomPc300Data;
    readonly frame: ViatomPc300Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    readonly ecgStartIndex?: number;
    readonly ppgStartIndex?: number;
}
export interface ViatomPc300Metadata<M extends ViatomPc300Model = ViatomPc300Model> {
    readonly profile: "pc300-sdk139";
    readonly model: M;
    readonly sdkModelId: ViatomPc300SdkModelId<M>;
    readonly infoEdition: "ff02" | "ff04";
    readonly deviceId: string;
    readonly nativeIdentity: ViatomPc300Identity;
    readonly nativeId: ViatomPc300NativeId;
    readonly info: ViatomPc300Info;
    readonly responses: readonly [
        ViatomPc300Frame,
        ViatomPc300Frame,
        ViatomPc300Frame
    ];
    readonly identity: "selected-link-three-native-pins";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly automaticMeasurementStart: false;
    readonly continuity: "not-established";
}
export interface ViatomPc300Reply<D extends ViatomPc300Data = ViatomPc300Data> {
    readonly data: D;
    readonly frame: ViatomPc300Frame;
}
export interface ViatomPc300Connection<M extends ViatomPc300Model = ViatomPc300Model> {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomPc300Metadata<M>;
    getInfo(): Promise<ViatomPc300Metadata<M>>;
    getBpMode(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "bp-mode";
    }>>>;
    setBpMode(mode: ViatomPc300BpMode): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "bp-mode";
    }>>>;
    getTempMode(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "temperature-mode";
    }>>>;
    setTempMode(mode: ViatomPc300TempMode): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    getGlucometerType(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "glucometer-type";
    }>>>;
    getEcgStatus(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "ecg-status";
    }>>>;
    startEcg(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    stopEcg(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    startBloodPressure(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    stopBloodPressure(): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    /** Explicit packet-digit request;each received ECG still derives its projection from its own native digit flag. */ setEcgDigit(digit: 0 | 1): Promise<ViatomPc300Reply<Extract<ViatomPc300Data, {
        kind: "control-report";
    }>>>;
    read(): Promise<ViatomPc300Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly discardedFrames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly pendingBytes: number;
        readonly retainedEcgSamples: number;
        readonly retainedPpgSamples: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedFrames: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
