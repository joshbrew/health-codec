// src/integrations/ismrmrd/types.ts
var IsmrmrdError = class extends Error {
  constructor(code) {
    super(`ISMRMRD ${code}`);
    this.code = code;
    this.name = "IsmrmrdError";
  }
  code;
};

// src/integrations/ismrmrd/constants.ts
var ismrmrdDataTypes = Object.freeze({
  USHORT: 1,
  SHORT: 2,
  UINT: 3,
  INT: 4,
  FLOAT: 5,
  DOUBLE: 6,
  CXFLOAT: 7,
  CXDOUBLE: 8
});
var ismrmrdAcquisitionFlags = Object.freeze({
  FIRST_IN_ENCODE_STEP1: 1,
  LAST_IN_ENCODE_STEP1: 2,
  FIRST_IN_ENCODE_STEP2: 3,
  LAST_IN_ENCODE_STEP2: 4,
  FIRST_IN_AVERAGE: 5,
  LAST_IN_AVERAGE: 6,
  FIRST_IN_SLICE: 7,
  LAST_IN_SLICE: 8,
  FIRST_IN_CONTRAST: 9,
  LAST_IN_CONTRAST: 10,
  FIRST_IN_PHASE: 11,
  LAST_IN_PHASE: 12,
  FIRST_IN_REPETITION: 13,
  LAST_IN_REPETITION: 14,
  FIRST_IN_SET: 15,
  LAST_IN_SET: 16,
  FIRST_IN_SEGMENT: 17,
  LAST_IN_SEGMENT: 18,
  IS_NOISE_MEASUREMENT: 19,
  IS_PARALLEL_CALIBRATION: 20,
  IS_PARALLEL_CALIBRATION_AND_IMAGING: 21,
  IS_REVERSE: 22,
  IS_NAVIGATION_DATA: 23,
  IS_PHASECORR_DATA: 24,
  LAST_IN_MEASUREMENT: 25,
  IS_HPFEEDBACK_DATA: 26,
  IS_DUMMYSCAN_DATA: 27,
  IS_RTFEEDBACK_DATA: 28,
  IS_SURFACECOILCORRECTIONSCAN_DATA: 29,
  IS_PHASE_STABILIZATION_REFERENCE: 30,
  IS_PHASE_STABILIZATION: 31,
  COMPRESSION1: 53,
  COMPRESSION2: 54,
  COMPRESSION3: 55,
  COMPRESSION4: 56,
  USER1: 57,
  USER2: 58,
  USER3: 59,
  USER4: 60,
  USER5: 61,
  USER6: 62,
  USER7: 63,
  USER8: 64
});
var ismrmrdImageTypes = Object.freeze({
  MAGNITUDE: 1,
  PHASE: 2,
  REAL: 3,
  IMAG: 4,
  COMPLEX: 5
});
var ismrmrdImageFlags = Object.freeze({
  IS_NAVIGATION_DATA: 1,
  FIRST_IN_AVERAGE: 5,
  LAST_IN_AVERAGE: 6,
  FIRST_IN_SLICE: 7,
  LAST_IN_SLICE: 8,
  FIRST_IN_CONTRAST: 9,
  LAST_IN_CONTRAST: 10,
  FIRST_IN_PHASE: 11,
  LAST_IN_PHASE: 12,
  FIRST_IN_REPETITION: 13,
  LAST_IN_REPETITION: 14,
  FIRST_IN_SET: 15,
  LAST_IN_SET: 16,
  USER1: 57,
  USER2: 58,
  USER3: 59,
  USER4: 60,
  USER5: 61,
  USER6: 62,
  USER7: 63,
  USER8: 64
});

