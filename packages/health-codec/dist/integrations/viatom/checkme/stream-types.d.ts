import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** Shared native43-byte mixed-signal field shape. Rate/profile/calibration remain device-specific. */
export interface ViatomCheckmeStreamParameters {
    readonly heartRate: number;
    readonly pulseRate: number;
    readonly oxygenSaturation: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    /** Source u16 analysis words;no units,sign reinterpretation or clinical thresholds inferred. */
    readonly qrsRaw: number;
    readonly stRaw: number;
    readonly pvcsRaw: number;
    readonly rWaveMarkCode: number;
    readonly rWaveMark: boolean;
    readonly ecgNote: number;
    readonly pulseMarkCode: number;
    readonly pulseMark: boolean;
    readonly oxygenNote: number;
    readonly batteryPercent: number;
    readonly reserved: Uint8Array;
}
export interface ViatomCheckmeStreamDecoder {
    push(input: Uint8Array): readonly Uint8Array[];
    finish(): {
        readonly frames: number;
    };
    stats(): {
        readonly frames: number;
        readonly pendingBytes: number;
        readonly failed: boolean;
    };
}
export interface ViatomCheckmeStreamPortOptions {
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (e?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Default5000ms,hard300000ms open/subscribe/write stage deadline. No idle read timer. */ readonly timeoutMs?: number;
    /** Default2000ms,hard30000ms pending-work/close fence. */ readonly closeTimeoutMs?: number;
    /** Default8,hard64 complete frames;overflow closes without silent overwrite. */ readonly maxBufferedFrames?: number;
    readonly maxChunkBytes?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomCheckmeStreamClose {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
}
export interface ViatomCheckmeStreamFramingOptions {
    readonly headerByte3: "preserve" | number;
    readonly maxChunkBytes?: number;
    readonly maxFramesPerPush?: number;
}
