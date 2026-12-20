import type { SourceIdentity } from "../../core/index.js";
import type { DeviceHandle, DeviceBluetooth } from "../../transports/bluetooth/types.js";
import type { CommandGattChannelLink } from "../../transports/bluetooth/command-gatt.js";
import type { MendiPacket, MendiMessageKind, MendiDecodeOptions, MendiSensor, MendiImu, MendiCalibration } from "./types.js";
export interface MendiIdentity {
    readonly deviceId: string;
    /** Exact observed standard Device Information strings;not guessed from the V4 schema name. */
    readonly firmware: string;
    readonly hardware: string;
}
export interface MendiIdentityReport extends MendiIdentity {
    readonly firmwareBytes: Uint8Array;
    readonly hardwareBytes: Uint8Array;
}
export type MendiReading<K extends MendiMessageKind = MendiMessageKind> = K extends MendiMessageKind ? Readonly<{
    source: Readonly<SourceIdentity>;
    sequence: number;
    receivedTimeMs: number;
    /** Receipt time only. V4 carries no native sample counter or timestamp. */
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    packet: MendiPacket<K>;
    retainedBytes: number;
}> : never;
export interface MendiWriteReceipt {
    readonly kind: "sensor" | "imu" | "calibration";
    readonly transportWriteCompleted: true;
    readonly deviceStateConfirmed: false;
}
export interface MendiStopReceipt {
    readonly notificationsStopped: boolean;
    /** A disable transport write is distinct from confirmed acquisition shutdown. */
    readonly opticalDisableWriteCompleted: boolean;
    readonly nativeAcquisitionStopped: false;
}
export interface MendiCloseReceipt extends MendiStopReceipt {
    readonly forced: boolean;
    readonly linkClosed: boolean;
}
export interface MendiConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly identity: Readonly<MendiIdentityReport>;
    readonly closed: boolean;
    /** Start the host-selected characteristic subset. Optionally enables optical acquisition only when explicitly configured and granted. */
    start(): Promise<void>;
    stop(): Promise<MendiStopReceipt>;
    close(): Promise<MendiCloseReceipt>;
    /** Direct bounded GATT read,independent of notification delivery. No register response correlation is inferred. */
    readMessage<K extends MendiMessageKind>(kind: K): Promise<MendiReading<K>>;
    /** Explicit native control tools. All require the corresponding host grant;receipt confirms only a GATT write. */
    sensor(request: MendiSensor): Promise<MendiWriteReceipt>;
    imu(request: MendiImu): Promise<MendiWriteReceipt>;
    calibration(request: MendiCalibration): Promise<MendiWriteReceipt>;
    /** Selected V4 convention using Sensor.read with zero address/data. No proprietary app processing. */
    setOpticalEnabled(enabled: boolean): Promise<MendiWriteReceipt>;
    stats(): Readonly<{
        received: number;
        pendingReadings: number;
        retainedBytes: number;
        active: boolean;
        terminalCode: string | undefined;
    }>;
}
export interface MendiOptions extends MendiDecodeOptions {
    readonly device: DeviceHandle;
    readonly expected: MendiIdentity;
    readonly source: Omit<SourceIdentity, "deviceId" | "transport">;
    /** Explicit notification subset;default Frame only. Missing selected characteristics fail,without fallback. */
    readonly notifications?: readonly MendiMessageKind[];
    readonly controls?: readonly ("sensor" | "imu" | "calibration" | "optical")[];
    readonly enableOpticalOnStart?: boolean;
    readonly maxWriteBytes?: number;
    readonly timeoutMs?: number;
    /** One total budget for owned shutdown plus native link closure;default2000ms. Timed-out native work remains fenced until settlement. */
    readonly closeTimeoutMs?: number;
    readonly maxPendingReadings?: number;
    readonly maxRetainedBytes?: number;
    /** Explicit receipt clock;default performance.now(). Native timing is never inferred. */
    readonly clock?: () => number;
    readonly signal?: AbortSignal;
    readonly onReading: (reading: MendiReading) => void | Promise<void>;
    readonly onError?: (error: Error) => void;
    /** Trusted host/test transport seam. Same selected-device lease and identity reads remain required. */
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattChannelLink | Promise<CommandGattChannelLink>;
}
export interface MendiDeviceOptions extends Omit<MendiOptions, "signal" | "onReading" | "onError"> {
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
}
export type MendiBluetooth = DeviceBluetooth;
