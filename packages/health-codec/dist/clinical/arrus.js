// src/integrations/arrus/types.ts
var UltrasoundError = class extends Error {
  constructor(code) {
    super(`Ultrasound ${code}`);
    this.code = code;
    this.name = "UltrasoundError";
  }
  code;
};

// src/integrations/arrus/metadata.ts
var fail = () => {
  throw new UltrasoundError("format");
};
var rec = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : fail();
var string = (v) => {
  if (typeof v !== "string") fail();
};
var bool = (v) => {
  if (typeof v !== "boolean") fail();
};
var tagged = (v) => {
  const r = rec(v);
  string(r.$type);
  return r;
};
var num = (v) => {
  if (typeof v === "number" && Number.isFinite(v)) return;
  const r = rec(v);
  if (Object.keys(r).length !== 1 || !(["nan", "inf", "-inf"].includes(r.$float) || typeof r.$float64 === "string" && /^-?0x[01]\.[0-9a-f]{1,16}p[+-]\d{1,4}$/.test(r.$float64) || typeof r.$integer === "string" && /^-?(0|[1-9]\d{0,255})$/.test(r.$integer)))
    fail();
};
var maybe = (v, f) => {
  if (v !== null) f(v);
};
var array = (v, f) => {
  if (!Array.isArray(v)) fail();
  for (const item of v) f(item);
};
var nums = (v) => array(v, num);
var aperture = (v) => {
  if (Array.isArray(v))
    array(v, (x) => {
      if (typeof x !== "boolean" && x !== 0 && x !== 1) fail();
    });
  else {
    const r = tagged(v);
    for (const k of ["center", "center_element", "size"]) maybe(r[k], num);
  }
};
var excitation = (v) => {
  const r = tagged(v);
  if ("segments" in r) {
    array(r.segments, (s) => {
      const q = tagged(s);
      nums(q.duration);
      nums(q.state);
    });
    nums(r.n_repeats);
  } else {
    for (const k of ["center_frequency", "n_periods", "amplitude_level"])
      num(r[k]);
    bool(r.inverse);
  }
};
var tx = (v) => {
  const r = tagged(v);
  aperture(r.aperture);
  excitation(r.excitation);
  maybe(r.delays, nums);
  for (const k of ["focus", "angle", "speed_of_sound"]) maybe(r[k], num);
  string(r.placement);
};
var rx = (v) => {
  const r = tagged(v);
  aperture(r.aperture);
  for (const k of ["sample_range", "depth_range", "time_range"])
    maybe(r[k], nums);
  num(r.downsampling_factor);
  nums(r.padding);
  string(r.init_delay);
  string(r.placement);
};
var sequence = (v) => {
  const r = tagged(v);
  array(r.ops, (op) => {
    const q = tagged(op);
    if (q.tx && typeof q.tx === "object" && "$set" in q.tx)
      array(q.tx.$set, tx);
    else tx(q.tx);
    rx(q.rx);
    num(q.pri);
  });
  nums(r.tgc_curve);
  maybe(r.sri, num);
  num(r.n_repeats);
  maybe(r.name, string);
};
var probe = (v) => {
  const r = tagged(v), m = tagged(r.model), id = tagged(m.model_id);
  string(id.manufacturer);
  string(id.name);
  if (!Object.hasOwn(r, "device_id")) fail();
  for (const k of ["n_elements", "pitch", "curvature_radius"]) num(m[k]);
  for (const k of ["tx_frequency_range", "voltage_range"]) maybe(m[k], nums);
  for (const k of ["element_pos_x", "element_pos_z", "element_angle"])
    if (m[k] !== void 0) nums(m[k]);
  maybe(m.lens, (v2) => {
    const q = tagged(v2);
    num(q.thickness);
    num(q.speed_of_sound);
    maybe(q.focus, num);
  });
  maybe(m.matching_layer, (v2) => {
    const q = tagged(v2);
    num(q.thickness);
    num(q.speed_of_sound);
  });
};
function checkArrusMetadata(v) {
  const m = rec(v), c = tagged(m.context), d = tagged(c.device), desc = tagged(m.data_description);
  if (Array.isArray(d.probe)) array(d.probe, probe);
  else probe(d.probe);
  num(d.sampling_frequency);
  if (d.data_sampling_frequency !== void 0) num(d.data_sampling_frequency);
  sequence(c.raw_sequence);
  for (const k of ["sequence", "medium", "custom_data"])
    if (!Object.hasOwn(c, k)) fail();
  array(c.constants, () => {
  });
  if (desc.sampling_frequency !== void 0) num(desc.sampling_frequency);
  if (desc.spacing !== void 0)
    maybe(desc.spacing, (s) => array(tagged(s).coordinates, nums));
  if (!Object.hasOwn(m, "version")) fail();
  maybe(m.name, string);
}

