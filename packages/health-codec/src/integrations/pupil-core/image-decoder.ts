import { healthReading } from "../../api/index.js";
import { coreInteger } from "./codec.js";
import { PupilCoreError, type PupilCoreMessage } from "./models.js";
import {
  coreImageOptions,
  readPupilCoreImage,
  coreImageToRgba,
  type PupilCoreImageOptions,
  type PupilCoreRgbaReading,
  type PupilCoreRgbaImage,
} from "./media.js";

/** Structural WebCodecs types keep the image backend optional on Node/older browsers.
 * Injection must implement the standard API; no module is installed or downloaded.
 */
export interface PupilCoreDecodedImage {
  readonly codedWidth: number;
  readonly codedHeight: number;
  readonly displayWidth: number;
  readonly displayHeight: number;
  readonly colorSpace?: {
    readonly primaries: string | null;
    readonly transfer: string | null;
    readonly matrix: string | null;
    readonly fullRange: boolean | null;
  };
  copyTo(
    destination: Uint8Array,
    options: {
      format: "RGBA";
      layout: readonly { offset: number; stride: number }[];
    },
  ): Promise<unknown>;
  close(): void;
}
export interface PupilCoreImageDecoderBackend {
  readonly tracks: { readonly ready: Promise<unknown> };
  decode(options: { frameIndex: 0; completeFramesOnly: true }): Promise<{
    readonly image: PupilCoreDecodedImage;
    readonly complete: boolean;
  }>;
  close(): void;
}
export interface PupilCoreImageDecoderConstructor {
  new (options: {
    data: Uint8Array;
    type: "image/jpeg";
    colorSpaceConversion: "none";
    preferAnimation: false;
  }): PupilCoreImageDecoderBackend;
}
export interface PupilCoreImageDecoderOptions extends PupilCoreImageOptions {
  /** Default10s,max120s whole decode deadline; late resources are closed and never delivered. */ readonly timeoutMs?: number;
  /** Explicit host backend override; otherwise use global ImageDecoder when decode is requested. */ readonly ImageDecoder?: PupilCoreImageDecoderConstructor;
}
export interface PupilCoreImageDecoder {
  readonly closed: boolean;
  /** One in-flight operation,no queue. Snapshot native bytes before awaiting. Failure/abort/deadline closes this decoder. */
  decode(
    message: PupilCoreMessage<"frame">,
    options?: { readonly signal?: AbortSignal },
  ): Promise<PupilCoreRgbaReading>;
  close(): void;
}
/** Opt-in gray/BGR expansion and browser WebCodecs JPEG→RGBA. Inert construction/import.
 * Run in an acquisition/module worker for high-rate frames. Every native VideoFrame and
 * ImageDecoder is closed on success,failure,cancel,timeout or late completion.
 * This does not control Core publishing or infer optical/color calibration.
 */
export function createPupilCoreImageDecoder(
  input: PupilCoreImageDecoderOptions = {},
): PupilCoreImageDecoder {
  const options = { ...input },
    limits = coreImageOptions(options),
    timeout = coreInteger(options.timeoutMs ?? 10000, 1, 120000);
  let closed = false,
    busy = false,
    active: PupilCoreImageDecoderBackend | undefined,
    cancel: ((error: PupilCoreError) => void) | undefined;
  const release = () => {
    try {
      active?.close();
    } catch {}
    active = undefined;
  };
  function close() {
    if (closed) return;
    closed = true;
    cancel?.(new PupilCoreError("closed"));
    release();
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    async decode(
      message: PupilCoreMessage<"frame">,
      request: { readonly signal?: AbortSignal } = {},
    ) {
      if (closed) throw new PupilCoreError("closed");
      if (busy) throw new PupilCoreError("busy");
      if (request.signal?.aborted) throw new PupilCoreError("aborted");
      busy = true;
      let ended = false,
        timer: ReturnType<typeof setTimeout> | undefined,
        image: PupilCoreDecodedImage | undefined;
      const abort = () => cancel?.(new PupilCoreError("aborted"));
      let stop: (error: PupilCoreError) => void = () => {};
      const canceled = new Promise<never>((_, reject) => {
        stop = (error) => {
          if (ended) return;
          ended = true;
          closed = true;
          release();
          reject(error);
        };
        cancel = stop;
      });
      request.signal?.addEventListener("abort", abort, { once: true });
      if (request.signal?.aborted) abort();
      timer = setTimeout(() => stop(new PupilCoreError("deadline")), timeout);
      const work = async (): Promise<PupilCoreRgbaReading> => {
        const reading = readPupilCoreImage(message, limits),
          frame = reading.data;
        if (
          frame.format === "gray8" ||
          frame.format === "bgr24" ||
          frame.format === "yuv-planar8"
        )
          return coreImageToRgba(reading, limits.maxOutputBytes);
        if (frame.format !== "jpeg") throw new PupilCoreError("unsupported");
        const size = frame.width * frame.height * 4;
        if (size > limits.maxOutputBytes) throw new PupilCoreError("capacity");
        const Backend =
          options.ImageDecoder ??
          (
            globalThis as unknown as {
              ImageDecoder?: PupilCoreImageDecoderConstructor;
            }
          ).ImageDecoder;
        if (typeof Backend !== "function")
          throw new PupilCoreError("dependency");
        if (ended) throw new PupilCoreError("closed");
        active = new Backend({
          data: frame.encoded,
          type: "image/jpeg",
          colorSpaceConversion: "none",
          preferAnimation: false,
        });
        const decoder = active;
        await decoder.tracks.ready;
        if (ended) throw new PupilCoreError("closed");
        const result = await decoder.decode({
          frameIndex: 0,
          completeFramesOnly: true,
        });
        image = result.image;
        if (ended) {
          try {
            image.close();
          } catch {}
          image = undefined;
          throw new PupilCoreError("closed");
        }
        if (
          !result.complete ||
          image.codedWidth !== frame.width ||
          image.codedHeight !== frame.height ||
          image.displayWidth !== frame.width ||
          image.displayHeight !== frame.height
        )
          throw new PupilCoreError("format");
        const output = new Uint8Array(size);
        await image.copyTo(output, {
          format: "RGBA",
          layout: [{ offset: 0, stride: frame.width * 4 }],
        });
        if (ended) throw new PupilCoreError("closed");
        const color = image.colorSpace;
        const data: PupilCoreRgbaImage = {
          width: frame.width,
          height: frame.height,
          index: frame.index,
          timestamp: frame.timestamp,
          topic: frame.topic,
          format: "rgba8",
          stride: frame.width * 4,
          pixels: output,
          conversion: "webcodecs-jpeg",
          ...(color
            ? {
                decoderColorSpace: {
                  primaries: color.primaries,
                  transfer: color.transfer,
                  matrix: color.matrix,
                  fullRange: color.fullRange,
                },
              }
            : {}),
        };
        return healthReading(data, reading.raw);
      };
      try {
        return await Promise.race([canceled, work()]);
      } catch (error) {
        closed = true;
        throw error instanceof PupilCoreError
          ? error
          : new PupilCoreError(
              (error as { name?: unknown })?.name === "NotSupportedError"
                ? "unsupported"
                : "format",
            );
      } finally {
        ended = true;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        cancel = undefined;
        try {
          image?.close();
        } catch {}
        image = undefined;
        release();
        busy = false;
      }
    },
  });
}
