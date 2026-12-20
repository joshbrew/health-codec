// src/codecs/msgpack.ts
var extensionBrand = /* @__PURE__ */ Symbol("MessagePackExtension");
function messagePackExtension(type, data) {
  integer(type, -128, 127);
  if (!(data instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && data.buffer instanceof SharedArrayBuffer) throw new MessagePackError("input");
  if (data.length > 128 * 1024 ** 2) throw new MessagePackError("capacity");
  return Object.defineProperty({ extensionType: type, extensionData: new Uint8Array(data) }, extensionBrand, { value: true });
}
var MessagePackError = class extends Error {
  constructor(code) {
    super(`MessagePack: ${code}`);
    this.code = code;
    this.name = "MessagePackError";
  }
  code;
};
function integer(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new MessagePackError("input");
  return n;
}
function limits(o) {
  return { bytes: integer(o.maxBytes ?? 16 * 1024 ** 2, 1, 128 * 1024 ** 2), nodes: integer(o.maxNodes ?? 65536, 1, 2e6), depth: integer(o.maxDepth ?? 32, 1, 128) };
}
var utf8 = new TextEncoder();
var text = new TextDecoder("utf-8", { fatal: true });
function decodeMessagePack(input, options = {}) {
  const cap = limits(options);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new MessagePackError("input");
  if (input.length > cap.bytes) throw new MessagePackError("capacity");
  const b = input, d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 0, nodes = 0;
  const take = (n) => {
    if (n < 0 || p + n > b.length) throw new MessagePackError("format");
    const start = p;
    p += n;
    return start;
  }, u8 = () => b[take(1)], u16 = () => d.getUint16(take(2)), u32 = () => d.getUint32(take(4));
  const scalar = (n) => n >= BigInt(Number.MIN_SAFE_INTEGER) && n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : n;
  const str2 = (n) => {
    if (n > cap.bytes) throw new MessagePackError("capacity");
    try {
      const start = take(n);
      return text.decode(b.subarray(start, p));
    } catch (e) {
      if (e instanceof MessagePackError) throw e;
      throw new MessagePackError("format");
    }
  };
  const bin = (n) => {
    if (n > cap.bytes) throw new MessagePackError("capacity");
    return b.slice(take(n), p);
  };
  const ext = (n) => {
    const type = d.getInt8(take(1));
    return messagePackExtension(type, bin(n));
  };
  const array = (n, depth) => {
    if (n > cap.nodes - nodes || n > b.length - p) throw new MessagePackError("capacity");
    const out = [];
    for (let i = 0; i < n; i++) out.push(value(depth + 1));
    return out;
  };
  const map = (n, depth) => {
    if (n * 2 > cap.nodes - nodes || n * 2 > b.length - p) throw new MessagePackError("capacity");
    const out = /* @__PURE__ */ Object.create(null);
    for (let i = 0; i < n; i++) {
      const key = value(depth + 1);
      if (typeof key !== "string") throw new MessagePackError("unsupported");
      if (Object.hasOwn(out, key)) throw new MessagePackError("format");
      out[key] = value(depth + 1);
    }
    return out;
  };
  function value(depth) {
    if (depth > cap.depth || ++nodes > cap.nodes) throw new MessagePackError("capacity");
    const tag = u8();
    if (tag < 128) return tag;
    if (tag >= 224) return tag - 256;
    if (tag >= 160 && tag < 192) return str2(tag & 31);
    if (tag >= 144 && tag < 160) return array(tag & 15, depth);
    if (tag >= 128 && tag < 144) return map(tag & 15, depth);
    switch (tag) {
      case 192:
        return null;
      case 194:
        return false;
      case 195:
        return true;
      case 196:
        return bin(u8());
      case 197:
        return bin(u16());
      case 198:
        return bin(u32());
      case 199:
        return ext(u8());
      case 200:
        return ext(u16());
      case 201:
        return ext(u32());
      case 202:
        return d.getFloat32(take(4));
      case 203:
        return d.getFloat64(take(8));
      case 204:
        return u8();
      case 205:
        return u16();
      case 206:
        return u32();
      case 207:
        return scalar(d.getBigUint64(take(8)));
      case 208:
        return d.getInt8(take(1));
      case 209:
        return d.getInt16(take(2));
      case 210:
        return d.getInt32(take(4));
      case 211:
        return scalar(d.getBigInt64(take(8)));
      case 212:
        return ext(1);
      case 213:
        return ext(2);
      case 214:
        return ext(4);
      case 215:
        return ext(8);
      case 216:
        return ext(16);
      case 217:
        return str2(u8());
      case 218:
        return str2(u16());
      case 219:
        return str2(u32());
      case 220:
        return array(u16(), depth);
      case 221:
        return array(u32(), depth);
      case 222:
        return map(u16(), depth);
      case 223:
        return map(u32(), depth);
      default:
        throw new MessagePackError("format");
    }
  }
  const result = value(0);
  if (p !== b.length) throw new MessagePackError("format");
  return result;
}

// src/integrations/pupil-core/models.ts
var PupilCoreError = class extends Error {
  constructor(code) {
    super(`Pupil Core: ${code}`);
    this.code = code;
    this.name = "PupilCoreError";
  }
  code;
};

// src/integrations/pupil-core/codec.ts
function coreInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new PupilCoreError("input");
  return n;
}
function coreText(value, max = 512) {
  return typeof value === "string" && value.length > 0 && value.length <= max && !/[\x00-\x1f\x7f]/.test(value);
}
function coreObject(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.getOwnPropertySymbols(v).length || ![Object.prototype, null].includes(Object.getPrototypeOf(v))) throw new PupilCoreError("format");
}
function coreFrames(input, maxBytes = 16 * 1024 ** 2) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 64) throw new PupilCoreError("format");
  let total = 0;
  for (const b of input) {
    if (!(b instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && b.buffer instanceof SharedArrayBuffer) throw new PupilCoreError("input");
    total += b.byteLength;
    if (total > maxBytes) throw new PupilCoreError("capacity");
  }
  return input.map((b) => new Uint8Array(b));
}
function coreDecodeText(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new PupilCoreError("format");
  }
}
var number = (v) => typeof v === "number";
var finite = (v) => typeof v === "number" && Number.isFinite(v);
var str = (v) => typeof v === "string";
var bool = (v) => typeof v === "boolean";
var eye = (v) => v === 0 || v === 1;
var vector = (n) => (v) => Array.isArray(v) && v.length === n && v.every(number);
var v2 = vector(2);
var v3 = vector(3);
var matrix = (v) => Array.isArray(v) && v.length === 3 && v.every(v3);
var optional = (v, check) => v === void 0 || check(v);
function fields(d, checks, required = []) {
  for (const k of required) if (d[k] === void 0) throw new PupilCoreError("format");
  for (const [k, check] of Object.entries(checks)) if (!optional(d[k], check)) throw new PupilCoreError("format");
}
function ellipse(v) {
  coreObject(v);
  fields(v, { angle: number, center: v2, axes: v2 }, ["angle", "center", "axes"]);
  return true;
}
function sphere(v) {
  coreObject(v);
  fields(v, { radius: number, center: v3 }, ["radius", "center"]);
  return true;
}
function circle(v) {
  sphere(v);
  coreObject(v);
  if (!v3(v.normal)) throw new PupilCoreError("format");
  return true;
}
function pupil(v) {
  coreObject(v);
  fields(v, { topic: str, id: eye, method: str, timestamp: finite, confidence: number, norm_pos: v2, diameter: number, ellipse, diameter_3d: number, model_confidence: number, theta: number, phi: number, circle_3d: circle, sphere, projected_sphere: ellipse }, ["topic", "id", "method", "timestamp", "confidence", "norm_pos", "diameter"]);
  return true;
}
function eyes(v) {
  coreObject(v);
  for (const key of Object.keys(v)) if (!["0", "1"].includes(key) || !v3(v[key])) throw new PupilCoreError("format");
  return true;
}
function gaze(v) {
  coreObject(v);
  fields(v, { topic: str, timestamp: finite, confidence: number, norm_pos: v2, base_data: (v4) => Array.isArray(v4) && v4.every(pupil), gaze_point_3d: v3, eye_center_3d: v3, gaze_normal_3d: v3, gaze_normals_3d: eyes, eye_centers_3d: eyes }, ["topic", "timestamp", "confidence", "norm_pos"]);
  return true;
}
function surfacePoint(v) {
  coreObject(v);
  fields(v, { topic: str, norm_pos: v2, confidence: number, on_surf: bool, base_data: (v4) => Array.isArray(v4) && v4.length === 2 && str(v4[0]) && finite(v4[1]), timestamp: finite, id: number, duration: number, dispersion: number }, ["topic", "norm_pos", "confidence", "on_surf", "base_data", "timestamp"]);
  return true;
}
function decodePupilCoreMessage(input, options = {}) {
  const raw = coreFrames(input, coreInteger(options.maxBytes ?? 16 * 1024 ** 2, 1, 128 * 1024 ** 2));
  if (raw.length < 2) throw new PupilCoreError("format");
  const topic = coreDecodeText(raw[0]);
  if (!coreText(topic, 1024)) throw new PupilCoreError("format");
  let data;
  try {
    data = decodeMessagePack(raw[1], { maxBytes: options.maxBytes });
  } catch {
    throw new PupilCoreError("format");
  }
  coreObject(data);
  if (data.topic !== void 0 && data.topic !== topic) throw new PupilCoreError("format");
  let kind = "unknown";
  if (topic === "gaze" || topic.startsWith("gaze.")) {
    kind = "gaze";
    gaze(data);
  } else if (topic === "pupil" || topic.startsWith("pupil.")) {
    kind = "pupil";
    pupil(data);
  } else if (topic === "fixation" || topic === "fixations" || topic.startsWith("fixations.")) {
    kind = "fixation";
    fields(data, { timestamp: finite, start_timestamp: finite, duration: number, confidence: number, method: str, norm_pos: v2, norm_pos_x: number, norm_pos_y: number, dispersion: number, id: number, base_data: (v) => typeof v === "string" || Array.isArray(v) && v.every(gaze), gaze_point_3d: v3, gaze_point_3d_x: number, gaze_point_3d_y: number, gaze_point_3d_z: number, start_frame_index: number, end_frame_index: number, mid_frame_index: number }, ["topic", "duration", "confidence", "method", "dispersion"]);
    if (!finite(data.timestamp) && !finite(data.start_timestamp)) throw new PupilCoreError("format");
  } else if (topic === "blink" || topic === "blinks") {
    kind = "blink";
    fields(data, { timestamp: finite, confidence: number, type: (v) => v === "onset" || v === "offset", base_data: (v) => Array.isArray(v) && v.every(pupil), record: bool, start_timestamp: finite, end_timestamp: finite, duration: number, id: number }, ["topic", "timestamp"]);
  } else if (topic.startsWith("surfaces.")) {
    kind = "surface";
    fields(data, { name: str, timestamp: finite, surf_to_img_trans: matrix, img_to_surf_trans: matrix, gaze_on_surfaces: (v) => Array.isArray(v) && v.every(surfacePoint), fixations_on_surfaces: (v) => Array.isArray(v) && v.every(surfacePoint) }, ["topic", "name", "timestamp", "surf_to_img_trans", "img_to_surf_trans", "gaze_on_surfaces", "fixations_on_surfaces"]);
  } else if (topic.startsWith("frame.")) {
    kind = "frame";
    const dim = (v) => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
    fields(data, { width: dim, height: dim, index: (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0, timestamp: finite, format: (v) => coreText(v) }, ["topic", "width", "height", "index", "timestamp", "format"]);
  } else if (topic === "annotation") {
    kind = "annotation";
    fields(data, { label: str, timestamp: finite, duration: number }, ["topic", "label", "timestamp", "duration"]);
  } else if (topic.startsWith("logging.")) {
    kind = "log";
    fields(data, { levelname: str, name: str, created: number, exc_text: (v) => v === null || str(v), process: number, processName: str, thread: number, threadName: str, pathname: str, lineno: number }, ["topic"]);
  } else if (topic.startsWith("notify.") || topic.startsWith("delayed_notify.") || topic.startsWith("remote_notify.")) {
    kind = "notification";
    fields(data, { subject: str, topic: str, timestamp: finite, delay: number, remote_notify: str }, ["subject"]);
  }
  const receivedTimeMs = options.receivedTimeMs ?? Date.now();
  if (!Number.isFinite(receivedTimeMs)) throw new PupilCoreError("input");
  return { kind, topic, data, attachments: raw.slice(2), raw, receivedTimeMs };
}

// src/api/index.ts
import { consumeHealthStream } from "./stream.js";
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/pupil-core/yuv.ts
var factors = {
  "444": [1, 1],
  "422": [2, 1],
  "420": [2, 2],
  gray: [1, 1],
  "440": [1, 2],
  "411": [4, 1]
};
function coreYuvProfile(input) {
  if (!input || input.layout !== "turbojpeg-planar" || typeof input.subsampling !== "string" || !Object.hasOwn(factors, input.subsampling) || Object.keys(input).some(
    (k) => !["layout", "subsampling", "rgba"].includes(k)
  ))
    throw new PupilCoreError("input");
  const rgba = input.rgba;
  if (rgba !== void 0 && (!rgba || rgba.matrix !== "jpeg-bt601" || rgba.range !== "full" || rgba.chromaReconstruction !== "nearest" || Object.keys(rgba).some(
    (k) => !["matrix", "range", "chromaReconstruction"].includes(k)
  )))
    throw new PupilCoreError("input");
  return Object.freeze({
    layout: "turbojpeg-planar",
    subsampling: input.subsampling,
    ...rgba === void 0 ? {} : {
      rgba: Object.freeze({
        matrix: "jpeg-bt601",
        range: "full",
        chromaReconstruction: "nearest"
      })
    }
  });
}
var pad = (n, multiple) => Math.ceil(n / multiple) * multiple;
function coreReadYuv(bytes, width, height, profile) {
  const [horizontal, vertical] = factors[profile.subsampling], yWidth = pad(width, horizontal), yHeight = pad(height, vertical), chromaWidth = yWidth / horizontal, chromaHeight = yHeight / vertical;
  let offset = 0;
  function plane(channel, codedWidth, codedHeight, visibleWidth, visibleHeight) {
    const stride = pad(codedWidth, 4), length = stride * codedHeight, start = offset;
    offset += length;
    return {
      channel,
      offset: start,
      stride,
      width: visibleWidth,
      height: visibleHeight,
      codedWidth,
      codedHeight,
      bytes: bytes.subarray(start, offset)
    };
  }
  const y = plane("y", yWidth, yHeight, width, height), planes = profile.subsampling === "gray" ? [y] : [
    y,
    plane(
      "cb",
      chromaWidth,
      chromaHeight,
      Math.ceil(width / horizontal),
      Math.ceil(height / vertical)
    ),
    plane(
      "cr",
      chromaWidth,
      chromaHeight,
      Math.ceil(width / horizontal),
      Math.ceil(height / vertical)
    )
  ];
  if (offset !== bytes.length) throw new PupilCoreError("format");
  return { profile, planes };
}
var tables;
function colorTables() {
  if (tables) return tables;
  const r = new Int16Array(256), b = new Int16Array(256), cb = new Int32Array(256), cr = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    const d = i - 128;
    r[i] = 91881 * d + 32768 >> 16;
    b[i] = 116130 * d + 32768 >> 16;
    cb[i] = -22554 * d;
    cr[i] = -46802 * d;
  }
  return tables = { r, b, cb, cr };
}
var clamp = (n) => n < 0 ? 0 : n > 255 ? 255 : n;
function coreYuvToRgba(image, width, height, maxOutputBytes) {
  if (!image.profile.rgba) throw new PupilCoreError("unsupported");
  const size = width * height * 4;
  if (size > maxOutputBytes) throw new PupilCoreError("capacity");
  const output = new Uint8Array(size), [y, cb, cr] = image.planes, [horizontal, vertical] = factors[image.profile.subsampling];
  if (!cb || !cr) {
    for (let row = 0, out = 0; row < height; row++)
      for (let col = 0; col < width; col++, out += 4) {
        const value = y.bytes[row * y.stride + col];
        output[out] = output[out + 1] = output[out + 2] = value;
        output[out + 3] = 255;
      }
    return output;
  }
  const t = colorTables(), hShift = Math.log2(horizontal), vShift = Math.log2(vertical);
  for (let row = 0, out = 0; row < height; row++) {
    const yOffset = row * y.stride, cOffset = (row >> vShift) * cb.stride;
    for (let col = 0; col < width; col++, out += 4) {
      const value = y.bytes[yOffset + col], cIndex = cOffset + (col >> hShift), u = cb.bytes[cIndex], v = cr.bytes[cIndex];
      output[out] = clamp(value + t.r[v]);
      output[out + 1] = clamp(value + (t.cb[u] + t.cr[v] + 32768 >> 16));
      output[out + 2] = clamp(value + t.b[u]);
      output[out + 3] = 255;
    }
  }
  return output;
}

