import type { SourceIdentity } from '../../core/index.js';
export declare class NeonError extends Error {
    readonly code: 'input' | 'format' | 'capacity' | 'unsupported' | 'ownership' | 'transport' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'upstream';
    readonly upstreamStatus?: number | undefined;
    constructor(code: 'input' | 'format' | 'capacity' | 'unsupported' | 'ownership' | 'transport' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'upstream', upstreamStatus?: number | undefined);
}
export type NeonJson = null | boolean | number | bigint | string | readonly NeonJson[] | NeonObject;
export interface NeonObject {
    readonly [key: string]: NeonJson | undefined;
}
export type NeonSensorName = 'gaze' | 'imu' | 'world' | 'eyes' | 'eye_events' | 'audio';
export interface NeonPhone extends NeonObject {
    readonly device_id: string;
    readonly device_name?: string;
    readonly ip?: string;
    readonly port?: number;
    readonly battery_level?: number;
    readonly battery_state?: string;
    readonly memory?: number | bigint;
    readonly memory_state?: string;
    readonly time_echo_port?: number | null;
}
export interface NeonHardware extends NeonObject {
    readonly version?: string;
    readonly module_serial?: string;
    readonly world_camera_serial?: string;
    readonly glasses_serial?: string;
}
export interface NeonSensor extends NeonObject {
    readonly sensor: NeonSensorName | (string & {});
    readonly conn_type: 'DIRECT' | 'WEBSOCKET' | (string & {});
    readonly protocol?: string;
    readonly ip?: string | null;
    readonly port?: number | null;
    readonly params?: string | null;
    readonly connected: boolean;
    readonly stream_error?: boolean;
}
export type NeonConnectedSensor = NeonSensor & {
    readonly connected: true;
    readonly protocol: string;
    readonly ip: string;
    readonly port: number;
    readonly params: string;
};
export interface NeonRecording extends NeonObject {
    readonly id?: string;
    readonly action?: 'START' | 'STOP' | 'SAVE' | 'DISCARD' | 'ERROR' | (string & {});
    readonly message?: string; /** Native nanoseconds, no millisecond conversion. */
    readonly rec_duration_ns?: number | bigint;
}
export interface NeonEvent extends NeonObject {
    readonly name?: string | null;
    readonly recording_id?: string | null; /** Nanoseconds: bigint when outside the safe Number range. Original JSON text also retained. */
    readonly timestamp: number | bigint;
}
export interface NeonNetworkDevice extends NeonObject {
    readonly ip?: string;
    readonly device_id?: string;
    readonly device_name?: string;
    readonly connected?: boolean;
}
export type NeonStatusEntry = {
    readonly model: 'Phone';
    readonly data: NeonPhone;
} | {
    readonly model: 'Sensor';
    readonly data: NeonSensor;
} | {
    readonly model: 'Hardware';
    readonly data: NeonHardware;
} | {
    readonly model: 'Recording';
    readonly data: NeonRecording;
} | {
    readonly model: 'Event';
    readonly data: NeonEvent;
} | {
    readonly model: 'NetworkDevice';
    readonly data: NeonNetworkDevice;
} | {
    readonly model: string;
    readonly data: NeonObject;
};
export interface NeonEnvelope<T> {
    readonly message?: string;
    readonly result: T;
    readonly [extension: string]: unknown;
}
export interface NeonTemplateItem extends NeonObject {
    readonly id?: string;
    readonly widget_type: 'TEXT' | 'PARAGRAPH' | 'RADIO_LIST' | 'CHECKBOX_LIST' | 'SECTION_HEADER' | 'PAGE_BREAK' | (string & {});
    readonly title?: string;
    readonly help_text?: string;
    readonly choices?: readonly string[];
    readonly input_type?: 'any' | 'integer' | 'float' | (string & {});
    readonly required?: boolean;
}
export interface NeonTemplate extends NeonObject {
    readonly id?: string;
    readonly name?: string;
    readonly description?: string;
    readonly items?: readonly NeonTemplateItem[];
    readonly archived_at?: string | null;
    readonly created_at?: string;
    readonly published_at?: string | null;
    readonly updated_at?: string;
    readonly is_default_template?: boolean;
    readonly label_ids?: readonly string[];
    readonly recording_name_format?: string;
}
export interface NeonTemplateData {
    readonly [questionId: string]: readonly string[];
}
export type NeonCameraControl = 'ae_mode' | 'man_exp' | 'gain' | 'brightness' | 'contrast' | 'gamma';
export interface NeonCameraEnum extends NeonObject {
    readonly control_name: string;
    readonly current_value: string;
    readonly allowed_values: readonly string[];
    readonly value_type: string;
}
export interface NeonCameraInteger extends NeonObject {
    readonly control_name: string;
    readonly current_value: number;
    readonly value_min: number;
    readonly value_max: number;
    readonly value_type: string;
}
export interface NeonCameraChange {
    readonly camera?: 'world';
    readonly ae_mode?: 'auto' | 'manual'; /** Exposure microseconds; valid limits must be obtained from device. */
    readonly man_exp?: number;
    readonly gain?: number;
    readonly brightness?: number;
    readonly contrast?: number;
    readonly gamma?: number;
}
export interface NeonNativeMethods {
    status: {
        input: undefined;
        output: NeonEnvelope<readonly NeonStatusEntry[]>;
    };
    startRecording: {
        input: undefined;
        output: NeonEnvelope<{
            readonly id: string;
            readonly [extra: string]: unknown;
        }>;
    };
    stopRecording: {
        input: undefined;
        output: NeonEnvelope<{
            readonly id: string;
            readonly rec_duration_ns?: number | bigint;
            readonly [extra: string]: unknown;
        }>;
    };
    cancelRecording: {
        input: undefined;
        output: NeonEnvelope<{
            readonly id: string;
            readonly [extra: string]: unknown;
        }>;
    };
    sendEvent: {
        input: {
            readonly name: string;
            readonly timestamp?: bigint;
        };
        output: NeonEnvelope<NeonEvent>;
    };
    getTemplate: {
        input: undefined;
        output: NeonEnvelope<NeonTemplate>;
    };
    getTemplateData: {
        input: undefined;
        output: NeonEnvelope<NeonTemplateData>;
    };
    setTemplateData: {
        input: NeonTemplateData;
        output: NeonEnvelope<NeonTemplateData>;
    };
    getCameraControl: {
        input: {
            readonly control: NeonCameraControl;
            readonly camera?: 'world';
        };
        output: NeonEnvelope<NeonCameraEnum | NeonCameraInteger>;
    };
    setCameraControl: {
        input: NeonCameraChange;
        output: {
            readonly message?: string;
            readonly result?: NeonJson;
            readonly [extra: string]: unknown;
        };
    };
    /** Exact calibration.bin, not user gaze calibration or an undocumented JSON shape. */
    getCalibration: {
        input: undefined;
        output: Uint8Array;
    };
}
export interface NeonNativeResponse<T> {
    readonly data: T;
    readonly sourceText?: string;
    readonly rawBytes: Uint8Array;
    readonly receivedTimeMs: number;
}
export declare const neonEyeStateFields: readonly ['pupil_diameter_left', 'eyeball_center_left_x', 'eyeball_center_left_y', 'eyeball_center_left_z', 'optical_axis_left_x', 'optical_axis_left_y', 'optical_axis_left_z', 'pupil_diameter_right', 'eyeball_center_right_x', 'eyeball_center_right_y', 'eyeball_center_right_z', 'optical_axis_right_x', 'optical_axis_right_y', 'optical_axis_right_z'];
export declare const neonEyelidFields: readonly ['eyelid_angle_top_left', 'eyelid_angle_bottom_left', 'eyelid_aperture_left', 'eyelid_angle_top_right', 'eyelid_angle_bottom_right', 'eyelid_aperture_right'];
export declare const neonMonocularFields: readonly ['mono_left_x', 'mono_left_y', 'mono_right_x', 'mono_right_y'];
export interface NeonGazeBase {
    readonly worn: boolean; /** Original byte, including future nonzero encodings. */
    readonly wornByte: number;
}
export interface NeonBinocular {
    readonly x: number;
    readonly y: number;
}
export type NeonEyeState = Readonly<Record<typeof neonEyeStateFields[number], number>>;
export type NeonEyelids = Readonly<Record<typeof neonEyelidFields[number], number>>;
export type NeonMonocular = Readonly<Record<typeof neonMonocularFields[number], number>>;
export type NeonGaze = NeonGazeBase & (({
    readonly format: 'binocular';
    readonly byteLength: 9;
} & NeonBinocular) | {
    readonly format: 'dual-monocular';
    readonly byteLength: 17;
    readonly left: {
        readonly x: number;
        readonly y: number;
    };
    readonly right: {
        readonly x: number;
        readonly y: number;
    };
} | ({
    readonly format: 'eyestate';
    readonly byteLength: 65;
} & NeonBinocular & NeonEyeState) | ({
    readonly format: 'eyestate-eyelid';
    readonly byteLength: 89;
} & NeonBinocular & NeonEyeState & NeonEyelids) | ({
    readonly format: 'eyestate-eyelid-dual-monocular';
    readonly byteLength: 105;
} & NeonBinocular & NeonEyeState & NeonEyelids & NeonMonocular) | ({
    readonly format: 'binocular-dual-monocular';
    readonly byteLength: 25;
} & NeonBinocular & NeonMonocular));
export type NeonEyeEvent = {
    readonly event_type: 0 | 1;
    readonly kind: 'saccade' | 'fixation';
    readonly start_time_ns: bigint;
    readonly end_time_ns: bigint;
    readonly start_gaze_x: number;
    readonly start_gaze_y: number;
    readonly end_gaze_x: number;
    readonly end_gaze_y: number;
    readonly mean_gaze_x: number;
    readonly mean_gaze_y: number;
    readonly amplitude_pixels: number;
    readonly amplitude_angle_deg: number; /** Source calls this pixels/degree; no guessed unit correction. */
    readonly mean_velocity: number;
    readonly max_velocity: number;
} | {
    readonly event_type: 2 | 3;
    readonly kind: 'saccade-onset' | 'fixation-onset';
    readonly start_time_ns: bigint;
} | {
    readonly event_type: 4;
    readonly kind: 'blink';
    readonly start_time_ns: bigint;
    readonly end_time_ns: bigint;
} | {
    readonly event_type: 5;
    readonly kind: 'keepalive';
} | {
    readonly event_type: number;
    readonly kind: 'unknown';
    readonly raw: Uint8Array;
};
export interface NeonVector {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
    readonly reserved?: number;
    readonly unknownFields?: readonly Uint8Array[];
}
export interface NeonQuaternion extends NeonVector {
    readonly w?: number;
}
/** Wire field presence retained. Missing proto3 scalars are not injected as measured zeros. Unknown field bytes survive separately. */
export interface NeonImu {
    readonly tsNs?: bigint; /** m/s² according to realtime SDK. */
    readonly accelData?: NeonVector; /** deg/s according to realtime SDK. */
    readonly gyroData?: NeonVector;
    readonly rotVecData?: NeonQuaternion;
    readonly unknownFields: readonly Uint8Array[];
}
export interface NeonRtpPacket {
    readonly payloadType: number;
    readonly marker: boolean;
    readonly sequence: number;
    readonly timestamp: number;
    readonly ssrc: number;
    readonly csrc: readonly number[];
    readonly extension?: {
        readonly profile: number;
        readonly bytes: Uint8Array;
    };
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export interface NeonSenderReport {
    readonly ssrc: number;
    readonly ntpSeconds: number;
    readonly ntpFraction: number;
    readonly rtpTimestamp: number;
    readonly packetCount: number;
    readonly octetCount: number;
    readonly raw: Uint8Array;
}
export interface NeonClockAnchor {
    readonly ssrc: number;
    readonly rtpTimestamp: number;
    readonly ntpSeconds: number;
    readonly ntpFraction: number; /** Explicit NTP era, including post-2036 rollover. */
    readonly ntpEra: number;
    readonly receivedTimeMs: number;
}
export interface NeonStreamDescriptor {
    readonly sensor: NeonSensorName;
    readonly encoding: string;
    readonly clockRate: number;
    readonly payloadType: number;
    readonly channels?: number;
    readonly fmtp?: string;
    readonly sdp: string;
}
export interface NeonStreamPort {
    readonly descriptor: NeonStreamDescriptor;
    readonly closed: boolean;
    /** Host-owned bounded UDP/RTP or negotiated interleaved stream; no silent transport fallback. */
    read(): Promise<{
        readonly kind: 'rtp' | 'rtcp';
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface NeonSampleMap {
    gaze: NeonGaze;
    imu: NeonImu;
    eye_events: NeonEyeEvent;
    world: NeonRtpPacket;
    eyes: NeonRtpPacket;
    audio: NeonRtpPacket;
}
export interface NeonReading<K extends NeonSensorName = NeonSensorName> {
    readonly sensor: K;
    readonly source: Readonly<SourceIdentity>;
    readonly descriptor: NeonStreamDescriptor;
    readonly data: NeonSampleMap[K];
    readonly packet: NeonRtpPacket;
    readonly receivedTimeMs: number; /** Undefined until a valid matching RTCP sender report. No receipt-time substitution. */
    readonly timestampUnixNs: bigint | undefined;
    readonly anchor: NeonClockAnchor | undefined;
    readonly sequenceStatus: 'first' | 'next' | 'gap' | 'duplicate-or-reordered';
    readonly missingSequenceNumbers: number;
}
