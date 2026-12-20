import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** Explicit six-byte request timestamp. No timezone/UTC or device clock effect is attested. */
export interface ViatomBiolandClock {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
}
export interface ViatomBiolandFrame {
    readonly family: "bioland-bgm";
    readonly command: number;
    readonly declaredLength: number;
    readonly checksumRaw: number;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly receivedTimeMs?: number;
}
export interface ViatomBiolandInfo {
    readonly kind: "info";
    readonly raw: Uint8Array;
    /** Native byte0;SDK joins decimal digits with dots (255 ->2.5.5),not nibble versions. */ readonly versionRaw: number;
    readonly sdkVersion: string;
    readonly customerTypeRaw: number;
    readonly customerType: "APPLE" | "AIAOLE" | "HAIER" | "NULL" | "XIAOMI" | "CHANNEL" | "KANWEI" | null;
    readonly batteryRaw: number;
    readonly batteryOutsideDocumentedRange: boolean;
    readonly deviceTypeRaw: number;
    readonly deviceType: "blood-pressure" | "blood-glucose" | null;
    readonly deviceCodeRaw: number;
    /** All bytes5..end;not a Bluetooth name. */ readonly serialBytes: Uint8Array;
    /** Strict UTF8 with Java ASCII/control-edge trim;null if malformed. Bytes stay authoritative. */ readonly serial: string | null;
}
export interface ViatomBiolandGlucose {
    readonly kind: "glucose";
    readonly raw: Uint8Array;
    /** Native byte0 plus2000;remaining fields are binary bytes,not BCD. */ readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly calendarValid: boolean;
    readonly clockBasis: "device-civil-minute";
    /** Native byte5 has no verified meaning;not fabricated seconds or flags. */ readonly reservedRaw: number;
    /** Complete unsigned LE16 bytes6..7,including documented18-Lo/707-Hi marker words. */ readonly valueMgDl: number;
    readonly unit: "mg/dL";
    /** Exact18 or707 source documentation marker;not a generalized clinical range/status inference. */ readonly documentedBoundary: "lo-marker" | "hi-marker" | null;
    /** Derived from native mg/dL /18;not a separate device sensor word. */ readonly valueMmolL: number;
    /** SDK Java float division projection,unrounded. */ readonly sdkValueMmolL: number;
    readonly extensions: Uint8Array;
}
export type ViatomBiolandData = ViatomBiolandInfo | ViatomBiolandGlucose | {
    readonly kind: "countdown";
    readonly raw: Uint8Array;
    readonly prefixRaw: number;
    readonly valueRaw: number;
    readonly extensions: Uint8Array;
} | {
    readonly kind: "no-data";
    readonly raw: Uint8Array;
} | {
    readonly kind: "handshake";
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
};
export interface ViatomBiolandOptions {
    /** Explicit SDK1.3.9 write1001 route. Manufacturer README1003 is a conflicting,unaccepted route;no probing/fallback. */ readonly profile: "bioland-bgm-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    /** Optional complete INFO body pin,including battery;checked on every INFO delivery. */ readonly expectedInfoPayload?: Uint8Array;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Omit for passive zero-write startup. INFO request includes this explicit clock;may enable automatic measurement pushes. */ readonly startupInfoClock?: ViatomBiolandClock;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    /** Default32/hard4096 packets;overflow closes without overwrite. */ readonly maxBufferedFrames?: number;
    /** All retained array backing bytes,default64KiB/hard4MiB. */ readonly maxBufferedBytes?: number;
}
export type ViatomBiolandDeviceOptions = Omit<ViatomBiolandOptions, "signal">;
export interface ViatomBiolandMetadata {
    readonly profile: "bioland-bgm-sdk139";
    readonly model: "Bioland-BGM";
    readonly sdkModelId: 82;
    readonly deviceId: string;
    readonly identity: "selected-link" | "selected-link-info-pin";
    readonly info?: ViatomBiolandInfo;
    readonly infoResponse?: ViatomBiolandFrame;
    readonly startupInfoClock?: ViatomBiolandClock;
    readonly automaticClockGeneration: false;
    readonly automaticPolling: false;
    readonly requestClockEffect: "not-established";
    readonly continuity: "not-established";
    readonly gattConflict: "SDK1.3.9-write1001-vs-manufacturer-readme1003";
}
export interface ViatomBiolandReading {
    readonly kind: "bioland-bgm-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomBiolandData;
    readonly frame: ViatomBiolandFrame;
    /** Host arrival time is independent of any native minute-civil glucose date. */ readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomBiolandConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomBiolandMetadata;
    /** Explicit native00 request includes6-byte caller civil clock;not a side-effect-free read. No generated current time. */ getInfo(clock: ViatomBiolandClock): Promise<{
        readonly data: ViatomBiolandInfo;
        readonly frame: ViatomBiolandFrame;
        readonly requestClock: ViatomBiolandClock;
    }>;
    /** Explicit native03 request;wait for first newly received03 glucose or05 no-data. Countdown/other packets remain in passive FIFO. No device request counter,so causal response attribution is unestablished. */ getGlucose(clock: ViatomBiolandClock): Promise<{
        readonly reading: ViatomBiolandReading & {
            readonly data: ViatomBiolandGlucose | Extract<ViatomBiolandData, {
                kind: "no-data";
            }>;
        };
        readonly request: Uint8Array;
        readonly correlation: "host-request-window";
    }>;
    /** Shared nonblocking passive cursor;null means empty. No automatic request or polling. */ read(): Promise<ViatomBiolandReading | null>;
    stats(): {
        readonly frames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly discardedFrames: number;
        readonly pendingBytes: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedFrames: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
