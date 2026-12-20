import type { SourceIdentity } from "../../core/index.js";
export type RealSenseStream = "depth" | "color" | "infrared" | "accel" | "gyro";
export type RealSenseVideoFormat = "z16" | "y8" | "y16" | "rgb8" | "bgr8" | "rgba8" | "bgra8";
export type RealSenseSelection = {
    /** Index in this exact device's query_sensors() list;not a global sensor id. */
    readonly sensorIndex: number;
    readonly index: number;
    readonly fps: number;
} & ((({
    readonly stream: "depth";
    readonly format: "z16";
} | {
    readonly stream: "color" | "infrared";
    readonly format: RealSenseVideoFormat;
}) & {
    readonly width: number;
    readonly height: number;
}) | {
    readonly stream: "accel" | "gyro";
    readonly format: "motion_xyz32f";
});
export interface RealSenseEnum {
    readonly id: number;
    readonly name: string;
}
export type RealSenseInteger = number | bigint;
export interface RealSenseVideoIntrinsics {
    readonly width: number;
    readonly height: number;
    readonly ppx: number;
    readonly ppy: number;
    readonly fx: number;
    readonly fy: number;
    readonly model: RealSenseEnum;
    readonly coeffs: readonly [number, number, number, number, number];
}
export interface RealSenseMotionIntrinsics {
    /** Native3x4 scale/cross-axis/bias rows;not an identity/default when unsupported. */
    readonly data: readonly [
        readonly [number, number, number, number],
        readonly [number, number, number, number],
        readonly [number, number, number, number]
    ];
    readonly noiseVariances: readonly [number, number, number];
    readonly biasVariances: readonly [number, number, number];
}
export interface RealSenseProfile {
    readonly selection: RealSenseSelection;
    readonly uniqueId: number;
    readonly nativeStream: RealSenseEnum;
    readonly nativeFormat: RealSenseEnum;
    /** null means SDK did not supply this calibration;no fabricated default. */
    readonly videoIntrinsics: RealSenseVideoIntrinsics | null;
    readonly motionIntrinsics: RealSenseMotionIntrinsics | null;
}
export interface RealSenseDescriptor {
    /** Explicit workflow provenance,not inferred from serial/model/timestamps. Injected producers must declare their origin;no implicit live default. */
    readonly acquisition: "live" | "recording" | "playback" | "injected";
    readonly serial: string;
    readonly sdkVersion: "2.59.1.11053";
    /** Byte order of the SDK host exporting its native pixel/motion buffers. */
    readonly hostByteOrder: "little" | "big";
    /** SDK camera_info names/strings;not an inferred patient identity. */
    readonly deviceInfo: Readonly<Record<string, string>>;
    readonly profiles: readonly RealSenseProfile[];
    readonly extrinsics: readonly {
        readonly from: number;
        readonly to: number;
        /** SDK column-major3x3 rotation and translation in metres. null is unavailable,not identity. */
        readonly value: {
            readonly rotation: readonly [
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
            readonly translation: readonly [number, number, number];
        } | null;
    }[];
}
export interface RealSenseFrameBase {
    readonly sequence: number;
    readonly profileIndex: number;
    readonly frameNumber: RealSenseInteger;
    /** SDK frame timestamp in milliseconds. Domain is per frame;no UTC or cross-sensor alignment inferred. */
    readonly timestamp: number;
    readonly timestampDomain: RealSenseEnum;
    readonly metadata: readonly {
        readonly id: number;
        readonly name: string;
        readonly supported: boolean;
        readonly value: RealSenseInteger | null;
    }[];
    /** Owned SDK snapshot bytes including image row padding. No filtering,alignment,compression or unit conversion. */
    readonly bytes: Uint8Array;
}
export type RealSenseVideoFrame = RealSenseFrameBase & {
    readonly kind: "video";
    readonly format: RealSenseVideoFormat;
    readonly width: number;
    readonly height: number;
    readonly stride: number;
    readonly bitsPerPixel: number;
} & ({
    readonly stream: "depth";
    readonly format: "z16";
    readonly depthUnits: number;
} | {
    readonly stream: "color" | "infrared";
    readonly depthUnits: null;
});
export type RealSenseMotionFrame = RealSenseFrameBase & {
    readonly kind: "motion";
    readonly format: "motion_xyz32f";
    readonly xyz: readonly [number, number, number];
} & ({
    readonly stream: "accel";
    readonly unit: "m/s^2";
} | {
    readonly stream: "gyro";
    readonly unit: "rad/s";
});
export interface RealSenseNotification {
    readonly kind: "notification";
    readonly sequence: number;
    readonly sensorIndex: number;
    /** Native arrival time;no frame timestamp-domain or epoch is asserted. */
    readonly timestamp: number;
    readonly category: RealSenseEnum;
    readonly severity: RealSenseEnum;
    readonly description: string;
    readonly serializedData: string;
}
export type RealSenseRecord = RealSenseVideoFrame | RealSenseMotionFrame | RealSenseNotification;
export interface RealSenseBatch<R extends RealSenseRecord = RealSenseRecord> {
    readonly source: Readonly<SourceIdentity>;
    readonly records: readonly R[];
}
export interface RealSenseConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    metadata(): RealSenseDescriptor;
    read(): Promise<RealSenseBatch | null>;
    close(): unknown;
}
export declare class RealSenseError extends Error {
    readonly code: "input" | "format" | "ownership" | "unsupported" | "capacity" | "device" | "backend" | "backend-version" | "backend-missing" | "closed" | "busy" | "aborted" | "deadline";
    readonly nativeStatus?: number | undefined;
    readonly nativeNotification?: RealSenseNotification | undefined;
    constructor(code: "input" | "format" | "ownership" | "unsupported" | "capacity" | "device" | "backend" | "backend-version" | "backend-missing" | "closed" | "busy" | "aborted" | "deadline", nativeStatus?: number | undefined, nativeNotification?: RealSenseNotification | undefined);
}
