/** Independent read-only NIfTI-1/2 reader. No filesystem, decompressor, renderer or SDK imports. */
export class NiftiError extends Error {
  constructor(
    readonly code:
      | "input"
      | "header"
      | "datatype"
      | "bounds"
      | "extensions"
      | "unsupported"
      | "geometry"
      | "scaling"
      | "closed"
      | "busy"
      | "aborted"
      | "io"
      | "compression"
      | "timeout",
  ) {
    super(`NIfTI ${code}`);
    this.name = "NiftiError";
  }
}
function fail(code: NiftiError["code"]): never {
  throw new NiftiError(code);
}
/** Exact NIfTI datatype information. Complex values are interleaved real/imaginary, colors interleaved RGB(A). */
export interface NiftiDatatype {
  readonly code: number;
  readonly name: string;
  readonly bitpix: number;
  readonly components: 1 | 2 | 3 | 4;
  readonly componentBytes: number;
  readonly kind: "integer" | "float" | "complex" | "color";
}
const definitions = [
  [2, "uint8", 8, 1, 1, "integer"],
  [4, "int16", 16, 1, 2, "integer"],
  [8, "int32", 32, 1, 4, "integer"],
  [16, "float32", 32, 1, 4, "float"],
  [32, "complex64", 64, 2, 4, "complex"],
  [64, "float64", 64, 1, 8, "float"],
  [128, "rgb24", 24, 3, 1, "color"],
  [256, "int8", 8, 1, 1, "integer"],
  [512, "uint16", 16, 1, 2, "integer"],
  [768, "uint32", 32, 1, 4, "integer"],
  [1024, "int64", 64, 1, 8, "integer"],
  [1280, "uint64", 64, 1, 8, "integer"],
  [1536, "float128", 128, 1, 16, "float"],
  [1792, "complex128", 128, 2, 8, "complex"],
  [2048, "complex256", 256, 2, 16, "complex"],
  [2304, "rgba32", 32, 4, 1, "color"],
] as const;
export const niftiDatatypes: Readonly<Record<number, NiftiDatatype>> =
  Object.freeze(
    Object.fromEntries(
      definitions.map(
        ([code, name, bitpix, components, componentBytes, kind]) => [
          code,
          Object.freeze({
            code,
            name,
            bitpix,
            components,
            componentBytes,
            kind,
          }),
        ],
      ),
    ),
  );
export interface NiftiHeader {
  /** Owned exact 348/540 bytes, including unused fields. Never modified for normalization. */
  readonly raw: Uint8Array;
  readonly version: 1 | 2;
  readonly littleEndian: boolean;
  readonly storage: "single" | "pair";
  readonly datatype: NiftiDatatype;
  readonly bitpix: number;
  /** All eight native dim entries; NIfTI-2 int64 values remain bigint. */
  readonly dim: readonly bigint[];
  readonly shape: readonly bigint[];
  readonly voxelCount: bigint;
  readonly dataBytes: bigint;
  readonly dataOffset: bigint;
  readonly pixdim: readonly number[];
  readonly intent: {
    readonly code: number;
    readonly parameters: readonly number[];
    readonly name: string;
  };
  readonly scaling: { readonly slope: number; readonly intercept: number };
  readonly calibration: { readonly min: number; readonly max: number };
  readonly slice: {
    readonly start: bigint;
    readonly end: bigint;
    readonly code: number;
    readonly duration: number;
  };
  readonly timeOffset: number;
  /** Native unit bitmask; low 3 bits space, bits 3..5 time/frequency. No assumed seconds or mm. */
  readonly units: number;
  readonly dimInfo: number;
  readonly description: string;
  readonly auxiliaryFile: string;
  readonly qform: {
    readonly code: number;
    readonly quaternion: readonly number[];
    readonly offset: readonly number[];
    readonly qfac: number;
  };
  readonly sform: {
    readonly code: number;
    readonly rows: readonly (readonly number[])[];
  };
}
const tuple = (v: number[]) => Object.freeze(v);
const text = (b: Uint8Array, start: number, count: number) => {
  const bytes = b.subarray(start, start + count),
    end = bytes.indexOf(0);
  // One code point per byte; native bytes, including non-ASCII producer text, remain in raw.
  return String.fromCharCode(...bytes.subarray(0, end < 0 ? count : end));
};
/** Parse only the native header. Analyze 7.5 and obsolete packed-binary datatype 1 are deliberately rejected.
 * No voxel allocation or bigint-to-number narrowing occurs here. */
