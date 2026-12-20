// src/integrations/nifti/reader.ts
var NiftiError = class extends Error {
  constructor(code) {
    super(`NIfTI ${code}`);
    this.code = code;
    this.name = "NiftiError";
  }
  code;
};
function fail(code) {
  throw new NiftiError(code);
}
var definitions = [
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
  [2304, "rgba32", 32, 4, 1, "color"]
];
var niftiDatatypes = Object.freeze(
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
          kind
        })
      ]
    )
  )
);
var tuple = (v) => Object.freeze(v);
var text = (b, start, count) => {
  const bytes = b.subarray(start, start + count), end = bytes.indexOf(0);
  return String.fromCharCode(...bytes.subarray(0, end < 0 ? count : end));
};
function parseNiftiHeader(input) {
  if (!(input instanceof Uint8Array) || input.length < 4) fail("header");
  let view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let size = view.getInt32(0, true), littleEndian = true;
  if (size !== 348 && size !== 540) {
    size = view.getInt32(0, false);
    littleEndian = false;
  }
  if (size !== 348 && size !== 540 || input.length < size) fail("header");
  const raw = new Uint8Array(input.subarray(0, size)), version = size === 348 ? 1 : 2;
  view = new DataView(raw.buffer);
  const le = littleEndian;
  const i16 = (o) => view.getInt16(o, le), i32 = (o) => view.getInt32(o, le);
  const i64 = (o) => view.getBigInt64(o, le);
  const real = (o) => version === 1 ? view.getFloat32(o, le) : view.getFloat64(o, le);
  const reals = (o, n) => tuple(
    Array.from(
      { length: n },
      (_, i) => real(o + i * (version === 1 ? 4 : 8))
    )
  );
  const magic = version === 1 ? 344 : 4, single = raw[magic + 1] === 43;
  const signature = version === 1 ? [110, single ? 43 : 105, 49, 0] : [110, single ? 43 : 105, 50, 0, 13, 10, 26, 10];
  if (!signature.every((b, i) => raw[magic + i] === b)) fail("header");
  const dim = Object.freeze(
    Array.from(
      { length: 8 },
      (_, i) => version === 1 ? BigInt(i16(40 + 2 * i)) : i64(16 + 8 * i)
    )
  );
  if (dim[0] < 1n || dim[0] > 7n) fail("header");
  const shape = Object.freeze(dim.slice(1, Number(dim[0]) + 1));
  if (shape.some((d) => d <= 0n)) fail("header");
  const datatype = niftiDatatypes[i16(version === 1 ? 70 : 12)], bitpix = i16(version === 1 ? 72 : 14);
  if (!datatype || datatype.bitpix !== bitpix) fail("datatype");
  const voxelCount = shape.reduce((a, b) => a * b, 1n), dataBytes = voxelCount * BigInt(bitpix / 8);
  const nativeOffset = version === 1 ? real(108) : i64(168);
  if (typeof nativeOffset === "number" && (!Number.isSafeInteger(nativeOffset) || nativeOffset < 0))
    fail("header");
  const dataOffset = BigInt(nativeOffset);
  if (dataOffset < 0n || single && dataOffset < BigInt(size + 4))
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
      name: text(raw, version === 1 ? 328 : 508, 16)
    }),
    scaling: Object.freeze({
      slope: real(version === 1 ? 112 : 176),
      intercept: real(version === 1 ? 116 : 184)
    }),
    calibration: Object.freeze({
      min: real(version === 1 ? 128 : 200),
      max: real(version === 1 ? 124 : 192)
    }),
    slice: Object.freeze({
      start: version === 1 ? BigInt(i16(74)) : i64(224),
      end: version === 1 ? BigInt(i16(120)) : i64(232),
      code: version === 1 ? raw[122] : i32(496),
      duration: real(version === 1 ? 132 : 208)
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
      qfac: pixdim[0]
    }),
    sform: Object.freeze({
      code: version === 1 ? i16(254) : i32(348),
      rows: Object.freeze(
        Array.from(
          { length: 3 },
          (_, i) => reals((version === 1 ? 280 : 400) + i * (version === 1 ? 16 : 32), 4)
        )
      )
    })
  });
}
function niftiBlobSource(blob) {
  if (!blob || !Number.isSafeInteger(blob.size) || blob.size < 0 || typeof blob.slice !== "function")
    fail("input");
  let owned = blob;
  const size = blob.size;
  return Object.freeze({
    size,
    async read(offset, length, signal) {
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset > size - length)
        fail("bounds");
      const bytes = new Uint8Array(
        await owned.slice(offset, offset + length).arrayBuffer()
      );
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      return bytes;
    },
    async close() {
      owned = void 0;
    }
  });
}
function niftiLimit(v, def, max) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
function safe(v) {
  if (v < 0n || v > BigInt(Number.MAX_SAFE_INTEGER)) fail("bounds");
  return Number(v);
}
async function openNifti(source, options = {}) {
  const sources = [
    ...new Set([source, options.image].filter((s) => !!s))
  ];
  let closed = false, busy = false, closing;
  const close = () => {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", abort);
    return closing = Promise.all(
      sources.map(async (s) => {
        await s.close();
      })
    ).then(() => {
    });
  };
  const abort = () => {
    void close().catch(() => {
    });
  };
  const check = () => {
    if (options.signal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  const read = async (s, o, n) => {
    check();
    if (!Number.isSafeInteger(s.size) || s.size < 0 || o < 0 || n < 0 || o > s.size - n)
      fail("bounds");
    const b = await s.read(o, n, options.signal);
    check();
    if (!(b instanceof Uint8Array) || b.length !== n) fail("io");
    return new Uint8Array(b);
  };
  try {
    const maxReadBytes = niftiLimit(options.maxReadBytes, 8388608, 67108864), maxHeaderBytes = niftiLimit(options.maxHeaderBytes, 1048576, 16777216), maxExtensions = niftiLimit(options.maxExtensions, 256, 4096);
    if (!source || typeof source.read !== "function" || typeof source.close !== "function")
      fail("input");
    options.signal?.addEventListener("abort", abort, { once: true });
    check();
    const prefix = await read(source, 0, 4), signature = new DataView(prefix.buffer);
    let headerSize = signature.getInt32(0, true);
    if (headerSize !== 348 && headerSize !== 540)
      headerSize = signature.getInt32(0, false);
    if (headerSize !== 348 && headerSize !== 540) fail("header");
    const header = parseNiftiHeader(await read(source, 0, headerSize));
    const image = header.storage === "single" ? source : options.image;
    if (!image || header.storage === "single" && options.image || !Number.isSafeInteger(image.size) || image.size < 0)
      fail("input");
    const offset = safe(header.dataOffset), bytes = safe(header.dataBytes);
    if (offset > image.size - bytes) fail("bounds");
    const headerEnd = header.storage === "single" ? offset : source.size;
    if (headerEnd > maxHeaderBytes) fail("bounds");
    const headerBytes = await read(source, 0, headerEnd), extensions = [];
    const size = header.raw.length;
    if (headerEnd !== size && headerEnd < size + 4) fail("extensions");
    if (headerEnd >= size + 4 && headerBytes[size] !== 0) {
      if (headerBytes[size] !== 1 || headerBytes[size + 1] || headerBytes[size + 2] || headerBytes[size + 3])
        fail("extensions");
      const view = new DataView(headerBytes.buffer);
      let at = size + 4;
      while (at < headerEnd) {
        if (extensions.length >= maxExtensions || headerEnd - at < 8)
          fail("extensions");
        const length = view.getInt32(at, header.littleEndian), code = view.getInt32(at + 4, header.littleEndian);
        if (length < 16 || length % 16 || length > headerEnd - at || code < 0)
          fail("extensions");
        extensions.push(
          Object.freeze({
            code,
            size: length,
            raw: headerBytes.subarray(at + 8, at + length)
          })
        );
        at += length;
      }
    } else if (headerEnd >= size + 4 && (headerBytes[size + 1] || headerBytes[size + 2] || headerBytes[size + 3]))
      fail("extensions");
    const manifest = Object.freeze({
      format: "nifti",
      header,
      extensions: Object.freeze(extensions),
      headerBytes,
      imageSourceBytes: image.size,
      maxReadBytes
    });
    return Object.freeze({
      manifest,
      get closed() {
        return closed;
      },
      close,
      async readVoxels(request) {
        check();
        if (busy) fail("busy");
        const start = request?.start ?? 0n, count = request?.count;
        if (typeof start !== "bigint" || start < 0n || !Number.isSafeInteger(count) || count < 0)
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
              length
            )
          });
        } finally {
          busy = false;
        }
      }
    });
  } catch (e) {
    await close().catch(() => {
    });
    throw e;
  }
}
function niftiValues(block) {
  const d = niftiDatatypes[block.datatype.code];
  if (!d || !Number.isSafeInteger(block.count) || block.count < 0 || block.raw.length !== block.count * d.bitpix / 8)
    fail("input");
  if (d.componentBytes === 16) fail("unsupported");
  const bytes = new Uint8Array(block.raw), nativeLittle = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  if (d.componentBytes > 1 && nativeLittle !== block.littleEndian)
    for (let o = 0; o < bytes.length; o += d.componentBytes)
      for (let i = 0; i < d.componentBytes / 2; i++) {
        const j = o + d.componentBytes - 1 - i, t = bytes[o + i];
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
    2304: Uint8Array
  };
  const C = ctors[d.code];
  if (!C) fail("unsupported");
  return {
    type: d.name,
    values: new C(bytes.buffer),
    components: d.components
  };
}
function niftiScaledValues(block, header) {
  if (header.datatype.code !== block.datatype.code || header.littleEndian !== block.littleEndian)
    fail("input");
  if (block.datatype.kind === "color" || [1024, 1280, 1536, 2048].includes(block.datatype.code))
    fail("unsupported");
  const { slope, intercept } = header.scaling;
  if (!Number.isFinite(slope) || slope !== 0 && !Number.isFinite(intercept))
    fail("scaling");
  const native = niftiValues(block).values;
  return Float64Array.from(
    native,
    (v) => slope === 0 ? v : v * slope + intercept
  );
}
function niftiAffine(header, form) {
  if (form === "sform") {
    if (header.sform.code <= 0) fail("geometry");
    const m = [...header.sform.rows.flat(), 0, 0, 0, 1];
    if (!m.every(Number.isFinite)) fail("geometry");
    return Object.freeze(m);
  }
  if (form !== "qform" || header.qform.code <= 0) fail("geometry");
  let [b, c, d] = header.qform.quaternion;
  const [x, y, z] = header.qform.offset, [, dx, dy, dz] = header.pixdim;
  if (![b, c, d, x, y, z, dx, dy, dz, header.qform.qfac].every(Number.isFinite) || dx <= 0 || dy <= 0 || dz <= 0)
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
    1
  ]);
}
function niftiVoxelIndex(header, indices) {
  if (indices.length !== header.shape.length) fail("input");
  let n = 0n, stride = 1n;
  for (let i = 0; i < indices.length; i++) {
    const p = indices[i], d = header.shape[i];
    if (typeof p !== "bigint" || p < 0n || p >= d) fail("bounds");
    n += p * stride;
    stride *= d;
  }
  return n;
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/nifti/device.ts
function niftiDevice(options) {
  const batch = niftiLimit(options.batchVoxels, 16384, 1048576);
  if (typeof options.open !== "function") throw new NiftiError("input");
  let active;
  const connection = (context) => {
    const c = context.session;
    if (!c || c !== active || c.closed) throw new NiftiError("closed");
    if (context.signal.aborted) throw new NiftiError("aborted");
    return c;
  };
  const watch = (context, c) => {
    const abort = () => {
      void c.close().catch(() => {
      });
    };
    context.signal.addEventListener("abort", abort, { once: true });
    if (context.signal.aborted) abort();
    return () => context.signal.removeEventListener("abort", abort);
  };
  return Object.freeze({
    id: "nifti-file",
    transport: "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input, context) {
      if (active && !active.closed) throw new NiftiError("busy");
      const c = await options.open(input, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new NiftiError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context) {
      await context.session?.close();
    },
    async getImaging(request, context) {
      const c = connection(context), unwatch = watch(context, c);
      try {
        const block = await c.readVoxels(request);
        connection(context);
        return healthReading(block);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(request, context) {
        const c = connection(context), h = c.manifest.header;
        let start = request?.start ?? 0n;
        if (typeof start !== "bigint" || start < 0n)
          throw new NiftiError("bounds");
        let left = request?.count ?? h.voxelCount - start;
        if (typeof start !== "bigint" || typeof left !== "bigint" || start < 0n || left < 0n || start + left > h.voxelCount)
          throw new NiftiError("bounds");
        const size = Math.min(
          batch,
          Math.floor(c.manifest.maxReadBytes / (h.bitpix / 8))
        );
        if (size < 1) throw new NiftiError("bounds");
        const unwatch = watch(context, c);
        try {
          while (left > 0n) {
            connection(context);
            const count = Number(left < BigInt(size) ? left : BigInt(size)), block = await c.readVoxels({ start, count });
            connection(context);
            yield healthReading(block);
            start += BigInt(count);
            left -= BigInt(count);
          }
        } finally {
          unwatch();
        }
      }
    })
  });
}
export {
  NiftiError,
  niftiAffine,
  niftiBlobSource,
  niftiDatatypes,
  niftiDevice,
  niftiScaledValues,
  niftiValues,
  niftiVoxelIndex,
  openNifti,
  parseNiftiHeader
};
