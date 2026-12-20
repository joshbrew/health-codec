import type { SourceIdentity } from "../../core/index.js";
export type WebGazerErrorCode = "input" | "format" | "capacity" | "unsupported" | "backend" | "busy" | "closed" | "aborted" | "deadline";
export declare class WebGazerError extends Error {
    readonly code: WebGazerErrorCode;
    constructor(code: WebGazerErrorCode);
}
/** Native CSS viewport pixels. Values are not clamped, normalized, mirrored, or converted into screen/physical coordinates. */
export interface WebGazerPoint {
    readonly x: number;
    readonly y: number;
}
/** Owned snapshot of native ImageData; pixel bytes copied once before transfer, never a reference into the SDK training history. */
export interface WebGazerEyePatch {
    readonly patch: {
        readonly width: number;
        readonly height: number;
        readonly data: Uint8ClampedArray;
        readonly colorSpace?: "srgb" | "display-p3";
    };
    readonly imagex: number;
    readonly imagey: number;
    readonly width: number;
    readonly height: number;
}
export interface WebGazerEyeFeatures {
    readonly left: WebGazerEyePatch;
    readonly right: WebGazerEyePatch;
}
/** Exact current single-regression native output. Null means no prediction (including no training/face), not zero gaze or a confidence score. */
export interface WebGazerPrediction extends WebGazerPoint {
    readonly eyeFeatures: WebGazerEyeFeatures;
    readonly all: readonly (WebGazerPoint | null)[];
}
export interface WebGazerViewport {
    readonly width: number;
    readonly height: number;
    readonly devicePixelRatio: number;
}
export interface WebGazerCalibrationTarget extends WebGazerPoint {
    readonly eventType?: "click" | "move";
}
export interface WebGazerCalibrationSample {
    readonly eyes: WebGazerEyeFeatures;
    readonly screenPos: readonly [number, number];
    readonly type: "click";
}
export interface WebGazerNativeFrame {
    readonly prediction: WebGazerPrediction | null;
    /** SDK performance.now()-clockStart, sampled before asynchronous inference; milliseconds since begin, not UTC or camera exposure time. */
    readonly elapsedTimeMs: number;
    /** Latest native tracker positions [x,y,z] in camera/model pixels. May be stale when no face is detected; not gaze or calibrated 3D coordinates. */
    readonly trackerPositions: readonly (readonly [number, number, number])[] | null;
    readonly calibration: {
        readonly target: Required<WebGazerCalibrationTarget>;
        /** recordScreenPosition was invoked; counts do not prove a fixation, new training sample, accuracy, or clinical validity. */
        readonly recordRequested: true;
        readonly clickRowsBefore: number;
        readonly clickRowsAfter: number;
    } | null;
}
export interface WebGazerReading extends WebGazerNativeFrame {
    readonly source: Readonly<SourceIdentity>;
    readonly kind: "webcam-gaze-estimate";
    readonly sequence: number;
    readonly clockId: "webgazer-begin-ms";
    /** Parent performance.now() on receipt; a distinct clock from the isolated frame's SDK clock. */
    readonly receivedTimeMs: number;
    readonly viewport: WebGazerViewport;
}
export interface WebGazerRuntime {
    /** Explicit host URL to the unmodified WebGazer3.5.3 browser bundle (dist/webgazer.js). No CDN or automatic install is selected. */
    readonly scriptUrl: string;
    /** Explicit host folder containing that release's dist/mediapipe/face_mesh assets. */
    readonly solutionPath: string;
}
export interface WebGazerOptions {
    readonly source: SourceIdentity;
    readonly runtime: WebGazerRuntime;
    readonly regression?: "ridge" | "weightedRidge";
    /** Native SDK Kalman filter, default false. No extra health-codec smoothing is applied. */
    readonly applyKalmanFilter?: boolean;
    /** Copied bounded video-only constraints; audio is always false. Camera opens only when the session starts. */
    readonly video?: MediaTrackConstraints;
    /** Default bootstrap is emitted beside the public client. A bundled app can provide its own module URL. */
    readonly bootstrapUrl?: string | URL;
    /** Optional same-origin HTML page that explicitly calls serveWebGazerFrame(). Use for CSP deployments that prohibit the default srcdoc module script. */
    readonly frameUrl?: string | URL;
    /** Per startup/operation deadline, default30s; range100..120000ms. */
    readonly timeoutMs?: number;
    /** Cleanup acknowledgment grace, default1000ms; range10..5000ms. */
    readonly closeTimeoutMs?: number;
    /** Bound on a serialized result/calibration snapshot, default8MiB; hard64MiB. Does not bound the SDK/graphics heap. */
    readonly maxResultBytes?: number;
    /** Accepted decoded camera frame area, default2073600; hard16777216 pixels. */
    readonly maxInputPixels?: number;
    readonly signal?: AbortSignal;
}
export interface WebGazerProfile {
    readonly kind: "webcam-gaze-estimate";
    readonly sdkContract: "webgazer@3.5.3";
    /** The bundle exposes no trustworthy runtime version marker; host verifies deployment integrity. */
    readonly observedSdkVersion: null;
    readonly runtime: WebGazerRuntime;
    readonly regression: "ridge" | "weightedRidge";
    readonly applyKalmanFilter: boolean;
    readonly persistence: false;
    readonly automaticMouseCalibration: false;
    readonly inference: "one-per-demand-after-one-startup-warmup";
    readonly coordinateSpace: "css-viewport-pixels";
    readonly confidenceAvailable: false;
    readonly video: Readonly<MediaTrackConstraints>;
    readonly limits: {
        readonly timeoutMs: number;
        readonly closeTimeoutMs: number;
        readonly maxResultBytes: number;
        readonly maxInputPixels: number;
    };
}
export interface WebGazerCloseResult {
    readonly forced: boolean;
    readonly frameRemoved: boolean;
    /** Null if the owned frame did not acknowledge cleanup. Removing the frame also tears down its browsing context; not a hardware release acknowledgment. */
    readonly cameraTracksStopped: boolean | null;
    readonly runtimeEndCalled: boolean | null;
    readonly failure?: {
        readonly code: WebGazerErrorCode;
    };
}
export interface WebGazerSession {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<void>;
    readonly closed: boolean;
    readonly lastFailure: WebGazerError | undefined;
    /** One native resume/pause cycle with full raw callback fields;no queue or background inference. Null prediction is a real observation. Shares the exclusive reader with common getGaze(). */
    getCurrentPrediction(): Promise<WebGazerReading>;
    /** Run one fresh inference, then explicitly invoke native recordScreenPosition on its eye features. Client/viewport coordinates; call only while the user looks at the target. */
    recordScreenPosition(target: WebGazerCalibrationTarget): Promise<WebGazerReading>;
    /** Native click-only training log (maximum50 rows). Move/trail data is not returned by upstream getData(). No page storage access. */
    getCalibrationData(): Promise<readonly WebGazerCalibrationSample[]>;
    /** Reset this session's regressions/filter in memory. Does not call SDK clearData(), which clears shared localforage storage. */
    resetCalibration(): Promise<void>;
    metadata(): WebGazerProfile;
    stats(): Readonly<{
        submitted: number;
        completed: number;
        pending: boolean;
    }>;
    close(): Promise<WebGazerCloseResult>;
}
