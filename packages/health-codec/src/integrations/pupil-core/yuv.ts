import { PupilCoreError } from "./models.js";

/** The six subsampling modes exposed by the audited Core pyuvc/pyndsi TurboJPEG bindings. */
export type PupilCoreYuvSubsampling =
  "444" | "422" | "420" | "gray" | "440" | "411";
export interface PupilCoreYuvProfile {
  /** Explicit source assertion:contiguous Y,Cb,Cr planes,each row aligned to4 bytes. Not packed YUYV/NV12. */
  readonly layout: "turbojpeg-planar";
  /** Must come from the selected source configuration/JPEG header,not guessed from native format:'yuv' or byte length. */
  readonly subsampling: PupilCoreYuvSubsampling;
  /** Omit to inspect planes only. Explicit display policy,not camera color calibration or a native metadata claim. */
  readonly rgba?: Readonly<{
    matrix: "jpeg-bt601";
    range: "full";
    chromaReconstruction: "nearest";
  }>;
}
export interface PupilCoreYuvPlane<
  Channel extends "y" | "cb" | "cr" = "y" | "cb" | "cr",
> {
  readonly channel: Channel;
  /** Relative to the one unchanged native YUV attachment. */ readonly offset: number;
  readonly stride: number;
  /** Visible plane dimensions. Chroma uses ceil(image/subsampling). */ readonly width: number;
  readonly height: number;
  /** TurboJPEG's padded sample dimensions before4-byte row alignment. */ readonly codedWidth: number;
  readonly codedHeight: number;
  /** Owned native subview,including all source row/edge padding. Padding is never interpreted as visible pixels. */
  readonly bytes: Uint8Array;
}
export interface PupilCorePlanarYuv {
  readonly profile: PupilCoreYuvProfile;
  readonly planes:
    | readonly [PupilCoreYuvPlane<"y">]
    | readonly [
        PupilCoreYuvPlane<"y">,
        PupilCoreYuvPlane<"cb">,
        PupilCoreYuvPlane<"cr">,
      ];
}
const factors: Readonly<
  Record<PupilCoreYuvSubsampling, readonly [number, number]>
> = {
  "444": [1, 1],
  "422": [2, 1],
  "420": [2, 2],
  gray: [1, 1],
  "440": [1, 2],
  "411": [4, 1],
};
/** Internal strict serializable profile snapshot;source inference is intentionally outside this codec. */
export function coreYuvProfile(
  input: PupilCoreYuvProfile,
): PupilCoreYuvProfile {
  if (
    !input ||
    input.layout !== "turbojpeg-planar" ||
    typeof input.subsampling !== "string" ||
    !Object.hasOwn(factors, input.subsampling) ||
    Object.keys(input).some(
      (k) => !["layout", "subsampling", "rgba"].includes(k),
    )
  )
    throw new PupilCoreError("input");
  const rgba = input.rgba;
  if (
    rgba !== undefined &&
    (!rgba ||
      rgba.matrix !== "jpeg-bt601" ||
      rgba.range !== "full" ||
      rgba.chromaReconstruction !== "nearest" ||
      Object.keys(rgba).some(
        (k) => !["matrix", "range", "chromaReconstruction"].includes(k),
      ))
  )
    throw new PupilCoreError("input");
  return Object.freeze({
    layout: "turbojpeg-planar",
    subsampling: input.subsampling,
    ...(rgba === undefined
      ? {}
      : {
          rgba: Object.freeze({
            matrix: "jpeg-bt601",
            range: "full",
            chromaReconstruction: "nearest",
          } as const),
        }),
  });
}
const pad = (n: number, multiple: number) => Math.ceil(n / multiple) * multiple;
/** Internal layout reader after native message/dimension/byte validation. No pixel copies or plane repacking. */
export function coreReadYuv(
  bytes: Uint8Array,
  width: number,
  height: number,
  profile: PupilCoreYuvProfile,
): PupilCorePlanarYuv {
  const [horizontal, vertical] = factors[profile.subsampling],
    yWidth = pad(width, horizontal),
    yHeight = pad(height, vertical),
    chromaWidth = yWidth / horizontal,
    chromaHeight = yHeight / vertical;
  let offset = 0;
  function plane<C extends "y" | "cb" | "cr">(
    channel: C,
    codedWidth: number,
    codedHeight: number,
    visibleWidth: number,
    visibleHeight: number,
  ): PupilCoreYuvPlane<C> {
    const stride = pad(codedWidth, 4),
      length = stride * codedHeight,
      start = offset;
    offset += length;
    return {
      channel,
      offset: start,
      stride,
      width: visibleWidth,
      height: visibleHeight,
      codedWidth,
      codedHeight,
      bytes: bytes.subarray(start, offset),
    };
  }
  const y = plane("y", yWidth, yHeight, width, height),
    planes: PupilCorePlanarYuv["planes"] =
      profile.subsampling === "gray"
        ? [y]
        : [
            y,
            plane(
              "cb",
              chromaWidth,
              chromaHeight,
              Math.ceil(width / horizontal),
              Math.ceil(height / vertical),
            ),
            plane(
              "cr",
              chromaWidth,
              chromaHeight,
              Math.ceil(width / horizontal),
              Math.ceil(height / vertical),
            ),
          ];
  if (offset !== bytes.length) throw new PupilCoreError("format");
  return { profile, planes };
}
let tables:
  { r: Int16Array; b: Int16Array; cb: Int32Array; cr: Int32Array } | undefined;
