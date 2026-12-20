import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { decodePupilCoreMessage, coreInteger } from "./codec.js";
import {
  PupilCoreError,
  type PupilCoreFrame,
  type PupilCoreMessage,
} from "./models.js";
import {
  coreYuvProfile,
  coreReadYuv,
  coreYuvToRgba,
  type PupilCoreYuvProfile,
  type PupilCorePlanarYuv,
} from "./yuv.js";

export interface PupilCoreImageLimits {
  /** Native multipart budget including metadata. Default16MiB,max64MiB. */ readonly maxMessageBytes?: number;
  /** Width*height bound, checked before allocating pixels or opening a JPEG decoder. Default8Mi,max64Mi pixels. */ readonly maxPixels?: number;
  /** RGBA allocation bound. Default32MiB,max256MiB. */ readonly maxOutputBytes?: number;
}
export interface PupilCoreImageOptions extends PupilCoreImageLimits {
  /** Explicit source layout/color policy for native format:'yuv'. Omit to retain opaque bytes. Never autodetected. */
  readonly yuvProfile?: PupilCoreYuvProfile;
}
interface ImageBase {
  readonly width: number;
  readonly height: number;
  readonly index: number;
  /** Unchanged Pupil Time seconds; not UTC or a WebCodecs timestamp. */ readonly timestamp: number;
  readonly topic: string;
}
export type PupilCoreImage = ImageBase &
  (
    | ({ readonly format: "yuv-planar8" } & PupilCorePlanarYuv)
    | {
        readonly format: "gray8";
        readonly stride: number;
        readonly pixels: Uint8Array;
      }
    | {
        readonly format: "bgr24";
        readonly stride: number;
        readonly pixels: Uint8Array;
      }
    | {
        readonly format: "jpeg";
        readonly encoded: Uint8Array;
        readonly precision: 8;
        readonly components: 1 | 3;
        readonly coding: "baseline" | "progressive";
      }
    | {
        readonly format: "opaque";
        readonly sourceFormat: string;
        readonly attachments: readonly Uint8Array[];
      }
  );
export interface PupilCoreRgbaImage extends ImageBase {
  readonly format: "rgba8";
  readonly stride: number;
  readonly pixels: Uint8Array;
  /** Byte permutation/replication for raw inputs; browser-defined JPEG conversion otherwise. */
  readonly conversion:
    | "gray-replication"
    | "bgr-permutation"
    | "webcodecs-jpeg"
    | "yuv-jpeg-bt601-nearest";
  /** Explicit caller-selected interpretation;native metadata remains unchanged in raw. */
  readonly yuvProfile?: PupilCoreYuvProfile;
  /** Decoder-reported source color metadata, not a calibration or an inferred raw-camera color profile. */
  readonly decoderColorSpace?: Readonly<{
    primaries: string | null;
    transfer: string | null;
    matrix: string | null;
    fullRange: boolean | null;
  }>;
}
export type PupilCoreImageReading = HealthPayload<
  PupilCoreImage,
  PupilCoreMessage<"frame">
>;
export type PupilCoreRgbaReading = HealthPayload<
  PupilCoreRgbaImage,
  PupilCoreMessage<"frame">
>;
export function coreImageLimits(input: PupilCoreImageLimits = {}) {
  return {
    maxMessageBytes: coreInteger(
      input.maxMessageBytes ?? 16 * 1024 ** 2,
      1,
      64 * 1024 ** 2,
    ),
    maxPixels: coreInteger(input.maxPixels ?? 8 * 1024 ** 2, 1, 64 * 1024 ** 2),
    maxOutputBytes: coreInteger(
      input.maxOutputBytes ?? 32 * 1024 ** 2,
      4,
      256 * 1024 ** 2,
    ),
  };
}
/** Internal canonical options snapshot,also serialized unchanged to the reusable image worker. */
export function coreImageOptions(input: PupilCoreImageOptions = {}) {
  return {
    ...coreImageLimits(input),
    ...(input.yuvProfile === undefined
      ? {}
      : { yuvProfile: coreYuvProfile(input.yuvProfile) }),
  };
}
function pixels(frame: PupilCoreFrame, limit: number) {
  coreInteger(frame.width, 1, 32768);
  coreInteger(frame.height, 1, 32768);
  const size = frame.width * frame.height;
  if (size > limit) throw new PupilCoreError("capacity");
  return size;
}
/** Only the JPEG SOF header is inspected here; entropy validity belongs to the selected decoder.
 * Rejects unsupported precision/components, ambiguous headers and metadata-size mismatches before native decode.
 */
