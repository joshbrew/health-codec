// src/integrations/pupil-core/models.ts
var PupilCoreError = class extends Error {
  constructor(code) {
    super(`Pupil Core: ${code}`);
    this.code = code;
    this.name = "PupilCoreError";
  }
  code;
};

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
function encodeMessagePack(input, options = {}) {
  const cap = limits(options);
  let b = new Uint8Array(Math.min(1024, cap.bytes)), p = 0, nodes = 0;
  const active = /* @__PURE__ */ new Set();
  function reserve(n) {
    if (p + n > cap.bytes) throw new MessagePackError("capacity");
    if (p + n > b.length) {
      const next = new Uint8Array(Math.min(cap.bytes, Math.max(p + n, b.length * 2)));
      next.set(b);
      b = next;
    }
    const start = p;
    p += n;
    return start;
  }
  const append = (data) => {
    const start = reserve(data.length);
    b.set(data, start);
  };
  const byte = (n) => {
    const start = reserve(1);
    b[start] = n;
  }, num = (tag, n, kind) => {
    byte(tag);
    const start = reserve(kind === "u8" ? 1 : kind === "u16" ? 2 : kind === "u32" ? 4 : 8), v = new DataView(b.buffer);
    if (kind === "u8") v.setUint8(start, n);
    else if (kind === "u16") v.setUint16(start, n);
    else if (kind === "u32") v.setUint32(start, n);
    else v.setFloat64(start, n);
  };
  const header = (n, fix, t8, t16, t32) => {
    if (fix !== void 0 && n < (fix === 160 ? 32 : 16)) byte(fix + n);
    else if (t8 !== void 0 && n <= 255) num(t8, n, "u8");
    else if (n <= 65535) num(t16, n, "u16");
    else num(t32, n, "u32");
  };
  function write(v, depth) {
    if (depth > cap.depth || ++nodes > cap.nodes) throw new MessagePackError("capacity");
    if (v === null) {
      byte(192);
      return;
    }
    if (typeof v === "boolean") {
      byte(v ? 195 : 194);
      return;
    }
    if (typeof v === "number") {
      if (Number.isInteger(v) && !Object.is(v, -0)) {
        if (!Number.isSafeInteger(v)) throw new MessagePackError("input");
        if (v >= 0 && v < 128) {
          byte(v);
          return;
        }
        if (v < 0 && v >= -32) {
          byte(v + 256);
          return;
        }
        if (v >= 0 && v <= 255) {
          num(204, v, "u8");
          return;
        }
        if (v >= 0 && v <= 65535) {
          num(205, v, "u16");
          return;
        }
        if (v >= 0 && v <= 4294967295) {
          num(206, v, "u32");
          return;
        }
        if (v < 0 && v >= -128) {
          num(208, v, "u8");
          return;
        }
        if (v < 0 && v >= -32768) {
          num(209, v, "u16");
          return;
        }
        if (v < 0 && v >= -2147483648) {
          num(210, v, "u32");
          return;
        }
        writeInt64(BigInt(v));
        return;
      }
      num(203, v, "f64");
      return;
    }
    if (typeof v === "bigint") {
      writeInt64(v);
      return;
    }
    if (typeof v === "string") {
      if (v.length > cap.bytes) throw new MessagePackError("capacity");
      for (let i = 0; i < v.length; i++) {
        const c = v.charCodeAt(i);
        if (c >= 55296 && c <= 56319) {
          const next = v.charCodeAt(++i);
          if (!(next >= 56320 && next <= 57343)) throw new MessagePackError("input");
        } else if (c >= 56320 && c <= 57343) throw new MessagePackError("input");
      }
      const bytes = utf8.encode(v);
      header(bytes.length, 160, 217, 218, 219);
      append(bytes);
      return;
    }
    if (!v || typeof v !== "object" || active.has(v)) throw new MessagePackError("input");
    if (v instanceof Uint8Array) {
      if (typeof SharedArrayBuffer !== "undefined" && v.buffer instanceof SharedArrayBuffer) throw new MessagePackError("input");
      header(v.length, void 0, 196, 197, 198);
      append(v);
      return;
    }
    if (!Array.isArray(v) && ![Object.prototype, null].includes(Object.getPrototypeOf(v))) throw new MessagePackError("input");
    active.add(v);
    try {
      if (Array.isArray(v)) {
        if (v.length > cap.nodes - nodes) throw new MessagePackError("capacity");
        header(v.length, 144, void 0, 220, 221);
        for (let i = 0; i < v.length; i++) {
          const d = Object.getOwnPropertyDescriptor(v, String(i));
          if (!d || !("value" in d)) throw new MessagePackError("input");
          write(d.value, depth + 1);
        }
        return;
      }
      const keys = Object.keys(v);
      if (keys.length * 2 > cap.nodes - nodes) throw new MessagePackError("capacity");
      const entries = keys.map((k) => {
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (!d || !("value" in d)) throw new MessagePackError("input");
        return [k, d.value];
      });
      if (Object.getOwnPropertyDescriptor(v, extensionBrand)?.value === true) {
        const t = entries.find(([k]) => k === "extensionType")[1], data = entries.find(([k]) => k === "extensionData")[1];
        if (typeof t !== "number" || !Number.isInteger(t) || t < -128 || t > 127 || !(data instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && data.buffer instanceof SharedArrayBuffer) throw new MessagePackError("input");
        const fixed = [1, 2, 4, 8, 16].indexOf(data.length);
        if (fixed >= 0) byte(212 + fixed);
        else header(data.length, void 0, 199, 200, 201);
        byte(t & 255);
        append(data);
        return;
      }
      header(entries.length, 128, void 0, 222, 223);
      for (const [key, value] of entries) {
        write(key, depth + 1);
        write(value, depth + 1);
      }
    } finally {
      active.delete(v);
    }
  }
  function writeInt64(n) {
    if (n < -0x8000000000000000n || n > 0xffffffffffffffffn) throw new MessagePackError("input");
    byte(n < 0 ? 211 : 207);
    const start = reserve(8), d = new DataView(b.buffer);
    if (n < 0) d.setBigInt64(start, n);
    else d.setBigUint64(start, n);
  }
  write(input, 0);
  return b.slice(0, p);
}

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
function encodePupilCoreMessage(topic, data, attachments = [], maxBytes = 16 * 1024 ** 2) {
  if (!coreText(topic, 1024)) throw new PupilCoreError("input");
  let encoded;
  try {
    encoded = encodeMessagePack(data, { maxBytes });
  } catch {
    throw new PupilCoreError("input");
  }
  const snapshot = decodeMessagePack(encoded);
  coreObject(snapshot);
  if (snapshot.topic !== void 0 && snapshot.topic !== topic) throw new PupilCoreError("input");
  return coreFrames([new TextEncoder().encode(topic), encoded, ...attachments], maxBytes);
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/pupil-core/client.ts
var leased = /* @__PURE__ */ new WeakSet();
var utf82 = new TextEncoder();
async function bounded(run, signals, timeout) {
  if (signals.some((s) => s?.aborted)) throw new PupilCoreError("aborted");
  let timer;
  const listeners = [];
  try {
    return await Promise.race([Promise.resolve().then(run), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new PupilCoreError("deadline")), timeout);
      for (const s of signals) if (s) {
        const fn = () => reject(new PupilCoreError("aborted"));
        s.addEventListener("abort", fn, { once: true });
        listeners.push([s, fn]);
      }
    })]);
  } finally {
    clearTimeout(timer);
    for (const [s, fn] of listeners) s.removeEventListener("abort", fn);
  }
}
function sanitized(e) {
  return e instanceof PupilCoreError ? e : new PupilCoreError("transport");
}
async function connectPupilCore(input) {
  const o = { ...input }, source = createSource(o.source), timeout = coreInteger(o.timeoutMs ?? 1e4, 1, 3e5), closeTimeout = coreInteger(o.closeTimeoutMs ?? 2e3, 1, 3e4), maxBytes = coreInteger(o.maxMessageBytes ?? 16 * 1024 ** 2, 1024, 128 * 1024 ** 2), life = new AbortController();
  if (typeof o.openTransport !== "function" || o.authorize !== void 0 && typeof o.authorize !== "function" || o.expectedVersion !== void 0 && !coreText(o.expectedVersion)) throw new PupilCoreError("input");
  let closed = false, busy = false, closing, transport, publicationPort;
  const readers = /* @__PURE__ */ new Set();
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) {
    o.signal.removeEventListener("abort", abort);
    throw new PupilCoreError("aborted");
  }
  async function auth() {
    if (closed) throw new PupilCoreError("closed");
    try {
      await o.authorize?.();
    } catch {
      throw new PupilCoreError("ownership");
    }
    if (closed) throw new PupilCoreError("closed");
  }
  async function close() {
    if (closing) return closing;
    closed = true;
    life.abort();
    o.signal?.removeEventListener("abort", abort);
    closing = (async () => {
      let forced = false;
      const reports = await Promise.allSettled([...readers].map((r) => r.close()));
      forced = reports.some((r) => r.status === "rejected" || r.value.forced);
      if (transport) try {
        await bounded(() => transport.close(), [], closeTimeout);
        if (!transport.closed) forced = true;
        else leased.delete(transport);
      } catch {
        forced = true;
      }
      return { forced };
    })();
    return closing;
  }
  try {
    await bounded(auth, [life.signal], timeout);
    transport = await bounded(async () => {
      const port = await o.openTransport(life.signal);
      if (life.signal.aborted) {
        if (port && !leased.has(port)) void Promise.resolve(port.close()).catch(() => {
        });
        throw new PupilCoreError("aborted");
      }
      return port;
    }, [life.signal], timeout);
    if (!transport || typeof transport.request !== "function" || typeof transport.subscribe !== "function" || typeof transport.close !== "function" || transport.closed || leased.has(transport)) {
      transport = void 0;
      throw new PupilCoreError("ownership");
    }
    leased.add(transport);
  } catch (e) {
    await close();
    throw sanitized(e);
  }
  async function exchange(frames, signal) {
    if (closed) throw new PupilCoreError("closed");
    if (busy) throw new PupilCoreError("busy");
    busy = true;
    const controller = new AbortController();
    let sent = false;
    try {
      return await bounded(async () => {
        await auth();
        if (signal?.aborted || life.signal.aborted || controller.signal.aborted) throw new PupilCoreError("aborted");
        sent = true;
        const raw = coreFrames(await transport.request(frames, controller.signal), maxBytes);
        if (raw.length !== 1 || raw[0].length > 65536) throw new PupilCoreError("format");
        const sourceText = coreDecodeText(raw[0]);
        await auth();
        return { data: sourceText, sourceText, raw, receivedTimeMs: Date.now(), acknowledged: "reply-only" };
      }, [life.signal, signal], timeout);
    } catch (e) {
      if (sent) void close();
      throw sanitized(e);
    } finally {
      controller.abort();
      busy = false;
    }
  }
  async function call(method, input2, options = {}) {
    const commands = { version: "v", getTime: "t", getSubscriptionPort: "SUB_PORT", getPublicationPort: "PUB_PORT", startRecording: "R", stopRecording: "r", startCalibration: "C", stopCalibration: "c", setTime: "T" };
    if (!Object.hasOwn(commands, method)) throw new PupilCoreError("input");
    let command = commands[method];
    if (method === "startRecording") {
      const arg = input2;
      if (arg !== void 0) {
        if (!arg || typeof arg !== "object" || arg.sessionName !== void 0 && (!coreText(arg.sessionName, 512) || /[\/\\]/.test(arg.sessionName) || arg.sessionName === "." || arg.sessionName === "..")) throw new PupilCoreError("input");
        if (arg.sessionName !== void 0) command += " " + arg.sessionName;
      }
    } else if (method === "setTime") {
      const arg = input2;
      if (!arg || !Number.isFinite(arg.seconds)) throw new PupilCoreError("input");
      command += " " + arg.seconds;
    } else if (input2 !== void 0) throw new PupilCoreError("input");
    const response = await exchange([utf82.encode(command)], options.signal);
    let data = response.sourceText;
    try {
      if (method === "getSubscriptionPort" || method === "getPublicationPort") {
        if (!/^\d{1,5}$/.test(data)) throw new PupilCoreError("format");
        data = coreInteger(Number(data), 1, 65535);
      } else if (method === "getTime") {
        if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(data) || !Number.isFinite(Number(data))) throw new PupilCoreError("format");
        data = Number(data);
      } else if (method === "version") {
        if (!coreText(data)) throw new PupilCoreError("format");
      } else if (data !== (method === "setTime" ? "Timesync successful." : "OK")) throw new PupilCoreError("upstream");
    } catch (e) {
      void close();
      throw sanitized(e);
    }
    return { ...response, data };
  }
  async function forward(topic, data, attachments = [], options = {}) {
    const frames = encodePupilCoreMessage(topic, data, attachments, maxBytes), r = await exchange(frames, options.signal);
    if (!["Message forwarded.", "Notification received"].includes(r.sourceText)) {
      void close();
      throw new PupilCoreError("upstream");
    }
    return r;
  }
  async function notifyRaw(notification, options = {}) {
    if (!notification || !coreText(notification.subject) || notification.delay !== void 0 && (!Number.isFinite(notification.delay) || notification.delay < 0) || notification.remote_notify !== void 0 && !coreText(notification.remote_notify)) throw new PupilCoreError("input");
    const topic = (notification.remote_notify ? "remote_notify." : notification.delay ? "delayed_notify." : "notify.") + notification.subject, snapshot = decodePupilCoreMessage(encodePupilCoreMessage(topic, { ...notification, topic }, [], maxBytes), { maxBytes });
    return forward(snapshot.topic, snapshot.data, [], options);
  }
  async function notify(subject, fields2, options = {}) {
    if (!coreText(subject) || !fields2 || typeof fields2 !== "object") throw new PupilCoreError("input");
    const f = fields2, eye2 = f.eye_id;
    if (eye2 !== void 0 && eye2 !== 0 && eye2 !== 1) throw new PupilCoreError("input");
    if (f.detector_plugin_class_name !== void 0 && !coreText(f.detector_plugin_class_name)) throw new PupilCoreError("input");
    switch (subject) {
      case "frame_publishing.set_format":
        if (!["jpeg", "yuv", "bgr", "gray"].includes(f.format)) throw new PupilCoreError("input");
        break;
      case "pupil_detector.set_enabled":
        if (typeof f.value !== "boolean") throw new PupilCoreError("input");
        break;
      case "pupil_detector.set_roi":
        if (!Array.isArray(f.value) || f.value.length !== 4 || f.value.some((x) => !Number.isSafeInteger(x)) || f.value[0] >= f.value[2] || f.value[1] >= f.value[3]) throw new PupilCoreError("input");
        break;
      case "pupil_detector.set_properties":
        if (eye2 === void 0 || !coreText(f.detector_plugin_class_name)) throw new PupilCoreError("input");
        coreObject(f.values);
        break;
      case "pupil_detector.broadcast_properties":
        break;
      case "start_plugin":
      case "stop_plugin":
        if (!coreText(f.name)) throw new PupilCoreError("input");
        break;
      case "recording.should_start":
        if (f.session_name !== void 0 && !coreText(f.session_name)) throw new PupilCoreError("input");
        break;
      case "recording.should_stop":
      case "calibration.should_start":
      case "calibration.should_stop":
      case "service_process.should_stop":
        break;
      default:
        if (!/^eye_process\.should_(?:start|stop)\.[01]$/.test(subject) || eye2 !== Number(subject.at(-1))) throw new PupilCoreError("input");
    }
    return notifyRaw({ ...f, subject }, options);
  }
  async function annotate(input2, options = {}) {
    if (!input2 || !coreText(input2.label, 4096) || !Number.isFinite(input2.timestamp) || !Number.isFinite(input2.duration ?? 0) || (input2.duration ?? 0) < 0) throw new PupilCoreError("input");
    return forward("annotation", { ...input2.fields, topic: "annotation", label: input2.label, timestamp: input2.timestamp, duration: input2.duration ?? 0 }, [], options);
  }
  async function publish(topic, data, attachments = [], options = {}) {
    const frames = encodePupilCoreMessage(topic, data, attachments, maxBytes);
    if (!transport.publish) throw new PupilCoreError("unsupported");
    publicationPort ??= (await call("getPublicationPort", void 0, options)).data;
    const controller = new AbortController();
    try {
      await bounded(async () => {
        await auth();
        if (controller.signal.aborted) throw new PupilCoreError("aborted");
        await transport.publish(publicationPort, frames, controller.signal);
        await auth();
      }, [life.signal, options.signal], timeout);
      return { delivery: "queued-unconfirmed" };
    } catch (e) {
      throw sanitized(e);
    } finally {
      controller.abort();
    }
  }
  async function openStream(prefixes, options = {}) {
    if (!Array.isArray(prefixes) || !prefixes.length || prefixes.length > 32 || prefixes.some((x) => !coreText(x, 1024))) throw new PupilCoreError("input");
    const selected = Object.freeze([...new Set(prefixes)]), portNumber = await call("getSubscriptionPort", void 0, options), controller = new AbortController();
    let port;
    try {
      port = await bounded(async () => {
        await auth();
        const p = await transport.subscribe(portNumber.data, selected, controller.signal);
        if (controller.signal.aborted) {
          if (p && !leased.has(p)) void Promise.resolve(p.close()).catch(() => {
          });
          throw new PupilCoreError("aborted");
        }
        return p;
      }, [life.signal, options.signal], timeout);
    } catch (e) {
      controller.abort();
      throw sanitized(e);
    }
    if (!port || typeof port.read !== "function" || typeof port.close !== "function" || port.closed || leased.has(port)) {
      controller.abort();
      throw new PupilCoreError("ownership");
    }
    leased.add(port);
    let ended = false, reading = false, stop;
    const abort2 = () => {
      void reader.close();
    };
    life.signal.addEventListener("abort", abort2, { once: true });
    options.signal?.addEventListener("abort", abort2, { once: true });
    const reader = { get closed() {
      return ended;
    }, async read() {
      if (ended) throw new PupilCoreError("closed");
      if (reading) throw new PupilCoreError("busy");
      reading = true;
      try {
        return await bounded(async () => {
          await auth();
          if (controller.signal.aborted) throw new PupilCoreError("aborted");
          const message = decodePupilCoreMessage(await port.read(), { maxBytes });
          if (!selected.some((p) => message.topic.startsWith(p))) throw new PupilCoreError("ownership");
          await auth();
          return { ...message, source };
        }, [life.signal, controller.signal, options.signal], timeout);
      } catch (e) {
        void reader.close();
        throw sanitized(e);
      } finally {
        reading = false;
      }
    }, close() {
      if (stop) return stop;
      ended = true;
      controller.abort();
      life.signal.removeEventListener("abort", abort2);
      options.signal?.removeEventListener("abort", abort2);
      stop = (async () => {
        let forced = false;
        try {
          await bounded(() => port.close(), [], closeTimeout);
          forced = !port.closed;
        } catch {
          forced = true;
        }
        if (!forced) leased.delete(port);
        readers.delete(reader);
        if (forced) void close();
        return { forced };
      })();
      return stop;
    } };
    readers.add(reader);
    if (closed || options.signal?.aborted) {
      await reader.close();
      throw new PupilCoreError("aborted");
    }
    return reader;
  }
  async function* subscribe(prefixes, options = {}) {
    const reader = await openStream(prefixes, options);
    try {
      while (!reader.closed) yield await reader.read();
    } finally {
      await reader.close();
    }
  }
  let version;
  try {
    version = (await call("version", void 0)).data;
    if (o.expectedVersion !== void 0 && version !== o.expectedVersion) throw new PupilCoreError("ownership");
  } catch (e) {
    await close();
    throw sanitized(e);
  }
  return Object.freeze({ source, version, call, forward, notify, notifyRaw, annotate, publish, openStream, subscribe, close, get closed() {
    return closed;
  } });
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};
var bound = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/pupil-core/device.ts
var families = { gaze: ["gaze"], pupil: ["pupil"], fixation: ["fixation"], blink: ["blink"], surface: ["surfaces."], frame: ["frame."], annotation: ["annotation"], log: ["logging."], notification: ["notify.", "delayed_notify.", "remote_notify."], unknown: [] };
function pupilCoreDevice(mapping, input) {
  const o = { ...input, source: { ...input.source } }, routes = {};
  for (const metric of metricKeys(mapping)) {
    const kind = mapping[metric];
    if (typeof kind !== "string" || !Object.hasOwn(families, kind) || kind === "unknown") throw new PupilCoreError("input");
    routes[metric] = { select: (m) => m.kind === kind ? m : void 0, start: (c) => c.start(kind), stop: (c) => c.stop() };
  }
  const base = callbackDevice({
    id: "pupil-labs:core",
    transport: "pupil-core-zmq",
    bufferWhileIdle: false,
    maxBufferedReadings: 1,
    maxBufferedBytes: (o.maxMessageBytes ?? 16 * 1024 ** 2) + 1024,
    routes,
    retainedBytes: (m) => m.raw.reduce((n, b) => n + b.buffer.byteLength, 1024),
    connect: async (_input, callbacks, signal) => {
      const client = await connectPupilCore({ ...o, signal });
      let closed = false, opening = false, reader, controller;
      async function stop() {
        const active = reader;
        reader = void 0;
        controller?.abort();
        const result = active ? await active.close() : { forced: false };
        if (result.forced) {
          closed = true;
          await client.close();
        }
        return { ...result, recordingMayContinue: true };
      }
      async function close() {
        closed = true;
        await stop();
        await client.close();
      }
      const connection = { client, get closed() {
        return closed || client.closed;
      }, async start(kind) {
        if (closed || client.closed) throw new PupilCoreError("closed");
        if (reader || opening) throw new PupilCoreError("busy");
        opening = true;
        controller = new AbortController();
        try {
          const active = await client.openStream(families[kind], { signal: controller.signal });
          if (closed) {
            await active.close();
            throw new PupilCoreError("closed");
          }
          reader = active;
          void (async () => {
            let ignored = 0;
            try {
              while (reader === active && !active.closed) {
                const message = await active.read();
                if (reader !== active) break;
                if (message.kind !== kind) {
                  if (++ignored > 256) throw new PupilCoreError("capacity");
                  o.onIgnored?.(message);
                  continue;
                }
                ignored = 0;
                await callbacks.push(message);
              }
            } catch (e) {
              if (reader === active && !closed) {
                await stop();
                callbacks.fail(e);
              }
            }
          })();
        } finally {
          opening = false;
        }
      }, stop, close };
      return Object.freeze(connection);
    }
  });
  return Object.freeze({ ...base, commands: Object.freeze({ sendEvent: async (input2, context) => healthReading(await context.session.client.annotate(input2, { signal: context.signal })) }) });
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
function pupilCoreImageToRgba(input, options = {}) {
  return coreImageToRgba(
    readPupilCoreImage(input, options),
    coreImageLimits(options).maxOutputBytes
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
var codes = /* @__PURE__ */ new Set([
  "input",
  "format",
  "capacity",
  "unsupported",
  "ownership",
  "transport",
  "closed",
  "busy",
  "aborted",
  "deadline",
  "upstream",
  "dependency"
]);
function createPupilCoreImageWorker(input = {}) {
  const options = { ...input }, limits2 = coreImageOptions(options), timeout = coreInteger(options.timeoutMs ?? 15e3, 1, 12e4);
  let closed = false, worker, sequence = 0;
  let pending;
  function finish(error, result) {
    const current = pending;
    pending = void 0;
    current?.clean();
    if (error) current?.reject(error);
    else if (result) current?.resolve(result);
  }
  function shutdown(error) {
    if (closed) return;
    closed = true;
    finish(error);
    if (worker) {
      worker.removeEventListener("message", message);
      worker.removeEventListener("error", failed);
      worker.removeEventListener("messageerror", failed);
      try {
        worker.terminate();
      } catch {
      }
      worker = void 0;
    }
  }
  const failed = () => shutdown(new PupilCoreError("transport"));
  const message = (event) => {
    const value = event.data;
    if (closed) return;
    if (!pending || value?.id !== pending.id) {
      shutdown(new PupilCoreError("format"));
      return;
    }
    if (value.type === "error") {
      shutdown(
        new PupilCoreError(codes.has(value.code) ? value.code : "transport")
      );
      return;
    }
    if (value.type !== "result" || value.reading?.data?.format !== "rgba8" || !(value.reading.data.pixels instanceof Uint8Array) || value.reading.data.pixels.byteLength > limits2.maxOutputBytes || value.reading.raw?.kind !== "frame") {
      shutdown(new PupilCoreError("format"));
      return;
    }
    finish(void 0, value.reading);
  };
  return Object.freeze({
    get closed() {
      return closed;
    },
    close() {
      shutdown(new PupilCoreError("closed"));
    },
    async decode(frame, request = {}) {
      if (closed) throw new PupilCoreError("closed");
      if (pending) throw new PupilCoreError("busy");
      if (request.signal?.aborted) throw new PupilCoreError("aborted");
      if (frame?.kind !== "frame" || !Number.isFinite(frame.receivedTimeMs) || request.transferInput !== void 0 && typeof request.transferInput !== "boolean")
        throw new PupilCoreError("input");
      let raw;
      if (request.transferInput) {
        if (!Array.isArray(frame.raw) || frame.raw.length < 2 || frame.raw.length > 64)
          throw new PupilCoreError("input");
        let bytes = 0;
        for (const part of frame.raw) {
          if (!(part instanceof Uint8Array) || !(part.buffer instanceof ArrayBuffer) || part.byteOffset !== 0 || part.byteLength !== part.buffer.byteLength)
            throw new PupilCoreError("ownership");
          bytes += part.byteLength;
        }
        if (bytes > limits2.maxMessageBytes)
          throw new PupilCoreError("capacity");
        raw = frame.raw;
      } else raw = coreFrames(frame.raw, limits2.maxMessageBytes);
      if (!worker) {
        try {
          worker = options.workerFactory?.() ?? new Worker(
            new URL(
              "../workers/pupil-core-image-browser.js",
              import.meta.url
            ),
            { type: "module" }
          );
          worker.addEventListener("message", message);
          worker.addEventListener("error", failed);
          worker.addEventListener("messageerror", failed);
        } catch {
          shutdown(new PupilCoreError("dependency"));
          throw new PupilCoreError("dependency");
        }
      }
      const id = ++sequence;
      return await new Promise((resolve, reject) => {
        const abort = () => shutdown(new PupilCoreError("aborted")), timer = setTimeout(
          () => shutdown(new PupilCoreError("deadline")),
          timeout
        );
        pending = {
          id,
          resolve,
          reject,
          clean: () => {
            clearTimeout(timer);
            request.signal?.removeEventListener("abort", abort);
          }
        };
        request.signal?.addEventListener("abort", abort, { once: true });
        if (request.signal?.aborted) {
          abort();
          return;
        }
        try {
          worker.postMessage(
            {
              type: "decode",
              id,
              raw,
              receivedTimeMs: frame.receivedTimeMs,
              source: frame.source,
              options: { ...limits2, timeoutMs: timeout }
            },
            [...new Set(raw.map((part) => part.buffer))]
          );
        } catch {
          shutdown(new PupilCoreError("transport"));
        }
      });
    }
  });
}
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
export {
  MessagePackError,
  PupilCoreError,
  connectPupilCore,
  coreDecodeText,
  coreFrames,
  coreInteger,
  coreObject,
  coreText,
  createPupilCoreImageDecoder,
  createPupilCoreImageWorker,
  decodeMessagePack,
  decodePupilCoreMessage,
  encodeMessagePack,
  encodePupilCoreMessage,
  messagePackExtension,
  pupilCoreDevice,
  pupilCoreImageToRgba,
  readPupilCoreImage,
  startPupilCoreImageWorker
};