export function parseNiftiHeader(input: Uint8Array): NiftiHeader {
  if (!(input instanceof Uint8Array) || input.length < 4) fail("header");
  let view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let size = view.getInt32(0, true),
    littleEndian = true;
  if (size !== 348 && size !== 540) {
    size = view.getInt32(0, false);
    littleEndian = false;
  }
  if ((size !== 348 && size !== 540) || input.length < size) fail("header");
  const raw = new Uint8Array(input.subarray(0, size)),
    version = size === 348 ? 1 : 2;
  view = new DataView(raw.buffer);
  const le = littleEndian;
  const i16 = (o: number) => view.getInt16(o, le),
    i32 = (o: number) => view.getInt32(o, le);
  const i64 = (o: number) => view.getBigInt64(o, le);
  const real = (o: number) =>
    version === 1 ? view.getFloat32(o, le) : view.getFloat64(o, le);
  const reals = (o: number, n: number) =>
    tuple(
      Array.from({ length: n }, (_, i) =>
        real(o + i * (version === 1 ? 4 : 8)),
      ),
    );
  const magic = version === 1 ? 344 : 4,
    single = raw[magic + 1] === 43;
  const signature =
    version === 1
      ? [110, single ? 43 : 105, 49, 0]
      : [110, single ? 43 : 105, 50, 0, 13, 10, 26, 10];
  if (!signature.every((b, i) => raw[magic + i] === b)) fail("header");
  const dim = Object.freeze(
    Array.from({ length: 8 }, (_, i) =>
      version === 1 ? BigInt(i16(40 + 2 * i)) : i64(16 + 8 * i),
    ),
  );
  if (dim[0] < 1n || dim[0] > 7n) fail("header");
  const shape = Object.freeze(dim.slice(1, Number(dim[0]) + 1));
  if (shape.some((d) => d <= 0n)) fail("header");
  const datatype = niftiDatatypes[i16(version === 1 ? 70 : 12)],
    bitpix = i16(version === 1 ? 72 : 14);
  if (!datatype || datatype.bitpix !== bitpix) fail("datatype");
  const voxelCount = shape.reduce((a, b) => a * b, 1n),
    dataBytes = voxelCount * BigInt(bitpix / 8);
  const nativeOffset = version === 1 ? real(108) : i64(168);
  if (
    typeof nativeOffset === "number" &&
    (!Number.isSafeInteger(nativeOffset) || nativeOffset < 0)
  )
    fail("header");
  const dataOffset = BigInt(nativeOffset);
  if (dataOffset < 0n || (single && dataOffset < BigInt(size + 4)))
    fail("header");
  const pixdim = reals(version === 1 ? 76 : 104, 8);
  return Object.freeze({
    raw,
    version,
    littleEndian,
    storage: single ? "single" : "pair",
    datatype,
    bitpix,
    dim,
    shape,
    voxelCount,
    dataBytes,
    dataOffset,
    pixdim,
    intent: Object.freeze({
      code: version === 1 ? i16(68) : i32(504),
      parameters: reals(version === 1 ? 56 : 80, 3),
      name: text(raw, version === 1 ? 328 : 508, 16),
    }),
    scaling: Object.freeze({
      slope: real(version === 1 ? 112 : 176),
      intercept: real(version === 1 ? 116 : 184),
    }),
    calibration: Object.freeze({
      min: real(version === 1 ? 128 : 200),
      max: real(version === 1 ? 124 : 192),
    }),
    slice: Object.freeze({
      start: version === 1 ? BigInt(i16(74)) : i64(224),
      end: version === 1 ? BigInt(i16(120)) : i64(232),
      code: version === 1 ? raw[122] : i32(496),
      duration: real(version === 1 ? 132 : 208),
    }),
    timeOffset: real(version === 1 ? 136 : 216),
    units: version === 1 ? raw[123] : i32(500),
    dimInfo: raw[version === 1 ? 39 : 524],
    description: text(raw, version === 1 ? 148 : 240, 80),
    auxiliaryFile: text(raw, version === 1 ? 228 : 320, 24),
    qform: Object.freeze({
      code: version === 1 ? i16(252) : i32(344),
      quaternion: reals(version === 1 ? 256 : 352, 3),
      offset: reals(version === 1 ? 268 : 376, 3),
      qfac: pixdim[0],
    }),
    sform: Object.freeze({
      code: version === 1 ? i16(254) : i32(348),
      rows: Object.freeze(
        Array.from({ length: 3 }, (_, i) =>
          reals((version === 1 ? 280 : 400) + i * (version === 1 ? 16 : 32), 4),
        ),
      ),
    }),
  });
}
export interface NiftiExtension {
  readonly code: number;
  readonly size: number;
  /** Includes native padding; payload byte order is extension-specific. */ readonly raw: Uint8Array;
}
/** Host-owned random-access source. read must return exactly length bytes, honor cancellation, and never fetch beyond that range.
 * openNifti owns and closes the source, including initialization failure. No path/URL discovery. */
