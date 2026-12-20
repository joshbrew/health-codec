export type OpenIgtLinkErrorCode =
  | "input"
  | "format"
  | "unsupported"
  | "capacity"
  | "checksum"
  | "truncated"
  | "failed"
  | "closed"
  | "busy"
  | "aborted"
  | "deadline"
  | "transport";
export class OpenIgtLinkError extends Error {
  /** Native connector setup may attach cleanup confirmation;pure byte decoding performs no cleanup. */
  declare readonly closeResult?: { readonly forced: boolean };
  constructor(readonly code: OpenIgtLinkErrorCode) {
    super(`OpenIGTLink ${code}`);
    this.name = "OpenIgtLinkError";
  }
}
export interface OpenIgtLinkOptions {
  /** Default64MiB,0–256MiB. Body length is checked as uint64 before allocation. */ readonly maxBodyBytes?: number;
  /** Default1MiB,1byte–16MiB. */ readonly maxChunkBytes?: number;
  /** Default64,1–4096. Earlier completed messages survive a later fatal error. */ readonly maxMessagesPerPush?: number;
  /** Default256,0–4096; header-v2 metadata index budget. */ readonly maxMetadataEntries?: number;
  /** Default1MiB,0–16MiB; metadata header plus key/value bytes. */ readonly maxMetadataBytes?: number;
}
export interface OpenIgtHeader {
  /** Header1 belongs to protocol1/2; header2 adds protocol3 extended header/metadata. */ readonly version:
    1 | 2;
  readonly type: string;
  readonly deviceName: string;
  /** Exact wire timestamp. Zero means unused; no host/measurement clock synchronization is asserted. */
  readonly timestamp: Readonly<{
    raw: bigint;
    seconds: number;
    fraction: number;
    used: boolean;
  }>;
  readonly bodyBytes: number;
  readonly crc64: bigint;
}
export interface OpenIgtMetadata {
  readonly key: string;
  readonly encoding: number;
  /** Exact native key/value byte views into the owned raw message. No implicit text decoding or duplicate-key collapse. */
  readonly keyBytes: Uint8Array;
  readonly valueBytes: Uint8Array;
}
export interface OpenIgtExtendedHeader {
  readonly size: number;
  readonly metadataHeaderBytes: number;
  readonly metadataBytes: number;
  readonly messageId: number;
  readonly raw: Uint8Array;
  readonly metadataHeader: Uint8Array;
  readonly metadata: readonly OpenIgtMetadata[];
}
export interface OpenIgtEnvelope {
  readonly header: OpenIgtHeader;
  readonly extended: OpenIgtExtendedHeader | null;
  /** One owned complete wire message; body/content/pixel/metadata bytes share its storage. */ readonly raw: Uint8Array;
  readonly body: Uint8Array;
  readonly content: Uint8Array;
}
export type OpenIgtTriple = readonly [number, number, number];
export type OpenIgtScalarType = 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11;
export type OpenIgtPixelValues =
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array;
export interface OpenIgtImage extends OpenIgtEnvelope {
  readonly kind: "image";
  readonly imageVersion: 1;
  readonly components: number;
  readonly scalarType: OpenIgtScalarType;
  readonly scalarName:
    | "int8"
    | "uint8"
    | "int16"
    | "uint16"
    | "int32"
    | "uint32"
    | "float32"
    | "float64";
  readonly endian: "big" | "little";
  readonly coordinateSystem: "RAS" | "LPS";
  readonly size: OpenIgtTriple;
  /** Exact12 network-order float32 values,exposed in wire order: three axis triplets then position. No voxel-origin/center conversion,axis normalization or registration. */ readonly matrixColumnTriplets: Float32Array;
  readonly subvolume: Readonly<{ offset: OpenIgtTriple; size: OpenIgtTriple }>;
  /** Components fully interleaved; no RGB/complex/magnitude assumption. Subvolume only,not an assembled volume. */ readonly pixelBytes: Uint8Array;
  readonly valueCount: number;
}
export interface OpenIgtTransform extends OpenIgtEnvelope {
  readonly kind: "transform";
  /** Exact upper3x4 matrix in column-triplet order. The body supplies no RAS/LPS flag or source/target frame identity; do not infer them from a name. */ readonly matrixColumnTriplets: Float32Array;
}
export interface OpenIgtUnknown extends OpenIgtEnvelope {
  readonly kind: "unknown";
}
export type OpenIgtMessage = OpenIgtImage | OpenIgtTransform | OpenIgtUnknown;
export type OpenIgtBatch =
  | {
      readonly status: "ok";
      readonly messages: readonly OpenIgtMessage[];
      readonly pendingBytes: number;
    }
  | {
      readonly status: "error";
      readonly messages: readonly OpenIgtMessage[];
      readonly pendingBytes: 0;
      readonly error: OpenIgtLinkErrorCode;
    };
