import {
  MediaPipeError,
  type MediaPipeFrame,
  type MediaPipeFrameSource,
  type MediaPipeFrameReader,
} from "./types.js";
import { mpObject, mpArray } from "./codec.js";
async function abortable<T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  let abort: (() => void) | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        abort = () => reject(new MediaPipeError("aborted"));
        signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted) abort();
      }),
    ]);
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
  }
}
function constraintsSnapshot(v: unknown, depth = 0): unknown {
  if (depth > 8) throw new MediaPipeError("capacity");
  if (
    typeof v === "string" ||
    typeof v === "boolean" ||
    (typeof v === "number" && Number.isFinite(v))
  )
    return v;
  if (Array.isArray(v))
    return mpArray(v, 256).map((x) => constraintsSnapshot(x, depth + 1));
  const o = mpObject(v);
  if (Object.keys(o).length > 128) throw new MediaPipeError("capacity");
  return Object.fromEntries(
    Object.entries(o).map(([k, x]) => [k, constraintsSnapshot(x, depth + 1)]),
  );
}
/** Demand-only frames from an already playing host video. Owns its callbacks/bitmaps,not the host video or tracks. */
export function mediaPipeVideo(video: HTMLVideoElement): MediaPipeFrameSource {
  return async (signal) => {
    if (
      typeof video?.requestVideoFrameCallback !== "function" ||
      typeof createImageBitmap !== "function"
    )
      throw new MediaPipeError("unsupported");
    let closed = false,
      pending = false,
      cancel: (() => void) | undefined;
    return {
      async next(readSignal) {
        if (closed) throw new MediaPipeError("closed");
        if (pending) throw new MediaPipeError("busy");
        pending = true;
        try {
          return await new Promise<MediaPipeFrame>((resolve, reject) => {
            let token: number | undefined;
            const abort = () => {
              if (token !== undefined) video.cancelVideoFrameCallback(token);
              cleanup();
              reject(new MediaPipeError("aborted"));
            };
            const cleanup = () => {
              signal.removeEventListener("abort", abort);
              readSignal.removeEventListener("abort", abort);
              cancel = undefined;
            };
            cancel = abort;
            token = video.requestVideoFrameCallback((_now, metadata) => {
              cleanup();
              void createImageBitmap(video).then(
                (image) => {
                  if (closed || signal.aborted || readSignal.aborted) {
                    image.close();
                    reject(new MediaPipeError("aborted"));
                  } else
                    resolve({ image, timestampMs: metadata.mediaTime * 1000 });
                },
                () => reject(new MediaPipeError("backend")),
              );
            });
            signal.addEventListener("abort", abort, { once: true });
            readSignal.addEventListener("abort", abort, { once: true });
            if (signal.aborted || readSignal.aborted) abort();
          });
        } finally {
          pending = false;
        }
      },
      close() {
        closed = true;
        cancel?.();
      },
    } satisfies MediaPipeFrameReader;
  };
}
/** Inert camera factory. getUserMedia is called only by common start();owned tracks stop on disconnect,late permission grant or setup failure. No audio requested. */
export function mediaPipeCamera(
  constraints: MediaTrackConstraints | true = true,
): MediaPipeFrameSource {
  constraints = constraintsSnapshot(constraints) as
    MediaTrackConstraints | true;
  return async (signal) => {
    if (
      typeof navigator === "undefined" ||
      typeof navigator.mediaDevices?.getUserMedia !== "function" ||
      typeof document !== "object"
    )
      throw new MediaPipeError("unsupported");
    if (signal.aborted) throw new MediaPipeError("aborted");
    let stream: MediaStream | undefined,
      video: HTMLVideoElement | undefined,
      reader: MediaPipeFrameReader | undefined,
      closed = false;
    const stop = () => {
      if (closed) return;
      closed = true;
      reader?.close();
      if (video) {
        video.pause();
        video.srcObject = null;
      }
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
    const permission = navigator.mediaDevices
      .getUserMedia({ video: constraints, audio: false })
      .then((value) => {
        if (closed || signal.aborted) {
          for (const t of value.getTracks()) t.stop();
          throw new MediaPipeError("aborted");
        }
        stream = value;
        return value;
      });
    const abort = () => stop();
    signal.addEventListener("abort", abort, { once: true });
    try {
      const media = await abortable(permission, signal);
      video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = media;
      await abortable(video.play(), signal);
      if (closed || signal.aborted) throw new MediaPipeError("aborted");
      reader = await mediaPipeVideo(video)(signal);
      return {
        next: (s) => reader!.next(s),
        close() {
          signal.removeEventListener("abort", abort);
          stop();
        },
      };
    } catch (e) {
      signal.removeEventListener("abort", abort);
      stop();
      throw e instanceof MediaPipeError ? e : new MediaPipeError("backend");
    }
  };
}
