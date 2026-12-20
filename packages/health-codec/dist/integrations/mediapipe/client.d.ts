import { type MediaPipeOptions, type MediaPipeTask, type MediaPipeSession, type MediaPipeFrameReader } from "./types.js";
/** Explicit startup owns one worker and optional source. Inference blocks only this worker;one transferred frame is admitted at a time. */
export declare function createMediaPipe<const T extends MediaPipeTask>(options: MediaPipeOptions<T>, reader?: MediaPipeFrameReader): MediaPipeSession<T>;
