import type { SourceIdentity } from "../../core/index.js";
import type { TobiiProControl } from "./control-types.js";
export declare const tobiiProControlGroups: readonly ["configuration", "calibration", "licenses"];
/** SDK2.1 public subscription constants,grouped by the selected stream. */
export declare const tobiiProSubscriptions: Readonly<{
    gaze: readonly ["eyetracker_gaze_data"];
    eyeOpenness: readonly ["eyetracker_eye_openness_data"];
    externalSignal: readonly ["eyetracker_external_signal"];
    timeSynchronization: readonly ["eyetracker_time_synchronization_data"];
    userPosition: readonly ["eyetracker_user_position_guide"];
    eyeImages: readonly ["eyetracker_eye_images"];
    streamErrors: readonly ["eyetracker_stream_errors"];
    notifications: readonly ["eyetracker_notification_calibration_mode_entered", "eyetracker_notification_calibration_mode_left", "eyetracker_notification_calibration_changed", "eyetracker_notification_connection_lost", "eyetracker_notification_connection_restored", "eyetracker_notification_display_area_changed", "eyetracker_notification_gaze_output_frequency_changed", "eyetracker_notification_eye_tracking_mode_changed", "eyetracker_notification_device_faults", "eyetracker_notification_device_warnings", "eyetracker_notification_stream_buffer_overflow"];
}>;
/** SDK microseconds from an arbitrary origin,not Unix/UTC. Large signed64 values remain bigint. */
export type TobiiProTimestamp = number | bigint;
/** as_dictionary callbacks preserve the SDK's native validity flag,not a derived confidence score. */
export type TobiiProValidity = boolean | 0 | 1;
export type TobiiProPoint2 = readonly [number, number];
export type TobiiProPoint3 = readonly [number, number, number];
export type TobiiProValue = null | boolean | string | number | bigint | Uint8Array | readonly TobiiProValue[] | {
    readonly [key: string]: TobiiProValue;
};
export interface TobiiProGaze {
    readonly device_time_stamp: TobiiProTimestamp;
    readonly system_time_stamp: TobiiProTimestamp;
    /** ADCS normalized coordinates;out-of-display/NaN values are not clamped or filled. */
    readonly left_gaze_point_on_display_area: TobiiProPoint2;
    readonly right_gaze_point_on_display_area: TobiiProPoint2;
    /** UCS millimeters:origin at tracker front,x user-right,y up,z toward user. */
    readonly left_gaze_point_in_user_coordinate_system: TobiiProPoint3;
    readonly right_gaze_point_in_user_coordinate_system: TobiiProPoint3;
    readonly left_gaze_origin_in_user_coordinate_system: TobiiProPoint3;
    readonly right_gaze_origin_in_user_coordinate_system: TobiiProPoint3;
    readonly left_gaze_point_validity: TobiiProValidity;
    readonly right_gaze_point_validity: TobiiProValidity;
    readonly left_gaze_origin_validity: TobiiProValidity;
    readonly right_gaze_origin_validity: TobiiProValidity;
    /** Millimeters,including native invalid/NaN evidence. */
    readonly left_pupil_diameter: number;
    readonly right_pupil_diameter: number;
    readonly left_pupil_validity: TobiiProValidity;
    readonly right_pupil_validity: TobiiProValidity;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProEyeOpenness {
    readonly device_time_stamp: TobiiProTimestamp;
    readonly system_time_stamp: TobiiProTimestamp;
    /** Native eye openness in millimeters;not blink classification. */
    readonly left_eye_openness_value: number;
    readonly right_eye_openness_value: number;
    readonly left_eye_validity: TobiiProValidity;
    readonly right_eye_validity: TobiiProValidity;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProExternalSignal {
    readonly device_time_stamp: TobiiProTimestamp;
    readonly system_time_stamp: TobiiProTimestamp;
    readonly value: number;
    readonly change_type: string;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProTimeSynchronization {
    readonly device_time_stamp: TobiiProTimestamp;
    readonly system_request_time_stamp: TobiiProTimestamp;
    readonly system_response_time_stamp: TobiiProTimestamp;
    readonly [key: string]: TobiiProValue;
}
/** Normalized track-box position. This callback has no SDK sample timestamp;none is invented. */
export interface TobiiProUserPosition {
    readonly left_user_position: TobiiProPoint3;
    readonly right_user_position: TobiiProPoint3;
    readonly left_user_position_validity: TobiiProValidity;
    readonly right_user_position_validity: TobiiProValidity;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProEyeImage {
    readonly device_time_stamp: TobiiProTimestamp;
    readonly system_time_stamp: TobiiProTimestamp;
    readonly camera_id: number;
    readonly top: number;
    readonly left: number;
    readonly region_id: number;
    readonly image_type: string;
    /** Original Python SDK GIF bytes;no pixel conversion,decoding,resize or timestamps from receipt time. */
    readonly image_data: Uint8Array;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProNotification {
    readonly system_time_stamp: TobiiProTimestamp;
    /** Fields depend on notification:display_area,gaze_output_frequency,faults,warnings,notification_source_stream. */
    readonly display_area?: {
        readonly bottom_left: TobiiProPoint3;
        readonly top_left: TobiiProPoint3;
        readonly top_right: TobiiProPoint3;
        readonly [key: string]: TobiiProValue;
    };
    readonly gaze_output_frequency?: number;
    readonly faults?: string;
    readonly warnings?: string;
    readonly notification_source_stream?: string;
    readonly [key: string]: TobiiProValue | undefined;
}
export interface TobiiProStreamError {
    readonly system_time_stamp: TobiiProTimestamp;
    readonly source: string;
    readonly error: string;
    readonly message: string;
    readonly [key: string]: TobiiProValue;
}
export interface TobiiProData {
    readonly gaze: TobiiProGaze;
    readonly eyeOpenness: TobiiProEyeOpenness;
    readonly externalSignal: TobiiProExternalSignal;
    readonly timeSynchronization: TobiiProTimeSynchronization;
    readonly userPosition: TobiiProUserPosition;
    readonly eyeImages: TobiiProEyeImage;
    readonly notifications: TobiiProNotification;
    readonly streamErrors: TobiiProStreamError;
}
export type TobiiProStream = keyof TobiiProData;
export declare const tobiiProStreams: readonly ["gaze", "eyeOpenness", "externalSignal", "timeSynchronization", "userPosition", "eyeImages", "notifications", "streamErrors"];
export interface TobiiProIdentity {
    readonly address: string;
    readonly serial_number: string;
    readonly device_name: string;
    readonly model: string;
    readonly firmware_version: string;
    readonly runtime_version: string;
    readonly device_capabilities: readonly string[];
}
export interface TobiiProMetadata extends TobiiProIdentity {
    readonly packageVersion: "2.1.0";
    readonly sdkVersion: string;
    readonly pythonVersion: readonly number[];
    readonly streams: readonly TobiiProStream[];
    readonly queuePolicy: "fail-closed";
    readonly maxBufferedRecords: number;
    readonly maxBufferedBytes: number;
    readonly batchRecords: number;
    readonly controlPolicy: readonly TobiiProControl[];
}
export type TobiiProRecord<S extends TobiiProStream = TobiiProStream> = {
    [K in S]: {
        readonly stream: K;
        readonly subscription: (typeof tobiiProSubscriptions)[K][number];
        /** Strictly increasing callback admission sequence across this owned helper,not a device sequence or loss counter. */
        readonly sequence: number;
        readonly data: TobiiProData[K];
    };
}[S];
export type TobiiProBatch<S extends TobiiProStream = TobiiProStream> = {
    [K in S]: {
        readonly source: Readonly<SourceIdentity>;
        readonly stream: K;
        readonly records: readonly TobiiProRecord<K>[];
        readonly clock: {
            readonly unit: "us";
            readonly device: "sdk-device-clock";
            readonly system: "sdk-system-clock";
            readonly epoch: null;
        };
    };
}[S];
export interface TobiiProPupil {
    readonly source: Readonly<SourceIdentity>;
    readonly unit: "mm";
    readonly clock: TobiiProBatch["clock"];
    readonly records: readonly {
        readonly sequence: number;
        readonly deviceTime: TobiiProTimestamp;
        readonly systemTime: TobiiProTimestamp;
        readonly left: number;
        readonly right: number;
        readonly leftValidity: TobiiProValidity;
        readonly rightValidity: TobiiProValidity;
    }[];
}
export declare class TobiiProError extends Error {
    readonly code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "ownership" | "unsupported" | "backend-missing" | "backend-version" | "backend" | "device";
    readonly nativeStatus?: number | undefined;
    readonly nativeRecord?: TobiiProRecord | undefined;
    constructor(code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "ownership" | "unsupported" | "backend-missing" | "backend-version" | "backend" | "device", nativeStatus?: number | undefined, nativeRecord?: TobiiProRecord | undefined);
}
export interface TobiiProConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    /** Host descriptor. The built-in SDK helper returns its admitted setup snapshot,not a live hardware poll;use fresh discovery/explicit reopen for a new descriptor. */
    metadata(): TobiiProMetadata;
    /** Drains only the requested registered stream. Empty queues return null;no synthetic sampling/prefetch. */
    read<S extends TobiiProStream>(stream: S): Promise<TobiiProBatch<S> | null>;
    close(): Promise<{
        readonly forced: boolean;
        readonly subscriptionsStopped: boolean;
        readonly processExited?: boolean;
    }>;
}
export interface TobiiProSourceOptions<C extends TobiiProConnection> {
    readonly source: SourceIdentity;
    readonly serial: string;
    readonly address: string;
    readonly streams: readonly TobiiProStream[];
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}
