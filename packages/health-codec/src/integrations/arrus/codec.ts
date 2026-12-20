import { UltrasoundError } from "./types.js";
import type {
  UltrasoundHeader,
  UltrasoundLimits,
  UltrasoundFrame,
  UltrasoundDtype,
} from "./types.js";
import { checkArrusMetadata } from "./metadata.js";
export const ultrasoundDtypes = Object.freeze({
  i16: 2,
  u16: 2,
  f32: 4,
  f64: 8,
  c64: 8,
  c128: 16,
});
export const ultrasoundMagic = "HCUA0001";
const te = new TextEncoder();
export function ultrasoundLimits(o: UltrasoundLimits = {}) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new UltrasoundError("input");
  const b = (n: number | undefined, d: number, max: number) => {
    n ??= d;
    if (!Number.isSafeInteger(n) || n < 1 || n > max)
      throw new UltrasoundError("input");
    return n;
  };
  return Object.freeze({
    maxMetadataBytes: b(o.maxMetadataBytes, 1048576, 16777216),
    maxSampleBytes: b(o.maxSampleBytes, 67108864, 1073741824),
    maxValues: b(o.maxValues, 100000, 1000000),
    maxDepth: b(o.maxDepth, 32, 64),
  });
}
export function ultrasoundLengths(
  prefix: Uint8Array,
  o: UltrasoundLimits = {},
) {
  const l = ultrasoundLimits(o);
  if (!(prefix instanceof Uint8Array) || prefix.length !== 16)
    throw new UltrasoundError("format");
  for (let i = 0; i < 8; i++)
    if (prefix[i] !== ultrasoundMagic.charCodeAt(i))
      throw new UltrasoundError("unsupported");
  const v = new DataView(prefix.buffer, prefix.byteOffset, 16),
    metadata = v.getUint32(8, true),
    samples = v.getUint32(12, true);
  if (
    !metadata ||
    metadata > l.maxMetadataBytes ||
    !samples ||
    samples > l.maxSampleBytes
  )
    throw new UltrasoundError("bounds");
  return { metadata, samples };
}
function json(
  bytes: Uint8Array,
  l: ReturnType<typeof ultrasoundLimits>,
): unknown {
  if (bytes.length > l.maxMetadataBytes) throw new UltrasoundError("bounds");
  // Bound nesting before JSON.parse, then values before walking projections. Strings do not affect depth.
  let quoted = false,
    escaped = false,
    depth = 0;
  for (const c of bytes) {
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === 92) escaped = true;
      else if (c === 34) quoted = false;
    } else if (c === 34) quoted = true;
    else if (c === 123 || c === 91) {
      if (++depth > l.maxDepth) throw new UltrasoundError("bounds");
    } else if (c === 125 || c === 93) depth--;
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new UltrasoundError("format");
  }
  let values = 0;
  const visit = (v: unknown): void => {
    if (++values > l.maxValues) throw new UltrasoundError("bounds");
    if (
      typeof v === "number" &&
      (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v)))
    )
      throw new UltrasoundError("format");
    if (v && typeof v === "object") {
      for (const k of Object.keys(v)) {
        if (++values > l.maxValues) throw new UltrasoundError("bounds");
        visit((v as Record<string, unknown>)[k]);
      }
      Object.freeze(v);
    }
  };
  visit(value);
  return value;
}
function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function text(v: unknown, max = 256): v is string {
  return (
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= max &&
    !/[\x00-\x1f\x7f]/.test(v)
  );
}
function header(v: unknown, n: number): UltrasoundHeader {
  if (
    !record(v) ||
    v.protocol !== "health-codec-ultrasound/1" ||
    v.source !== "arrus"
  )
    throw new UltrasoundError("unsupported");
  if (
    !text(v.sourceVersion) ||
    !text(v.sequenceIndex, 32) ||
    !/^(0|[1-9]\d*)$/.test(v.sequenceIndex) ||
    !text(v.droppedBefore, 32) ||
    !/^(0|[1-9]\d*)$/.test(v.droppedBefore)
  )
    throw new UltrasoundError("format");
  if (
    !["rf", "iq"].includes(v.kind as string) ||
    !Object.hasOwn(ultrasoundDtypes, v.dtype as string) ||
    !["physical", "logical", "processed", "unknown"].includes(
      v.layout as string,
    )
  )
    throw new UltrasoundError("unsupported");
  if (
    !Array.isArray(v.shape) ||
    v.shape.length < 1 ||
    v.shape.length > 8 ||
    !Array.isArray(v.axes) ||
    v.axes.length !== v.shape.length
  )
    throw new UltrasoundError("format");
  let size = ultrasoundDtypes[v.dtype as UltrasoundDtype];
  for (const d of v.shape) {
    if (
      !Number.isSafeInteger(d) ||
      d < 1 ||
      !Number.isSafeInteger((size *= d)) ||
      size > n
    )
      throw new UltrasoundError("bounds");
  }
  if (
    size !== n ||
    v.axes.some((a) => !text(a, 64)) ||
    new Set(v.axes).size !== v.axes.length ||
    !v.axes.includes("sample")
  )
    throw new UltrasoundError("format");
  const complex = v.dtype === "c64" || v.dtype === "c128",
    iq = v.axes.indexOf("iq");
  if (
    (v.kind === "rf" && (complex || iq !== -1)) ||
    (v.kind === "iq" && (complex ? iq !== -1 : iq === -1 || v.shape[iq] !== 2))
  )
    throw new UltrasoundError("format");
  if (
    (v.sampleRateHz !== undefined &&
      (typeof v.sampleRateHz !== "number" ||
        !Number.isFinite(v.sampleRateHz) ||
        v.sampleRateHz <= 0)) ||
    (v.unit !== undefined && !text(v.unit))
  )
    throw new UltrasoundError("format");
  if (
    !record(v.native) ||
    !record(v.native.context) ||
    !record(v.native.data_description) ||
    !Array.isArray(v.native.input_shape) ||
    typeof v.native.is_iq_data !== "boolean" ||
    !text(v.native.dtype)
  )
    throw new UltrasoundError("format");
  checkArrusMetadata(v.native);
  const shape = v.shape;
  if (
    v.native.input_shape.length !== shape.length ||
    v.native.input_shape.some((d, i) => d !== shape[i]) ||
    v.native.is_iq_data !== (v.kind === "iq")
  )
    throw new UltrasoundError("format");
  const expected: Record<string, string> = {
    i16: "<i2",
    u16: "<u2",
    f32: "<f4",
    f64: "<f8",
    c64: "<c8",
    c128: "<c16",
  };
  // Native dtype describes the source, before optional endian conversion; lengths/kind must match.
  if (
    ![
      expected[v.dtype as string],
      expected[v.dtype as string].replace("<", ">"),
      expected[v.dtype as string].replace("<", "="),
    ].includes(v.native.dtype as string)
  )
    throw new UltrasoundError("format");
  return v as unknown as UltrasoundHeader;
}
/** Decode owned copies of native JSON and little-endian C-order bytes. This validates the bridge envelope, not the entire vendor metadata or physical acquisition. */
export function decodeUltrasoundFrame(
  metadata: Uint8Array,
  samples: Uint8Array,
  options: UltrasoundLimits = {},
): UltrasoundFrame {
  const l = ultrasoundLimits(options);
  if (
    !(metadata instanceof Uint8Array) ||
    !(samples instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      (metadata.buffer instanceof SharedArrayBuffer ||
        samples.buffer instanceof SharedArrayBuffer))
  )
    throw new UltrasoundError("input");
  if (!samples.length || samples.length > l.maxSampleBytes)
    throw new UltrasoundError("bounds");
  return ownFrame(metadata.slice(), samples.slice(), l);
}
/** Internal stream path has already allocated exclusive owned buffers. */
export function ownFrame(
  metadata: Uint8Array,
  samples: Uint8Array,
  l: ReturnType<typeof ultrasoundLimits>,
): UltrasoundFrame {
  return assembledFrame(
    metadata,
    samples,
    checkedHeader(metadata, samples.length, l),
  );
}
export function checkedHeader(
  metadata: Uint8Array,
  n: number,
  l: ReturnType<typeof ultrasoundLimits>,
): UltrasoundHeader {
  return header(json(metadata, l), n);
}
export function assembledFrame(
  metadata: Uint8Array,
  samples: Uint8Array,
  h: UltrasoundHeader,
): UltrasoundFrame {
  const strides: number[] = [];
  let stride = 1;
  for (let i = h.shape.length - 1; i >= 0; i--) {
    strides[i] = stride;
    stride *= h.shape[i];
  }
  return Object.freeze({
    header: h,
    raw: Object.freeze({ metadata, samples }),
    strides: Object.freeze(strides),
  });
}
/** Serialize a checked bridge envelope. Native/sample bytes are not reformatted, normalized or calibrated. */
export function encodeUltrasoundFrame(
  frame: UltrasoundFrame,
  options: UltrasoundLimits = {},
): Uint8Array {
  const checked = decodeUltrasoundFrame(
      frame.raw.metadata,
      frame.raw.samples,
      options,
    ),
    m = checked.raw.metadata,
    s = checked.raw.samples,
    out = new Uint8Array(16 + m.length + s.length),
    v = new DataView(out.buffer);
  out.set(te.encode(ultrasoundMagic));
  v.setUint32(8, m.length, true);
  v.setUint32(12, s.length, true);
  out.set(m, 16);
  out.set(s, 16 + m.length);
  return out;
}
/** Owned scalar array in wire C order. Complex data returns interleaved real/imaginary scalars; an explicit iq axis remains an ordinary axis. No amplitude conversion or filtering. */
export function ultrasoundSamples(
  frame: UltrasoundFrame,
): Int16Array | Uint16Array | Float32Array | Float64Array {
  const dtype = frame.header.dtype,
    bytes = frame.raw.samples.slice(),
    width =
      dtype === "i16" || dtype === "u16"
        ? 2
        : dtype === "f32" || dtype === "c64"
          ? 4
          : 8;
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1)
    for (let i = 0; i < bytes.length; i += width)
      for (let j = 0; j < width / 2; j++) {
        const t = bytes[i + j];
        bytes[i + j] = bytes[i + width - 1 - j];
        bytes[i + width - 1 - j] = t;
      }
  return dtype === "i16"
    ? new Int16Array(bytes.buffer)
    : dtype === "u16"
      ? new Uint16Array(bytes.buffer)
      : width === 4
        ? new Float32Array(bytes.buffer)
        : new Float64Array(bytes.buffer);
}
