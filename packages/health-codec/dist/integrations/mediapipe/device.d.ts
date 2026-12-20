import { type PullRoute } from "../../api/pull.js";
import { type MediaPipeOptions, type MediaPipeTask, type MediaPipeTaskOptions, type MediaPipeFrameSource, type MediaPipeSession, type MediaPipeReading, type MediaPipeProfile, type MediaPipeMask } from "./types.js";
type Keys<O> = "activity" | "profile" | (O extends {
    readonly outputSegmentationMasks: true;
} | {
    readonly outputPoseSegmentationMasks: true;
} ? "imaging" : never);
type Reading<T extends MediaPipeTask> = MediaPipeReading<T> | {
    readonly profile: MediaPipeProfile<T>;
};
type Data<K, T extends MediaPipeTask> = K extends "profile" ? MediaPipeProfile<T> : K extends "imaging" ? {
    readonly task: T;
    readonly input: MediaPipeReading<T>["input"];
    readonly masks: readonly MediaPipeMask[];
} : MediaPipeReading<T>;
export type MediaPipeRoutes<T extends MediaPipeTask, O> = {
    readonly [K in Keys<O>]: PullRoute<MediaPipeSession<T>, Reading<T>> & {
        select(r: Reading<T>): Data<K, T> | undefined;
    };
};
/** Familiar demand-only activity/profile and opted-in mask getters. Models estimate observations;no gaze/HR/IMU or authenticated person identity is invented. */
export declare function mediaPipeDevice<const T extends MediaPipeTask, const O extends MediaPipeTaskOptions[T] = MediaPipeTaskOptions[T]>(input: Omit<MediaPipeOptions<T>, "signal" | "options"> & {
    readonly options?: O;
    readonly frames: MediaPipeFrameSource;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, MediaPipeSession<T>, Reading<T>, MediaPipeRoutes<T, O>>;
export {};
