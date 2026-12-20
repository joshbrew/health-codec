import type { SourceIdentity } from "../../core/index.js";
export type MediaPipeTask = "pose" | "hand" | "face" | "holistic" | "gesture";
export type MediaPipeErrorCode = "input" | "format" | "capacity" | "unsupported" | "backend" | "busy" | "closed" | "aborted" | "deadline" | "ownership";
export declare class MediaPipeError extends Error {
    readonly code: MediaPipeErrorCode;
    constructor(code: MediaPipeErrorCode);
}
/** Native model values,not clamped. Visibility/presence can be unavailable;no confidence is inferred. Normalized x/y may lie outside the image;z is model-relative. */
export interface MediaPipeLandmark {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly visibility?: number;
    readonly presence?: number;
}
export interface MediaPipeCategory {
    readonly score: number;
    readonly index: number;
    readonly categoryName: string;
    readonly displayName: string;
}
export interface MediaPipeClassifications {
    readonly categories: readonly MediaPipeCategory[];
    readonly headIndex: number;
    readonly headName: string;
}
export interface MediaPipeMatrix {
    readonly rows: number;
    readonly columns: number;
    readonly data: readonly number[];
}
/** Owned callback snapshot of an SDK MPMask. Float values/interpolation remain native;no threshold or pixel-label conversion. GPU readback may be expensive. */
export interface MediaPipeMask {
    readonly width: number;
    readonly height: number;
    /** Null if the runtime does not expose its declared public interpolation field. No private minified field is inspected. */ readonly interpolateValues: boolean | null;
    readonly storage: "float32";
    readonly data: Float32Array;
}
export interface MediaPipePoseResult {
    readonly landmarks: readonly (readonly MediaPipeLandmark[])[];
    /** Estimated metres,hip-centred model frame,not a calibrated world tracker. */ readonly worldLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly segmentationMasks?: readonly MediaPipeMask[];
}
export interface MediaPipeHandResult {
    readonly landmarks: readonly (readonly MediaPipeLandmark[])[];
    /** Estimated metres,hand-centred model frame. */ readonly worldLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly handedness: readonly (readonly MediaPipeCategory[])[];
    /** Existing SDK field retained verbatim when present;health-codec introduces no alias. */ readonly handednesses?: readonly (readonly MediaPipeCategory[])[];
}
export interface MediaPipeFaceResult {
    readonly faceLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly faceBlendshapes: readonly MediaPipeClassifications[];
    /** Native row/column/data layout and model-defined transform units;not reconstructed as camera calibration. */ readonly facialTransformationMatrixes: readonly MediaPipeMatrix[];
}
export interface MediaPipeHolisticResult {
    readonly faceLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly faceBlendshapes: readonly MediaPipeClassifications[];
    readonly poseLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly poseWorldLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly poseSegmentationMasks: readonly MediaPipeMask[];
    readonly leftHandLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly leftHandWorldLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly rightHandLandmarks: readonly (readonly MediaPipeLandmark[])[];
    readonly rightHandWorldLandmarks: readonly (readonly MediaPipeLandmark[])[];
}
export interface MediaPipeGestureResult extends MediaPipeHandResult {
    /** Native category indices can be -1;not rewritten into a guessed classifier index. */ readonly gestures: readonly (readonly MediaPipeCategory[])[];
}
export interface MediaPipeResults {
    readonly pose: MediaPipePoseResult;
    readonly hand: MediaPipeHandResult;
    readonly face: MediaPipeFaceResult;
    readonly holistic: MediaPipeHolisticResult;
    readonly gesture: MediaPipeGestureResult;
}
export interface MediaPipeClassifierOptions {
    readonly displayNamesLocale?: string;
    readonly maxResults?: number;
    readonly scoreThreshold?: number;
    readonly categoryAllowlist?: readonly string[];
    readonly categoryDenylist?: readonly string[];
}
export interface MediaPipeTaskOptions {
    readonly pose: {
        readonly numPoses?: number;
        readonly minPoseDetectionConfidence?: number;
        readonly minPosePresenceConfidence?: number;
        readonly minTrackingConfidence?: number;
        readonly outputSegmentationMasks?: boolean;
    };
    readonly hand: {
        readonly numHands?: number;
        readonly minHandDetectionConfidence?: number;
        readonly minHandPresenceConfidence?: number;
        readonly minTrackingConfidence?: number;
    };
    readonly face: {
        readonly numFaces?: number;
        readonly minFaceDetectionConfidence?: number;
        readonly minFacePresenceConfidence?: number;
        readonly minTrackingConfidence?: number;
        readonly outputFaceBlendshapes?: boolean;
        readonly outputFacialTransformationMatrixes?: boolean;
    };
    readonly holistic: {
        readonly minFaceDetectionConfidence?: number;
        readonly minFaceSuppressionThreshold?: number;
        readonly minFacePresenceConfidence?: number;
        readonly outputFaceBlendshapes?: boolean;
        readonly minPoseDetectionConfidence?: number;
        readonly minPoseSuppressionThreshold?: number;
        readonly minPosePresenceConfidence?: number;
        readonly outputPoseSegmentationMasks?: boolean;
        readonly minHandLandmarksConfidence?: number;
    };
    readonly gesture: {
        readonly numHands?: number;
        readonly minHandDetectionConfidence?: number;
        readonly minHandPresenceConfidence?: number;
        readonly minTrackingConfidence?: number;
        readonly cannedGesturesClassifierOptions?: MediaPipeClassifierOptions;
        readonly customGesturesClassifierOptions?: MediaPipeClassifierOptions;
    };
}
export interface MediaPipeRuntime {
    /** Explicit host URL for the tasks-vision1.2.0 module. No SDK import/download on registration. Contract version is declared,not authenticated from a nonexistent runtime version marker. */ readonly moduleUrl: string;
    readonly wasmRoot: string;
    readonly modelAssetPath: string;
    /** Explicit CPU/GPU;defaultCPU,no automatic delegate fallback. */ readonly delegate?: "CPU" | "GPU";
}
export interface MediaPipeLimits {
    readonly maxInputPixels?: number;
    readonly maxResultBytes?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface MediaPipeWorkerLike {
    postMessage(value: unknown, transfer?: Transferable[]): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
    terminate(): unknown;
}
export interface MediaPipeOptions<T extends MediaPipeTask = MediaPipeTask> extends MediaPipeLimits {
    readonly source: SourceIdentity;
    readonly task: T;
    readonly runtime: MediaPipeRuntime;
    readonly options?: MediaPipeTaskOptions[NoInfer<T>];
    readonly runningMode?: "IMAGE" | "VIDEO";
    /** Host source clock label,default input-ms;timestampMs is never treated as UTC. */ readonly clockId?: string;
    readonly workerUrl?: string | URL;
    readonly workerFactory?: (url: string | URL) => MediaPipeWorkerLike;
    readonly signal?: AbortSignal;
}
/** Exact owned RGBA byte span. Its buffer is transferred after admission;do not reuse it. Subviews/shared buffers are rejected before transfer. */
export interface MediaPipeRgbaImage {
    readonly width: number;
    readonly height: number;
    readonly data: Uint8ClampedArray;
}
export interface MediaPipeFrame {
    /** Accepted ImageBitmap/VideoFrame ownership transfers to the worker and closes after inference. Pre-admission busy/input failures do not consume it. */ readonly image: ImageBitmap | VideoFrame | MediaPipeRgbaImage;
    readonly timestampMs: number;
    /** Clockwise multiple of90 degrees;no implicit mirror/crop. */ readonly rotationDegrees?: number;
}
export interface MediaPipeProfile<T extends MediaPipeTask = MediaPipeTask> {
    readonly kind: "model-inference";
    readonly task: T;
    readonly sdkContract: "@mediapipe/tasks-vision@1.2.0";
    readonly observedSdkVersion: null;
    readonly runtime: Readonly<Required<MediaPipeRuntime>>;
    readonly runningMode: "IMAGE" | "VIDEO";
    readonly clockId: string;
    readonly options: Readonly<MediaPipeTaskOptions[T]>;
    readonly limits: Readonly<Required<MediaPipeLimits>>;
}
interface MediaPipeReadingFields {
    readonly source: Readonly<SourceIdentity>;
    readonly kind: "model-inference";
    readonly sequence: number;
    readonly input: {
        readonly timestampMs: number;
        readonly clockId: string;
        readonly width: number;
        readonly height: number;
        readonly rotationDegrees: number;
    };
}
/** Task is a discriminator even when a coordinator handles a heterogeneous device list.
 * Results preserve declared native values;person/hand array positions are not stable subject IDs.
 */
export type MediaPipeReading<T extends MediaPipeTask = MediaPipeTask> = {
    readonly [K in T]: MediaPipeReadingFields & {
        readonly task: K;
        readonly result: MediaPipeResults[K];
    };
}[T];
export interface MediaPipeFrameReader {
    next(signal: AbortSignal): Promise<MediaPipeFrame | null>;
    close(): unknown;
}
export type MediaPipeFrameSource = (signal: AbortSignal) => MediaPipeFrameReader | Promise<MediaPipeFrameReader>;
export interface MediaPipeCloseResult {
    readonly forced: boolean;
    readonly taskClosed: boolean;
    /** Browser Worker has no exit confirmation event;true records terminate() invocation. */ readonly workerTerminated: boolean;
    readonly frameSourceClosed: boolean | null;
    readonly failure?: {
        readonly code: MediaPipeErrorCode;
    };
}
export interface MediaPipeSession<T extends MediaPipeTask = MediaPipeTask> {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<void>;
    readonly closed: boolean;
    readonly lastFailure: MediaPipeError | undefined;
    /** One frame in flight,no backlog. VIDEO timestamps must strictly increase;IMAGE timestamps remain host provenance. */ infer(frame: MediaPipeFrame): Promise<MediaPipeReading<T>>;
    read(): Promise<MediaPipeReading<T> | null>;
    metadata(): MediaPipeProfile<T>;
    stats(): Readonly<{
        submitted: number;
        completed: number;
        pending: boolean;
    }>;
    close(): Promise<MediaPipeCloseResult>;
}
export {};