// src/integrations/pupil-core/media.ts
function coreImageLimits(input = {}) {
  return {
    maxMessageBytes: coreInteger(
      input.maxMessageBytes ?? 16 * 1024 ** 2,
      1,
      64 * 1024 ** 2
    ),
    maxPixels: coreInteger(input.maxPixels ?? 8 * 1024 ** 2, 1, 64 * 1024 ** 2),
    maxOutputBytes: coreInteger(
      input.maxOutputBytes ?? 32 * 1024 ** 2,
      4,
      256 * 1024 ** 2
    )
  };
}
function coreImageOptions(input = {}) {
  return {
    ...coreImageLimits(input),
    ...input.yuvProfile === void 0 ? {} : { yuvProfile: coreYuvProfile(input.yuvProfile) }
  };
}
function pixels(frame, limit) {
  coreInteger(frame.width, 1, 32768);
  coreInteger(frame.height, 1, 32768);
  const size = frame.width * frame.height;
  if (size > limit) throw new PupilCoreError("capacity");
  return size;
}
function jpegHeader(bytes, width, height) {
  if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217)
    throw new PupilCoreError("format");
  let offset = 2, segments = 0;
  let header;
  while (offset < bytes.length - 2) {
    if (++segments > 4096) throw new PupilCoreError("capacity");
    if (bytes[offset++] !== 255) throw new PupilCoreError("format");
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (marker === 0 || marker === 216 || marker === 217 || marker === 1 || marker >= 208 && marker <= 215 || offset + 2 > bytes.length)
      throw new PupilCoreError("format");
    const size = bytes[offset] * 256 + bytes[offset + 1];
    if (size < 2 || offset + size > bytes.length)
      throw new PupilCoreError("format");
    if (marker === 218) {
      if (!header || size < 6) throw new PupilCoreError("format");
      return header;
    }
    if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
      if (header) throw new PupilCoreError("format");
      if (marker !== 192 && marker !== 194)
        throw new PupilCoreError("unsupported");
      const precision = bytes[offset + 2], h = bytes[offset + 3] * 256 + bytes[offset + 4], w = bytes[offset + 5] * 256 + bytes[offset + 6], components = bytes[offset + 7];
      if (size < 8 || size !== 8 + 3 * components || w !== width || h !== height)
        throw new PupilCoreError("format");
      if (precision !== 8 || components !== 1 && components !== 3)
        throw new PupilCoreError("unsupported");
      header = {
        precision,
        components,
        coding: marker === 192 ? "baseline" : "progressive"
      };
    }
    offset += size;
  }
  throw new PupilCoreError("format");
}
function readPupilCoreImage(input, options = {}) {
  const limits2 = coreImageOptions(options);
  if (input?.kind !== "frame") throw new PupilCoreError("input");
  const decoded = decodePupilCoreMessage(input.raw, {
    maxBytes: limits2.maxMessageBytes,
    receivedTimeMs: input.receivedTimeMs
  });
  if (decoded.kind !== "frame") throw new PupilCoreError("format");
  const raw = {
    ...decoded,
    ...input.source ? { source: Object.freeze({ ...input.source }) } : {}
  };
  const frame = raw.data, count = pixels(frame, limits2.maxPixels), base = {
    width: frame.width,
    height: frame.height,
    index: frame.index,
    timestamp: frame.timestamp,
    topic: frame.topic
  };
  if (frame.format === "yuv" && limits2.yuvProfile) {
    if (raw.attachments.length !== 1) throw new PupilCoreError("format");
    return healthReading(
      {
        ...base,
        format: "yuv-planar8",
        ...coreReadYuv(
          raw.attachments[0],
          frame.width,
          frame.height,
          limits2.yuvProfile
        )
      },
      raw
    );
  }
  if (!["gray", "bgr", "jpeg"].includes(frame.format))
    return healthReading(
      {
        ...base,
        format: "opaque",
        sourceFormat: frame.format,
        attachments: raw.attachments
      },
      raw
    );
  if (raw.attachments.length !== 1) throw new PupilCoreError("format");
  const data = raw.attachments[0];
  if (frame.format === "jpeg")
    return healthReading(
      {
        ...base,
        format: "jpeg",
        encoded: data,
        ...jpegHeader(data, frame.width, frame.height)
      },
      raw
    );
  const channels = frame.format === "bgr" ? 3 : 1;
  if (data.length !== count * channels) throw new PupilCoreError("format");
  return healthReading(
    {
      ...base,
      format: channels === 3 ? "bgr24" : "gray8",
      stride: frame.width * channels,
      pixels: data
    },
    raw
  );
}
function coreImageToRgba(reading, maxOutputBytes) {
  const image = reading.data;
  if (image.format === "yuv-planar8")
    return healthReading(
      {
        width: image.width,
        height: image.height,
        index: image.index,
        timestamp: image.timestamp,
        topic: image.topic,
        format: "rgba8",
        stride: image.width * 4,
        pixels: coreYuvToRgba(image, image.width, image.height, maxOutputBytes),
        conversion: "yuv-jpeg-bt601-nearest",
        yuvProfile: image.profile
      },
      reading.raw
    );
  if (image.format !== "gray8" && image.format !== "bgr24")
    throw new PupilCoreError("unsupported");
  const size = image.width * image.height * 4;
  if (size > maxOutputBytes) throw new PupilCoreError("capacity");
  const output = new Uint8Array(size), channels = image.format === "gray8" ? 1 : 3;
  for (let i = 0, j = 0; j < size; i += channels, j += 4) {
    output[j] = image.pixels[i + (channels === 3 ? 2 : 0)];
    output[j + 1] = image.pixels[i + (channels === 3 ? 1 : 0)];
    output[j + 2] = image.pixels[i];
    output[j + 3] = 255;
  }
  return healthReading(
    {
      width: image.width,
      height: image.height,
      index: image.index,
      timestamp: image.timestamp,
      topic: image.topic,
      format: "rgba8",
      stride: image.width * 4,
      pixels: output,
      conversion: channels === 1 ? "gray-replication" : "bgr-permutation"
    },
    reading.raw
  );
}