// src/integrations/arrus/codec.ts
var ultrasoundDtypes = Object.freeze({
  i16: 2,
  u16: 2,
  f32: 4,
  f64: 8,
  c64: 8,
  c128: 16
});
var ultrasoundMagic = "HCUA0001";
var te = new TextEncoder();
function ultrasoundLimits(o = {}) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new UltrasoundError("input");
  const b = (n, d, max) => {
    n ??= d;
    if (!Number.isSafeInteger(n) || n < 1 || n > max)
      throw new UltrasoundError("input");
    return n;
  };
  return Object.freeze({
    maxMetadataBytes: b(o.maxMetadataBytes, 1048576, 16777216),
    maxSampleBytes: b(o.maxSampleBytes, 67108864, 1073741824),
    maxValues: b(o.maxValues, 1e5, 1e6),
    maxDepth: b(o.maxDepth, 32, 64)
  });
}
function ultrasoundLengths(prefix, o = {}) {
  const l = ultrasoundLimits(o);
  if (!(prefix instanceof Uint8Array) || prefix.length !== 16)
    throw new UltrasoundError("format");
  for (let i = 0; i < 8; i++)
    if (prefix[i] !== ultrasoundMagic.charCodeAt(i))
      throw new UltrasoundError("unsupported");
  const v = new DataView(prefix.buffer, prefix.byteOffset, 16), metadata = v.getUint32(8, true), samples = v.getUint32(12, true);
  if (!metadata || metadata > l.maxMetadataBytes || !samples || samples > l.maxSampleBytes)
    throw new UltrasoundError("bounds");
  return { metadata, samples };
}
function json(bytes, l) {
  if (bytes.length > l.maxMetadataBytes) throw new UltrasoundError("bounds");
  let quoted = false, escaped = false, depth = 0;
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
  let value;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new UltrasoundError("format");
  }
  let values = 0;
  const visit = (v) => {
    if (++values > l.maxValues) throw new UltrasoundError("bounds");
    if (typeof v === "number" && (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v)))
      throw new UltrasoundError("format");
    if (v && typeof v === "object") {
      for (const k of Object.keys(v)) {
        if (++values > l.maxValues) throw new UltrasoundError("bounds");
        visit(v[k]);
      }
      Object.freeze(v);
    }
  };
  visit(value);
  return value;
}
function record(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function text(v, max = 256) {
  return typeof v === "string" && v.length > 0 && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
}
function header(v, n) {
  if (!record(v) || v.protocol !== "health-codec-ultrasound/1" || v.source !== "arrus")
    throw new UltrasoundError("unsupported");
  if (!text(v.sourceVersion) || !text(v.sequenceIndex, 32) || !/^(0|[1-9]\d*)$/.test(v.sequenceIndex) || !text(v.droppedBefore, 32) || !/^(0|[1-9]\d*)$/.test(v.droppedBefore))
    throw new UltrasoundError("format");
  if (!["rf", "iq"].includes(v.kind) || !Object.hasOwn(ultrasoundDtypes, v.dtype) || !["physical", "logical", "processed", "unknown"].includes(
    v.layout
  ))
    throw new UltrasoundError("unsupported");
  if (!Array.isArray(v.shape) || v.shape.length < 1 || v.shape.length > 8 || !Array.isArray(v.axes) || v.axes.length !== v.shape.length)
    throw new UltrasoundError("format");
  let size = ultrasoundDtypes[v.dtype];
  for (const d of v.shape) {
    if (!Number.isSafeInteger(d) || d < 1 || !Number.isSafeInteger(size *= d) || size > n)
      throw new UltrasoundError("bounds");
  }
  if (size !== n || v.axes.some((a) => !text(a, 64)) || new Set(v.axes).size !== v.axes.length || !v.axes.includes("sample"))
    throw new UltrasoundError("format");
  const complex = v.dtype === "c64" || v.dtype === "c128", iq = v.axes.indexOf("iq");
  if (v.kind === "rf" && (complex || iq !== -1) || v.kind === "iq" && (complex ? iq !== -1 : iq === -1 || v.shape[iq] !== 2))
    throw new UltrasoundError("format");
  if (v.sampleRateHz !== void 0 && (typeof v.sampleRateHz !== "number" || !Number.isFinite(v.sampleRateHz) || v.sampleRateHz <= 0) || v.unit !== void 0 && !text(v.unit))
    throw new UltrasoundError("format");
  if (!record(v.native) || !record(v.native.context) || !record(v.native.data_description) || !Array.isArray(v.native.input_shape) || typeof v.native.is_iq_data !== "boolean" || !text(v.native.dtype))
    throw new UltrasoundError("format");
  checkArrusMetadata(v.native);
  const shape = v.shape;
  if (v.native.input_shape.length !== shape.length || v.native.input_shape.some((d, i) => d !== shape[i]) || v.native.is_iq_data !== (v.kind === "iq"))
    throw new UltrasoundError("format");
  const expected = {
    i16: "<i2",
    u16: "<u2",
    f32: "<f4",
    f64: "<f8",
    c64: "<c8",
    c128: "<c16"
  };
  if (![
    expected[v.dtype],
    expected[v.dtype].replace("<", ">"),
    expected[v.dtype].replace("<", "=")
  ].includes(v.native.dtype))
    throw new UltrasoundError("format");
  return v;
}
function decodeUltrasoundFrame(metadata, samples, options = {}) {
  const l = ultrasoundLimits(options);
  if (!(metadata instanceof Uint8Array) || !(samples instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && (metadata.buffer instanceof SharedArrayBuffer || samples.buffer instanceof SharedArrayBuffer))
    throw new UltrasoundError("input");
  if (!samples.length || samples.length > l.maxSampleBytes)
    throw new UltrasoundError("bounds");
  return ownFrame(metadata.slice(), samples.slice(), l);
}
function ownFrame(metadata, samples, l) {
  return assembledFrame(
    metadata,
    samples,
    checkedHeader(metadata, samples.length, l)
  );
}
function checkedHeader(metadata, n, l) {
  return header(json(metadata, l), n);
}
function assembledFrame(metadata, samples, h) {
  const strides = [];
  let stride = 1;
  for (let i = h.shape.length - 1; i >= 0; i--) {
    strides[i] = stride;
    stride *= h.shape[i];
  }
  return Object.freeze({
    header: h,
    raw: Object.freeze({ metadata, samples }),
    strides: Object.freeze(strides)
  });
}
function encodeUltrasoundFrame(frame, options = {}) {
  const checked = decodeUltrasoundFrame(
    frame.raw.metadata,
    frame.raw.samples,
    options
  ), m = checked.raw.metadata, s = checked.raw.samples, out = new Uint8Array(16 + m.length + s.length), v = new DataView(out.buffer);
  out.set(te.encode(ultrasoundMagic));
  v.setUint32(8, m.length, true);
  v.setUint32(12, s.length, true);
  out.set(m, 16);
  out.set(s, 16 + m.length);
  return out;
}
function ultrasoundSamples(frame) {
  const dtype = frame.header.dtype, bytes = frame.raw.samples.slice(), width = dtype === "i16" || dtype === "u16" ? 2 : dtype === "f32" || dtype === "c64" ? 4 : 8;
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1)
    for (let i = 0; i < bytes.length; i += width)
      for (let j = 0; j < width / 2; j++) {
        const t = bytes[i + j];
        bytes[i + j] = bytes[i + width - 1 - j];
        bytes[i + width - 1 - j] = t;
      }
  return dtype === "i16" ? new Int16Array(bytes.buffer) : dtype === "u16" ? new Uint16Array(bytes.buffer) : width === 4 ? new Float32Array(bytes.buffer) : new Float64Array(bytes.buffer);
}

// src/integrations/arrus/stream.ts
var owners = /* @__PURE__ */ new WeakSet();
function ultrasoundConnection(source, options = {}) {
  const l = ultrasoundLimits(options), timeout = options.timeoutMs ?? 3e4;
  if (!source || typeof source.read !== "function" || typeof source.close !== "function" || !Number.isSafeInteger(timeout) || timeout < 1 || timeout > 3e5)
    throw new UltrasoundError("input");
  if (owners.has(source)) throw new UltrasoundError("ownership");
  owners.add(source);
  let closed = false, busy = false, active, closing;
  const close = () => {
    closed = true;
    active?.abort();
    return closing ??= Promise.resolve().then(() => source.close());
  };
  async function exact(n, signal, allowEof = false) {
    const out = new Uint8Array(n);
    let offset = 0;
    while (offset < n) {
      const chunk = await source.read(Math.min(n - offset, 65536), signal);
      if (signal.aborted) throw new UltrasoundError("aborted");
      if (chunk === null) {
        if (!offset && allowEof) return null;
        throw new UltrasoundError("truncated");
      }
      if (!(chunk instanceof Uint8Array) || !chunk.length || chunk.length > Math.min(n - offset, 65536) || typeof SharedArrayBuffer !== "undefined" && chunk.buffer instanceof SharedArrayBuffer)
        throw new UltrasoundError("io");
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    api: Object.freeze({ source }),
    close,
    async read(signal) {
      if (closed) throw new UltrasoundError("closed");
      if (busy) throw new UltrasoundError("busy");
      if (signal?.aborted) {
        await close();
        throw new UltrasoundError("aborted");
      }
      busy = true;
      const c = new AbortController();
      active = c;
      let rejectStop = () => {
      };
      const stopped = new Promise((_, reject) => {
        rejectStop = reject;
      });
      const abort = () => {
        rejectStop(new UltrasoundError("aborted"));
        void close().catch(() => {
        });
      };
      signal?.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(() => {
        rejectStop(new UltrasoundError("timeout"));
        void close().catch(() => {
        });
      }, timeout);
      const ownAbort = () => rejectStop(new UltrasoundError("closed"));
      c.signal.addEventListener("abort", ownAbort, { once: true });
      try {
        return await Promise.race([
          stopped,
          (async () => {
            const prefix = await exact(16, c.signal, true);
            if (!prefix) {
              c.signal.removeEventListener("abort", ownAbort);
              await close();
              return null;
            }
            const n = ultrasoundLengths(prefix, l), m = await exact(n.metadata, c.signal), h = checkedHeader(m, n.samples, l), s = await exact(n.samples, c.signal);
            return assembledFrame(m, s, h);
          })()
        ]);
      } catch (e) {
        void close().catch(() => {
        });
        throw e instanceof UltrasoundError ? e : new UltrasoundError("io");
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        c.signal.removeEventListener("abort", ownAbort);
        active = void 0;
        busy = false;
      }
    }
  });
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/arrus/device.ts
function arrusDevice(options) {
  if (typeof options?.connect !== "function")
    throw new UltrasoundError("input");
  let active, connecting = false;
  const read = async (signal, context) => {
    if (context.signal.aborted) throw new UltrasoundError("aborted");
    const c = context.session;
    if (!c || c !== active || c.closed) throw new UltrasoundError("closed");
    const abort = () => void c.close().catch(() => {
    });
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      const frame = await c.read(signal);
      if (context.signal.aborted) throw new UltrasoundError("aborted");
      return healthReading(frame);
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "arrus",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input, context) {
      if (connecting || active && !active.closed)
        throw new UltrasoundError("busy");
      connecting = true;
      try {
        if (context.signal.aborted) throw new UltrasoundError("aborted");
        const c = await options.connect(input, context.signal);
        if (context.signal.aborted) {
          await c.close();
          throw new UltrasoundError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        connecting = false;
      }
    },
    async disconnect(context) {
      await context.session?.close();
    },
    getImaging(request, context) {
      return read(request?.signal, context);
    },
    streams: Object.freeze({
      async *imaging(request, context) {
        while (true) {
          const r = await read(request?.signal, context);
          if (r.data === null) return;
          yield healthReading(r.data);
        }
      }
    })
  });
}
export {
  UltrasoundError,
  arrusDevice,
  decodeUltrasoundFrame,
  encodeUltrasoundFrame,
  ultrasoundConnection,
  ultrasoundDtypes,
  ultrasoundLimits,
  ultrasoundSamples
};
