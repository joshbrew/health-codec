import { IsmrmrdError } from "./types.js";
import type {
  IsmrmrdOptions,
  IsmrmrdMessage,
  IsmrmrdAcquisitionHeader,
  IsmrmrdImageHeader,
  IsmrmrdWaveformHeader,
  IsmrmrdAcquisition,
  IsmrmrdImage,
  IsmrmrdWaveform,
  IsmrmrdNDArray,
  IsmrmrdText,
  IsmrmrdValues,
} from "./types.js";
export function fail(code: IsmrmrdError["code"]): never {
  throw new IsmrmrdError(code);
}
export function bound(v: number | undefined, def: number, max: number) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
export function settings(o: IsmrmrdOptions = {}) {
  if (
    (o.byteOrder !== undefined && !["little", "big"].includes(o.byteOrder)) ||
    (o.sizeTBytes !== undefined && o.sizeTBytes !== 4 && o.sizeTBytes !== 8) ||
    (o.allowEof !== undefined && typeof o.allowEof !== "boolean")
  )
    fail("input");
  return Object.freeze({
    littleEndian: o.byteOrder !== "big",
    sizeTBytes: o.sizeTBytes ?? 8,
    maxMessageBytes: bound(o.maxMessageBytes, 67108864, 268435456),
    maxMetadataBytes: bound(o.maxMetadataBytes, 1048576, 16777216),
    maxChunkBytes: bound(o.maxChunkBytes, 65536, 16777216),
    maxDimensions: bound(o.maxDimensions, 16, 64),
    allowEof: o.allowEof ?? false,
  });
}
export type Settings = ReturnType<typeof settings>;
function fields(bytes: Uint8Array, size: number, le: boolean) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== size) fail("message");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (d.getUint16(0, le) !== 1) fail("version");
  const u16 = (o: number) => d.getUint16(o, le),
    u32 = (o: number) => d.getUint32(o, le),
    i32 = (o: number) => d.getInt32(o, le),
    f32 = (o: number) => d.getFloat32(o, le),
    u64 = (o: number) => d.getBigUint64(o, le);
  const array = (
    at: number,
    n: number,
    step: number,
    read: (o: number) => number,
  ) => Object.freeze(Array.from({ length: n }, (_, i) => read(at + i * step)));
  return { u16, u32, i32, f32, u64, array };
}
/** Native340-byte packed header; values retained even if acquisition geometry/counters need producer-specific validation. */
export function parseIsmrmrdAcquisitionHeader(
  bytes: Uint8Array,
  littleEndian = true,
): IsmrmrdAcquisitionHeader {
  const { u16, u32, i32, f32, u64, array } = fields(bytes, 340, littleEndian);
  return Object.freeze({
    version: 1,
    flags: u64(2),
    measurement_uid: u32(10),
    scan_counter: u32(14),
    acquisition_time_stamp: u32(18),
    physiology_time_stamp: array(22, 3, 4, u32),
    number_of_samples: u16(34),
    available_channels: u16(36),
    active_channels: u16(38),
    channel_mask: Object.freeze(
      Array.from({ length: 16 }, (_, i) => u64(40 + 8 * i)),
    ),
    discard_pre: u16(168),
    discard_post: u16(170),
    center_sample: u16(172),
    encoding_space_ref: u16(174),
    trajectory_dimensions: u16(176),
    sample_time_us: f32(178),
    position: array(182, 3, 4, f32),
    read_dir: array(194, 3, 4, f32),
    phase_dir: array(206, 3, 4, f32),
    slice_dir: array(218, 3, 4, f32),
    patient_table_position: array(230, 3, 4, f32),
    idx: Object.freeze({
      kspace_encode_step_1: u16(242),
      kspace_encode_step_2: u16(244),
      average: u16(246),
      slice: u16(248),
      contrast: u16(250),
      phase: u16(252),
      repetition: u16(254),
      set: u16(256),
      segment: u16(258),
      user: array(260, 8, 2, u16),
    }),
    user_int: array(276, 8, 4, i32),
    user_float: array(308, 8, 4, f32),
  });
}
/** Native198-byte packed image header; directions/positions are not converted to a voxel affine. */
export function parseIsmrmrdImageHeader(
  bytes: Uint8Array,
  littleEndian = true,
): IsmrmrdImageHeader {
  const { u16, u32, i32, f32, u64, array } = fields(bytes, 198, littleEndian),
    data_type = datatype(u16(2));
  return Object.freeze({
    version: 1,
    data_type,
    flags: u64(4),
    measurement_uid: u32(12),
    matrix_size: array(16, 3, 2, u16),
    field_of_view: array(22, 3, 4, f32),
    channels: u16(34),
    position: array(36, 3, 4, f32),
    read_dir: array(48, 3, 4, f32),
    phase_dir: array(60, 3, 4, f32),
    slice_dir: array(72, 3, 4, f32),
    patient_table_position: array(84, 3, 4, f32),
    average: u16(96),
    slice: u16(98),
    contrast: u16(100),
    phase: u16(102),
    repetition: u16(104),
    set: u16(106),
    acquisition_time_stamp: u32(108),
    physiology_time_stamp: array(112, 3, 4, u32),
    image_type: u16(124),
    image_index: u16(126),
    image_series_index: u16(128),
    user_int: array(130, 8, 4, i32),
    user_float: array(162, 8, 4, f32),
    attribute_string_len: u32(194),
  });
}
/** Native40-byte waveform header,including alignment gaps before flags and after waveform_id. */
export function parseIsmrmrdWaveformHeader(
  bytes: Uint8Array,
  littleEndian = true,
): IsmrmrdWaveformHeader {
  const { u16, u32, f32, u64 } = fields(bytes, 40, littleEndian);
  return Object.freeze({
    version: 1,
    flags: u64(8),
    measurement_uid: u32(16),
    scan_counter: u32(20),
    time_stamp: u32(24),
    number_of_samples: u16(28),
    channels: u16(30),
    sample_time_us: f32(32),
    waveform_id: u16(36),
  });
}
function datatype(code: number): IsmrmrdImageHeader["data_type"] {
  if (code < 1 || code > 8 || !Number.isInteger(code)) fail("datatype");
  return code as IsmrmrdImageHeader["data_type"];
}
const widths = [0, 2, 2, 4, 4, 4, 8, 8, 16];
function checked(n: bigint, max: number) {
  if (n < 0n || n > BigInt(max)) fail("bounds");
  return Number(n);
}
/** Internal progressive framing plan: only bounded native prefixes are required before payload allocation. */
export function plan(
  bytes: Uint8Array,
  s: Settings,
): { prefix: number; total?: number } {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    le = s.littleEndian;
  if (bytes.length < 2) return { prefix: 2 };
  const id = d.getUint16(0, le);
  if (id === 4) return { prefix: 2, total: 2 };
  if (id === 1) {
    if (1026 > s.maxMessageBytes || 1024 > s.maxMetadataBytes) fail("bounds");
    return { prefix: 2, total: 1026 };
  }
  if (id === 2 || id === 3 || id === 5) {
    if (bytes.length < 6) return { prefix: 6 };
    const len = d.getUint32(2, le);
    checked(BigInt(len), s.maxMetadataBytes);
    return { prefix: 6, total: checked(6n + BigInt(len), s.maxMessageBytes) };
  }
  if (id === 1008) {
    if (bytes.length < 342) return { prefix: 342 };
    if (d.getUint16(2, le) !== 1) fail("version");
    const flags = d.getBigUint64(4, le),
      samples = d.getUint16(36, le),
      trajectory = d.getUint16(178, le),
      channels = d.getUint16(40, le);
    // Compression flags require an explicit profile; ordinary serialized float arrays cannot establish that format.
    if (flags & (15n << 52n)) fail("unsupported");
    const payload =
      BigInt(samples) * (BigInt(trajectory) * 4n + BigInt(channels) * 8n);
    return { prefix: 342, total: checked(342n + payload, s.maxMessageBytes) };
  }
  if (id === 1022) {
    if (bytes.length < 208) return { prefix: 208 };
    if (d.getUint16(2, le) !== 1) fail("version");
    const code = datatype(d.getUint16(4, le)),
      len = d.getBigUint64(200, le);
    checked(len, s.maxMetadataBytes);
    if (len !== BigInt(d.getUint32(196, le))) fail("message");
    const pixels =
      BigInt(d.getUint16(18, le)) *
      BigInt(d.getUint16(20, le)) *
      BigInt(d.getUint16(22, le)) *
      BigInt(d.getUint16(36, le));
    return {
      prefix: 208,
      total: checked(
        208n + len + pixels * BigInt(widths[code]),
        s.maxMessageBytes,
      ),
    };
  }
  if (id === 1026) {
    if (bytes.length < 42) return { prefix: 42 };
    if (d.getUint16(2, le) !== 1) fail("version");
    return {
      prefix: 42,
      total: checked(
        42n + BigInt(d.getUint16(30, le)) * BigInt(d.getUint16(32, le)) * 4n,
        s.maxMessageBytes,
      ),
    };
  }
  if (id === 1030) {
    if (bytes.length < 8) return { prefix: 8 };
    const dt = datatype(d.getUint16(2, le)),
      version = d.getUint16(4, le),
      rank = d.getUint16(6, le);
    if (version !== 0 && version !== 1) fail("version");
    if (rank > s.maxDimensions) fail("bounds");
    const end = 8 + rank * s.sizeTBytes;
    if (bytes.length < end) return { prefix: end };
    let elements = 1n;
    for (let i = 0; i < rank; i++)
      elements *=
        s.sizeTBytes === 8
          ? d.getBigUint64(8 + i * 8, le)
          : BigInt(d.getUint32(8 + i * 4, le));
    return {
      prefix: end,
      total: checked(
        BigInt(end) + elements * BigInt(widths[dt]),
        s.maxMessageBytes,
      ),
    };
  }
  // Unknown IDs have no generic payload length, so skipping/resynchronization is unsafe.
  fail("message");
}
/** Decode one exact established-protocol message; input is copied,including Node Buffer slices. No command/XML execution. */
export function decodeIsmrmrdMessage(
  input: Uint8Array,
  options: IsmrmrdOptions = {},
): IsmrmrdMessage {
  const s = settings(options);
  if (!(input instanceof Uint8Array)) fail("input");
  if (input.length > s.maxMessageBytes) fail("bounds");
  return decodeOwned(new Uint8Array(input), s);
}
export function decodeOwned(raw: Uint8Array, s: Settings): IsmrmrdMessage {
  const p = plan(raw, s);
  if (p.total === undefined || raw.length !== p.total) fail("truncated");
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    id = d.getUint16(0, s.littleEndian),
    base = { format: "ismrmrd" as const, littleEndian: s.littleEndian, raw };
  if (id === 4) return Object.freeze({ ...base, kind: "close", id });
  if (id === 1 || id === 2 || id === 3 || id === 5) {
    const kinds = {
      1: "config-file",
      2: "config-text",
      3: "header",
      5: "text",
    } as const;
    return Object.freeze({
      ...base,
      id,
      kind: kinds[id],
      textBytes: raw.subarray(id === 1 ? 2 : 6),
    }) as IsmrmrdText;
  }
  if (id === 1008) {
    const headerRaw = raw.subarray(2, 342),
      header = parseIsmrmrdAcquisitionHeader(headerRaw, s.littleEndian),
      end = 342 + header.number_of_samples * header.trajectory_dimensions * 4;
    return Object.freeze({
      ...base,
      kind: "acquisition",
      id,
      headerRaw,
      header,
      trajectory: raw.subarray(342, end),
      data: raw.subarray(end),
    });
  }
  if (id === 1022) {
    const headerRaw = raw.subarray(2, 200),
      header = parseIsmrmrdImageHeader(headerRaw, s.littleEndian),
      attributeLength = d.getBigUint64(200, s.littleEndian),
      end = 208 + Number(attributeLength);
    return Object.freeze({
      ...base,
      kind: "image",
      id,
      headerRaw,
      header,
      attributeLength,
      attributes: raw.subarray(208, end),
      data: raw.subarray(end),
    });
  }
  if (id === 1026) {
    const headerRaw = raw.subarray(2, 42);
    return Object.freeze({
      ...base,
      kind: "waveform",
      id,
      headerRaw,
      header: parseIsmrmrdWaveformHeader(headerRaw, s.littleEndian),
      data: raw.subarray(42),
    });
  }
  const rank = d.getUint16(6, s.littleEndian),
    dimensions = Object.freeze(
      Array.from({ length: rank }, (_, i) =>
        s.sizeTBytes === 8
          ? d.getBigUint64(8 + i * 8, s.littleEndian)
          : BigInt(d.getUint32(8 + i * 4, s.littleEndian)),
      ),
    );
  return Object.freeze({
    ...base,
    kind: "ndarray",
    id: 1030,
    version: d.getUint16(4, s.littleEndian) as 0 | 1,
    data_type: datatype(d.getUint16(2, s.littleEndian)),
    dimensions,
    sizeTBytes: s.sizeTBytes,
    data: raw.subarray(8 + rank * s.sizeTBytes),
  });
}
/** Exact 1-based bit positions from the native enums,including position64. No 32-bit JS bitmask narrowing. */
export function ismrmrdFlag(flags: bigint, position: number): boolean {
  if (
    typeof flags !== "bigint" ||
    flags < 0n ||
    flags > 0xffffffffffffffffn ||
    !Number.isInteger(position) ||
    position < 1 ||
    position > 64
  )
    fail("input");
  return !!(flags & (1n << BigInt(position - 1)));
}
/** Explicit UTF-8 decode only. NUL padding/terminators remain by default; stripFinalNuls is opt-in. Never parses XML or opens config filenames. */
export function ismrmrdText(
  message: IsmrmrdText,
  options: { stripFinalNuls?: boolean } = {},
): string {
  let data = message.textBytes;
  if (options.stripFinalNuls) {
    let n = data.length;
    while (n && data[n - 1] === 0) n--;
    data = data.subarray(0, n);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      data,
    );
  } catch {
    fail("text");
  }
}
/** Explicit owned typed copy; byte-swaps components only, preserving NaN payloads and signed zero. No coil combination/calibration/magnitude reconstruction. */
export function ismrmrdValues(
  message: IsmrmrdAcquisition | IsmrmrdImage | IsmrmrdWaveform | IsmrmrdNDArray,
): IsmrmrdValues {
  const code =
    message.kind === "acquisition"
      ? 7
      : message.kind === "waveform"
        ? 3
        : message.kind === "image"
          ? message.header.data_type
          : message.data_type;
  return scalarValues(message.data, code, message.littleEndian);
}
export function ismrmrdTrajectory(message: IsmrmrdAcquisition): Float32Array {
  return scalarValues(message.trajectory, 5, message.littleEndian)
    .values as Float32Array;
}
export function scalarValues(
  data: Uint8Array,
  code: IsmrmrdImageHeader["data_type"],
  le: boolean,
): IsmrmrdValues {
  datatype(code);
  const width = code === 7 ? 4 : code === 8 ? 8 : widths[code];
  if (!(data instanceof Uint8Array) || data.length % width) fail("message");
  const bytes = new Uint8Array(data),
    nativeLittle = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (width > 1 && nativeLittle !== le)
    for (let at = 0; at < bytes.length; at += width)
      for (let i = 0; i < width / 2; i++) {
        const j = at + width - 1 - i,
          t = bytes[at + i];
        bytes[at + i] = bytes[j];
        bytes[j] = t;
      }
  const C = [
      Uint8Array,
      Uint16Array,
      Int16Array,
      Uint32Array,
      Int32Array,
      Float32Array,
      Float64Array,
      Float32Array,
      Float64Array,
    ][code],
    names = [
      "",
      "uint16",
      "int16",
      "uint32",
      "int32",
      "float32",
      "float64",
      "complex64",
      "complex128",
    ];
  return {
    type: names[code],
    components: code >= 7 ? 2 : 1,
    values: new C(bytes.buffer),
  } as IsmrmrdValues;
}
