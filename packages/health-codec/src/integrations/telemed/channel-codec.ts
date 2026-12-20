import { HealthImportError as E } from "../../files/binary.js";
import type {
  TelemedChannelOptions,
  TelemedChannelHeader,
  TelemedChannelNativeHeader,
} from "./channel-types.js";
export function fields(v: unknown, allowed: readonly string[]) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in d))
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
export function integer(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
export const optionKeys = [
  "maxFileBytes",
  "maxFrameBytes",
  "maxHeaderBytes",
  "maxFrames",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
];
export function channelOptions(input: TelemedChannelOptions = {}) {
  const o = fields(input, optionKeys),
    limit = (key: string, d: number, max: number) =>
      integer(o[key] === undefined ? d : o[key], 0, max);
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  return Object.freeze({
    maxFileBytes: limit("maxFileBytes", 8 * 1024 ** 3, 1024 ** 4),
    maxFrameBytes: limit("maxFrameBytes", 128 * 1024 ** 2, 256 * 1024 ** 2),
    maxHeaderBytes: limit("maxHeaderBytes", 16 * 1024 ** 2, 64 * 1024 ** 2),
    maxFrames: limit("maxFrames", 1000000, 10000000),
    timeoutMs: integer(
      o.timeoutMs === undefined ? 15000 : o.timeoutMs,
      1,
      300000,
    ),
    closeTimeoutMs: integer(
      o.closeTimeoutMs === undefined ? 2000 : o.closeTimeoutMs,
      1,
      30000,
    ),
    signal: o.signal as AbortSignal | undefined,
  });
}
const names = [
  "flag",
  "sampling_period",
  "BeamsPerFrame",
  "SamplesPerChannel",
  "ChannelsPerBeam",
  "SampleBitCount",
  "FrameSize",
  "SubFramesNumber",
  "SubBeamsNumber",
  "SubFrameIndex",
  "number_of_frames_to_record",
  "aperture_size",
] as const;
export function prefix(
  bytes: Uint8Array,
  options: ReturnType<typeof channelOptions>,
) {
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    bytes.byteLength !== 54
  )
    throw new E("truncated");
  if (String.fromCharCode(...bytes.subarray(0, 6)) !== "CH0001")
    throw new E("unsupported");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    n: Record<string, number> = Object.create(null);
  for (let i = 0; i < names.length; i++)
    n[names[i]] = d.getInt32(6 + i * 4, true);
  if ((n.flag !== 0 && n.flag !== 1) || n.SampleBitCount !== 16)
    throw new E("unsupported");
  for (const k of names) if (n[k] < 0) throw new E("format");
  const beams = BigInt(n.BeamsPerFrame),
    channels = BigInt(n.ChannelsPerBeam),
    samples = BigInt(n.SamplesPerChannel),
    subframes = BigInt(n.SubFramesNumber),
    subbeams = BigInt(n.SubBeamsNumber);
  const payload = beams * channels * samples * 2n;
  if (payload !== BigInt(n.FrameSize)) throw new E("format");
  const bytesNeeded =
    54n +
    BigInt(n.aperture_size) * 4n +
    beams * 20n +
    channels * 16n +
    channels * beams * subframes * subbeams * 8n +
    (n.flag === 1 ? 4n + beams * subframes * 12n : 0n);
  if (
    bytesNeeded > BigInt(options.maxHeaderBytes) ||
    payload > BigInt(options.maxFrameBytes) ||
    n.number_of_frames_to_record > options.maxFrames
  )
    throw new E("capacity");
  const total = bytesNeeded + payload * BigInt(n.number_of_frames_to_record);
  if (total > BigInt(options.maxFileBytes)) throw new E("capacity");
  return {
    native: n,
    headerBytes: Number(bytesNeeded),
    frameBytes: Number(payload),
    totalBytes: Number(total),
  };
}
/** Parse exactly the complete CH0001 header. Unknown formats/bit widths are rejected,not guessed.
 * All native scalar/table values and the complete header bytes are preserved. No beamforming/rotation or clocks. */
export function decodeTelemedChannelHeader(
  input: Uint8Array,
  options: TelemedChannelOptions = {},
): TelemedChannelHeader {
  const o = channelOptions(options);
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.length < 54
  )
    throw new E("truncated");
  const l = prefix(input.subarray(0, 54), o);
  if (input.length !== l.headerBytes)
    throw new E(input.length < l.headerBytes ? "truncated" : "format");
  const raw = new Uint8Array(input),
    d = new DataView(raw.buffer);
  let at = 54;
  const words = (count: number) => {
    const out = new Int32Array(count);
    for (let i = 0; i < count; i++, at += 4) out[i] = d.getInt32(at, true);
    return out;
  };
  const n = l.native;
  const native = {
    ...n,
    mask_of_active_channels: words(n.aperture_size),
    apertureRecords: words(n.BeamsPerFrame * 5),
    channelRecords: words(n.ChannelsPerBeam * 4),
    pulseIndices: words(
      n.ChannelsPerBeam *
        n.BeamsPerFrame *
        n.SubFramesNumber *
        n.SubBeamsNumber *
        2,
    ),
  } as unknown as TelemedChannelNativeHeader;
  if (n.flag === 1) {
    const start = d.getInt32(at, true);
    at += 4;
    Object.assign(native, {
      Start_Depth: start,
      beamRecords: words(n.BeamsPerFrame * n.SubFramesNumber * 3),
    });
  }
  if (at !== l.headerBytes) throw new E("format");
  return Object.freeze({
    format: "CH0001",
    native: Object.freeze(native),
    frames: n.number_of_frames_to_record,
    headerBytes: l.headerBytes,
    frameBytes: l.frameBytes,
    shape: Object.freeze([
      n.BeamsPerFrame,
      n.ChannelsPerBeam,
      n.SamplesPerChannel,
    ] as const),
    raw,
  });
}
