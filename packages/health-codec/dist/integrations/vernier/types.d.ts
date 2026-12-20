import type { SourceIdentity } from "../../core/index.js";
import type { DeviceHandle, DeviceBluetooth } from "../../transports/bluetooth/types.js";
import type { HidDeviceLike, HidBytePort } from "../../local/ports.js";
export declare class GoDirectError extends Error {
    readonly code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "capacity" | "ownership" | "device";
    readonly outcome?: "unknown" | undefined;
    constructor(code: "input" | "format" | "unsupported" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "capacity" | "ownership" | "device", outcome?: "unknown" | undefined);
}
export interface GoDirectCommands {
    initialize: Record<string, never>;
    getStatus: Record<string, never>;
    getInfo: Record<string, never>;
    getAvailableSensors: Record<string, never>;
    getDefaultSensors: Record<string, never>;
    getSensorInfo: {
        readonly channel: number;
    };
    setPeriod: {
        readonly periodUs: number;
    };
    startMeasurements: {
        readonly channels: readonly number[];
    };
    stopMeasurements: Record<string, never>;
    disconnect: Record<string, never>;
}
export type GoDirectCommand = keyof GoDirectCommands;
export interface GoDirectFrame {
    readonly kind: "response";
    readonly raw: Uint8Array;
    readonly header: Uint8Array;
    readonly command: number;
    readonly counter: number;
    readonly payload: Uint8Array;
}
/** Sensor metadata has a uint64 maximum period. Raw microseconds stay bigint;no unsafe32-bit shifts. */
export interface GoDirectSensorInfo {
    readonly channel: number;
    readonly spare: number;
    readonly sensorId: number;
    readonly numericType: number;
    readonly samplingMode: number;
    readonly name: string;
    readonly unit: string;
    readonly uncertainty: number;
    readonly minValue: number;
    readonly maxValue: number;
    readonly minPeriodUs: number;
    readonly maxPeriodUs: bigint;
    readonly typicalPeriodUs: number;
    readonly granularityUs: number;
    readonly mutualExclusionMask: number;
}
export interface GoDirectFirmware {
    readonly major: number;
    readonly minor: number;
    readonly build: number;
}
export interface GoDirectStatus {
    readonly status: number;
    readonly spare: number;
    readonly primary: GoDirectFirmware;
    readonly secondary: GoDirectFirmware;
    readonly batteryPercent: number;
    readonly chargingState: number;
}
export interface GoDirectInfo {
    readonly orderCode: string;
    readonly serialNumber: string;
    readonly name: string;
    readonly manufacturerId: number;
    readonly manufactured: {
        readonly year: number;
        readonly month: number;
        readonly day: number;
    };
    readonly primary: GoDirectFirmware;
    readonly secondary: GoDirectFirmware;
    /** Six bytes in native transmission order;not reformatted into an inferred address. */ readonly bleAddressBytes: Uint8Array;
    readonly nonvolatileBytes: number;
    readonly description: string;
}
export interface GoDirectReplyData {
    initialize: {
        readonly rawPayload: Uint8Array;
    };
    getStatus: GoDirectStatus;
    getInfo: GoDirectInfo;
    getAvailableSensors: {
        readonly mask: number;
        readonly channels: readonly number[];
    };
    getDefaultSensors: {
        readonly mask: number;
        readonly channels: readonly number[];
    };
    getSensorInfo: GoDirectSensorInfo;
    setPeriod: {
        readonly rawPayload: Uint8Array;
    };
    startMeasurements: {
        readonly status: number;
    };
    stopMeasurements: {
        readonly status: number;
    };
    disconnect: {
        readonly rawPayload: Uint8Array;
    };
}
interface Reply<K extends GoDirectCommand> {
    readonly command: K;
    readonly frame: GoDirectFrame;
    readonly data: GoDirectReplyData[K];
}
export type GoDirectReply<K extends GoDirectCommand = GoDirectCommand> = K extends GoDirectCommand ? Reply<K> : never;
/** Exact native row order;no acquisition timestamp or sample-rate assertion is inferred from packet receipt. */
interface Measurements {
    readonly kind: "measurements";
    readonly raw: Uint8Array;
    readonly header: Uint8Array;
    readonly channelMask: number;
    readonly rowCount: number;
    readonly opaquePrefix: Uint8Array;
    readonly clock: {
        readonly kind: "unspecified";
    };
}
export type GoDirectMeasurements = Measurements & ({
    readonly measurementType: 6 | 7 | 8 | 10;
    readonly channels: readonly {
        readonly channel: number;
        readonly values: Float32Array;
    }[];
} | {
    readonly measurementType: 9 | 11;
    readonly channels: readonly {
        readonly channel: number;
        readonly values: Int32Array;
    }[];
});
/** Native start-time/dropped/period and unknown measurement forms stay visible raw;their ignored source layouts are not guessed. */
export interface GoDirectNotice {
    readonly kind: "notice";
    readonly raw: Uint8Array;
    readonly header: Uint8Array;
    readonly measurementType: number;
    readonly name: "start-time" | "dropped" | "period" | "unknown";
    readonly payload: Uint8Array;
}
export type GoDirectPacket = GoDirectFrame | GoDirectMeasurements | GoDirectNotice;
export interface GoDirectReading {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly receivedTimeMs: number;
    readonly packet: GoDirectPacket;
}
/** Complete protocol byte stream after BLE or length-prefixed HID framing. Call fail for disconnection/errors. No SDK is imported. */
export interface GoDirectLink {
    readonly id: string;
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    readonly maxWriteBytes: number;
    subscribe(receive: (bytes: Uint8Array) => void): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    /** Must set closed=true on confirmed native cleanup;forced:true keeps ownership quarantined. */
    close(): unknown | Promise<unknown>;
}
export interface GoDirectHidDevice extends HidDeviceLike {
    readonly vendorId: number;
    readonly productId: number;
    readonly collections: readonly {
        readonly outputReports: readonly {
            readonly reportId: number;
        }[];
    }[];
}
export interface GoDirectHid {
    requestDevice(options: {
        filters: {
            vendorId: number;
            productId: number;
        }[];
    }): Promise<GoDirectHidDevice[]>;
}
export interface GoDirectOptions {
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Exactly one selected transport. A host link is opened only during setup. */
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => GoDirectLink | Promise<GoDirectLink>;
    readonly device?: DeviceHandle;
    readonly hid?: {
        readonly device: GoDirectHidDevice;
        readonly reportId: number;
        readonly inputReportId: number;
    };
    /** Optional explicit acquisition after discovery. No default sensor/period substitution. */
    readonly acquisition?: {
        readonly channels: readonly number[];
        readonly periodUs: number;
    };
    /** Whole setup/native operation deadline,default15000ms,1–300000. */ readonly timeoutMs?: number;
    /** Default2000ms,1–30000;does not pretend to kill a stalled host runtime. */ readonly closeTimeoutMs?: number;
    /** Native queued measurements/notices,default128,1–4096;overflow closes visibly. */ readonly maxQueuedPackets?: number;
    /** Retained raw/typed queue estimate,default1MiB,1024–64MiB. */ readonly maxQueuedBytes?: number;
    readonly signal?: AbortSignal;
}
export interface GoDirectCloseReport {
    /** Incomplete native frame at cleanup,owned bytes for loss/debugging provenance. Empty on a frame boundary. */
    readonly partialFrame: Uint8Array;
    readonly forced: boolean;
    readonly failure?: GoDirectError["code"];
    readonly acquisitionOutcome: "not-started" | "stopped" | "unknown";
}
export interface GoDirectConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    readonly source: Readonly<SourceIdentity>;
    /** Owned snapshot including every available channel,device identity and initial status. */
    metadata(): {
        readonly info: GoDirectReply<"getInfo">;
        readonly status: GoDirectReply<"getStatus">;
        readonly available: GoDirectReply<"getAvailableSensors">;
        readonly defaults: GoDirectReply<"getDefaultSensors">;
        readonly sensors: readonly GoDirectReply<"getSensorInfo">[];
    };
    /** Exact10 native requests/responses. Mutations are explicit; no retry on an uncertain dispatched command. */
    command<K extends GoDirectCommand>(key: K, input: GoDirectCommands[K]): Promise<GoDirectReply<K>>;
    /** Validate explicit channels/period/mutual exclusions,then set period and start. No clamping or silently disabled channel. */
    start(selection: {
        readonly channels: readonly number[];
        readonly periodUs: number;
    }): Promise<GoDirectReply<"startMeasurements">>;
    /** Wait on native notifications without polling;one exclusive reader. Notices remain visible. */ next(): Promise<GoDirectReading>;
    stats(): {
        readonly pendingFrameBytes: number;
        readonly queuedPackets: number;
        readonly queuedBytes: number;
        readonly collecting: boolean;
        readonly receivedPackets: number;
        readonly unsolicitedResponses: number;
        readonly failure?: GoDirectError["code"];
    };
    close(): Promise<GoDirectCloseReport>;
}
export type GoDirectBluetooth = DeviceBluetooth;
export type GoDirectHidPort = HidBytePort;
export {};
