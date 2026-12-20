// src/integrations/ismrmrd/hdf5-types.ts
var IsmrmrdHdf5Error = class extends Error {
  constructor(code) {
    super(`ISMRMRD HDF5 ${code}`);
    this.code = code;
    this.name = "IsmrmrdHdf5Error";
  }
  code;
};

// src/integrations/ismrmrd/types.ts
var IsmrmrdError = class extends Error {
  constructor(code) {
    super(`ISMRMRD ${code}`);
    this.code = code;
    this.name = "IsmrmrdError";
  }
  code;
};

// src/integrations/ismrmrd/codec.ts
function fail(code) {
  throw new IsmrmrdError(code);
}
function fields(bytes, size, le) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== size) fail("message");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (d.getUint16(0, le) !== 1) fail("version");
  const u16 = (o) => d.getUint16(o, le), u32 = (o) => d.getUint32(o, le), i32 = (o) => d.getInt32(o, le), f32 = (o) => d.getFloat32(o, le), u64 = (o) => d.getBigUint64(o, le);
  const array = (at, n, step, read) => Object.freeze(Array.from({ length: n }, (_, i) => read(at + i * step)));
  return { u16, u32, i32, f32, u64, array };
}
function parseIsmrmrdAcquisitionHeader(bytes, littleEndian = true) {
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
      Array.from({ length: 16 }, (_, i) => u64(40 + 8 * i))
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
      user: array(260, 8, 2, u16)
    }),
    user_int: array(276, 8, 4, i32),
    user_float: array(308, 8, 4, f32)
  });
}
function parseIsmrmrdImageHeader(bytes, littleEndian = true) {
  const { u16, u32, i32, f32, u64, array } = fields(bytes, 198, littleEndian), data_type = datatype(u16(2));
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
    attribute_string_len: u32(194)
  });
}
function parseIsmrmrdWaveformHeader(bytes, littleEndian = true) {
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
    waveform_id: u16(36)
  });
}
function datatype(code) {
  if (code < 1 || code > 8 || !Number.isInteger(code)) fail("datatype");
  return code;
}
var widths = [0, 2, 2, 4, 4, 4, 8, 8, 16];
function scalarValues(data, code, le) {
  datatype(code);
  const width = code === 7 ? 4 : code === 8 ? 8 : widths[code];
  if (!(data instanceof Uint8Array) || data.length % width) fail("message");
  const bytes = new Uint8Array(data), nativeLittle = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (width > 1 && nativeLittle !== le)
    for (let at = 0; at < bytes.length; at += width)
      for (let i = 0; i < width / 2; i++) {
        const j = at + width - 1 - i, t = bytes[at + i];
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
    Float64Array
  ][code], names = [
    "",
    "uint16",
    "int16",
    "uint32",
    "int32",
    "float32",
    "float64",
    "complex64",
    "complex128"
  ];
  return {
    type: names[code],
    components: code >= 7 ? 2 : 1,
    values: new C(bytes.buffer)
  };
}

