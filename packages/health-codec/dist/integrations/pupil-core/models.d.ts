import type { SourceIdentity } from '../../core/index.js';
import type { MessagePackValue } from '../../codecs/msgpack.js';
export declare class PupilCoreError extends Error {
    readonly code: 'input' | 'format' | 'capacity' | 'unsupported' | 'ownership' | 'transport' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'upstream' | 'dependency';
    constructor(code: 'input' | 'format' | 'capacity' | 'unsupported' | 'ownership' | 'transport' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'upstream' | 'dependency');
}
/** Native plugin-specific properties remain available. No normalized universal sensor record replaces the vendor payload. */
export interface PupilCoreObject {
    readonly [key: string]: unknown;
}
export type PupilCoreVec2 = readonly [number, number];
export type PupilCoreVec3 = readonly [number, number, number];
export type PupilCoreMatrix3 = readonly [PupilCoreVec3, PupilCoreVec3, PupilCoreVec3];
export interface PupilCoreEllipse extends PupilCoreObject {
    readonly angle: number;
    readonly center: PupilCoreVec2;
    readonly axes: PupilCoreVec2;
}
export interface PupilCorePupil extends PupilCoreObject {
    readonly topic: string;
    readonly id: 0 | 1;
    readonly method: string; /** Native Pupil Time seconds,not UTC. */
    readonly timestamp: number;
    readonly confidence: number;
    readonly norm_pos: PupilCoreVec2;
    /** Image-space pixels. 3D diameter is a distinct optional mm value. */ readonly diameter: number;
    readonly ellipse?: PupilCoreEllipse;
    readonly diameter_3d?: number;
    readonly model_confidence?: number;
    readonly theta?: number;
    readonly phi?: number;
    readonly circle_3d?: {
        readonly normal: PupilCoreVec3;
        readonly radius: number;
        readonly center: PupilCoreVec3;
    };
    readonly sphere?: {
        readonly radius: number;
        readonly center: PupilCoreVec3;
    };
    readonly projected_sphere?: PupilCoreEllipse;
}
export interface PupilCoreGaze extends PupilCoreObject {
    readonly topic: string;
    readonly timestamp: number;
    readonly confidence: number; /** World-camera normalized coordinates; no clamping or Y-axis inversion. */
    readonly norm_pos: PupilCoreVec2;
    readonly base_data?: readonly PupilCorePupil[]; /** Native 3D point coordinates in mm; normals remain direction vectors. */
    readonly gaze_point_3d?: PupilCoreVec3;
    readonly eye_center_3d?: PupilCoreVec3;
    readonly gaze_normal_3d?: PupilCoreVec3;
    readonly gaze_normals_3d?: Readonly<Partial<Record<'0' | '1', PupilCoreVec3>>>;
    readonly eye_centers_3d?: Readonly<Partial<Record<'0' | '1', PupilCoreVec3>>>;
}
export interface PupilCoreFixation extends PupilCoreObject {
    readonly topic: string;
    readonly timestamp?: number; /** Older documented variants use this instead of timestamp. */
    readonly start_timestamp?: number; /** Milliseconds for published fixation datums. */
    readonly duration: number;
    readonly confidence: number;
    readonly method: string;
    readonly norm_pos?: PupilCoreVec2;
    readonly norm_pos_x?: number;
    readonly norm_pos_y?: number;
    readonly dispersion: number;
    readonly id?: number;
    readonly base_data?: readonly PupilCoreGaze[] | string;
    readonly gaze_point_3d?: PupilCoreVec3;
    readonly gaze_point_3d_x?: number;
    readonly gaze_point_3d_y?: number;
    readonly gaze_point_3d_z?: number;
    readonly start_frame_index?: number;
    readonly end_frame_index?: number;
    readonly mid_frame_index?: number;
}
export interface PupilCoreBlink extends PupilCoreObject {
    readonly topic: string;
    readonly timestamp: number;
    readonly confidence?: number;
    readonly type?: 'onset' | 'offset';
    readonly base_data?: readonly PupilCorePupil[];
    readonly record?: boolean;
    readonly start_timestamp?: number;
    readonly end_timestamp?: number; /** Offline interval seconds; no conversion from fixation milliseconds. */
    readonly duration?: number;
    readonly id?: number;
}
export interface PupilCoreSurfacePoint extends PupilCoreObject {
    readonly topic: string;
    readonly norm_pos: PupilCoreVec2;
    readonly confidence: number;
    readonly on_surf: boolean;
    readonly base_data: readonly [string, number];
    readonly timestamp: number;
    readonly id?: number;
    readonly duration?: number;
    readonly dispersion?: number;
}
export interface PupilCoreSurface extends PupilCoreObject {
    readonly topic: string;
    readonly name: string;
    readonly timestamp: number;
    readonly surf_to_img_trans: PupilCoreMatrix3;
    readonly img_to_surf_trans: PupilCoreMatrix3;
    readonly gaze_on_surfaces: readonly PupilCoreSurfacePoint[];
    readonly fixations_on_surfaces: readonly PupilCoreSurfacePoint[];
}
export interface PupilCoreFrame extends PupilCoreObject {
    readonly topic: string;
    readonly width: number;
    readonly height: number;
    readonly index: number;
    readonly timestamp: number; /** JPEG,YUV,BGR or gray as published; binary planes remain separate multipart attachments. */
    readonly format: 'jpeg' | 'yuv' | 'bgr' | 'gray' | (string & {});
}
export interface PupilCoreAnnotation extends PupilCoreObject {
    readonly topic: 'annotation';
    readonly label: string;
    readonly timestamp: number; /** Seconds. Annotation_Capture plugin must be enabled for recording. */
    readonly duration: number;
}
export interface PupilCoreLog extends PupilCoreObject {
    readonly topic: string;
    readonly levelname?: string;
    readonly msg?: MessagePackValue;
    readonly name?: string;
    readonly created?: number;
    readonly args?: MessagePackValue;
    readonly exc_text?: string | null;
    readonly process?: number;
    readonly processName?: string;
    readonly thread?: number;
    readonly threadName?: string;
    readonly pathname?: string;
    readonly lineno?: number;
}
export interface PupilCoreNotification extends PupilCoreObject {
    readonly subject: string;
    readonly topic?: string;
    readonly timestamp?: number;
    readonly delay?: number;
    readonly remote_notify?: string;
}
export interface PupilCoreDetectorScope {
    readonly eye_id?: 0 | 1;
    readonly detector_plugin_class_name?: string;
}
/** Documented notification fields. Plugin-defined subjects are available separately through notifyRaw. ACK means forwarded,not completed. */
export interface PupilCoreNotificationMap {
    /** Explicit global publishing format; ACK only confirms forwarding. Observe later frame metadata. */
    'frame_publishing.set_format': {
        readonly format: 'jpeg' | 'yuv' | 'bgr' | 'gray';
    };
    'pupil_detector.set_enabled': PupilCoreDetectorScope & {
        readonly value: boolean;
    };
    'pupil_detector.set_roi': PupilCoreDetectorScope & {
        readonly value: readonly [number, number, number, number];
    };
    'pupil_detector.set_properties': {
        readonly eye_id: 0 | 1;
        readonly detector_plugin_class_name: string;
        readonly values: Readonly<Record<string, MessagePackValue>>;
    };
    'pupil_detector.broadcast_properties': PupilCoreDetectorScope;
    'start_plugin': {
        readonly name: string;
        readonly args?: Readonly<Record<string, MessagePackValue>>;
    };
    'stop_plugin': {
        readonly name: string;
    };
    'eye_process.should_start.0': {
        readonly eye_id: 0;
        readonly args?: Readonly<Record<string, MessagePackValue>>;
    };
    'eye_process.should_start.1': {
        readonly eye_id: 1;
        readonly args?: Readonly<Record<string, MessagePackValue>>;
    };
    'eye_process.should_stop.0': {
        readonly eye_id: 0;
    };
    'eye_process.should_stop.1': {
        readonly eye_id: 1;
    };
    'recording.should_start': {
        readonly session_name?: string;
    };
    'recording.should_stop': Record<string, never>;
    'calibration.should_start': Record<string, never>;
    'calibration.should_stop': Record<string, never>;
    'service_process.should_stop': Record<string, never>;
}
export interface PupilCoreRemoteMethods {
    version: {
        input: undefined;
        output: string;
    };
    getTime: {
        input: undefined;
        output: number;
    };
    getSubscriptionPort: {
        input: undefined;
        output: number;
    };
    getPublicationPort: {
        input: undefined;
        output: number;
    };
    startRecording: {
        input: {
            readonly sessionName?: string;
        } | undefined;
        output: string;
    };
    stopRecording: {
        input: undefined;
        output: string;
    };
    startCalibration: {
        input: undefined;
        output: string;
    };
    stopCalibration: {
        input: undefined;
        output: string;
    };
    /** Explicit global clock reset; changes timebase for other consumers. Never called by setup/getters. */
    setTime: {
        input: {
            readonly seconds: number;
        };
        output: string;
    };
}
export interface PupilCoreReply<T> {
    readonly data: T;
    readonly sourceText: string;
    readonly raw: readonly Uint8Array[];
    readonly receivedTimeMs: number;
    readonly acknowledged: 'reply-only';
}
export interface PupilCoreSampleMap {
    gaze: PupilCoreGaze;
    pupil: PupilCorePupil;
    fixation: PupilCoreFixation;
    blink: PupilCoreBlink;
    surface: PupilCoreSurface;
    frame: PupilCoreFrame;
    annotation: PupilCoreAnnotation;
    log: PupilCoreLog;
    notification: PupilCoreNotification;
    unknown: PupilCoreObject;
}
export type PupilCoreKind = keyof PupilCoreSampleMap;
export type PupilCoreMessage<K extends PupilCoreKind = PupilCoreKind> = K extends PupilCoreKind ? {
    readonly kind: K;
    readonly topic: string;
    readonly data: PupilCoreSampleMap[K];
    readonly attachments: readonly Uint8Array[]; /** Exact topic,MessagePack and every extra frame,owned without adjacent-buffer exposure. */
    readonly raw: readonly Uint8Array[];
    readonly receivedTimeMs: number;
    readonly source?: Readonly<SourceIdentity>;
} : never;
export interface PupilCoreMultipartPort {
    readonly closed: boolean;
    read(): Promise<readonly Uint8Array[]>;
    close(): void | Promise<void>;
}
/** Injected verified ZeroMQ or host gateway transport. Each factory returns an exclusively owned instance. */
export interface PupilCoreTransport {
    readonly closed: boolean;
    request(frames: readonly Uint8Array[], signal: AbortSignal): Promise<readonly Uint8Array[]>;
    subscribe(port: number, prefixes: readonly string[], signal: AbortSignal): Promise<PupilCoreMultipartPort>;
    /** Optional high-rate PUB: queued is never a processing/delivery acknowledgement. */
    publish?(port: number, frames: readonly Uint8Array[], signal: AbortSignal): Promise<void>;
    close(): void | Promise<void>;
}