// src/integrations/pupil-core/image-decoder.ts
function createPupilCoreImageDecoder(input = {}) {
  const options = { ...input }, limits2 = coreImageOptions(options), timeout = coreInteger(options.timeoutMs ?? 1e4, 1, 12e4);
  let closed = false, busy = false, active, cancel;
  const release = () => {
    try {
      active?.close();
    } catch {
    }
    active = void 0;
  };
  function close() {
    if (closed) return;
    closed = true;
    cancel?.(new PupilCoreError("closed"));
    release();
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    async decode(message, request = {}) {
      if (closed) throw new PupilCoreError("closed");
      if (busy) throw new PupilCoreError("busy");
      if (request.signal?.aborted) throw new PupilCoreError("aborted");
      busy = true;
      let ended = false, timer, image;
      const abort = () => cancel?.(new PupilCoreError("aborted"));
      let stop = () => {
      };
      const canceled = new Promise((_, reject) => {
        stop = (error) => {
          if (ended) return;
          ended = true;
          closed = true;
          release();
          reject(error);
        };
        cancel = stop;
      });
      request.signal?.addEventListener("abort", abort, { once: true });
      if (request.signal?.aborted) abort();
      timer = setTimeout(() => stop(new PupilCoreError("deadline")), timeout);
      const work = async () => {
        const reading = readPupilCoreImage(message, limits2), frame = reading.data;
        if (frame.format === "gray8" || frame.format === "bgr24" || frame.format === "yuv-planar8")
          return coreImageToRgba(reading, limits2.maxOutputBytes);
        if (frame.format !== "jpeg") throw new PupilCoreError("unsupported");
        const size = frame.width * frame.height * 4;
        if (size > limits2.maxOutputBytes) throw new PupilCoreError("capacity");
        const Backend = options.ImageDecoder ?? globalThis.ImageDecoder;
        if (typeof Backend !== "function")
          throw new PupilCoreError("dependency");
        if (ended) throw new PupilCoreError("closed");
        active = new Backend({
          data: frame.encoded,
          type: "image/jpeg",
          colorSpaceConversion: "none",
          preferAnimation: false
        });
        const decoder = active;
        await decoder.tracks.ready;
        if (ended) throw new PupilCoreError("closed");
        const result = await decoder.decode({
          frameIndex: 0,
          completeFramesOnly: true
        });
        image = result.image;
        if (ended) {
          try {
            image.close();
          } catch {
          }
          image = void 0;
          throw new PupilCoreError("closed");
        }
        if (!result.complete || image.codedWidth !== frame.width || image.codedHeight !== frame.height || image.displayWidth !== frame.width || image.displayHeight !== frame.height)
          throw new PupilCoreError("format");
        const output = new Uint8Array(size);
        await image.copyTo(output, {
          format: "RGBA",
          layout: [{ offset: 0, stride: frame.width * 4 }]
        });
        if (ended) throw new PupilCoreError("closed");
        const color = image.colorSpace;
        const data = {
          width: frame.width,
          height: frame.height,
          index: frame.index,
          timestamp: frame.timestamp,
          topic: frame.topic,
          format: "rgba8",
          stride: frame.width * 4,
          pixels: output,
          conversion: "webcodecs-jpeg",
          ...color ? {
            decoderColorSpace: {
              primaries: color.primaries,
              transfer: color.transfer,
              matrix: color.matrix,
              fullRange: color.fullRange
            }
          } : {}
        };
        return healthReading(data, reading.raw);
      };
      try {
        return await Promise.race([canceled, work()]);
      } catch (error) {
        closed = true;
        throw error instanceof PupilCoreError ? error : new PupilCoreError(
          error?.name === "NotSupportedError" ? "unsupported" : "format"
        );
      } finally {
        ended = true;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        cancel = void 0;
        try {
          image?.close();
        } catch {
        }
        image = void 0;
        release();
        busy = false;
      }
    }
  });
}

