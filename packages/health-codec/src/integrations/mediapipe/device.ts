import { pullDevice, type PullRoute } from "../../api/pull.js";
import { createMediaPipe } from "./client.js";
import { mediaPipeConfig, mpObject, mpSource } from "./codec.js";
import {
  MediaPipeError,
  type MediaPipeOptions,
  type MediaPipeTask,
  type MediaPipeTaskOptions,
  type MediaPipeFrameSource,
  type MediaPipeSession,
  type MediaPipeReading,
  type MediaPipeProfile,
  type MediaPipeMask,
} from "./types.js";
type Keys<O> =
  | "activity"
  | "profile"
  | (O extends
      | { readonly outputSegmentationMasks: true }
      | { readonly outputPoseSegmentationMasks: true }
      ? "imaging"
      : never);
type Reading<T extends MediaPipeTask> =
  MediaPipeReading<T> | { readonly profile: MediaPipeProfile<T> };
type Data<K, T extends MediaPipeTask> = K extends "profile"
  ? MediaPipeProfile<T>
  : K extends "imaging"
    ? {
        readonly task: T;
        readonly input: MediaPipeReading<T>["input"];
        readonly masks: readonly MediaPipeMask[];
      }
    : MediaPipeReading<T>;
export type MediaPipeRoutes<T extends MediaPipeTask, O> = {
  readonly [K in Keys<O>]: PullRoute<MediaPipeSession<T>, Reading<T>> & {
    select(r: Reading<T>): Data<K, T> | undefined;
  };
};
/** Familiar demand-only activity/profile and opted-in mask getters. Models estimate observations;no gaze/HR/IMU or authenticated person identity is invented. */
export function mediaPipeDevice<
  const T extends MediaPipeTask,
  const O extends MediaPipeTaskOptions[T] = MediaPipeTaskOptions[T],
>(
  input: Omit<MediaPipeOptions<T>, "signal" | "options"> & {
    readonly options?: O;
    readonly frames: MediaPipeFrameSource;
  },
) {
  const raw = mpObject(input),
    frames = raw.frames;
  delete raw.frames;
  if (typeof frames !== "function" || "signal" in raw)
    throw new MediaPipeError("input");
  const config = mediaPipeConfig(raw as unknown as MediaPipeOptions<T>),
    source = mpSource(input.source);
  const options = {
    ...raw,
    source,
    runtime: config.runtime,
    options: config.options,
  } as unknown as MediaPipeOptions<T>;
  const read = (c: MediaPipeSession<T>) => c.read();
  const routes: Record<string, PullRoute<MediaPipeSession<T>, Reading<T>>> = {
    profile: {
      readerKey: "profile",
      read: async (c) => ({ profile: c.metadata() }),
      select: (r) => ("profile" in r ? r.profile : undefined),
    },
    activity: { read, select: (r) => ("profile" in r ? undefined : r) },
  };
  if (
    (config.options as Record<string, unknown>).outputSegmentationMasks ===
      true ||
    (config.options as Record<string, unknown>).outputPoseSegmentationMasks ===
      true
  )
    routes.imaging = {
      read,
      select: (r) => {
        if ("profile" in r) return;
        const result = r.result as unknown as {
          segmentationMasks?: readonly MediaPipeMask[];
          poseSegmentationMasks?: readonly MediaPipeMask[];
        };
        return {
          task: r.task,
          input: r.input,
          masks: result.segmentationMasks ?? result.poseSegmentationMasks ?? [],
        };
      },
    };
  return pullDevice<
    Record<string, never>,
    MediaPipeSession<T>,
    Reading<T>,
    MediaPipeRoutes<T, O>
  >({
    id: "mediapipe:" + source.deviceId,
    transport: "browser",
    routes: routes as MediaPipeRoutes<T, O>,
    connect: async (setup, signal) => {
      if (setup !== undefined && Reflect.ownKeys(mpObject(setup)).length)
        throw new MediaPipeError("input");
      const reader = await (frames as MediaPipeFrameSource)(signal);
      try {
        return createMediaPipe({ ...options, signal }, reader);
      } catch (e) {
        if (typeof reader?.close === "function") {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            await Promise.race([
              Promise.resolve().then(() => reader.close()),
              new Promise((resolve) => {
                timer = setTimeout(resolve, config.limits.closeTimeoutMs);
              }),
            ]);
          } catch {
            /* Preserve the original setup failure. */
          } finally {
            clearTimeout(timer);
          }
        }
        throw e;
      }
    },
  });
}
