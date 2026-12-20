import { NeonError } from "./models.js";
import { neonInteger } from "./codec.js";

/** Header subset needed for progressive AVC picture boundaries,not a full SPS/VUI/HRD validator. */
export interface NeonH264SequenceHeader {
  readonly id: number;
  readonly profileIdc: 66 | 77 | 88 | 100;
  readonly constraints: number;
  readonly levelIdc: number;
  /** RFC6381 string derived from the actual SPS prefix,not SDP or a support claim. */
  readonly codec: string;
  readonly frameNumBits: number;
  readonly picOrderCntType: 0 | 1 | 2;
  readonly picOrderCntLsbBits: number | undefined;
  readonly deltaPicOrderAlwaysZero: boolean;
  readonly codedWidth: number;
  readonly codedHeight: number;
  /** Luma crop rectangle from SPS;does not apply VUI sample-aspect-ratio/display transforms. */
  readonly crop: Readonly<{
    left: number;
    top: number;
    width: number;
    height: number;
  }>;
  readonly macroblocks: number;
  readonly frameMbsOnly: true;
  readonly chromaFormatIdc: 1;
  readonly bitDepth: 8;
}
/** PPS prefix through redundant_pic_cnt_present_flag;remaining extension syntax stays native. */
export interface NeonH264PictureHeader {
  readonly id: number;
  readonly sequenceId: number;
  readonly bottomFieldPicOrderInFramePresent: boolean;
  readonly entropyCodingMode: boolean;
  readonly redundantPicCntPresent: false;
}
/** Slice prefix through picture-order fields. Entropy-coded macroblocks and reference marking are untouched. */
export interface NeonH264SliceHeader {
  readonly firstMacroblock: number;
  readonly sliceType: number;
  readonly pictureId: number;
  readonly frameNum: number;
  readonly reference: boolean;
  readonly idr: boolean;
  readonly idrPictureId: number | undefined;
  readonly picOrderCntType: 0 | 1 | 2;
  readonly picOrderCntLsb: number | undefined;
  readonly deltaPicOrderBottom: number;
  readonly deltaPicOrder0: number;
  readonly deltaPicOrder1: number;
}

// Streaming EBSP reader: no full-payload copy and no entropy scan. Prefix work is bounded.
class Bits {
  private at = 1;
  private zeros = 0;
  private byte = 0;
  private left = 0;
  private count = 0;
  constructor(
    private readonly bytes: Uint8Array,
    type: number,
  ) {
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.length < 2 ||
      bytes.length > 32 * 1024 ** 2
    )
      throw new NeonError("input");
    if (bytes[0] & 128 || (bytes[0] & 31) !== type)
      throw new NeonError("format");
  }
  u(size: number): number {
    let value = 0;
    for (let i = 0; i < size; i++) {
      if (++this.count > 32768) throw new NeonError("capacity");
      if (!this.left) {
        if (this.at >= this.bytes.length) throw new NeonError("format");
        let byte = this.bytes[this.at++];
        if (this.zeros === 2) {
          if (byte === 3) {
            if (this.at >= this.bytes.length || this.bytes[this.at] > 3)
              throw new NeonError("format");
            this.zeros = 0;
            byte = this.bytes[this.at++];
          } else if (byte < 3) throw new NeonError("format");
        }
        this.zeros = byte === 0 ? this.zeros + 1 : 0;
        this.byte = byte;
        this.left = 8;
      }
      value = value * 2 + ((this.byte >> --this.left) & 1);
    }
    return value;
  }
  ue(max = 0x7fffffff): number {
    let zeros = 0;
    while (this.u(1) === 0) if (++zeros > 31) throw new NeonError("format");
    const value = 2 ** zeros - 1 + this.u(zeros);
    if (value > max) throw new NeonError("format");
    return value;
  }
  se(): number {
    const n = this.ue(0xfffffffe);
    return n % 2 ? (n + 1) / 2 : -n / 2;
  }
}
/** Read only the bounded SPS prefix needed by this assembler. Supports progressive8-bit4:2:0 Baseline/Main/Extended/High.
 * Field/MBAFF,other profiles/chroma/bit-depths and extensions reject explicitly. Native VUI/HRD remain unparsed.
 */
