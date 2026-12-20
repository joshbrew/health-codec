import type { SourceIdentity } from "../../../core/index.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
/** Selected AirBP SDK1.3.9 A5/00 protocol;different from the BP2 A5 command/complement envelope. */
export interface ViatomAirBpFrame {
    readonly family: "airbp";
    readonly command: number;
    /** Selected SDK packet byte1 is0;not a verified request sequence. */
    readonly packet: 0;
    /** Preserved byte2;the inspected dispatcher does not establish request-echo semantics. */
    readonly ackRaw: number;
    /** Bit31 of the LE length word,not an extra payload byte.0=success,1=device error. */
    readonly status: 0 | 1;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
    readonly receivedTimeMs?: number;
}
export interface ViatomAirBpInfo {
    readonly profile: "airbp-sdk139-info43";
    readonly raw: Uint8Array;
    readonly hardwareByteRaw: number;
    /** Native four-byte versions in SDK displayed order,bytes4..1 and8..5. */
    readonly firmware: readonly [number, number, number, number];
    readonly bootloader: readonly [number, number, number, number];
    /** Fixed11-byte serial,only trailing NUL padding removed;original field in raw. */
    readonly serial: string;
    readonly serialBytes: Uint8Array;
    readonly deviceType: number;
    readonly protocolVersion: readonly [number, number];
    readonly calendar: ViatomCheckmeCalendar;
    readonly communicateMaxLengthRaw: number;
    readonly protocolMaxLengthRaw: number;
    readonly branchBytes: Uint8Array;
}
export interface ViatomAirBpBattery {
    readonly raw: Uint8Array;
    readonly stateRaw: number;
    readonly state: "normal" | "charging" | "charged" | "low" | null;
    readonly percentRaw: number;
    readonly millivoltsRaw: number;
    readonly volts: number;
}
export interface ViatomAirBpConfig {
    readonly raw: Uint8Array;
    /** Raw unsigned values;SDK signed32 views can be obtained from raw. No calibration/time unit inferred. */
    readonly previousCalibrationZeroRaw: number;
    readonly lastCalibrationZeroRaw: number;
    readonly calibrationSlopeRaw: number;
    readonly slopePressureRaw: number;
    readonly stopPressureRaw: number;
    readonly sleepTicksRaw: number;
    readonly calibrationTicksRaw: number;
    readonly resetTicksRaw: number;
    readonly sleepFlagRaw: number;
    /** SDK beep is true only when byte29 equals0;unknown nonzero codes remain raw. */
    readonly beepCodeRaw: number;
    readonly beepOn: boolean;
}
export type ViatomAirBpStateName = "inflating" | "stop-pumping" | "measuring" | "result" | "pump-again" | "failed-noise" | "failed-weak-signal" | "failed-air-leak" | "failed-air-blocked" | "system-error" | "insufficient-pumping" | "over-range" | "pressure-over-300-stop-pumping" | "pump-timeout" | "result-irregular-heartbeat" | "result-disturbance" | "finished-user-deflate" | "finished-over-pumped";
export interface ViatomAirBpPressure {
    readonly kind: "pressure";
    readonly raw: Uint8Array;
    readonly pressureRaw: number;
    /** Manufacturer documents pressure in mmHg;retains fractional hundredths instead of truncating source precision. */
    readonly valueMmHg: number;
    readonly sdkPressureMmHg: number;
    readonly secondWordRaw: number;
    /** SDK also divides this word by100 but does not expose a meaning or unit. */
    readonly secondWordSdkScaled: number;
    readonly unit: "mmHg";
}
export interface ViatomAirBpState {
    readonly kind: "state";
    readonly raw: Uint8Array;
    /** One to four LE bytes,full unsigned value retained alongside SDK signed view. */
    readonly codeRaw: number;
    readonly sdkSignedCode: number;
    readonly state: ViatomAirBpStateName | null;
}
export interface ViatomAirBpResult {
    readonly kind: "result";
    readonly raw: Uint8Array;
    readonly calendar: ViatomCheckmeCalendar;
    readonly clockBasis: "device-civil";
    readonly stateCodeRaw: number;
    readonly state: ViatomAirBpStateName | null;
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly meanRaw: number;
    readonly pulseRate: number;
    /** Result words are unscaled native values;the audited result class does not declare pressure units. */
    readonly pressureUnit: "native";
    readonly validity: "not-specified";
}
export type ViatomAirBpData = ViatomAirBpPressure | ViatomAirBpState | ViatomAirBpResult;
export interface ViatomAirBpReading {
    readonly kind: "airbp-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomAirBpData;
    readonly frame: ViatomAirBpFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomAirBpOptions {
    readonly profile: "airbp-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly expectedInfo: {
        readonly serial: string;
        readonly branch: string;
        readonly firmware: readonly [number, number, number, number];
        readonly deviceType: number;
    };
    /** Exactly one already granted device or owned host link.No scan/native install. */
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    /** Setup/query default5s,hard300s.No timer while the passive queue is idle. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default8192,hard65535;checked before using the native31-bit length as an allocation. */
    readonly maxPayloadBytes?: number;
    /** Default32,hard256 frames.Fail on overflow rather than silently dropping pressure/results. */
    readonly maxBufferedFrames?: number;
}
export interface ViatomAirBpMetadata {
    readonly profile: "airbp-sdk139";
    readonly deviceId: string;
    readonly info: ViatomAirBpInfo;
    readonly infoResponse: ViatomAirBpFrame;
    readonly mode: "readonly-push";
    readonly automaticPolling: false;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomAirBpConnection {
    /** Subscribe then E1 INFO/pins only;no SDK clock sync or measurement start. */
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomAirBpMetadata;
    getInfo(): Promise<ViatomAirBpInfo>;
    /** Explicit E4 battery request,not a periodic monitor. */
    getBattery(): Promise<{
        readonly data: ViatomAirBpBattery;
        readonly frame: ViatomAirBpFrame;
    }>;
    /** Explicit00 configuration read;requires complete30-byte layout. */
    getConfig(): Promise<{
        readonly data: ViatomAirBpConfig;
        readonly frame: ViatomAirBpFrame;
    }>;
    /** Consume one passive pressure/state/result frame or null immediately;never writes or invents a replayed result. */
    read(): Promise<ViatomAirBpReading | null>;
    stats(): {
        readonly frames: number;
        readonly receivedPushFrames: number;
        readonly deliveredPushFrames: number;
        readonly queuedFrames: number;
        readonly pendingBytes: number;
        readonly discardedFrames: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly nativeAcquisitionStopped: false;
        readonly discardedFrames: number;
        readonly partialBytes: number;
    }>;
}