function jpegHeader(
  bytes: Uint8Array,
  width: number,
  height: number,
): { precision: 8; components: 1 | 3; coding: "baseline" | "progressive" } {
  if (
    bytes.length < 4 ||
    bytes[0] !== 255 ||
    bytes[1] !== 216 ||
    bytes.at(-2) !== 255 ||
    bytes.at(-1) !== 217
  )
    throw new PupilCoreError("format");
  let offset = 2,
    segments = 0;
  let header:
    | { precision: 8; components: 1 | 3; coding: "baseline" | "progressive" }
    | undefined;
  while (offset < bytes.length - 2) {
    if (++segments > 4096) throw new PupilCoreError("capacity");
    if (bytes[offset++] !== 255) throw new PupilCoreError("format");
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (
      marker === 0 ||
      marker === 216 ||
      marker === 217 ||
      marker === 1 ||
      (marker >= 208 && marker <= 215) ||
      offset + 2 > bytes.length
    )
      throw new PupilCoreError("format");
    const size = bytes[offset] * 256 + bytes[offset + 1];
    if (size < 2 || offset + size > bytes.length)
      throw new PupilCoreError("format");
    if (marker === 218) {
      if (!header || size < 6) throw new PupilCoreError("format");
      return header;
    }
    if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
      if (header) throw new PupilCoreError("format");
      if (marker !== 192 && marker !== 194)
        throw new PupilCoreError("unsupported");
      const precision = bytes[offset + 2],
        h = bytes[offset + 3] * 256 + bytes[offset + 4],
        w = bytes[offset + 5] * 256 + bytes[offset + 6],
        components = bytes[offset + 7];
      if (
        size < 8 ||
        size !== 8 + 3 * components ||
        w !== width ||
        h !== height
      )
        throw new PupilCoreError("format");
      if (precision !== 8 || (components !== 1 && components !== 3))
        throw new PupilCoreError("unsupported");
      header = {
        precision,
        components,
        coding: marker === 192 ? "baseline" : "progressive",
      };
    }
    offset += size;
  }
  throw new PupilCoreError("format");
}
/** Snapshot the authoritative native multipart bytes and inspect the declared image layout.
 * BGR/gray must be tightly packed single attachments per the audited publisher/helper contract.
 * Generic YUV stays opaque unless an explicit audited source profile is supplied;custom formats remain opaque.
 * Does not mutate inputs,decode JPEG,flip axes,change clocks or enable publishing.
 */
export function readPupilCoreImage(
  input: PupilCoreMessage<"frame">,
  options: PupilCoreImageOptions = {},
): PupilCoreImageReading {
  const limits = coreImageOptions(options);
  if (input?.kind !== "frame") throw new PupilCoreError("input");
  const decoded = decodePupilCoreMessage(input.raw, {
    maxBytes: limits.maxMessageBytes,
    receivedTimeMs: input.receivedTimeMs,
  });
  if (decoded.kind !== "frame") throw new PupilCoreError("format");
  const raw: PupilCoreMessage<"frame"> = {
    ...decoded,
    ...(input.source ? { source: Object.freeze({ ...input.source }) } : {}),
  };
  const frame = raw.data,
    count = pixels(frame, limits.maxPixels),
    base = {
      width: frame.width,
      height: frame.height,
      index: frame.index,
      timestamp: frame.timestamp,
      topic: frame.topic,
    };
  if (frame.format === "yuv" && limits.yuvProfile) {
    if (raw.attachments.length !== 1) throw new PupilCoreError("format");
    return healthReading(
      {
        ...base,
        format: "yuv-planar8",
        ...coreReadYuv(
          raw.attachments[0],
          frame.width,
          frame.height,
          limits.yuvProfile,
        ),
      },
      raw,
    );
  }
  if (!["gray", "bgr", "jpeg"].includes(frame.format))
    return healthReading(
      {
        ...base,
        format: "opaque",
        sourceFormat: frame.format,
        attachments: raw.attachments,
      },
      raw,
    );
  if (raw.attachments.length !== 1) throw new PupilCoreError("format");
  const data = raw.attachments[0];
  if (frame.format === "jpeg")
    return healthReading(
      {
        ...base,
        format: "jpeg",
        encoded: data,
        ...jpegHeader(data, frame.width, frame.height),
      },
      raw,
    );
  const channels = frame.format === "bgr" ? 3 : 1;
  if (data.length !== count * channels) throw new PupilCoreError("format");
  return healthReading(
    {
      ...base,
      format: channels === 3 ? "bgr24" : "gray8",
      stride: frame.width * channels,
      pixels: data,
    },
    raw,
  );
}
/** Explicit raw gray/BGR→RGBA byte expansion. JPEG requires the optional browser decoder;
 * YUV requires an explicit source profile with RGBA policy;custom formats remain opaque. Alpha is255,no axis changes.
 * Allocation is bounded; caller owns returned bytes and complete unchanged native message.
 */
export function pupilCoreImageToRgba(
  input: PupilCoreMessage<"frame">,
  options: PupilCoreImageOptions = {},
): PupilCoreRgbaReading {
  return coreImageToRgba(
    readPupilCoreImage(input, options),
    coreImageLimits(options).maxOutputBytes,
  );
}
/** Internal conversion after the owned native snapshot has already been validated. */
export function coreImageToRgba(
  reading: PupilCoreImageReading,
  maxOutputBytes: number,
): PupilCoreRgbaReading {
  const image = reading.data;
  if (image.format === "yuv-planar8")
    return healthReading(
      {
        width: image.width,
        height: image.height,
        index: image.index,
        timestamp: image.timestamp,
        topic: image.topic,
        format: "rgba8",
        stride: image.width * 4,
        pixels: coreYuvToRgba(image, image.width, image.height, maxOutputBytes),
        conversion: "yuv-jpeg-bt601-nearest",
        yuvProfile: image.profile,
      },
      reading.raw,
    );
  if (image.format !== "gray8" && image.format !== "bgr24")
    throw new PupilCoreError("unsupported");
  const size = image.width * image.height * 4;
  if (size > maxOutputBytes) throw new PupilCoreError("capacity");
  const output = new Uint8Array(size),
    channels = image.format === "gray8" ? 1 : 3;
  for (let i = 0, j = 0; j < size; i += channels, j += 4) {
    output[j] = image.pixels[i + (channels === 3 ? 2 : 0)];
    output[j + 1] = image.pixels[i + (channels === 3 ? 1 : 0)];
    output[j + 2] = image.pixels[i];
    output[j + 3] = 255;
  }
  return healthReading(
    {
      width: image.width,
      height: image.height,
      index: image.index,
      timestamp: image.timestamp,
      topic: image.topic,
      format: "rgba8",
      stride: image.width * 4,
      pixels: output,
      conversion: channels === 1 ? "gray-replication" : "bgr-permutation",
    },
    reading.raw,
  );
}
