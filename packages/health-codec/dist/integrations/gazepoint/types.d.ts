import type { SourceIdentity } from "../../core/index.js";
/** Open Gaze API through manufacturer revision2021-02-09 (2.7). Unknown extensions stay in attributes/raw. */
export declare class GazepointError extends Error {
    readonly code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "nack";
    readonly reply?: GazepointMessage | undefined;
    constructor(code: "input" | "format" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership" | "nack", reply?: GazepointMessage | undefined);
}
export type GazepointFlag = 0 | 1;
export interface GazepointRecord {
    /** Native record counter; resets/wrap semantics are not specified. No automatic loss/UTC inference. */ readonly CNT?: number;
    /** Seconds since initialization/calibration, measured after camera image transmission. Can reset. */ readonly TIME?: number;
    /** Signed64 CPU ticks, kept exact. Query TIME_TICK_FREQUENCY before any host-owned synchronization. */ readonly TIME_TICK?: bigint;
    /** Fixation-filtered screen fraction, top-left(0,0). Offscreen and invalid values retained. */ readonly FPOGX?: number;
    /** Fixation-filtered vertical screen fraction; offscreen and invalid values retained. */ readonly FPOGY?: number;
    /** Fixation start, seconds since initialization/calibration. */ readonly FPOGS?: number;
    /** Native fixation duration, seconds. */ readonly FPOGD?: number;
    /** Native fixation identifier; not a timestamp or participant ID. */ readonly FPOGID?: number;
    /** 1=vendor-valid,0=invalid; absent remains absent. */ readonly FPOGV?: GazepointFlag;
    /** Left screen fraction. */ readonly LPOGX?: number;
    /** Left-eye vertical screen fraction. */ readonly LPOGY?: number;
    /** Vendor left-eye POG validity:1 valid,0 invalid; absence stays absent. */ readonly LPOGV?: GazepointFlag;
    /** Right screen fraction. */ readonly RPOGX?: number;
    /** Right-eye vertical screen fraction. */ readonly RPOGY?: number;
    /** Vendor right-eye POG validity:1 valid,0 invalid. */ readonly RPOGV?: GazepointFlag;
    /** Vendor-best: binocular average when both valid, otherwise a valid eye. No recomputation. */ readonly BPOGX?: number;
    /** Vendor-best vertical screen fraction; no recomputation or clamping. */ readonly BPOGY?: number;
    /** Vendor-best POG validity:1 valid,0 invalid. */ readonly BPOGV?: GazepointFlag;
    /** Left pupil center as camera-image fraction. */ readonly LPCX?: number;
    /** Left pupil center vertical camera-image fraction. */ readonly LPCY?: number;
    /** Left pupil diameter in image pixels; different from LPUPILD meters. */ readonly LPD?: number;
    /** Unitless depth scale,1 at calibration depth. */ readonly LPS?: number;
    /** Vendor left image-pupil validity:1 valid,0 invalid. */ readonly LPV?: GazepointFlag;
    /** Right pupil center horizontal camera-image fraction. */ readonly RPCX?: number;
    /** Right pupil center vertical camera-image fraction. */ readonly RPCY?: number;
    /** Right pupil diameter in image pixels. */ readonly RPD?: number;
    /** Right pupil unitless depth scale:1 at calibration depth,below1 closer,above1 farther. */ readonly RPS?: number;
    /** Vendor right image-pupil validity:1 valid,0 invalid. */ readonly RPV?: GazepointFlag;
    /** Eye position meters relative to camera focal point; not screen coordinates. */ readonly LEYEX?: number;
    /** Computed left-eye Y meters relative to the camera focal point. */ readonly LEYEY?: number;
    /** Computed left-eye Z meters relative to the camera focal point. */ readonly LEYEZ?: number;
    /** Computed pupil diameter meters. */ readonly LPUPILD?: number;
    /** Vendor left computed metric-pupil validity:1 valid,0 invalid. */ readonly LPUPILV?: GazepointFlag;
    /** Computed right-eye X meters relative to the camera focal point. */ readonly REYEX?: number;
    /** Computed right-eye Y meters relative to the camera focal point. */ readonly REYEY?: number;
    /** Computed right-eye Z meters relative to the camera focal point. */ readonly REYEZ?: number;
    /** Computed right pupil diameter meters; different from image-pixel RPD. */ readonly RPUPILD?: number;
    /** Vendor right computed metric-pupil validity:1 valid,0 invalid. */ readonly RPUPILV?: GazepointFlag;
    /** Native cursor screen fraction; observing these does not control the cursor. */ readonly CX?: number;
    /** Native cursor vertical screen fraction; observation does not move the cursor. */ readonly CY?: number;
    /** Cursor state:0 idle,1 left down,2 right down,3 left up,4 right up in2021 manual; unknown integers retained. */ readonly CS?: number;
    /** Exact XML-decoded user tag; no identity/permission inference. */ readonly USER?: string;
    /** Vendor AAC moving-window filtered fixation POG, horizontal screen fraction. */ readonly APOGX?: number;
    /** Vendor AAC vertical screen fraction; no additional client filtering. */ readonly APOGY?: number;
    /** Native AAC point validity. */ readonly APOGV?: GazepointFlag;
    /** Most recent blink ID; repeated REC values are not new blink detections. */ readonly BKID?: number;
    /** Most recent blink duration in seconds, not this REC's acquisition duration. */ readonly BKDUR?: number;
    /** Vendor count of blinks during the preceding60 seconds. */ readonly BKPMIN?: number;
    /** Left pupil diameter in millimeters; kept distinct from pixel LPD and meter LPUPILD. */ readonly LPMM?: number;
    /** Native left pupil-mm validity. */
    readonly LPMMV?: GazepointFlag;
    /** Right pupil diameter in millimeters. */ readonly RPMM?: number;
    /** Native right pupil-mm validity. */
    readonly RPMMV?: GazepointFlag;
    /** Self-report dial fraction0..1. No percent conversion or inference about engagement. */ readonly DIAL?: number;
    /** Native dial validity. */
    readonly DIALV?: GazepointFlag;
    /** Native skin resistance in ohms, not conductance/microsiemens. */ readonly GSR?: number;
    /** Native skin-resistance validity; cannot independently prove that electrodes are attached. */ readonly GSRV?: GazepointFlag;
    /** Native integer heart rate in beats/minute. */ readonly HR?: number;
    /** Heart-rate validity flag. This field is NOT heart-rate variability. */ readonly HRV?: GazepointFlag;
    /** Unitless native cardiac pulse waveform. No ECG-voltage/PPG calibration or sampling rate is inferred. */ readonly HRP?: number;
    /** Native analog TTL channel0 count, documented0..1023; invalid values remain visible. */ readonly TTL0?: number;
    /** Native digital TTL channel1 integer, documented0..1; not a write control. */ readonly TTL1?: number;
    /** Native sensor-cable connected flag. */ readonly TTLV?: GazepointFlag;
    /** Marker X camera-image fraction. */ readonly PIXX?: number;
    /** Marker Y camera-image fraction. */ readonly PIXY?: number;
    /** Millimeters/pixel conversion factor from configured marker; not automatically applied. */ readonly PIXS?: number;
    /** Native marker tracking validity. */
    readonly PIXV?: GazepointFlag;
}
/** Native active-tracker switch notice. No native acquisition timestamp is documented. */
export interface GazepointTrackerUpdate {
    readonly ACTIVE_ID: number;
    readonly MAX_ID: number;
    readonly X: number;
    readonly Y: number;
    readonly WIDTH: number;
    readonly HEIGHT: number;
}
export interface GazepointCalibrationPoint {
    readonly index: number;
    readonly CALX: number;
    readonly CALY: number;
    readonly LX: number;
    readonly LY: number;
    readonly LV: GazepointFlag;
    readonly RX: number;
    readonly RY: number;
    readonly RV: GazepointFlag;
}
export type GazepointCalibration = {
    readonly ID: "CALIB_START_PT" | "CALIB_RESULT_PT";
    readonly PT: number;
    readonly CALX: number;
    readonly CALY: number;
} | {
    readonly ID: "CALIB_RESULT";
    readonly points: readonly GazepointCalibrationPoint[];
} | {
    readonly ID: string;
    readonly extension: true;
};
export interface GazepointEnvelope {
    /** Exact incoming UTF-8 bytes including CRLF. */ readonly raw: Uint8Array;
    /** Every attribute, XML-decoded but never numerically coerced here, including unknown extensions. */ readonly attributes: Readonly<Record<string, string>>;
}
export type GazepointMessage = GazepointEnvelope & ({
    readonly tag: "REC";
    readonly data: GazepointRecord;
} | {
    readonly tag: "CAL";
    readonly data: GazepointCalibration;
} | {
    readonly tag: "UPDATE";
    readonly data: GazepointTrackerUpdate;
} | {
    readonly tag: "ACK" | "NACK";
    readonly id: string;
});
export declare const gazepointStreamFields: readonly ["COUNTER", "TIME", "TIME_TICK", "POG_FIX", "POG_LEFT", "POG_RIGHT", "POG_BEST", "PUPIL_LEFT", "PUPIL_RIGHT", "EYE_LEFT", "EYE_RIGHT", "CURSOR", "USER_DATA", "POG_AAC", "BLINK", "PUPILMM", "DIAL", "GSR", "HR", "HR_PULSE", "TTL", "PIX"];
export type GazepointStreamField = (typeof gazepointStreamFields)[number];
export type GazepointStateId = `ENABLE_SEND_${GazepointStreamField | "DATA"}` | "CALIBRATE_START" | "CALIBRATE_SHOW" | "TRACKER_DISPLAY";
/** Manual examples inconsistently spell calibration STATE as VALUE. Both reply spellings are retained and checked; outgoing uses the parameter-table STATE spelling. */
export type GazepointStateReply = {
    readonly STATE: GazepointFlag;
    readonly VALUE?: GazepointFlag;
} | {
    readonly STATE?: GazepointFlag;
    readonly VALUE: GazepointFlag;
};
export type GazepointPointList = {
    readonly PTS: number;
    readonly points: readonly {
        readonly index: number;
        readonly X: number;
        readonly Y: number;
    }[];
};
export type GazepointGetMap = Record<GazepointStateId, GazepointStateReply> & {
    CALIBRATE_TIMEOUT: {
        readonly VALUE: number;
    };
    CALIBRATE_DELAY: {
        readonly VALUE: number;
    };
    /** Native average error:2021 table specifies pixels;2013 table leaves units unspecified. No automatic unit conversion. */ CALIBRATE_RESULT_SUMMARY: {
        readonly AVE_ERROR: number;
        readonly VALID_POINTS: number;
    };
    CALIBRATE_CLEAR: {
        readonly PTS: number;
    };
    CALIBRATE_RESET: {
        readonly PTS: number;
    };
    CALIBRATE_ADDPOINT: GazepointPointList;
    /** DUR when returned:0=continuous,1=one REC. ACK need not echo it. */
    USER_DATA: {
        readonly VALUE: string;
        readonly DUR?: GazepointFlag;
    };
    TRACKER_DISPLAY: GazepointStateReply & {
        readonly TRAY?: GazepointFlag;
    };
    TIME_TICK_FREQUENCY: {
        readonly FREQ: bigint;
    };
    SCREEN_SIZE: {
        readonly X: number;
        readonly Y: number;
        readonly WIDTH: number;
        readonly HEIGHT: number;
    };
    CAMERA_SIZE: {
        readonly WIDTH: number;
        readonly HEIGHT: number;
    };
    PRODUCT_ID: {
        readonly VALUE: string;
        readonly BUS?: string;
        readonly RATE?: string;
    };
    SERIAL_ID: {
        readonly VALUE: string;
    };
    COMPANY_ID: {
        readonly VALUE: string;
    };
    API_ID: {
        readonly VALUE: string;
    };
    /** SEARCH is read-only per table, even though the multi-tracker prose suggests switching modes. */
    TRACKER_ID: {
        readonly ACTIVE_ID: number;
        readonly MAX_ID: number;
        readonly SEARCH: string;
    };
    /** Explicit marker size in millimeters and tracking state. */
    MARKER_PIX: {
        readonly VALUE: number;
        readonly STATE: GazepointFlag;
    };
    /** Native moving-window length; integer, no sample-rate conversion. */
    AAC_FILTER: {
        readonly VALUE: number;
    };
};
export type GazepointSetMap = Record<GazepointStateId, {
    readonly STATE: GazepointFlag;
}> & {
    /** Seconds, strictly positive. */ CALIBRATE_TIMEOUT: {
        readonly VALUE: number;
    };
    /** Animation seconds, zero allowed. */ CALIBRATE_DELAY: {
        readonly VALUE: number;
    };
    CALIBRATE_CLEAR: Record<string, never>;
    CALIBRATE_RESET: Record<string, never>;
    /** Screen fractions; changing calibration is an explicit native operation. */ CALIBRATE_ADDPOINT: {
        readonly X: number;
        readonly Y: number;
    };
    USER_DATA: {
        readonly VALUE: string;
        readonly DUR?: GazepointFlag;
    };
    TRACKER_DISPLAY: {
        readonly STATE: GazepointFlag;
        readonly TRAY?: GazepointFlag;
    };
    /** Select an active tracker. SEARCH/MAX_ID are not writable. Host identity pin cannot be overridden. */
    TRACKER_ID: {
        readonly ACTIVE_ID: number;
    };
    MARKER_PIX: {
        readonly VALUE: number;
        readonly STATE: GazepointFlag;
    };
    AAC_FILTER: {
        readonly VALUE: number;
    };
    /** Pixel geometry; WIDTH/HEIGHT positive; X/Y may be negative on multi-monitor systems. */ SCREEN_SIZE: {
        readonly X: number;
        readonly Y: number;
        readonly WIDTH: number;
        readonly HEIGHT: number;
    };
};
export interface GazepointReply<I extends keyof GazepointGetMap> {
    readonly data: GazepointGetMap[I];
    readonly raw: Extract<GazepointMessage, {
        tag: "ACK" | "NACK";
    }>;
}
export interface GazepointPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    write(bytes: Uint8Array): Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface GazepointOptions {
    readonly source: SourceIdentity;
    /** Explicit authorized TCP selection; vendor Control software and hardware are installed/owned separately. No discovery or runtime installation. */
    readonly openPort: (signal: AbortSignal) => GazepointPort | Promise<GazepointPort>;
    /** Optional host-pinned active tracker. Setup verifies TRACKER_ID with SEARCH=NONE; mismatching updates/ACKs fail closed.
     * No tracker selection or automatic switching configuration is written. IDs are server indices, not authenticated serial numbers.
     */
    readonly expectedTrackerId?: number;
    readonly signal?: AbortSignal;
    /** Whole operation, including all interleaved messages. Default15s,max5min; faults close socket to avoid matching late ACKs. */ readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxMessageBytes?: number;
    readonly maxChunkBytes?: number;
    /** Interleaved REC/CAL are retained in order while awaiting an ACK. Default64; overflow fails closed, never silently drops. */ readonly maxPendingMessages?: number;
    readonly maxPendingBytes?: number;
}
export interface GazepointBatch {
    readonly source: SourceIdentity;
    readonly message: GazepointMessage;
    readonly receivedTimeMs: number;
    readonly receivedMessageIndex: number;
    readonly clock: "native-relative-and-cpu-ticks-not-utc";
}
export interface GazepointCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly discardedMessages: number;
    readonly discardedBytes: number;
    readonly nativeAcquisitionStopped: false;
}
export interface GazepointConnection {
    readonly closed: boolean;
    /** Any native message; no hidden consumer. REC/CAL interleaved during commands are returned first, in wire order. */ read(): Promise<GazepointBatch>;
    /** Typed complete audited GET vocabulary; stop common streaming before invoking controls. */ get<I extends keyof GazepointGetMap>(id: I): Promise<GazepointReply<I>>;
    /** Only documented writable IDs. No calibration/window/cursor changes occur implicitly. */ set<I extends keyof GazepointSetMap>(id: I, parameters: GazepointSetMap[I]): Promise<GazepointReply<I>>;
    stats(): {
        readonly messages: number;
        readonly pendingBytes: number;
        readonly queuedMessages: number;
        readonly queuedBytes: number;
        readonly commands: number;
    };
    /** Closes this client, sends no global stop/calibration controls. Vendor acquisition may continue. */ close(): Promise<GazepointCloseReport>;
}