// src/integrations/ismrmrd/codec.ts
function fail(code) {
  throw new IsmrmrdError(code);
}
function bound(v, def, max) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
function settings(o = {}) {
  if (o.byteOrder !== void 0 && !["little", "big"].includes(o.byteOrder) || o.sizeTBytes !== void 0 && o.sizeTBytes !== 4 && o.sizeTBytes !== 8 || o.allowEof !== void 0 && typeof o.allowEof !== "boolean")
    fail("input");
  return Object.freeze({
    littleEndian: o.byteOrder !== "big",
    sizeTBytes: o.sizeTBytes ?? 8,
    maxMessageBytes: bound(o.maxMessageBytes, 67108864, 268435456),
    maxMetadataBytes: bound(o.maxMetadataBytes, 1048576, 16777216),
    maxChunkBytes: bound(o.maxChunkBytes, 65536, 16777216),
    maxDimensions: bound(o.maxDimensions, 16, 64),
    allowEof: o.allowEof ?? false
  });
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
function checked(n, max) {
  if (n < 0n || n > BigInt(max)) fail("bounds");
  return Number(n);
}
function plan(bytes, s) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), le = s.littleEndian;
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
    const flags = d.getBigUint64(4, le), samples = d.getUint16(36, le), trajectory = d.getUint16(178, le), channels = d.getUint16(40, le);
    if (flags & 15n << 52n) fail("unsupported");
    const payload = BigInt(samples) * (BigInt(trajectory) * 4n + BigInt(channels) * 8n);
    return { prefix: 342, total: checked(342n + payload, s.maxMessageBytes) };
  }
  if (id === 1022) {
    if (bytes.length < 208) return { prefix: 208 };
    if (d.getUint16(2, le) !== 1) fail("version");
    const code = datatype(d.getUint16(4, le)), len = d.getBigUint64(200, le);
    checked(len, s.maxMetadataBytes);
    if (len !== BigInt(d.getUint32(196, le))) fail("message");
    const pixels = BigInt(d.getUint16(18, le)) * BigInt(d.getUint16(20, le)) * BigInt(d.getUint16(22, le)) * BigInt(d.getUint16(36, le));
    return {
      prefix: 208,
      total: checked(
        208n + len + pixels * BigInt(widths[code]),
        s.maxMessageBytes
      )
    };
  }
  if (id === 1026) {
    if (bytes.length < 42) return { prefix: 42 };
    if (d.getUint16(2, le) !== 1) fail("version");
    return {
      prefix: 42,
      total: checked(
        42n + BigInt(d.getUint16(30, le)) * BigInt(d.getUint16(32, le)) * 4n,
        s.maxMessageBytes
      )
    };
  }
  if (id === 1030) {
    if (bytes.length < 8) return { prefix: 8 };
    const dt = datatype(d.getUint16(2, le)), version = d.getUint16(4, le), rank = d.getUint16(6, le);
    if (version !== 0 && version !== 1) fail("version");
    if (rank > s.maxDimensions) fail("bounds");
    const end = 8 + rank * s.sizeTBytes;
    if (bytes.length < end) return { prefix: end };
    let elements = 1n;
    for (let i = 0; i < rank; i++)
      elements *= s.sizeTBytes === 8 ? d.getBigUint64(8 + i * 8, le) : BigInt(d.getUint32(8 + i * 4, le));
    return {
      prefix: end,
      total: checked(
        BigInt(end) + elements * BigInt(widths[dt]),
        s.maxMessageBytes
      )
    };
  }
  fail("message");
}
function decodeIsmrmrdMessage(input, options = {}) {
  const s = settings(options);
  if (!(input instanceof Uint8Array)) fail("input");
  if (input.length > s.maxMessageBytes) fail("bounds");
  return decodeOwned(new Uint8Array(input), s);
}
function decodeOwned(raw, s) {
  const p = plan(raw, s);
  if (p.total === void 0 || raw.length !== p.total) fail("truncated");
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), id = d.getUint16(0, s.littleEndian), base = { format: "ismrmrd", littleEndian: s.littleEndian, raw };
  if (id === 4) return Object.freeze({ ...base, kind: "close", id });
  if (id === 1 || id === 2 || id === 3 || id === 5) {
    const kinds = {
      1: "config-file",
      2: "config-text",
      3: "header",
      5: "text"
    };
    return Object.freeze({
      ...base,
      id,
      kind: kinds[id],
      textBytes: raw.subarray(id === 1 ? 2 : 6)
    });
  }
  if (id === 1008) {
    const headerRaw = raw.subarray(2, 342), header = parseIsmrmrdAcquisitionHeader(headerRaw, s.littleEndian), end = 342 + header.number_of_samples * header.trajectory_dimensions * 4;
    return Object.freeze({
      ...base,
      kind: "acquisition",
      id,
      headerRaw,
      header,
      trajectory: raw.subarray(342, end),
      data: raw.subarray(end)
    });
  }
  if (id === 1022) {
    const headerRaw = raw.subarray(2, 200), header = parseIsmrmrdImageHeader(headerRaw, s.littleEndian), attributeLength = d.getBigUint64(200, s.littleEndian), end = 208 + Number(attributeLength);
    return Object.freeze({
      ...base,
      kind: "image",
      id,
      headerRaw,
      header,
      attributeLength,
      attributes: raw.subarray(208, end),
      data: raw.subarray(end)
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
      data: raw.subarray(42)
    });
  }
  const rank = d.getUint16(6, s.littleEndian), dimensions = Object.freeze(
    Array.from(
      { length: rank },
      (_, i) => s.sizeTBytes === 8 ? d.getBigUint64(8 + i * 8, s.littleEndian) : BigInt(d.getUint32(8 + i * 4, s.littleEndian))
    )
  );
  return Object.freeze({
    ...base,
    kind: "ndarray",
    id: 1030,
    version: d.getUint16(4, s.littleEndian),
    data_type: datatype(d.getUint16(2, s.littleEndian)),
    dimensions,
    sizeTBytes: s.sizeTBytes,
    data: raw.subarray(8 + rank * s.sizeTBytes)
  });
}
function ismrmrdFlag(flags, position) {
  if (typeof flags !== "bigint" || flags < 0n || flags > 0xffffffffffffffffn || !Number.isInteger(position) || position < 1 || position > 64)
    fail("input");
  return !!(flags & 1n << BigInt(position - 1));
}
function ismrmrdText(message, options = {}) {
  let data = message.textBytes;
  if (options.stripFinalNuls) {
    let n = data.length;
    while (n && data[n - 1] === 0) n--;
    data = data.subarray(0, n);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      data
    );
  } catch {
    fail("text");
  }
}
function ismrmrdValues(message) {
  const code = message.kind === "acquisition" ? 7 : message.kind === "waveform" ? 3 : message.kind === "image" ? message.header.data_type : message.data_type;
  return scalarValues(message.data, code, message.littleEndian);
}
function ismrmrdTrajectory(message) {
  return scalarValues(message.trajectory, 5, message.littleEndian).values;
}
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