const integer = (v: number, min: number, max: number) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new OpenIgtLinkError("input");
  return v;
};
const view = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
function bytes(input: Uint8Array, max: number) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new OpenIgtLinkError("input");
  if (input.length > max) throw new OpenIgtLinkError("capacity");
  return input;
}
function limits(o: OpenIgtLinkOptions) {
  return {
    body: integer(o.maxBodyBytes ?? 64 * 1024 ** 2, 0, 256 * 1024 ** 2),
    chunk: integer(o.maxChunkBytes ?? 1024 ** 2, 1, 16 * 1024 ** 2),
    messages: integer(o.maxMessagesPerPush ?? 64, 1, 4096),
    entries: integer(o.maxMetadataEntries ?? 256, 0, 4096),
    metadata: integer(o.maxMetadataBytes ?? 1024 ** 2, 0, 16 * 1024 ** 2),
  };
}
type Limits = ReturnType<typeof limits>;
let crcTable: Uint32Array | undefined;
/** CRC64/ECMA-182,init0/non-reflected/xor-out0. Two32-bit lanes avoid per-byte BigInt allocation. The 2KiB table is built once on demand. */
export function openIgtCrc64(input: Uint8Array): bigint {
  bytes(input, 256 * 1024 ** 2);
  if (!crcTable) {
    crcTable = new Uint32Array(512);
    for (let i = 0; i < 256; i++) {
      let h = i << 24,
        l = 0;
      for (let bit = 0; bit < 8; bit++) {
        const top = h >>> 31;
        h = (h << 1) | (l >>> 31);
        l <<= 1;
        if (top) {
          h ^= 0x42f0e1eb;
          l ^= 0xa9ea3693;
        }
      }
      crcTable[i * 2] = h;
      crcTable[i * 2 + 1] = l;
    }
  }
  let h = 0,
    l = 0;
  for (let i = 0; i < input.length; i++) {
    const j = ((h >>> 24) ^ input[i]) * 2;
    h = ((h << 8) | (l >>> 24)) ^ crcTable[j];
    l = (l << 8) ^ crcTable[j + 1];
  }
  return (BigInt(h >>> 0) << 32n) | BigInt(l >>> 0);
}
function ascii(input: Uint8Array, padded: boolean): string {
  let text = "",
    end = false;
  for (const b of input) {
    if (padded && b === 0) {
      end = true;
      continue;
    }
    if (end || b < 32 || b > 126) throw new OpenIgtLinkError("format");
    text += String.fromCharCode(b);
  }
  return text;
}
function header(raw: Uint8Array, l: Limits): OpenIgtHeader {
  if (raw.length < 58) throw new OpenIgtLinkError("truncated");
  const v = view(raw),
    version = v.getUint16(0),
    size = v.getBigUint64(42),
    timestamp = v.getBigUint64(34);
  if (version !== 1 && version !== 2) throw new OpenIgtLinkError("unsupported");
  if (size > BigInt(l.body)) throw new OpenIgtLinkError("capacity");
  const type = ascii(raw.subarray(2, 14), true);
  if (!type) throw new OpenIgtLinkError("format");
  return Object.freeze({
    version,
    type,
    deviceName: ascii(raw.subarray(14, 34), true),
    timestamp: Object.freeze({
      raw: timestamp,
      seconds: v.getUint32(34),
      fraction: v.getUint32(38),
      used: timestamp !== 0n,
    }),
    bodyBytes: Number(size),
    crc64: v.getBigUint64(50),
  });
}
function floats(content: Uint8Array, offset: number) {
  const v = view(content),
    out = new Float32Array(12);
  for (let i = 0; i < 12; i++) out[i] = v.getFloat32(offset + i * 4);
  return out;
}
function triple(v: DataView, offset: number): OpenIgtTriple {
  return Object.freeze([
    v.getUint16(offset),
    v.getUint16(offset + 2),
    v.getUint16(offset + 4),
  ]) as OpenIgtTriple;
}
const scalars = {
  2: ["int8", 1],
  3: ["uint8", 1],
  4: ["int16", 2],
  5: ["uint16", 2],
  6: ["int32", 4],
  7: ["uint32", 4],
  10: ["float32", 4],
  11: ["float64", 8],
} as const;
const pixelConstructors = {
  2: Int8Array,
  3: Uint8Array,
  4: Int16Array,
  5: Uint16Array,
  6: Int32Array,
  7: Uint32Array,
  10: Float32Array,
  11: Float64Array,
};
const nativeLittle = new Uint8Array(Uint16Array.of(1).buffer)[0] === 1;
function unpack(
  raw: Uint8Array,
  l: Limits,
  h = header(raw, l),
): OpenIgtMessage {
  if (raw.length !== 58 + h.bodyBytes)
    throw new OpenIgtLinkError(
      raw.length < 58 + h.bodyBytes ? "truncated" : "format",
    );
  const body = raw.subarray(58);
  if (openIgtCrc64(body) !== h.crc64) throw new OpenIgtLinkError("checksum");
  let content = body,
    extended: OpenIgtExtendedHeader | null = null;
  if (h.version === 2) {
    if (body.length < 12) throw new OpenIgtLinkError("format");
    const v = view(body),
      size = v.getUint16(0),
      mh = v.getUint16(2),
      md = v.getUint32(4),
      id = v.getUint32(8);
    if (
      size < 12 ||
      size > body.length ||
      mh < 2 ||
      size + mh + md > body.length
    )
      throw new OpenIgtLinkError("format");
    if (mh + md > l.metadata) throw new OpenIgtLinkError("capacity");
    const start = body.length - mh - md,
      count = v.getUint16(start);
    if (count > l.entries) throw new OpenIgtLinkError("capacity");
    if (mh !== 2 + count * 8) throw new OpenIgtLinkError("format");
    const metadata: OpenIgtMetadata[] = [];
    let cursor = start + mh;
    for (let i = 0; i < count; i++) {
      const p = start + 2 + i * 8,
        keySize = v.getUint16(p),
        encoding = v.getUint16(p + 2),
        valueSize = v.getUint32(p + 4);
      if (cursor + keySize + valueSize > body.length)
        throw new OpenIgtLinkError("format");
      const keyBytes = body.subarray(cursor, cursor + keySize),
        valueBytes = body.subarray(
          cursor + keySize,
          cursor + keySize + valueSize,
        );
      metadata.push(
        Object.freeze({
          key: ascii(keyBytes, false),
          encoding,
          keyBytes,
          valueBytes,
        }),
      );
      cursor += keySize + valueSize;
    }
    if (cursor !== body.length) throw new OpenIgtLinkError("format");
    content = body.subarray(size, start);
    extended = Object.freeze({
      size,
      metadataHeaderBytes: mh,
      metadataBytes: md,
      messageId: id,
      raw: body.subarray(0, size),
      metadataHeader: body.subarray(start, start + mh),
      metadata: Object.freeze(metadata),
    });
  }
  const envelope = { header: h, raw, body, content, extended };
  if (h.type === "TRANSFORM") {
    if (content.length !== 48) throw new OpenIgtLinkError("format");
    return Object.freeze({
      ...envelope,
      kind: "transform",
      matrixColumnTriplets: floats(content, 0),
    });
  }
  if (h.type !== "IMAGE")
    return Object.freeze({ ...envelope, kind: "unknown" });
  if (content.length < 72) throw new OpenIgtLinkError("truncated");
  const v = view(content),
    imageVersion = v.getUint16(0),
    components = v.getUint8(2),
    scalar = v.getUint8(3),
    endian = v.getUint8(4),
    coord = v.getUint8(5);
  if (imageVersion !== 1 || !Object.hasOwn(scalars, scalar))
    throw new OpenIgtLinkError("unsupported");
  if (!components || ![1, 2].includes(endian) || ![1, 2].includes(coord))
    throw new OpenIgtLinkError("format");
  const size = triple(v, 6),
    offset = triple(v, 60),
    subsize = triple(v, 66),
    info = scalars[scalar as OpenIgtScalarType];
  if (
    size.some((n) => !n) ||
    subsize.some((n, i) => !n || offset[i] + n > size[i])
  )
    throw new OpenIgtLinkError("format");
  const count =
      BigInt(subsize[0]) *
      BigInt(subsize[1]) *
      BigInt(subsize[2]) *
      BigInt(components),
    length = count * BigInt(info[1]);
  if (length !== BigInt(content.length - 72))
    throw new OpenIgtLinkError("format");
  return Object.freeze({
    ...envelope,
    kind: "image",
    imageVersion,
    components,
    scalarType: scalar as OpenIgtScalarType,
    scalarName: info[0],
    endian: endian === 1 ? "big" : "little",
    coordinateSystem: coord === 1 ? "RAS" : "LPS",
    size,
    matrixColumnTriplets: floats(content, 12),
    subvolume: Object.freeze({ offset, size: subsize }),
    pixelBytes: content.subarray(72),
    valueCount: Number(count),
  });
}
/** Decode exactly one owned CRC-verified message. Input visible bytes are copied once; no scanner connection,modality inference,pixel conversion or volume assembly. */
export function decodeOpenIgtLink(
  input: Uint8Array,
  options: OpenIgtLinkOptions = {},
): OpenIgtMessage {
  const l = limits(options);
  bytes(input, l.body + 58);
  return unpack(new Uint8Array(input), l);
}
/** Explicit optional pixel conversion to a new native-order typed array. All components stay interleaved; raw pixelBytes remain unchanged. No rescaling,color conversion,complex interpretation or coordinate transform. */
export function openIgtPixelValues(image: OpenIgtImage): OpenIgtPixelValues {
  if (image?.kind !== "image" || !Object.hasOwn(scalars, image.scalarType))
    throw new OpenIgtLinkError("input");
  const C = pixelConstructors[image.scalarType],
    width = C.BYTES_PER_ELEMENT;
  bytes(image.pixelBytes, 256 * 1024 ** 2);
  if (
    !Number.isSafeInteger(image.valueCount) ||
    image.valueCount < 0 ||
    image.valueCount * width !== image.pixelBytes.length ||
    !["big", "little"].includes(image.endian)
  )
    throw new OpenIgtLinkError("input");
  const values = new C(image.valueCount),
    little = image.endian === "little";
  // On matching endianness,one bulk byte copy preserves exceptional floats and avoids per-value JS work.
  if (width === 1 || nativeLittle === little)
    new Uint8Array(values.buffer).set(image.pixelBytes);
  else {
    const target = new Uint8Array(values.buffer);
    for (let offset = 0; offset < image.pixelBytes.length; offset += width)
      for (let j = 0; j < width; j++)
        target[offset + j] = image.pixelBytes[offset + width - 1 - j];
  }
  return values;
}
/** One decoder per ordered byte stream. Exact frame allocation after the bounded58-byte header; completed buffers are handed off,not repeatedly concatenated/copied. Fatal errors latch until reset. */
export function createOpenIgtLinkDecoder(options: OpenIgtLinkOptions = {}) {
  const l = limits(options);
  let buffer = new Uint8Array(58),
    length = 0,
    target = 58,
    h: OpenIgtHeader | undefined,
    failed = false;
  const reset = () => {
    buffer = new Uint8Array(58);
    length = 0;
    target = 58;
    h = undefined;
    failed = false;
  };
  const error = (
    code: OpenIgtLinkErrorCode,
    messages: OpenIgtMessage[],
  ): OpenIgtBatch => {
    reset();
    failed = true;
    return Object.freeze({
      status: "error",
      error: code,
      messages: Object.freeze(messages),
      pendingBytes: 0,
    });
  };
  return Object.freeze({
    push(input: Uint8Array): OpenIgtBatch {
      const messages: OpenIgtMessage[] = [];
      if (failed) return error("failed", messages);
      try {
        bytes(input, l.chunk);
        let cursor = 0;
        while (cursor < input.length) {
          if (messages.length >= l.messages) return error("capacity", messages);
          const take = Math.min(target - length, input.length - cursor);
          buffer.set(input.subarray(cursor, cursor + take), length);
          length += take;
          cursor += take;
          if (length !== target) continue;
          if (!h) {
            h = header(buffer, l);
            target = 58 + h.bodyBytes;
            if (target > 58) {
              const next = new Uint8Array(target);
              next.set(buffer);
              buffer = next;
              continue;
            }
          }
          messages.push(unpack(buffer, l, h));
          buffer = new Uint8Array(58);
          length = 0;
          target = 58;
          h = undefined;
        }
        return Object.freeze({
          status: "ok",
          messages: Object.freeze(messages),
          pendingBytes: length,
        });
      } catch (e) {
        return error(
          e instanceof OpenIgtLinkError ? e.code : "format",
          messages,
        );
      }
    },
    finish(): OpenIgtBatch {
      return failed
        ? error("failed", [])
        : length
          ? error("truncated", [])
          : Object.freeze({
              status: "ok",
              messages: Object.freeze([]),
              pendingBytes: 0,
            });
    },
    reset,
    stats() {
      return Object.freeze({
        pendingBytes: length,
        capacityBytes: buffer.length,
        expectedBytes: target,
        failed,
      });
    },
  });
}