function colorTables() {
  if (tables) return tables;
  const r = new Int16Array(256),
    b = new Int16Array(256),
    cb = new Int32Array(256),
    cr = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    const d = i - 128;
    r[i] = (91881 * d + 32768) >> 16;
    b[i] = (116130 * d + 32768) >> 16;
    cb[i] = -22554 * d;
    cr[i] = -46802 * d;
  }
  return (tables = { r, b, cb, cr });
}
const clamp = (n: number) => (n < 0 ? 0 : n > 255 ? 255 : n);
/** Explicit full-range JPEG/BT.601 display conversion with nearest chroma and fixed16-bit coefficients.
 * Does not match TurboJPEG fancy interpolation pixel-for-pixel or infer physical camera colorimetry.
 */
export function coreYuvToRgba(
  image: PupilCorePlanarYuv,
  width: number,
  height: number,
  maxOutputBytes: number,
): Uint8Array {
  if (!image.profile.rgba) throw new PupilCoreError("unsupported");
  const size = width * height * 4;
  if (size > maxOutputBytes) throw new PupilCoreError("capacity");
  const output = new Uint8Array(size),
    [y, cb, cr] = image.planes,
    [horizontal, vertical] = factors[image.profile.subsampling];
  if (!cb || !cr) {
    for (let row = 0, out = 0; row < height; row++)
      for (let col = 0; col < width; col++, out += 4) {
        const value = y.bytes[row * y.stride + col];
        output[out] = output[out + 1] = output[out + 2] = value;
        output[out + 3] = 255;
      }
    return output;
  }
  const t = colorTables(),
    hShift = Math.log2(horizontal),
    vShift = Math.log2(vertical);
  for (let row = 0, out = 0; row < height; row++) {
    const yOffset = row * y.stride,
      cOffset = (row >> vShift) * cb.stride;
    for (let col = 0; col < width; col++, out += 4) {
      const value = y.bytes[yOffset + col],
        cIndex = cOffset + (col >> hShift),
        u = cb.bytes[cIndex],
        v = cr.bytes[cIndex];
      output[out] = clamp(value + t.r[v]);
      output[out + 1] = clamp(value + ((t.cb[u] + t.cr[v] + 32768) >> 16));
      output[out + 2] = clamp(value + t.b[u]);
      output[out + 3] = 255;
    }
  }
  return output;
}