export interface NiftiSource {
  readonly size: number;
  read(
    offset: number,
    length: number,
    signal?: AbortSignal,
  ): Promise<Uint8Array>;
  close(): Promise<void>;
}
/** Browser File/Blob adapter, reading only requested slices. close releases this adapter's reference;
 * Blob.arrayBuffer itself is not cancellable, so an in-flight slice is fenced on return. Gzip is not inferred or inflated. */
export function niftiBlobSource(blob: Blob): NiftiSource {
  if (
    !blob ||
    !Number.isSafeInteger(blob.size) ||
    blob.size < 0 ||
    typeof blob.slice !== "function"
  )
    fail("input");
  let owned: Blob | undefined = blob;
  const size = blob.size;
  return Object.freeze({
    size,
    async read(offset: number, length: number, signal?: AbortSignal) {
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      if (
        !Number.isSafeInteger(offset) ||
        !Number.isSafeInteger(length) ||
        offset < 0 ||
        length < 0 ||
        offset > size - length
      )
        fail("bounds");
      const bytes = new Uint8Array(
        await owned.slice(offset, offset + length).arrayBuffer(),
      );
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      return bytes;
    },
    async close() {
      owned = undefined;
    },
  });
}
export interface NiftiOptions {
  readonly signal?: AbortSignal;
  /** Owned image source, explicitly required for ni1/ni2 pairs. */ readonly image?: NiftiSource;
  /** Default 8 MiB, maximum 64 MiB per raw voxel block. */ readonly maxReadBytes?: number;
  /** Header plus extensions/padding: default 1 MiB, maximum 16 MiB. */ readonly maxHeaderBytes?: number;
  /** Default 256, maximum 4096 opaque extension entries. */ readonly maxExtensions?: number;
}
export interface NiftiManifest {
  readonly format: "nifti";
  readonly header: NiftiHeader;
  readonly extensions: readonly NiftiExtension[];
  /** Exact owned header/extension/padding region. */ readonly headerBytes: Uint8Array;
  readonly imageSourceBytes: number;
  readonly maxReadBytes: number;
}
export interface NiftiRead {
  /** Linear voxel index, x varies fastest, then y,z,t and remaining dimensions. */ readonly start?: bigint;
  readonly count: number;
}
export interface NiftiBlock {
  readonly format: "nifti";
  readonly start: bigint;
  readonly count: number;
  readonly datatype: NiftiDatatype;
  readonly littleEndian: boolean;
  /** Owned exact stored bytes; no scaling, byte swapping or orientation change. */ readonly raw: Uint8Array;
}
export interface NiftiRecording {
  readonly manifest: NiftiManifest;
  readonly closed: boolean;
  readVoxels(request: NiftiRead): Promise<NiftiBlock>;
  close(): Promise<void>;
}
export function niftiLimit(
  v: number | undefined,
  def: number,
  max: number,
): number {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
function safe(v: bigint): number {
  if (v < 0n || v > BigInt(Number.MAX_SAFE_INTEGER)) fail("bounds");
  return Number(v);
}
/** Open bounded metadata only, then explicitly read voxel ranges. Source sizes/offsets must fit safe JS file positions; header dimensions remain exact bigint. */
export async function openNifti(
  source: NiftiSource,
  options: NiftiOptions = {},
): Promise<NiftiRecording> {
  const sources = [
    ...new Set([source, options.image].filter((s): s is NiftiSource => !!s)),
  ];
  let closed = false,
    busy = false,
    closing: Promise<void> | undefined;
  const close = () => {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", abort);
    return (closing = Promise.all(
      sources.map(async (s) => {
        await s.close();
      }),
    ).then(() => {}));
  };
  const abort = () => {
    void close().catch(() => {});
  };
  const check = () => {
    if (options.signal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  const read = async (s: NiftiSource, o: number, n: number) => {
    check();
    if (
      !Number.isSafeInteger(s.size) ||
      s.size < 0 ||
      o < 0 ||
      n < 0 ||
      o > s.size - n
    )
      fail("bounds");
    const b = await s.read(o, n, options.signal);
    check();
    if (!(b instanceof Uint8Array) || b.length !== n) fail("io");
    return new Uint8Array(b);
  };
  try {
    const maxReadBytes = niftiLimit(options.maxReadBytes, 8388608, 67108864),
      maxHeaderBytes = niftiLimit(options.maxHeaderBytes, 1048576, 16777216),
      maxExtensions = niftiLimit(options.maxExtensions, 256, 4096);
    if (
      !source ||
      typeof source.read !== "function" ||
      typeof source.close !== "function"
    )
      fail("input");
    options.signal?.addEventListener("abort", abort, { once: true });
    check();
    const prefix = await read(source, 0, 4),
      signature = new DataView(prefix.buffer);
    let headerSize = signature.getInt32(0, true);
    if (headerSize !== 348 && headerSize !== 540)
      headerSize = signature.getInt32(0, false);
    if (headerSize !== 348 && headerSize !== 540) fail("header");
    const header = parseNiftiHeader(await read(source, 0, headerSize));
    const image = header.storage === "single" ? source : options.image;
    if (
      !image ||
      (header.storage === "single" && options.image) ||
      !Number.isSafeInteger(image.size) ||
      image.size < 0
    )
      fail("input");
    const offset = safe(header.dataOffset),
      bytes = safe(header.dataBytes);
    if (offset > image.size - bytes) fail("bounds");
    const headerEnd = header.storage === "single" ? offset : source.size;
    if (headerEnd > maxHeaderBytes) fail("bounds");
    const headerBytes = await read(source, 0, headerEnd),
      extensions: NiftiExtension[] = [];
    const size = header.raw.length;
    if (headerEnd !== size && headerEnd < size + 4) fail("extensions");
    if (headerEnd >= size + 4 && headerBytes[size] !== 0) {
      if (
        headerBytes[size] !== 1 ||
        headerBytes[size + 1] ||
        headerBytes[size + 2] ||
        headerBytes[size + 3]
      )
        fail("extensions");
      const view = new DataView(headerBytes.buffer);
      let at = size + 4;
      while (at < headerEnd) {
        if (extensions.length >= maxExtensions || headerEnd - at < 8)
          fail("extensions");
        const length = view.getInt32(at, header.littleEndian),
          code = view.getInt32(at + 4, header.littleEndian);
        if (length < 16 || length % 16 || length > headerEnd - at || code < 0)
          fail("extensions");
        extensions.push(
          Object.freeze({
            code,
            size: length,
            raw: headerBytes.subarray(at + 8, at + length),
          }),
        );
        at += length;
      }
    } else if (
      headerEnd >= size + 4 &&
      (headerBytes[size + 1] || headerBytes[size + 2] || headerBytes[size + 3])
    )
      fail("extensions");
    const manifest: NiftiManifest = Object.freeze({
      format: "nifti",
      header,
      extensions: Object.freeze(extensions),
      headerBytes,
      imageSourceBytes: image.size,
      maxReadBytes,
    });
    return Object.freeze({
      manifest,
      get closed() {
        return closed;
      },
      close,
      async readVoxels(request: NiftiRead): Promise<NiftiBlock> {
        check();
        if (busy) fail("busy");
        const start = request?.start ?? 0n,
          count = request?.count;
        if (
          typeof start !== "bigint" ||
          start < 0n ||
          !Number.isSafeInteger(count) ||
          count < 0
        )
          fail("input");
        if (start + BigInt(count) > header.voxelCount) fail("bounds");
        const length = count * (header.bitpix / 8);
        if (!Number.isSafeInteger(length) || length > maxReadBytes)
          fail("bounds");
        busy = true;
        try {
          return Object.freeze({
            format: "nifti",
            start,
            count,
            datatype: header.datatype,
            littleEndian: header.littleEndian,
            raw: await read(
              image,
              offset + safe(start * BigInt(header.bitpix / 8)),
              length,
            ),
          });
        } finally {
          busy = false;
        }
      },
    });
  } catch (e) {
    await close().catch(() => {});
    throw e;
  }
}
export type NiftiValues =
  | {
      readonly type: "uint8";
      readonly values: Uint8Array;
      readonly components: 1;
    }
  | {
      readonly type: "rgb24";
      readonly values: Uint8Array;
      readonly components: 3;
    }
  | {
      readonly type: "rgba32";
      readonly values: Uint8Array;
      readonly components: 4;
    }
  | {
      readonly type: "int8";
      readonly values: Int8Array;
      readonly components: 1;
    }
  | {
      readonly type: "int16";
      readonly values: Int16Array;
      readonly components: 1;
    }
  | {
      readonly type: "uint16";
      readonly values: Uint16Array;
      readonly components: 1;
    }
  | {
      readonly type: "int32";
      readonly values: Int32Array;
      readonly components: 1;
    }
  | {
      readonly type: "uint32";
      readonly values: Uint32Array;
      readonly components: 1;
    }
  | {
      readonly type: "int64";
      readonly values: BigInt64Array;
      readonly components: 1;
    }
  | {
      readonly type: "uint64";
      readonly values: BigUint64Array;
      readonly components: 1;
    }
  | {
      readonly type: "float32";
      readonly values: Float32Array;
      readonly components: 1;
    }
  | {
      readonly type: "complex64";
      readonly values: Float32Array;
      readonly components: 2;
    }
  | {
      readonly type: "float64";
      readonly values: Float64Array;
      readonly components: 1;
    }
  | {
      readonly type: "complex128";
      readonly values: Float64Array;
      readonly components: 2;
    };
/** Explicit owned typed copy. Preserves integer precision, NaN bits and interleaved complex/color components.
 * float128/complex256 retain raw bytes and throw unsupported here; JS has no portable binary128 typed array. */
export function niftiValues(block: NiftiBlock): NiftiValues {
  const d = niftiDatatypes[block.datatype.code];
  if (
    !d ||
    !Number.isSafeInteger(block.count) ||
    block.count < 0 ||
    block.raw.length !== (block.count * d.bitpix) / 8
  )
    fail("input");
  if (d.componentBytes === 16) fail("unsupported");
  const bytes = new Uint8Array(block.raw),
    nativeLittle = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (d.componentBytes > 1 && nativeLittle !== block.littleEndian)
    for (let o = 0; o < bytes.length; o += d.componentBytes)
      for (let i = 0; i < d.componentBytes / 2; i++) {
        const j = o + d.componentBytes - 1 - i,
          t = bytes[o + i];
        bytes[o + i] = bytes[j];
        bytes[j] = t;
      }
  const ctors = {
    2: Uint8Array,
    4: Int16Array,
    8: Int32Array,
    16: Float32Array,
    32: Float32Array,
    64: Float64Array,
    128: Uint8Array,
    256: Int8Array,
    512: Uint16Array,
    768: Uint32Array,
    1024: BigInt64Array,
    1280: BigUint64Array,
    1792: Float64Array,
    2304: Uint8Array,
  };
  const C = ctors[d.code as keyof typeof ctors];
  if (!C) fail("unsupported");
  return {
    type: d.name,
    values: new C(bytes.buffer),
    components: d.components,
  } as NiftiValues;
}
/** Explicit numeric scaling, real/imaginary components separately. RGB(A), 64-bit integers and binary128 are not coerced.
 * A zero slope disables scaling (including intercept). Non-finite active coefficients throw instead of guessing. */
export function niftiScaledValues(
  block: NiftiBlock,
  header: NiftiHeader,
): Float64Array {
  if (
    header.datatype.code !== block.datatype.code ||
    header.littleEndian !== block.littleEndian
  )
    fail("input");
  if (
    block.datatype.kind === "color" ||
    [1024, 1280, 1536, 2048].includes(block.datatype.code)
  )
    fail("unsupported");
  const { slope, intercept } = header.scaling;
  if (!Number.isFinite(slope) || (slope !== 0 && !Number.isFinite(intercept)))
    fail("scaling");
  const native = niftiValues(block).values as Exclude<
    NiftiValues["values"],
    BigInt64Array | BigUint64Array
  >;
  return Float64Array.from(native, (v) =>
    slope === 0 ? v : v * slope + intercept,
  );
}
/** Row-major 4x4 voxel-index-to-native-world affine, explicitly selected. No preferred transform, flipping, resampling or unit conversion.
 * Invalid/non-finite geometry throws; unlike the reference helper, non-positive spacing is never replaced with 1. */
export function niftiAffine(
  header: NiftiHeader,
  form: "qform" | "sform",
): readonly number[] {
  if (form === "sform") {
    if (header.sform.code <= 0) fail("geometry");
    const m = [...header.sform.rows.flat(), 0, 0, 0, 1];
    if (!m.every(Number.isFinite)) fail("geometry");
    return Object.freeze(m);
  }
  if (form !== "qform" || header.qform.code <= 0) fail("geometry");
  let [b, c, d] = header.qform.quaternion;
  const [x, y, z] = header.qform.offset,
    [, dx, dy, dz] = header.pixdim;
  if (
    ![b, c, d, x, y, z, dx, dy, dz, header.qform.qfac].every(Number.isFinite) ||
    dx <= 0 ||
    dy <= 0 ||
    dz <= 0
  )
    fail("geometry");
  let a = 1 - (b * b + c * c + d * d);
  if (a < 1e-7) {
    const n = Math.hypot(b, c, d);
    if (!Number.isFinite(n) || n === 0) fail("geometry");
    b /= n;
    c /= n;
    d /= n;
    a = 0;
  } else a = Math.sqrt(a);
  const zz = dz * (header.qform.qfac < 0 ? -1 : 1);
  return Object.freeze([
    (a * a + b * b - c * c - d * d) * dx,
    2 * (b * c - a * d) * dy,
    2 * (b * d + a * c) * zz,
    x,
    2 * (b * c + a * d) * dx,
    (a * a + c * c - b * b - d * d) * dy,
    2 * (c * d - a * b) * zz,
    y,
    2 * (b * d - a * c) * dx,
    2 * (c * d + a * b) * dy,
    (a * a + d * d - c * c - b * b) * zz,
    z,
    0,
    0,
    0,
    1,
  ]);
}
/** Exact x-fastest linear voxel index; one bigint coordinate per active dimension. */
export function niftiVoxelIndex(
  header: NiftiHeader,
  indices: readonly bigint[],
): bigint {
  if (indices.length !== header.shape.length) fail("input");
  let n = 0n,
    stride = 1n;
  for (let i = 0; i < indices.length; i++) {
    const p = indices[i],
      d = header.shape[i];
    if (typeof p !== "bigint" || p < 0n || p >= d) fail("bounds");
    n += p * stride;
    stride *= d;
  }
  return n;
}
