import type { SourceIdentity } from "../../core/index.js";
export type OrbbecVideoStream = "depth" | "color" | "colorLeft" | "colorRight" | "infrared" | "infraredLeft" | "infraredRight";
export type OrbbecVideoFormat = "Y16" | "Z16" | "Y8" | "RGB" | "BGR" | "RGBA" | "BGRA";
/** Exact fingerprints from inspectOrbbec;one profile per sensor,no wildcard or implicit fps/range fallback. IMU rate/range are native enum IDs,not Hz/g conversions. */
export type OrbbecSelection = {
    readonly sensorIndex: number;
} & ({
    readonly stream: OrbbecVideoStream;
    readonly format: OrbbecVideoFormat;
    readonly width: number;
    readonly height: number;
    readonly fps: number;
} | {
    readonly stream: "accel";
    readonly format: "ACCEL";
    readonly sampleRate: number;
    readonly fullScaleRange: number;
} | {
    readonly stream: "gyro";
    readonly format: "GYRO";
    readonly sampleRate: number;
    readonly fullScaleRange: number;
});
export interface OrbbecEnum {
    readonly id: number;
    readonly name: string;
}
export type OrbbecInteger = number | bigint;
export interface OrbbecDeviceInfo {
    /** Null on unopened SDK-v1 list entries;selected opened devices report the native value. */ readonly name: string | null;
    readonly serial: string;
    readonly uid: string;
    readonly connectionType: string | null;
    readonly pid: number;
    readonly vid: number;
}
export interface OrbbecVideoCalibration {
    readonly intrinsic: Readonly<{
        width: number;
        height: number;
        fx: number;
        fy: number;
        cx: number;
        cy: number;
    }> | null;
    readonly distortion: Readonly<{
        k1: number;
        k2: number;
        k3: number;
        k4: number;
        k5: number;
        k6: number;
        p1: number;
        p2: number;
        /** Null when the selected binding does not expose this field. */ model: OrbbecEnum | null;
    }> | null;
}
export interface OrbbecMotionCalibration {
    readonly noiseDensity: number;
    readonly randomWalk: number;
    readonly referenceTemperature: number;
    readonly bias: readonly [number, number, number];
    readonly scaleMisalignment: readonly [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number
    ];
    readonly temperatureSlope: readonly [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number
    ];
    /** Accel only;null for gyro. Native SDK calibration arrays,not applied by this adapter. */ readonly gravity: readonly [number, number, number] | null;
}
/** Observed runtime version. Legacy source tag1.3.4 has no wrapper marker;null is intentional. */
export type OrbbecSdkIdentity = {
    readonly sdk: "v2";
    readonly wrapperVersion: "2.1.3";
    readonly sdkVersion: "2.10.6";
} | {
    readonly sdk: "v1";
    readonly wrapperVersion: null;
    readonly sdkVersion: "1.10.16";
};
export type OrbbecDescriptor = OrbbecSdkIdentity & {
    readonly acquisition: "live" | "recording" | "playback" | "injected";
    readonly hostByteOrder: "little" | "big";
    readonly device: OrbbecDeviceInfo;
    readonly firmwareVersion: string;
    readonly hardwareVersion: string;
    /** Original SDK state mask,not a clinical/sensor quality classification. */ readonly state: OrbbecInteger;
    readonly profiles: readonly {
        readonly selection: OrbbecSelection;
        readonly nativeStream: OrbbecEnum;
        readonly nativeFormat: OrbbecEnum;
        readonly nativeSensor: OrbbecEnum;
        readonly video: OrbbecVideoCalibration | null;
        readonly motion: OrbbecMotionCalibration | null;
    }[];
    readonly extrinsics: readonly {
        readonly from: number;
        readonly to: number;
        readonly value: Readonly<{
            rotation: readonly [
                readonly [number, number, number],
                readonly [number, number, number],
                readonly [number, number, number]
            ];
            translationMm: readonly [number, number, number];
        }> | null;
    }[];
};
interface OrbbecFrameBase {
    readonly sequence: number;
    readonly profileIndex: number;
    readonly nativeFrameType: OrbbecEnum;
    /** Native unsigned64 frame index;no inferred lost-frame count. */ readonly frameIndex: OrbbecInteger;
    /** Device clock,host receipt clock,and SDK global conversion in microseconds. Global0 can mean disabled;never treated as UTC/synchronized validity. */
    readonly deviceTimestampUs: OrbbecInteger;
    readonly systemTimestampUs: OrbbecInteger;
    readonly globalTimestampUs: OrbbecInteger;
    readonly metadata: readonly {
        readonly id: number;
        readonly name: string;
        readonly supported: boolean;
        readonly value: OrbbecInteger | null;
    }[];
    /** Complete owned SDK data bytes. Format-specific SDK storage is not assumed to be a packed row layout or an ADC/USB packet. */ readonly bytes: Uint8Array;
}
export type OrbbecVideoFrame = OrbbecFrameBase & {
    readonly kind: "video";
    readonly width: number;
    readonly height: number;
    /** SDK-v1 binding does not expose pixel type;null is not an inferred depth/disparity mode. */ readonly pixelType: OrbbecEnum | null;
    /** Native SDK-v1 IR sensor data-source enum;null on other frames/bindings. Not inferred from requested stream. */ readonly dataSource: OrbbecEnum | null;
    readonly availableBits: number;
    /** Pinned Python binding has no stride getter. Null is intentional;do not derive row stride from size/height. */ readonly strideBytes: null;
    /** Optional bounded opaque video metadata bytes;null when not requested/unavailable on this frame kind. */ readonly rawMetadata: Uint8Array | null;
} & ({
    readonly stream: "depth";
    readonly format: "Y16" | "Z16";
    readonly depthScaleMm: number;
} | {
    readonly stream: Exclude<OrbbecVideoStream, "depth">;
    readonly format: OrbbecVideoFormat;
    readonly depthScaleMm: null;
});
export type OrbbecMotionFrame = OrbbecFrameBase & {
    readonly kind: "motion";
    readonly xyz: readonly [number, number, number];
    readonly temperatureCelsius: number;
    /** SDK values retained without guessed SI scaling;selected headers do not establish a universal per-model axis unit. */ readonly unit: "sdk-native";
} & ({
    readonly stream: "accel";
    readonly format: "ACCEL";
} | {
    readonly stream: "gyro";
    readonly format: "GYRO";
});
export interface OrbbecStateEvent {
    readonly kind: "state";
    readonly sequence: number;
    readonly state: OrbbecInteger;
    readonly message: string;
}
export interface OrbbecPlaybackEvent {
    readonly kind: "playback";
    readonly sequence: number;
    readonly status: OrbbecEnum;
}
export type OrbbecRecord = OrbbecVideoFrame | OrbbecMotionFrame | OrbbecStateEvent | OrbbecPlaybackEvent;
export interface OrbbecBatch<R extends OrbbecRecord = OrbbecRecord> {
    readonly source: Readonly<SourceIdentity>;
    readonly records: readonly R[];
}
export interface OrbbecConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    metadata(): OrbbecDescriptor;
    read(): Promise<OrbbecBatch | null>;
    close(): unknown;
}
export declare class OrbbecError extends Error {
    readonly code: "input" | "format" | "ownership" | "unsupported" | "capacity" | "device" | "backend" | "backend-version" | "backend-missing" | "closed" | "busy" | "aborted" | "deadline";
    constructor(code: "input" | "format" | "ownership" | "unsupported" | "capacity" | "device" | "backend" | "backend-version" | "backend-missing" | "closed" | "busy" | "aborted" | "deadline");
}
export {};
