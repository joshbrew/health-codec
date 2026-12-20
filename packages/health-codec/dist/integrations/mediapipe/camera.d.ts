import { type MediaPipeFrameSource } from "./types.js";
/** Demand-only frames from an already playing host video. Owns its callbacks/bitmaps,not the host video or tracks. */
export declare function mediaPipeVideo(video: HTMLVideoElement): MediaPipeFrameSource;
/** Inert camera factory. getUserMedia is called only by common start();owned tracks stop on disconnect,late permission grant or setup failure. No audio requested. */
export declare function mediaPipeCamera(constraints?: MediaTrackConstraints | true): MediaPipeFrameSource;