// src/integrations/pupil-core/image-worker.ts
function startPupilCoreImageWorker(port) {
  let decoder, busy = false, closed = false;
  port.onMessage((message) => {
    if (closed) return;
    const request = message;
    const fail = (code) => {
      closed = true;
      decoder?.close();
      port.postMessage({ type: "error", id: request?.id, code });
    };
    if (!request || request.type !== "decode" || !Number.isSafeInteger(request.id) || request.id < 1 || busy) {
      fail("format");
      return;
    }
    busy = true;
    void (async () => {
      try {
        const options = request.options;
        decoder = createPupilCoreImageDecoder(options);
        const frame = {
          kind: "frame",
          raw: request.raw,
          receivedTimeMs: request.receivedTimeMs,
          source: request.source
        };
        const reading = await decoder.decode(frame);
        if (closed) return;
        const buffers = /* @__PURE__ */ new Set([
          reading.data.pixels.buffer,
          ...reading.raw.raw.map((b) => b.buffer)
        ]);
        port.postMessage({ type: "result", id: request.id, reading }, [
          ...buffers
        ]);
      } catch (error) {
        if (!closed)
          fail(error instanceof PupilCoreError ? error.code : "transport");
      } finally {
        decoder?.close();
        decoder = void 0;
        busy = false;
      }
    })();
  });
}

// src/workers/pupil-core-image-browser.ts
var scope = globalThis;
startPupilCoreImageWorker({
  postMessage: (message, transfer = []) => scope.postMessage(message, transfer),
  onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data))
});