// src/integrations/ismrmrd/stream.ts
function openIsmrmrd(source, options = {}) {
  const s = settings(options), signal = options.signal;
  if (!source || typeof source.read !== "function" || typeof source.close !== "function")
    fail("input");
  let closed = false, reading = false, ended = false, tail = new Uint8Array(0), receivedBytes = 0, messages = 0, closing;
  const close = () => {
    if (closing) return closing;
    closed = true;
    tail = new Uint8Array(0);
    signal?.removeEventListener("abort", abort);
    return closing = Promise.resolve().then(() => source.close());
  };
  const abort = () => {
    void close().catch(() => {
    });
  };
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const check = () => {
    if (signal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  async function fill(target, at, allowEof = false) {
    while (at < target.length) {
      check();
      if (!tail.length) {
        const chunk = await source.read(s.maxChunkBytes, signal);
        check();
        if (chunk === null) {
          if (allowEof && at === 0) return false;
          fail("truncated");
        }
        if (!(chunk instanceof Uint8Array) || !chunk.length || chunk.length > s.maxChunkBytes)
          fail("bounds");
        tail = new Uint8Array(chunk);
        receivedBytes += chunk.length;
      }
      const n = Math.min(tail.length, target.length - at);
      target.set(tail.subarray(0, n), at);
      tail = tail.subarray(n);
      at += n;
    }
    return true;
  }
  const iterator = {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (reading) fail("busy");
      if (ended) return { done: true, value: void 0 };
      check();
      reading = true;
      try {
        let prefix = new Uint8Array(2);
        if (!await fill(prefix, 0, s.allowEof)) {
          ended = true;
          await close();
          return { done: true, value: void 0 };
        }
        let p = plan(prefix, s);
        while (p.total === void 0) {
          if (p.prefix > s.maxMessageBytes) fail("bounds");
          const next = new Uint8Array(p.prefix);
          next.set(prefix);
          await fill(next, prefix.length);
          prefix = next;
          p = plan(prefix, s);
        }
        if (p.total > s.maxMessageBytes) fail("bounds");
        const raw = new Uint8Array(p.total);
        raw.set(prefix);
        await fill(raw, prefix.length);
        check();
        const value = decodeOwned(raw, s);
        messages++;
        if (value.kind === "close") {
          if (tail.length) fail("message");
          ended = true;
          await close();
        }
        return { done: false, value };
      } catch (e) {
        await close().catch(() => {
        });
        throw e;
      } finally {
        reading = false;
      }
    },
    async return() {
      ended = true;
      await close();
      return { done: true, value: void 0 };
    }
  };
  return Object.freeze({
    messages: Object.freeze(iterator),
    get closed() {
      return closed;
    },
    close,
    stats() {
      return Object.freeze({
        messages,
        receivedBytes,
        bufferedBytes: tail.length,
        reading,
        closed
      });
    }
  });
}
function ismrmrdBlobSource(blob) {
  if (!blob || !Number.isSafeInteger(blob.size) || blob.size < 0 || typeof blob.slice !== "function")
    fail("input");
  let owned = blob, offset = 0;
  return {
    async read(maxBytes, signal) {
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) fail("input");
      if (offset === blob.size) return null;
      const bytes = new Uint8Array(
        await owned.slice(offset, offset + maxBytes).arrayBuffer()
      );
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      offset += bytes.length;
      return bytes;
    },
    async close() {
      owned = void 0;
    }
  };
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/ismrmrd/device.ts
function ismrmrdDevice(options) {
  if (typeof options?.open !== "function" || options.transport !== void 0 && !["file", "tcp", "native"].includes(options.transport))
    throw new IsmrmrdError("input");
  let active;
  const connection = (context) => {
    if (context.signal.aborted) throw new IsmrmrdError("aborted");
    if (!context.session || context.session !== active)
      throw new IsmrmrdError("closed");
    return context.session;
  };
  const watch = (c, context) => {
    const abort = () => void c.close().catch(() => {
    });
    context.signal.addEventListener("abort", abort, { once: true });
    if (context.signal.aborted) abort();
    return () => context.signal.removeEventListener("abort", abort);
  };
  return Object.freeze({
    id: "ismrmrd",
    transport: options.transport ?? "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input, context) {
      if (active && !active.closed) throw new IsmrmrdError("busy");
      const c = await options.open(input, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new IsmrmrdError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context) {
      await context.session?.close();
    },
    async getImaging(_request, context) {
      const c = connection(context), unwatch = watch(c, context);
      try {
        const result = await c.messages.next();
        if (result.done) throw new IsmrmrdError("closed");
        return healthReading(result.value);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(_request, context) {
        const c = connection(context), unwatch = watch(c, context);
        try {
          while (true) {
            connection(context);
            const result = await c.messages.next();
            if (result.done) return;
            yield healthReading(result.value);
          }
        } finally {
          unwatch();
        }
      }
    })
  });
}
export {
  IsmrmrdError,
  decodeIsmrmrdMessage,
  ismrmrdAcquisitionFlags,
  ismrmrdBlobSource,
  ismrmrdDataTypes,
  ismrmrdDevice,
  ismrmrdFlag,
  ismrmrdImageFlags,
  ismrmrdImageTypes,
  ismrmrdText,
  ismrmrdTrajectory,
  ismrmrdValues,
  openIsmrmrd,
  parseIsmrmrdAcquisitionHeader,
  parseIsmrmrdImageHeader,
  parseIsmrmrdWaveformHeader
};