export function readNeonH264SequenceHeader(
  bytes: Uint8Array,
): NeonH264SequenceHeader {
  const b = new Bits(bytes, 7),
    profile = b.u(8),
    constraints = b.u(8),
    levelIdc = b.u(8),
    id = b.ue(31);
  if (constraints & 3) throw new NeonError("format");
  if (![66, 77, 88, 100].includes(profile)) throw new NeonError("unsupported");
  if (!(bytes[0] & 96)) throw new NeonError("format");
  if (profile === 100) {
    const chroma = b.ue(3);
    if (chroma !== 1) throw new NeonError("unsupported");
    const luma = b.ue(6),
      colour = b.ue(6);
    if (luma || colour) throw new NeonError("unsupported");
    b.u(1); // qpprime_y_zero_transform_bypass_flag
    if (b.u(1))
      for (let i = 0; i < 8; i++)
        if (b.u(1)) {
          let last = 8,
            next = 8;
          for (let j = 0; j < (i < 6 ? 16 : 64); j++) {
            if (next !== 0) {
              const delta = b.se();
              if (delta < -128 || delta > 127) throw new NeonError("format");
              next = (last + delta + 256) % 256;
            }
            if (next !== 0) last = next;
          }
        }
  }
  const frameNumBits = b.ue(12) + 4,
    poc = b.ue(2) as 0 | 1 | 2;
  let picOrderCntLsbBits: number | undefined,
    deltaPicOrderAlwaysZero = false;
  if (poc === 0) picOrderCntLsbBits = b.ue(12) + 4;
  else if (poc === 1) {
    deltaPicOrderAlwaysZero = !!b.u(1);
    b.se();
    b.se();
    const cycle = b.ue(255);
    for (let i = 0; i < cycle; i++) b.se();
  }
  b.ue(16);
  b.u(1);
  const w = b.ue(511) + 1,
    h = b.ue(511) + 1;
  if (!b.u(1)) throw new NeonError("unsupported");
  b.u(1);
  let left = 0,
    right = 0,
    top = 0,
    bottom = 0;
  if (b.u(1)) {
    left = b.ue(4095) * 2;
    right = b.ue(4095) * 2;
    top = b.ue(4095) * 2;
    bottom = b.ue(4095) * 2;
  }
  b.u(1); // vui_parameters_present_flag;not a promise that the remaining VUI is valid
  const codedWidth = w * 16,
    codedHeight = h * 16,
    width = codedWidth - left - right,
    height = codedHeight - top - bottom;
  if (width <= 0 || height <= 0) throw new NeonError("format");
  return Object.freeze({
    id,
    profileIdc: profile as 66 | 77 | 88 | 100,
    constraints,
    levelIdc,
    codec:
      "avc1." +
      [profile, constraints, levelIdc]
        .map((n) => n.toString(16).padStart(2, "0"))
        .join(""),
    frameNumBits,
    picOrderCntType: poc,
    picOrderCntLsbBits,
    deltaPicOrderAlwaysZero,
    codedWidth,
    codedHeight,
    crop: Object.freeze({ left, top, width, height }),
    macroblocks: w * h,
    frameMbsOnly: true,
    chromaFormatIdc: 1,
    bitDepth: 8,
  });
}
/** Read a bounded PPS prefix. FMO/slice groups and redundant coded pictures are unsupported. */
export function readNeonH264PictureHeader(
  bytes: Uint8Array,
): NeonH264PictureHeader {
  const b = new Bits(bytes, 8),
    id = b.ue(255),
    sequenceId = b.ue(31),
    entropyCodingMode = !!b.u(1),
    bottomFieldPicOrderInFramePresent = !!b.u(1);
  if (!(bytes[0] & 96)) throw new NeonError("format");
  if (b.ue(7) !== 0) throw new NeonError("unsupported");
  b.ue(31);
  b.ue(31);
  b.u(1);
  if (b.u(2) > 2) throw new NeonError("format");
  const qp = b.se(),
    qs = b.se(),
    chroma = b.se();
  if (qp < -26 || qp > 25 || qs < -26 || qs > 25 || chroma < -12 || chroma > 12)
    throw new NeonError("format");
  b.u(1);
  b.u(1);
  if (b.u(1)) throw new NeonError("unsupported");
  return Object.freeze({
    id,
    sequenceId,
    bottomFieldPicOrderInFramePresent,
    entropyCodingMode,
    redundantPicCntPresent: false,
  });
}
/** The initial three Exp-Golomb fields identify the required PPS before the context-dependent prefix is read. */
export function readNeonH264SlicePictureId(bytes: Uint8Array): number {
  const type = bytes?.[0] & 31;
  if (type !== 1 && type !== 5) throw new NeonError("unsupported");
  const b = new Bits(bytes, type);
  b.ue();
  b.ue(9);
  return b.ue(255);
}
/** Read a progressive primary slice prefix against its explicit active PPS/SPS. This does not validate entropy data. */
export function readNeonH264SliceHeader(
  bytes: Uint8Array,
  picture: NeonH264PictureHeader,
  sequence: NeonH264SequenceHeader,
): NeonH264SliceHeader {
  if (!picture || !sequence) throw new NeonError("input");
  neonInteger(picture.id, 0, 255);
  neonInteger(picture.sequenceId, 0, 31);
  neonInteger(sequence.id, 0, 31);
  neonInteger(sequence.frameNumBits, 4, 16);
  neonInteger(sequence.macroblocks, 1, 512 * 512);
  if (
    sequence.frameMbsOnly !== true ||
    sequence.chromaFormatIdc !== 1 ||
    sequence.bitDepth !== 8 ||
    picture.redundantPicCntPresent !== false ||
    typeof picture.bottomFieldPicOrderInFramePresent !== "boolean" ||
    typeof sequence.deltaPicOrderAlwaysZero !== "boolean" ||
    ![0, 1, 2].includes(sequence.picOrderCntType)
  )
    throw new NeonError("input");
  if (sequence.picOrderCntType === 0)
    neonInteger(sequence.picOrderCntLsbBits!, 4, 16);
  const type = bytes?.[0] & 31;
  if (type !== 1 && type !== 5) throw new NeonError("unsupported");
  const b = new Bits(bytes, type),
    firstMacroblock = b.ue(sequence.macroblocks - 1),
    sliceType = b.ue(9),
    pictureId = b.ue(255);
  if (pictureId !== picture.id || picture.sequenceId !== sequence.id)
    throw new NeonError("ownership");
  const frameNum = b.u(sequence.frameNumBits),
    idr = type === 5,
    reference = !!(bytes[0] & 96);
  let idrPictureId: number | undefined;
  if (idr) {
    if (!reference || frameNum !== 0 || ![2, 4, 7, 9].includes(sliceType))
      throw new NeonError("format");
    idrPictureId = b.ue(65535);
  }
  let picOrderCntLsb: number | undefined,
    deltaPicOrderBottom = 0,
    deltaPicOrder0 = 0,
    deltaPicOrder1 = 0;
  if (sequence.picOrderCntType === 0) {
    picOrderCntLsb = b.u(sequence.picOrderCntLsbBits!);
    if (picture.bottomFieldPicOrderInFramePresent) deltaPicOrderBottom = b.se();
  } else if (
    sequence.picOrderCntType === 1 &&
    !sequence.deltaPicOrderAlwaysZero
  ) {
    deltaPicOrder0 = b.se();
    if (picture.bottomFieldPicOrderInFramePresent) deltaPicOrder1 = b.se();
  }
  return Object.freeze({
    firstMacroblock,
    sliceType,
    pictureId,
    frameNum,
    reference,
    idr,
    idrPictureId,
    picOrderCntType: sequence.picOrderCntType,
    picOrderCntLsb,
    deltaPicOrderBottom,
    deltaPicOrder0,
    deltaPicOrder1,
  });
}
/** ITU H2647.4.1.2.4 comparison for this progressive/no-redundant subset. first_mb_in_slice alone is not a picture boundary. */
export function neonH264StartsNewPicture(
  a: NeonH264SliceHeader,
  b: NeonH264SliceHeader,
): boolean {
  return (
    a.frameNum !== b.frameNum ||
    a.pictureId !== b.pictureId ||
    a.reference !== b.reference ||
    a.idr !== b.idr ||
    (a.picOrderCntType === 0 &&
      b.picOrderCntType === 0 &&
      (a.picOrderCntLsb !== b.picOrderCntLsb ||
        a.deltaPicOrderBottom !== b.deltaPicOrderBottom)) ||
    (a.picOrderCntType === 1 &&
      b.picOrderCntType === 1 &&
      (a.deltaPicOrder0 !== b.deltaPicOrder0 ||
        a.deltaPicOrder1 !== b.deltaPicOrder1)) ||
    (a.idr && b.idr && a.idrPictureId !== b.idrPictureId)
  );
}