// src/integrations/ismrmrd/hdf5-model.ts
var widths2 = [0, 2, 2, 4, 4, 4, 8, 8, 16];
function decodeIsmrmrdHdf5Record(native, input, options = {}) {
  try {
    if (!(input instanceof Uint8Array)) throw new IsmrmrdHdf5Error("input");
    return decodeHdf5Owned(
      native,
      options.takeOwnership ? input : new Uint8Array(input)
    );
  } catch (e) {
    if (e instanceof IsmrmrdHdf5Error) throw e;
    throw new IsmrmrdHdf5Error(
      e?.code === "version" ? "version" : "schema"
    );
  }
}
function decodeHdf5Owned(native, raw) {
  function fail2() {
    throw new IsmrmrdHdf5Error("schema");
  }
  if (!native || !Array.isArray(native.partLengths) || native.partLengths.some((n) => !Number.isSafeInteger(n) || n < 0) || native.partLengths.reduce((a, b) => a + b, 0) !== raw.length)
    fail2();
  let offset = 0;
  const parts = native.partLengths.map((n) => {
    const v = raw.subarray(offset, offset + n);
    offset += n;
    return v;
  }), base = {
    format: "ismrmrd-hdf5",
    path: native.path,
    index: native.index,
    littleEndian: true,
    raw,
    native
  };
  if (native.kind === "text") {
    if (parts.length !== 1) fail2();
    return Object.freeze({
      ...base,
      kind: "text",
      encoding: native.encoding,
      data: parts[0]
    });
  }
  if (native.kind === "acquisition-header") {
    if (parts.length !== 1 || parts[0].length !== 340) fail2();
    return Object.freeze({
      ...base,
      kind: "acquisition-header",
      header: parseIsmrmrdAcquisitionHeader(parts[0]),
      headerBytes: parts[0]
    });
  }
  if (native.kind === "waveform-header") {
    if (parts.length !== 1 || parts[0].length !== 40) fail2();
    return Object.freeze({
      ...base,
      kind: "waveform-header",
      header: parseIsmrmrdWaveformHeader(parts[0]),
      headerBytes: parts[0]
    });
  }
  if (native.kind === "image-header") {
    if (parts.length !== 1 || parts[0].length !== 198) fail2();
    return Object.freeze({
      ...base,
      kind: "image-header",
      header: parseIsmrmrdImageHeader(parts[0]),
      headerBytes: parts[0]
    });
  }
  if (native.kind === "array") {
    if (parts.length !== 1 || native.dataType < 1 || native.dataType > 8 || native.shape.some((n) => !Number.isSafeInteger(n) || n < 0) || native.shape.reduce((a, b) => a * BigInt(b), 1n) * BigInt(widths2[native.dataType]) !== BigInt(parts[0].length))
      fail2();
    return Object.freeze({
      ...base,
      kind: "array",
      shape: native.shape,
      dataType: native.dataType,
      data: parts[0]
    });
  }
  if (native.kind === "acquisition") {
    if (parts.length !== 3 || parts[0].length !== 340) fail2();
    const header2 = parseIsmrmrdAcquisitionHeader(parts[0]);
    if (parts[1].length !== header2.number_of_samples * header2.trajectory_dimensions * 4 || parts[2].length !== header2.number_of_samples * header2.active_channels * 8)
      fail2();
    return Object.freeze({
      ...base,
      kind: "acquisition",
      header: header2,
      headerBytes: parts[0],
      trajectory: parts[1],
      data: parts[2]
    });
  }
  if (native.kind === "waveform") {
    if (parts.length !== 2 || parts[0].length !== 40) fail2();
    const header2 = parseIsmrmrdWaveformHeader(parts[0]);
    if (parts[1].length !== header2.number_of_samples * header2.channels * 4)
      fail2();
    return Object.freeze({
      ...base,
      kind: "waveform",
      header: header2,
      headerBytes: parts[0],
      data: parts[1]
    });
  }
  if (native.kind !== "image" || parts.length !== 3 || parts[0].length !== 198)
    fail2();
  const header = parseIsmrmrdImageHeader(parts[0]);
  if (parts[1].length !== header.attribute_string_len || native.dataType !== header.data_type || native.shape.length !== 4 || native.shape.some(
    (n, i) => n !== [
      header.channels,
      header.matrix_size[2],
      header.matrix_size[1],
      header.matrix_size[0]
    ][i]
  ))
    fail2();
  const expected = header.matrix_size.reduce(
    (a, b) => a * BigInt(b),
    BigInt(header.channels)
  ) * BigInt(widths2[header.data_type]);
  if (BigInt(parts[2].length) !== expected) fail2();
  return Object.freeze({
    ...base,
    kind: "image",
    header,
    headerBytes: parts[0],
    attributes: parts[1],
    data: parts[2],
    shape: native.shape
  });
}
function ismrmrdHdf5Values(record) {
  return scalarValues(
    record.data,
    record.kind === "acquisition" ? 7 : record.kind === "waveform" ? 3 : record.kind === "image" ? record.header.data_type : record.dataType,
    true
  );
}
function ismrmrdHdf5Trajectory(record) {
  return scalarValues(record.trajectory, 5, true).values;
}
function ismrmrdHdf5Text(record, options = {}) {
  let data = record.data;
  if (options.stripFinalNuls) {
    let n = data.length;
    while (n && data[n - 1] === 0) n--;
    data = data.subarray(0, n);
  }
  if (record.encoding === "ascii" && data.some((n) => n > 127))
    throw new IsmrmrdHdf5Error("text");
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      data
    );
  } catch {
    throw new IsmrmrdHdf5Error("text");
  }
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/ismrmrd/hdf5-device.ts
function ismrmrdHdf5Device(options) {
  let active;
  if (typeof options?.open !== "function") throw new IsmrmrdHdf5Error("input");
  const connection = (ctx) => {
    if (ctx.signal.aborted) throw new IsmrmrdHdf5Error("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new IsmrmrdHdf5Error("closed");
    return ctx.session;
  };
  const watch = (c, ctx) => {
    const abort = () => void c.close().catch(() => {
    });
    ctx.signal.addEventListener("abort", abort, { once: true });
    if (ctx.signal.aborted) abort();
    return () => ctx.signal.removeEventListener("abort", abort);
  };
  function read(c, r) {
    if (r?.kind === "acquisition") return c.readAcquisition(r.index);
    if (r?.kind === "waveform") return c.readWaveform(r.index);
    if (r?.kind === "image") return c.readImage(r.path, r.index);
    if (r?.kind === "array") return c.readArray(r.path, r.index);
    if (r?.kind === "text") return c.readText(r.path);
    throw new IsmrmrdHdf5Error("input");
  }
  return Object.freeze({
    id: "ismrmrd-hdf5",
    transport: "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input, ctx) {
      if (active && !active.closed) throw new IsmrmrdHdf5Error("busy");
      const c = await options.open(input, ctx.signal);
      if (ctx.signal.aborted) {
        await c.close();
        throw new IsmrmrdHdf5Error("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(ctx) {
      await ctx.session?.close();
    },
    async getImaging(request, ctx) {
      const c = connection(ctx), unwatch = watch(c, ctx);
      try {
        const record = await read(c, request);
        connection(ctx);
        return healthReading(record, record.raw);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(request, ctx) {
        const c = connection(ctx), manifest = c.manifest;
        const dataset = request?.kind === "acquisition" ? manifest.acquisitions : request?.kind === "waveform" ? manifest.waveforms : request?.kind === "image" ? manifest.images.find((s) => s.path === request.path) : request?.kind === "array" ? manifest.arrays.find((s) => s.path === request.path) : void 0;
        if (!dataset) throw new IsmrmrdHdf5Error("input");
        let start = request.start ?? 0, count = request.count ?? dataset.count - start;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(count) || start < 0 || count < 0 || start > dataset.count - count)
          throw new IsmrmrdHdf5Error("bounds");
        const unwatch = watch(c, ctx);
        try {
          while (count > 0) {
            connection(ctx);
            const record = await read(c, { ...request, index: start });
            connection(ctx);
            yield healthReading(record, record.raw);
            start++;
            count--;
          }
        } finally {
          unwatch();
        }
      }
    })
  });
}
export {
  IsmrmrdHdf5Error,
  decodeIsmrmrdHdf5Record,
  ismrmrdHdf5Device,
  ismrmrdHdf5Text,
  ismrmrdHdf5Trajectory,
  ismrmrdHdf5Values
};
