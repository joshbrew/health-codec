// src/integrations/neon/models.ts
var NeonError = class extends Error {
  constructor(code, upstreamStatus) {
    super(`Neon: ${code}`);
    this.code = code;
    this.upstreamStatus = upstreamStatus;
    this.name = "NeonError";
  }
  code;
  upstreamStatus;
};
var neonEyeStateFields = ["pupil_diameter_left", "eyeball_center_left_x", "eyeball_center_left_y", "eyeball_center_left_z", "optical_axis_left_x", "optical_axis_left_y", "optical_axis_left_z", "pupil_diameter_right", "eyeball_center_right_x", "eyeball_center_right_y", "eyeball_center_right_z", "optical_axis_right_x", "optical_axis_right_y", "optical_axis_right_z"];
var neonEyelidFields = ["eyelid_angle_top_left", "eyelid_angle_bottom_left", "eyelid_aperture_left", "eyelid_angle_top_right", "eyelid_angle_bottom_right", "eyelid_aperture_right"];
var neonMonocularFields = ["mono_left_x", "mono_left_y", "mono_right_x", "mono_right_y"];
Object.freeze(neonEyeStateFields);
Object.freeze(neonEyelidFields);
Object.freeze(neonMonocularFields);

// src/integrations/neon/codec.ts
function neonInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new NeonError("input");
  return n;
}
function neonBytes(input, max = 1024 * 1024) {
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new NeonError("input");
  if (input.byteLength > max) throw new NeonError("capacity");
  return new Uint8Array(input);
}
function decodeNeonGaze(input) {
  const bytes = neonBytes(input, 4096), len = bytes.length;
  if (![9, 17, 25, 65, 89, 105].includes(len)) throw new NeonError("unsupported");
  const d = new DataView(bytes.buffer), out = { worn: bytes[8] === 255, wornByte: bytes[8], byteLength: len };
  const x = d.getFloat32(0), y = d.getFloat32(4);
  if (len === 17) return { ...out, format: "dual-monocular", left: { x, y }, right: { x: d.getFloat32(9), y: d.getFloat32(13) } };
  Object.assign(out, { x, y, format: len === 9 ? "binocular" : len === 25 ? "binocular-dual-monocular" : len === 65 ? "eyestate" : len === 89 ? "eyestate-eyelid" : "eyestate-eyelid-dual-monocular" });
  const fields = len === 25 ? neonMonocularFields : len === 9 ? [] : [...neonEyeStateFields, ...len >= 89 ? neonEyelidFields : [], ...len === 105 ? neonMonocularFields : []];
  fields.forEach((f, i) => out[f] = d.getFloat32(9 + 4 * i));
  return out;
}
function decodeNeonEyeEvent(input) {
  const b = neonBytes(input, 65536);
  if (b.length < 4) throw new NeonError("format");
  const d = new DataView(b.buffer), type = d.getInt32(0), length = type < 2 && type >= 0 ? 60 : type === 2 || type === 3 ? 12 : type === 4 ? 20 : type === 5 ? 4 : void 0;
  if (length === void 0) return { kind: "unknown", event_type: type, raw: b };
  if (b.length !== length) throw new NeonError("format");
  if (type === 5) return { kind: "keepalive", event_type: 5 };
  const out = { kind: ["saccade", "fixation", "saccade-onset", "fixation-onset", "blink"][type], event_type: type, start_time_ns: d.getBigInt64(4) };
  if (type < 2 || type === 4) out.end_time_ns = d.getBigInt64(12);
  if (type < 2) ["start_gaze_x", "start_gaze_y", "end_gaze_x", "end_gaze_y", "mean_gaze_x", "mean_gaze_y", "amplitude_pixels", "amplitude_angle_deg", "mean_velocity", "max_velocity"].forEach((key, i) => out[key] = d.getFloat32(20 + i * 4));
  return out;
}
function decodeNeonImu(input) {
  const b = neonBytes(input, 65536);
  let fields = 0;
  function message(bytes, kind) {
    let offset = 0;
    const out = {}, unknown = [];
    const take = (n) => {
      if (n < 0 || offset + n > bytes.length) throw new NeonError("format");
      const p = offset;
      offset += n;
      return p;
    };
    const varint = () => {
      let u = 0n;
      for (let i = 0; i < 10; i++) {
        const v = bytes[take(1)];
        if (i === 9 && v > 1) throw new NeonError("format");
        u |= BigInt(v & 127) << BigInt(7 * i);
        if (!(v & 128)) return u;
      }
      throw new NeonError("format");
    };
    while (offset < bytes.length) {
      if (++fields > 4096) throw new NeonError("capacity");
      const start = offset, tag = varint();
      if (tag > 0xffffffffn || tag < 8n) throw new NeonError("format");
      const id = Number(tag >> 3n), wire = Number(tag & 7n);
      let value, body;
      if (wire === 0) value = varint();
      else if (wire === 1) value = bytes.subarray(take(8), offset);
      else if (wire === 2) {
        const n = varint();
        if (n > BigInt(bytes.length)) throw new NeonError("format");
        const p = take(Number(n));
        body = bytes.subarray(p, offset);
        value = body;
      } else if (wire === 5) {
        const p = take(4);
        value = new DataView(bytes.buffer, bytes.byteOffset + p, 4).getFloat32(0, true);
      } else throw new NeonError("unsupported");
      const known = kind === "root" && id <= 4 || kind === "vector" && id <= 4 || kind === "quaternion" && id <= 5;
      if (!known) {
        unknown.push(bytes.slice(start, offset));
        continue;
      }
      if (kind === "root") {
        if (id === 1) {
          if (wire !== 0) throw new NeonError("format");
          out.tsNs = value;
        } else {
          if (wire !== 2) throw new NeonError("format");
          const key = ["", "", "accelData", "gyroData", "rotVecData"][id], previous = out[key], next = message(body, id === 4 ? "quaternion" : "vector");
          out[key] = { ...previous, ...next, unknownFields: [...previous?.unknownFields ?? [], ...next.unknownFields] };
        }
      } else {
        const key = (kind === "quaternion" ? ["", "w", "x", "y", "z", "reserved"] : ["", "x", "y", "z", "reserved"])[id];
        if (wire !== (kind === "vector" && id === 4 ? 0 : 5)) throw new NeonError("format");
        out[key] = typeof value === "bigint" ? Number(BigInt.asIntN(32, value)) : value;
      }
    }
    out.unknownFields = unknown;
    return out;
  }
  return message(b, "root");
}
function decodeNeonRtp(input) {
  const b = neonBytes(input), d = new DataView(b.buffer);
  if (b.length < 12 || b[0] >> 6 !== 2) throw new NeonError("format");
  let p = 12 + (b[0] & 15) * 4;
  if (p > b.length) throw new NeonError("format");
  const csrc = Array.from({ length: b[0] & 15 }, (_, i) => d.getUint32(12 + 4 * i));
  let extension;
  if (b[0] & 16) {
    if (p + 4 > b.length) throw new NeonError("format");
    const size = d.getUint16(p + 2) * 4;
    if (p + 4 + size > b.length) throw new NeonError("format");
    extension = { profile: d.getUint16(p), bytes: b.subarray(p + 4, p + 4 + size) };
    p += 4 + size;
  }
  const pad = b[0] & 32 ? b.at(-1) : 0;
  if (b[0] & 32 && (!pad || pad > b.length - p)) throw new NeonError("format");
  return { payloadType: b[1] & 127, marker: !!(b[1] & 128), sequence: d.getUint16(2), timestamp: d.getUint32(4), ssrc: d.getUint32(8), csrc, extension, payload: b.subarray(p, b.length - pad), raw: b };
}
function decodeNeonRtcp(input) {
  const b = neonBytes(input), d = new DataView(b.buffer), reports = [];
  let p = 0;
  if (b.length < 4) throw new NeonError("format");
  while (p < b.length) {
    if (p + 4 > b.length || b[p] >> 6 !== 2) throw new NeonError("format");
    const size = (d.getUint16(p + 2) + 1) * 4;
    if (p + size > b.length) throw new NeonError("format");
    let content = size;
    if (b[p] & 32) {
      const pad = b[p + size - 1];
      if (p + size !== b.length || !pad || pad > size - 4) throw new NeonError("format");
      content -= pad;
    }
    if (b[p + 1] === 200) {
      if (content < 28 + 24 * (b[p] & 31)) throw new NeonError("format");
      reports.push({ ssrc: d.getUint32(p + 4), ntpSeconds: d.getUint32(p + 8), ntpFraction: d.getUint32(p + 12), rtpTimestamp: d.getUint32(p + 16), packetCount: d.getUint32(p + 20), octetCount: d.getUint32(p + 24), raw: b.slice(p, p + size) });
    }
    p += size;
  }
  return reports;
}
function neonUnixNanoseconds(packet, anchor, clockRate) {
  neonInteger(clockRate, 1, 1e9);
  neonInteger(anchor.ntpEra, 0, 100);
  if (packet.ssrc !== anchor.ssrc) throw new NeonError("ownership");
  for (const value of [packet.timestamp, packet.ssrc, anchor.rtpTimestamp, anchor.ntpSeconds, anchor.ntpFraction, anchor.ssrc]) neonInteger(value, 0, 4294967295);
  const delta = packet.timestamp - anchor.rtpTimestamp | 0, denominator = 4294967296n * BigInt(clockRate), n = (BigInt(anchor.ntpFraction) * BigInt(clockRate) + BigInt(delta) * 4294967296n) * 1000000000n;
  let q = n / denominator;
  if (n < 0n && n % denominator) q--;
  return (BigInt(anchor.ntpEra) * 4294967296n + BigInt(anchor.ntpSeconds) - 2208988800n) * 1000000000n + q;
}

// src/integrations/neon/json.ts
function parseNeonJson(source) {
  if (typeof source !== "string" || source.length > 1024 * 1024) throw new NeonError("capacity");
  let p = 0, nodes = 0;
  const bad = () => {
    throw new NeonError("format");
  }, white = () => {
    while (/[\x20\t\r\n]/.test(source[p] ?? "!")) p++;
  };
  function value(depth) {
    white();
    if (depth > 32 || ++nodes > 65536) throw new NeonError("capacity");
    const c = source[p];
    if (c === '"') {
      const start = p++;
      while (p < source.length) {
        const x = source[p++];
        if (x === "\\") {
          p++;
          continue;
        }
        if (x === '"') {
          try {
            return JSON.parse(source.slice(start, p));
          } catch {
            return bad();
          }
        }
      }
      return bad();
    }
    if (c === "[") {
      p++;
      const out = [];
      white();
      if (source[p] === "]") {
        p++;
        return out;
      }
      for (; ; ) {
        out.push(value(depth + 1));
        white();
        if (source[p] === "]") {
          p++;
          return out;
        }
        if (source[p++] !== ",") return bad();
      }
    }
    if (c === "{") {
      p++;
      const out = /* @__PURE__ */ Object.create(null);
      white();
      if (source[p] === "}") {
        p++;
        return out;
      }
      for (; ; ) {
        white();
        if (source[p] !== '"') return bad();
        const key = value(depth + 1);
        if (typeof key !== "string" || Object.hasOwn(out, key)) return bad();
        white();
        if (source[p++] !== ":") return bad();
        out[key] = value(depth + 1);
        white();
        if (source[p] === "}") {
          p++;
          return out;
        }
        if (source[p++] !== ",") return bad();
      }
    }
    for (const [word, v] of [["true", true], ["false", false], ["null", null]]) if (source.startsWith(word, p)) {
      p += word.length;
      return v;
    }
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(source.slice(p));
    if (!match) return bad();
    const token = match[0];
    p += token.length;
    if (token.length > 128) throw new NeonError("capacity");
    const num = Number(token);
    if (!Number.isFinite(num)) return bad();
    if (!/[.eE]/.test(token) && !Number.isSafeInteger(num)) return BigInt(token);
    return num;
  }
  const parsed = value(0);
  white();
  if (p !== source.length) return bad();
  return parsed;
}
function stringifyNeonJson(input) {
  let nodes = 0, chars = 0;
  const active = /* @__PURE__ */ new Set();
  const spend = (s) => {
    chars += s.length;
    if (chars > 1024 * 1024) throw new NeonError("capacity");
    return s;
  };
  function write(v, depth) {
    if (++nodes > 65536 || depth > 32) throw new NeonError("capacity");
    if (v === null) return "null";
    if (typeof v === "string") return spend(JSON.stringify(v));
    if (typeof v === "boolean") return String(v);
    if (typeof v === "number") {
      if (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v)) throw new NeonError("input");
      return spend(Object.is(v, -0) ? "-0" : JSON.stringify(v));
    }
    if (typeof v === "bigint") {
      const s = String(v);
      if (s.length > 128) throw new NeonError("capacity");
      return spend(s);
    }
    if (!v || typeof v !== "object" || active.has(v) || !Array.isArray(v) && ![null, Object.prototype].includes(Object.getPrototypeOf(v))) throw new NeonError("input");
    active.add(v);
    try {
      if (Array.isArray(v)) {
        const parts2 = [];
        for (let i = 0; i < v.length; i++) {
          const d = Object.getOwnPropertyDescriptor(v, String(i));
          if (!d || !("value" in d)) throw new NeonError("input");
          parts2.push(write(d.value, depth + 1));
        }
        return "[" + parts2.join(",") + "]";
      }
      const parts = [];
      for (const k of Object.keys(v)) {
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (!d || !("value" in d)) throw new NeonError("input");
        if (d.value === void 0) continue;
        parts.push(spend(JSON.stringify(k)) + ":" + write(d.value, depth + 1));
      }
      return "{" + parts.join(",") + "}";
    } finally {
      active.delete(v);
    }
  }
  const result = write(input, 0);
  if (new TextEncoder().encode(result).byteLength > 1024 * 1024) throw new NeonError("capacity");
  return result;
}
function neonObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array) throw new NeonError("format");
}

// src/integrations/neon/watch-status.ts
async function* watchStatus(options, context) {
  const o = { ...options }, controller = new AbortController(), maxMessages = neonInteger(o.maxQueuedMessages ?? 32, 1, 1024), maxBytes = neonInteger(o.maxQueuedBytes ?? 1024 ** 2, 1024, 16 * 1024 ** 2), maxMessage = neonInteger(o.maxMessageBytes ?? 262144, 1, 1024 ** 2), timeout = neonInteger(o.connectTimeoutMs ?? 1e4, 1, 3e5);
  let terminal, queuedBytes = 0, wake, socket, timer;
  const queue = [];
  const stop = (e) => {
    if (terminal) return;
    terminal = e;
    controller.abort();
    try {
      socket?.close(1e3, "health-codec");
    } catch {
    }
    wake?.();
  };
  const abort = () => stop(new NeonError("aborted")), closed = () => stop(new NeonError("closed"));
  o.signal?.addEventListener("abort", abort, { once: true });
  context.lifetime.addEventListener("abort", closed, { once: true });
  const message = (event) => {
    if (terminal) return;
    try {
      const text2 = event.data;
      if (typeof text2 !== "string") throw new NeonError("format");
      if (text2.length > maxMessage) throw new NeonError("capacity");
      const rawBytes = new TextEncoder().encode(text2);
      if (rawBytes.length > maxMessage) throw new NeonError("capacity");
      const native = parseNeonJson(text2);
      let entries;
      if (Array.isArray(native)) entries = native.map(validateNeonStatusEntry);
      else {
        neonObject(native);
        entries = Array.isArray(native.result) ? native.result.map(validateNeonStatusEntry) : [validateNeonStatusEntry(native)];
      }
      if (entries.some((e) => e.model === "Phone" && e.data.device_id !== context.expectedDeviceId)) throw new NeonError("ownership");
      const bytes = rawBytes.length + text2.length * 2 + 1024;
      if (queue.length >= maxMessages || queuedBytes + bytes > maxBytes) throw new NeonError("capacity");
      queue.push({ reading: { data: { entries, native }, rawBytes, sourceText: text2, receivedTimeMs: Date.now() }, bytes });
      queuedBytes += bytes;
      wake?.();
    } catch (e) {
      stop(e instanceof NeonError ? e : new NeonError("format"));
    }
  };
  const failed = () => stop(new NeonError("transport")), ended = () => stop(new NeonError("closed")), opened = () => {
    clearTimeout(timer);
  };
  try {
    if (o.signal?.aborted) abort();
    if (context.lifetime.aborted) closed();
    if (terminal) throw terminal;
    await context.setup(controller.signal);
    if (terminal) throw terminal;
    const url = new URL("/api/status", context.origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    socket = o.socketFactory ? o.socketFactory(url.href) : new WebSocket(url.href);
    if (!socket || typeof socket.close !== "function" || typeof socket.addEventListener !== "function") throw new NeonError("input");
    socket.addEventListener("message", message);
    socket.addEventListener("error", failed);
    socket.addEventListener("close", ended);
    socket.addEventListener("open", opened);
    timer = setTimeout(() => stop(new NeonError("deadline")), timeout);
    if (socket.readyState === 1) opened(new Event("open"));
    else if (socket.readyState !== 0) stop(new NeonError("closed"));
    for (; ; ) {
      if (terminal) throw terminal;
      const next = queue.shift();
      if (!next) {
        await new Promise((resolve) => {
          wake = resolve;
        });
        wake = void 0;
        continue;
      }
      queuedBytes -= next.bytes;
      await context.authorize(controller.signal);
      if (terminal) throw terminal;
      yield next.reading;
    }
  } catch (e) {
    throw e instanceof NeonError ? e : new NeonError("transport");
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", abort);
    context.lifetime.removeEventListener("abort", closed);
    controller.abort();
    queue.length = 0;
    queuedBytes = 0;
    if (socket) {
      socket.removeEventListener("message", message);
      socket.removeEventListener("error", failed);
      socket.removeEventListener("close", ended);
      socket.removeEventListener("open", opened);
      try {
        socket.close(1e3, "health-codec");
      } catch {
      }
    }
  }
}

// src/integrations/neon/http.ts
var routes = { status: ["GET", "/api/status"], startRecording: ["POST", "/api/recording:start"], stopRecording: ["POST", "/api/recording:stop_and_save"], cancelRecording: ["POST", "/api/recording:cancel"], sendEvent: ["POST", "/api/event"], getTemplate: ["GET", "/api/template_def"], getTemplateData: ["GET", "/api/template_data"], setTemplateData: ["POST", "/api/template_data"], getCameraControl: ["GET", "/api/camera_control"], setCameraControl: ["POST", "/api/camera_control"], getCalibration: ["GET", "/calibration.bin"] };
var text = (v, max = 512) => typeof v === "string" && v.length > 0 && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
var integer = (v) => typeof v === "bigint" || typeof v === "number" && Number.isSafeInteger(v);
function validateNeonStatusEntry(value) {
  neonObject(value);
  if (!text(value.model)) throw new NeonError("format");
  neonObject(value.data);
  const d = value.data;
  if (value.model === "Phone" && !text(d.device_id)) throw new NeonError("format");
  if (value.model === "Sensor" && (!text(d.sensor) || !text(d.conn_type) || typeof d.connected !== "boolean" || d.connected && (!text(d.protocol) || !text(d.ip) || typeof d.port !== "number" || !Number.isSafeInteger(d.port) || d.port < 1 || d.port > 65535 || typeof d.params !== "string" || d.params.length > 4096 || /[\r\n\0]/.test(d.params)))) throw new NeonError("format");
  if (value.model === "Event" && !integer(d.timestamp) || value.model === "Recording" && d.rec_duration_ns !== void 0 && !integer(d.rec_duration_ns)) throw new NeonError("format");
  return value;
}
function createNeonClient(input) {
  const o = { ...input };
  let url;
  try {
    url = new URL(o.origin);
  } catch {
    throw new NeonError("input");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash || !text(o.expectedDeviceId) || o.authorize !== void 0 && typeof o.authorize !== "function") throw new NeonError("input");
  const origin = url.origin, expectedDeviceId = o.expectedDeviceId, fetcher = o.fetch ?? globalThis.fetch;
  if (typeof fetcher !== "function") throw new NeonError("input");
  const timeout = neonInteger(o.timeoutMs ?? 1e4, 1, 3e5), maxBytes = neonInteger(o.maxResponseBytes ?? 1024 * 1024, 1, 16 * 1024 * 1024), life = new AbortController();
  let closed = false;
  async function operation(signal, run) {
    if (closed) throw new NeonError("closed");
    if (signal?.aborted) throw new NeonError("aborted");
    const controller = new AbortController();
    let cancel = () => {
    };
    const abort = () => {
      controller.abort();
      cancel(new NeonError("aborted"));
    }, close = () => {
      controller.abort();
      cancel(new NeonError("closed"));
    };
    signal?.addEventListener("abort", abort, { once: true });
    life.signal.addEventListener("abort", close, { once: true });
    const timer = setTimeout(() => {
      controller.abort();
      cancel(new NeonError("deadline"));
    }, timeout);
    try {
      return await Promise.race([Promise.resolve().then(() => run(controller.signal)), new Promise((_, reject) => {
        cancel = reject;
      })]);
    } catch (e) {
      throw e instanceof NeonError ? e : new NeonError("transport");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      life.signal.removeEventListener("abort", close);
      controller.abort();
    }
  }
  async function auth(signal) {
    if (closed) throw new NeonError("closed");
    if (signal.aborted) throw new NeonError("aborted");
    try {
      await o.authorize?.();
    } catch {
      throw new NeonError("ownership");
    }
    if (signal.aborted) throw new NeonError("aborted");
    if (closed) throw new NeonError("closed");
  }
  async function wire(path, method, signal, body, binary = false) {
    await auth(signal);
    let response;
    try {
      response = await fetcher(origin + path, { method, body, signal, redirect: "error", credentials: "omit", cache: "no-store", headers: { Accept: binary ? "application/octet-stream" : "application/json", ...body === void 0 ? {} : { "Content-Type": "application/json" } } });
    } catch {
      if (signal.aborted) throw new NeonError("aborted");
      throw new NeonError("transport");
    }
    let reader;
    try {
      if (response.status !== 200) throw new NeonError("upstream", response.status);
      if (response.url && new URL(response.url).origin !== origin) throw new NeonError("ownership");
      const length = response.headers.get("content-length");
      if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new NeonError("capacity");
      const chunks = [];
      let size = 0;
      reader = response.body?.getReader();
      if (!reader) throw new NeonError("format");
      for (; ; ) {
        if (signal.aborted) throw new NeonError("aborted");
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > maxBytes) throw new NeonError("capacity");
        chunks.push(new Uint8Array(part.value));
      }
      await auth(signal);
      const rawBytes = new Uint8Array(size);
      let p = 0;
      for (const chunk of chunks) {
        rawBytes.set(chunk, p);
        p += chunk.length;
      }
      if (binary) return { data: rawBytes, rawBytes, receivedTimeMs: Date.now() };
      let sourceText;
      try {
        sourceText = new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
      } catch {
        throw new NeonError("format");
      }
      return { data: parseNeonJson(sourceText), sourceText, rawBytes, receivedTimeMs: Date.now() };
    } finally {
      if (reader) {
        await reader.cancel().catch(() => {
        });
        reader.releaseLock();
      } else {
        await response.body?.cancel().catch(() => {
        });
      }
    }
  }
  async function status(signal) {
    const response = await wire("/api/status", "GET", signal);
    neonObject(response.data);
    if (!Array.isArray(response.data.result)) throw new NeonError("format");
    const entries = response.data.result.map(validateNeonStatusEntry), phones = entries.filter((e) => e.model === "Phone");
    if (phones.length !== 1 || phones[0].data.device_id !== expectedDeviceId) throw new NeonError("ownership");
    return response;
  }
  async function call(method, input2, request = {}) {
    if (!Object.hasOwn(routes, method)) throw new NeonError("input");
    const [verb, base] = routes[method];
    let path = base, body;
    if (["status", "startRecording", "stopRecording", "cancelRecording", "getTemplate", "getTemplateData", "getCalibration"].includes(method) && input2 !== void 0) throw new NeonError("input");
    if (method === "sendEvent") {
      const event = input2;
      if (!event || !text(event.name, 4096) || event.timestamp !== void 0 && (typeof event.timestamp !== "bigint" || event.timestamp < 0n || event.timestamp > 0x7fffffffffffffffn)) throw new NeonError("input");
      body = stringifyNeonJson({ name: event.name, ...event.timestamp === void 0 ? {} : { timestamp: event.timestamp } });
    }
    if (method === "setTemplateData") {
      body = stringifyNeonJson(input2);
      const snapshot = parseNeonJson(body);
      neonObject(snapshot);
      for (const value of Object.values(snapshot)) if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) throw new NeonError("input");
    }
    if (method === "getCameraControl" || method === "setCameraControl") {
      const parameters = input2;
      if (!parameters || typeof parameters !== "object" || parameters.camera !== void 0 && parameters.camera !== "world") throw new NeonError("input");
      const query = new URLSearchParams({ camera: "world" }), controls = ["ae_mode", "man_exp", "gain", "brightness", "contrast", "gamma"];
      if (method === "getCameraControl") {
        if (!controls.includes(parameters.control)) throw new NeonError("input");
        query.set(parameters.control, "");
      } else {
        let count = 0;
        for (const [key, value] of Object.entries(parameters)) {
          if (key === "camera") continue;
          if (!controls.includes(key) || (key === "ae_mode" ? !["auto", "manual"].includes(value) : !Number.isSafeInteger(value))) throw new NeonError("input");
          query.set(key, String(value));
          count++;
        }
        if (!count) throw new NeonError("input");
      }
      path += "?" + query.toString();
    }
    return operation(request.signal, async (signal) => {
      if (method === "status") return await status(signal);
      await status(signal);
      const response = await wire(path, verb, signal, body, method === "getCalibration");
      if (method !== "getCalibration") {
        neonObject(response.data);
        if (method !== "setCameraControl" && !Object.hasOwn(response.data, "result")) throw new NeonError("format");
        const result = response.data.result;
        if (["startRecording", "stopRecording", "cancelRecording"].includes(method)) {
          neonObject(result);
          if (!text(result.id) || result.rec_duration_ns !== void 0 && !integer(result.rec_duration_ns)) throw new NeonError("format");
        }
        if (method === "sendEvent") {
          neonObject(result);
          if (typeof result.timestamp !== "bigint" && (typeof result.timestamp !== "number" || !Number.isSafeInteger(result.timestamp))) throw new NeonError("format");
        }
        if (method === "getTemplateData" || method === "setTemplateData") {
          neonObject(result);
          if (Object.values(result).some((v) => !Array.isArray(v) || v.some((x) => typeof x !== "string"))) throw new NeonError("format");
        }
        if (method === "getTemplate") {
          neonObject(result);
          if (result.items !== void 0 && (!Array.isArray(result.items) || result.items.some((v) => {
            neonObject(v);
            return typeof v.widget_type !== "string";
          }))) throw new NeonError("format");
        }
        if (method === "getCameraControl") {
          neonObject(result);
          if (typeof result.control_name !== "string" || typeof result.value_type !== "string") throw new NeonError("format");
          if (typeof result.current_value === "number") {
            if (!Number.isSafeInteger(result.current_value) || !Number.isSafeInteger(result.value_min) || !Number.isSafeInteger(result.value_max)) throw new NeonError("format");
          } else if (typeof result.current_value !== "string" || !Array.isArray(result.allowed_values) || result.allowed_values.some((x) => typeof x !== "string")) throw new NeonError("format");
        }
      }
      return response;
    });
  }
  return Object.freeze({ origin, expectedDeviceId, call, getStatus: (request = {}) => call("status", void 0, request), watchStatus: (options = {}) => watchStatus(options, { origin, expectedDeviceId, lifetime: life.signal, setup: async (signal) => {
    await call("status", void 0, { signal });
  }, authorize: (signal) => operation(signal, auth) }), close() {
    closed = true;
    life.abort();
  } });
}
function selectNeonSensor(status, sensor, connectionType = "DIRECT") {
  const matches = status.result.filter((e) => e.model === "Sensor" && e.data.sensor === sensor && e.data.connected === true && e.data.conn_type === connectionType);
  if (matches.length !== 1) throw new NeonError("unsupported");
  validateNeonStatusEntry(matches[0]);
  return matches[0].data;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/neon/session.ts
var leases = /* @__PURE__ */ new WeakSet();
async function connectNeon(options) {
  const o = { ...options }, source = createSource(o.source), client = createNeonClient(o), life = new AbortController();
  if (source.deviceId !== o.expectedDeviceId) {
    client.close();
    throw new NeonError("ownership");
  }
  const timeout = neonInteger(o.streamTimeoutMs ?? 15e3, 1, 3e5), closeTimeout = neonInteger(o.closeTimeoutMs ?? 2e3, 1, 3e4), batchPackets = neonInteger(o.batchPackets ?? 8, 1, 256), maxBytes = neonInteger(o.maxBatchBytes ?? 262144, 1024, 16 * 1024 ** 2), ntpEra = neonInteger(o.ntpEra ?? 0, 0, 100), maxAge = neonInteger(o.maxClockAgeMs ?? 3e4, 1, 36e5);
  if (typeof o.openStream !== "function" || typeof o.onBatch !== "function" || typeof o.onError !== "function") throw new NeonError("input");
  let closed = false, opening = false, sequence = 0;
  let active;
  const cancelled = /* @__PURE__ */ new Set();
  function bound2(run, ms = timeout) {
    return new Promise((resolve, reject) => {
      if (closed) {
        reject(new NeonError("closed"));
        return;
      }
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancelled.delete(cancel);
        error ? reject(error) : resolve(value);
      }, cancel = (e) => finish(e), timer = setTimeout(() => finish(new NeonError("deadline")), ms);
      cancelled.add(cancel);
      Promise.resolve().then(run).then((v) => finish(void 0, v), (e) => finish(e instanceof NeonError ? e : new NeonError("transport")));
    });
  }
  async function stop() {
    const state = active;
    if (!state) return { forced: false, portClosed: true, recordingMayContinue: true };
    if (state.stop) return state.stop;
    state.stopping = true;
    for (const cancel of [...cancelled]) cancel(new NeonError("closed"));
    state.stop = (async () => {
      let forced = true;
      try {
        let timer;
        const result = await Promise.race([Promise.resolve().then(() => state.port.close()), new Promise((resolve) => {
          timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
        })]).finally(() => clearTimeout(timer));
        forced = result.forced || !state.port.closed;
      } catch {
      }
      state.controller.abort();
      if (!forced) leases.delete(state.port);
      else {
        closed = true;
        client.close();
        life.abort();
      }
      if (active === state) active = void 0;
      return { forced, portClosed: state.port.closed, recordingMayContinue: true };
    })();
    return state.stop;
  }
  async function close() {
    if (!closed) {
      closed = true;
      client.close();
      for (const cancel of [...cancelled]) cancel(new NeonError("closed"));
      if (opening && !active) life.abort();
    }
    o.signal?.removeEventListener("abort", abort);
    await stop();
    life.abort();
  }
  const abort = () => {
    for (const cancel of [...cancelled]) cancel(new NeonError("aborted"));
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) {
    await close();
    throw new NeonError("aborted");
  }
  try {
    await client.getStatus({ signal: life.signal });
  } catch (e) {
    await close();
    throw e;
  }
  async function start(sensor) {
    if (closed) throw new NeonError("closed");
    if (active || opening) throw new NeonError("busy");
    opening = true;
    try {
      const status = await client.getStatus({ signal: life.signal }), descriptor = Object.freeze({ ...selectNeonSensor(status.data, sensor, o.connectionType) }), controller = new AbortController(), abortPort = () => controller.abort();
      life.signal.addEventListener("abort", abortPort, { once: true });
      let port;
      try {
        port = await bound2(async () => {
          const p = await o.openStream(descriptor, controller.signal);
          if (closed || controller.signal.aborted) {
            await p.close().catch(() => {
            });
            throw new NeonError("closed");
          }
          return p;
        });
      } catch (e) {
        controller.abort();
        life.signal.removeEventListener("abort", abortPort);
        await close();
        throw e;
      }
      if (!port || typeof port.read !== "function" || typeof port.close !== "function" || leases.has(port)) {
        controller.abort();
        life.signal.removeEventListener("abort", abortPort);
        await close();
        throw new NeonError("ownership");
      }
      leases.add(port);
      const state = { port, controller, stopping: false };
      active = state;
      if (port.closed || !port.descriptor || port.descriptor.sensor !== sensor || typeof port.descriptor.encoding !== "string" || !port.descriptor.encoding || typeof port.descriptor.sdp !== "string" || port.descriptor.sdp.length > 262144 || !Number.isInteger(port.descriptor.payloadType) || port.descriptor.payloadType < 0 || port.descriptor.payloadType > 127 || !Number.isSafeInteger(port.descriptor.clockRate) || port.descriptor.clockRate < 1 || port.descriptor.clockRate > 1e9) {
        life.signal.removeEventListener("abort", abortPort);
        await stop();
        await close();
        throw new NeonError("ownership");
      }
      const streamDescriptor = Object.freeze({ ...port.descriptor });
      const pump = async () => {
        let anchor, last, ssrc;
        try {
          while (active === state && !controller.signal.aborted && !state.stopping) {
            const readings = [];
            let size = 0;
            await bound2(async () => {
              let controls = 0;
              while (readings.length < batchPackets) {
                if (controller.signal.aborted) throw new NeonError("closed");
                const part = await port.read();
                if (controller.signal.aborted) throw new NeonError("closed");
                if (!Number.isFinite(part.receivedTimeMs)) throw new NeonError("format");
                if (part.kind === "rtcp") {
                  if (++controls > 256) throw new NeonError("capacity");
                  for (const report of decodeNeonRtcp(part.bytes)) if (ssrc === void 0 || report.ssrc === ssrc) anchor = Object.freeze({ ssrc: report.ssrc, rtpTimestamp: report.rtpTimestamp, ntpSeconds: report.ntpSeconds, ntpFraction: report.ntpFraction, ntpEra, receivedTimeMs: part.receivedTimeMs });
                  continue;
                }
                if (part.kind !== "rtp") throw new NeonError("format");
                const packet = decodeNeonRtp(part.bytes);
                if (packet.payloadType !== streamDescriptor.payloadType) throw new NeonError("format");
                if (ssrc === void 0) ssrc = packet.ssrc;
                else if (ssrc !== packet.ssrc) throw new NeonError("ownership");
                if (anchor?.ssrc !== ssrc) anchor = void 0;
                const delta = last === void 0 ? void 0 : (packet.sequence - last + 65536) % 65536, sequenceStatus = delta === void 0 ? "first" : delta === 1 ? "next" : delta === 0 || delta >= 32768 ? "duplicate-or-reordered" : "gap";
                if (delta === void 0 || delta > 0 && delta < 32768) last = packet.sequence;
                const data = sensor === "gaze" ? decodeNeonGaze(packet.payload) : sensor === "imu" ? decodeNeonImu(packet.payload) : sensor === "eye_events" ? decodeNeonEyeEvent(packet.payload) : packet;
                size += packet.raw.byteLength + 1024;
                if (size > maxBytes) throw new NeonError("capacity");
                const currentAnchor = anchor && part.receivedTimeMs - anchor.receivedTimeMs >= 0 && part.receivedTimeMs - anchor.receivedTimeMs <= maxAge ? anchor : void 0;
                readings.push({ sensor, source, descriptor: streamDescriptor, data, packet, receivedTimeMs: part.receivedTimeMs, anchor: currentAnchor, timestampUnixNs: currentAnchor ? neonUnixNanoseconds(packet, currentAnchor, streamDescriptor.clockRate) : void 0, sequenceStatus, missingSequenceNumbers: sequenceStatus === "gap" ? delta - 1 : 0 });
              }
            });
            if (o.authorize) await bound2(async () => {
              try {
                await o.authorize();
              } catch {
                throw new NeonError("ownership");
              }
            });
            if (!closed && !controller.signal.aborted && !state.stopping) await o.onBatch({ sensor, source, sequence: sequence++, readings, retainedBytes: size });
          }
        } catch (e) {
          if (!controller.signal.aborted && !closed && !state.stopping) {
            const error = e instanceof NeonError ? e : new NeonError("transport");
            await stop();
            try {
              o.onError(error);
            } catch {
            }
          }
        } finally {
          life.signal.removeEventListener("abort", abortPort);
        }
      };
      void pump();
    } finally {
      opening = false;
    }
  }
  return Object.freeze({ source, client, start, stop, close, get closed() {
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
  const routes2 = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes2.set(metric, Object.freeze({ ...route }));
  }
  if (!routes2.size) throw new TypeError("At least one local metric is required");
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
    const s = current, route = routes2.get(metric);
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
  for (const metric of routes2.keys()) {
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

// src/integrations/neon/device.ts
function neonDevice(mapping, options) {
  const o = { ...options, source: options.source ? { ...options.source } : void 0 }, routes2 = {};
  for (const metric of metricKeys(mapping)) {
    const sensor = mapping[metric];
    if (!["gaze", "imu", "world", "eyes", "eye_events", "audio"].includes(sensor)) throw new NeonError("input");
    routes2[metric] = { select: (b) => b.sensor === sensor ? b : void 0, start: (c) => c.start(sensor), stop: (c) => c.stop() };
  }
  const base = callbackDevice({
    id: "pupil-labs:neon",
    transport: "neon-network",
    bufferWhileIdle: false,
    maxBufferedReadings: 1,
    maxBufferedBytes: options.maxBatchBytes ?? 262144,
    routes: routes2,
    retainedBytes: (b) => b.retainedBytes,
    connect: async (input, callbacks, signal) => {
      if (o.source && input.source && Object.keys(o.source).some((k) => o.source[k] !== input.source[k])) throw new NeonError("ownership");
      const source = o.source ?? input.source;
      if (!source) throw new NeonError("input");
      return connectNeon({ ...o, source, signal, onBatch: callbacks.push, onError: callbacks.fail });
    }
  });
  return Object.freeze({ ...base, commands: Object.freeze({ sendEvent: async (input, context) => healthReading(await context.session.client.call("sendEvent", input, { signal: context.signal })) }) });
}

// src/integrations/neon/sdp.ts
function parseNeonSdp(text2, sensor, payloadType) {
  if (typeof text2 !== "string" || text2.length > 262144 || !["gaze", "imu", "world", "eyes", "eye_events", "audio"].includes(sensor)) throw new NeonError("input");
  const tracks = [];
  let current, sessionControl;
  const lines = text2.split(/\r?\n/);
  if (lines.length > 4096 || lines.some((l) => l.length > 16384 || /[\r\0]/.test(l))) throw new NeonError("capacity");
  for (const line of lines) {
    if (line.startsWith("m=")) {
      const p = line.slice(2).split(/\s+/);
      if (p.length < 4) throw new NeonError("format");
      if (!["RTP/AVP", "RTP/AVP/TCP"].includes(p[2])) throw new NeonError("unsupported");
      const pts = p.slice(3).map(Number);
      if (pts.some((n) => !Number.isInteger(n) || n < 0 || n > 127)) throw new NeonError("format");
      current = { media: p[0], pts, maps: /* @__PURE__ */ new Map(), fmtp: /* @__PURE__ */ new Map() };
      tracks.push(current);
      if (tracks.length > 32) throw new NeonError("capacity");
    } else if (line.startsWith("a=control:")) {
      const value = line.slice(10);
      if (!value || /[\x00-\x20\x7f]/.test(value)) throw new NeonError("format");
      if (current) {
        if (current.control !== void 0) throw new NeonError("format");
        current.control = value;
      } else {
        if (sessionControl !== void 0) throw new NeonError("format");
        sessionControl = value;
      }
    } else if (line.startsWith("a=rtpmap:")) {
      if (!current) throw new NeonError("format");
      const match = /^a=rtpmap:(\d+) ([^\s/]+)\/(\d+)(?:\/(\d+))?$/.exec(line);
      if (!match) throw new NeonError("format");
      const pt = Number(match[1]), clockRate = Number(match[3]), channels = match[4] ? Number(match[4]) : void 0;
      if (!current.pts.includes(pt) || current.maps.has(pt) || !Number.isSafeInteger(clockRate) || clockRate < 1 || clockRate > 1e9 || channels !== void 0 && (!Number.isInteger(channels) || channels < 1 || channels > 256)) throw new NeonError("format");
      current.maps.set(pt, { encoding: match[2], clockRate, channels });
    } else if (line.startsWith("a=fmtp:")) {
      if (!current) throw new NeonError("format");
      const match = /^a=fmtp:(\d+) (.*)$/.exec(line);
      if (!match || current.fmtp.has(Number(match[1]))) throw new NeonError("format");
      current.fmtp.set(Number(match[1]), match[2]);
    }
  }
  const candidates = tracks.flatMap((track) => [...track.maps].filter(([pt, m]) => payloadType !== void 0 ? pt === payloadType : sensor === "world" || sensor === "eyes" ? track.media === "video" : sensor === "audio" ? track.media === "audio" : sensor === "gaze" ? m.encoding.toLowerCase() === "com.pupillabs.gaze1" : sensor === "imu" ? /imu/i.test(m.encoding) : /eye.?events/i.test(m.encoding)).map(([pt, m]) => ({ descriptor: { sensor, ...m, payloadType: pt, fmtp: track.fmtp.get(pt), sdp: text2 }, control: track.control, sessionControl, media: track.media })));
  if (candidates.length !== 1) throw new NeonError("unsupported");
  return candidates[0];
}

// src/integrations/neon/time-echo.ts
function encodeNeonTimeEcho(clientSendMs) {
  if (typeof clientSendMs !== "bigint" || clientSendMs < 0n || clientSendMs > 0xffffffffffffffffn) throw new NeonError("input");
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, clientSendMs);
  return out;
}
function decodeNeonTimeEcho(input, clientSendMs, clientReceiveMs) {
  encodeNeonTimeEcho(clientSendMs);
  encodeNeonTimeEcho(clientReceiveMs);
  const raw = neonBytes(input, 16);
  if (raw.length !== 16) throw new NeonError("format");
  const d = new DataView(raw.buffer);
  if (d.getBigUint64(0) !== clientSendMs) throw new NeonError("ownership");
  if (clientReceiveMs < clientSendMs) throw new NeonError("format");
  const serverMs = d.getBigUint64(8);
  return { clientSendMs, clientReceiveMs, serverMs, roundTripMs: clientReceiveMs - clientSendMs, offsetNumeratorMs: clientSendMs + clientReceiveMs - 2n * serverMs, offsetDenominator: 2, raw };
}

// src/integrations/neon/h264.ts
function parseNeonH264Configuration(descriptor) {
  if (!descriptor || !["world", "eyes"].includes(descriptor.sensor) || typeof descriptor.encoding !== "string" || descriptor.encoding.toLowerCase() !== "h264" || descriptor.clockRate !== 9e4)
    throw new NeonError("unsupported");
  neonInteger(descriptor.payloadType, 0, 127);
  if (typeof descriptor.sdp !== "string" || descriptor.sdp.length > 262144 || descriptor.fmtp !== void 0 && (typeof descriptor.fmtp !== "string" || descriptor.fmtp.length > 16384))
    throw new NeonError("input");
  const attributes = /* @__PURE__ */ Object.create(null);
  if (descriptor.fmtp !== void 0) {
    const fields = descriptor.fmtp.split(";");
    if (fields.length > 128) throw new NeonError("capacity");
    for (const field of fields) {
      if (!field.trim()) continue;
      const split = field.indexOf("="), name = field.slice(0, split).trim().toLowerCase(), value = field.slice(split + 1).trim();
      if (split < 1 || !name || !/^[a-z0-9!#$&^_.+\-]+$/.test(name) || !value || /[^\x20-\x7e]/.test(value) || Object.hasOwn(attributes, name))
        throw new NeonError("format");
      attributes[name] = value;
    }
  }
  const mode = attributes["packetization-mode"] ?? "0";
  if (!["0", "1"].includes(mode)) throw new NeonError("unsupported");
  const profile = attributes["profile-level-id"];
  if (profile !== void 0 && !/^[0-9a-fA-F]{6}$/.test(profile))
    throw new NeonError("format");
  const parameterSets = [];
  if (attributes["sprop-parameter-sets"] !== void 0) {
    const entries = attributes["sprop-parameter-sets"].split(",");
    if (entries.length > 32) throw new NeonError("capacity");
    let total = 0;
    for (const text2 of entries) {
      if (!text2 || text2.length > 8192 || text2.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
        text2
      ))
        throw new NeonError("format");
      let binary;
      try {
        binary = atob(text2);
        if (btoa(binary) !== text2) throw new NeonError("format");
      } catch {
        throw new NeonError("format");
      }
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      total += bytes.length;
      if (total > 65536) throw new NeonError("capacity");
      if (!bytes.length || bytes[0] & 128 || ![7, 8, 13].includes(bytes[0] & 31))
        throw new NeonError("format");
      parameterSets.push(bytes);
    }
  }
  return {
    packetizationMode: Number(mode),
    profileLevelId: profile?.toLowerCase(),
    codec: profile === void 0 ? void 0 : "avc1." + profile.toLowerCase(),
    parameterSets,
    attributes: Object.freeze(attributes)
  };
}
function createNeonH264Depacketizer(input) {
  let source;
  try {
    source = createSource(input.source);
  } catch {
    throw new NeonError("input");
  }
  const descriptor = Object.freeze({ ...input.descriptor }), configuration = parseNeonH264Configuration(descriptor), maxNal = neonInteger(input.maxNalBytes ?? 8 * 1024 ** 2, 1, 32 * 1024 ** 2), maxRaw = neonInteger(
    input.maxRetainedBytes ?? 8 * 1024 ** 2,
    12,
    32 * 1024 ** 2
  ), maxFragments = neonInteger(input.maxFragments ?? 4096, 1, 65536), maxUnits = neonInteger(input.maxAggregationUnits ?? 128, 1, 4096), maxAge = neonInteger(input.maxFragmentAgeMs ?? 2e3, 1, 12e4), clock = input.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let ssrc = input.expectedSsrc;
  if (ssrc !== void 0) neonInteger(ssrc, 0, 4294967295);
  let closed = false, lastSequence, lastRaw, lastNow;
  let fragment;
  const counts = {
    receivedPackets: 0,
    emittedUnits: 0,
    discardedPackets: 0,
    discardedFragments: 0,
    missingSequenceNumbers: 0,
    duplicatePackets: 0,
    reorderedPackets: 0,
    ignoredReservedFuBits: 0
  };
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  const now = () => {
    const value = clock();
    if (!Number.isFinite(value) || lastNow !== void 0 && value < lastNow)
      throw new NeonError("input");
    lastNow = value;
    return value;
  };
  function close() {
    closed = true;
    fragment = void 0;
    lastRaw = void 0;
  }
  function result(readings, sequence, body) {
    const first = readings[0], last = readings.at(-1);
    if (body.kind === "discard") counts.discardedPackets += readings.length;
    else counts.emittedUnits += body.units.length;
    return healthReading(
      {
        sensor: descriptor.sensor,
        ssrc: first.packet.ssrc,
        rtpTimestamp: first.packet.timestamp,
        marker: last.packet.marker,
        timestampUnixNs: first.timestampUnixNs,
        sequence,
        ...body
      },
      { source, descriptor, readings }
    );
  }
  function discard(reason) {
    if (!fragment) return;
    const old = fragment;
    fragment = void 0;
    counts.discardedFragments++;
    return result(old.readings, old.sequence, { kind: "discard", reason });
  }
  function expireAt(time) {
    return fragment && time - fragment.start >= maxAge ? [discard("fragment-expired")] : [];
  }
  function snapshot(reading) {
    if (!reading || reading.sensor !== descriptor.sensor || !reading.source || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => reading.source[k] !== source[k]
    ))
      throw new NeonError("ownership");
    if (!reading.descriptor || [
      "sensor",
      "encoding",
      "clockRate",
      "payloadType",
      "fmtp",
      "sdp",
      "channels"
    ].some((k) => reading.descriptor[k] !== descriptor[k]))
      throw new NeonError("ownership");
    if (!Number.isFinite(reading.receivedTimeMs) || reading.timestampUnixNs !== void 0 && typeof reading.timestampUnixNs !== "bigint")
      throw new NeonError("format");
    const packet = decodeNeonRtp(reading.packet.raw);
    if (packet.payloadType !== descriptor.payloadType)
      throw new NeonError("ownership");
    if (ssrc === void 0) ssrc = packet.ssrc;
    else if (ssrc !== packet.ssrc) throw new NeonError("ownership");
    return {
      ...reading,
      source,
      descriptor,
      packet,
      data: packet,
      anchor: reading.anchor ? Object.freeze({ ...reading.anchor }) : void 0
    };
  }
  function push(input2) {
    check();
    try {
      const reading = snapshot(input2), packet = reading.packet, payload = packet.payload, time = now(), events = expireAt(time);
      counts.receivedPackets++;
      const delta = lastSequence === void 0 ? void 0 : (packet.sequence - lastSequence + 65536) % 65536;
      const sequence = {
        status: delta === void 0 ? "first" : delta === 0 ? "duplicate" : delta >= 32768 ? "reordered" : delta === 1 ? "next" : "gap",
        missing: delta !== void 0 && delta > 1 && delta < 32768 ? delta - 1 : 0
      };
      if (sequence.status === "duplicate") {
        if (!lastRaw || packet.raw.length !== lastRaw.length || packet.raw.some((b, i) => b !== lastRaw[i]))
          throw new NeonError("format");
        counts.duplicatePackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "duplicate" })
        ];
      }
      if (sequence.status === "reordered") {
        counts.reorderedPackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "reordered" })
        ];
      }
      lastSequence = packet.sequence;
      lastRaw = Uint8Array.from(packet.raw);
      counts.missingSequenceNumbers += sequence.missing;
      if (sequence.status === "gap") {
        const dropped = discard("sequence-gap");
        if (dropped) events.push(dropped);
      }
      if (fragment && packet.timestamp !== fragment.timestamp)
        events.push(discard("timestamp-changed"));
      if (!payload.length) throw new NeonError("format");
      const type = payload[0] & 31;
      if (type !== 28 && fragment)
        events.push(discard("fragment-interrupted"));
      if (payload[0] & 128) {
        const dropped = discard("forbidden-bit");
        if (dropped) events.push(dropped);
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "forbidden-bit"
          })
        );
        return events;
      }
      const nal = (bytes) => {
        if (bytes.length > maxNal) throw new NeonError("capacity");
        return {
          type: bytes[0] & 31,
          referenceIdc: bytes[0] >> 5 & 3,
          bytes
        };
      };
      if (type >= 1 && type <= 23) {
        events.push(
          result([reading], sequence, {
            kind: "nal-units",
            packetization: "single",
            units: [nal(payload)]
          })
        );
        return events;
      }
      if (type === 0 || type >= 30) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "reserved-type"
          })
        );
        return events;
      }
      if (configuration.packetizationMode !== 1)
        throw new NeonError("unsupported");
      if (type === 24) {
        const units = [];
        let offset = 1, total = 0, forbidden = false;
        while (offset < payload.length) {
          if (units.length >= maxUnits) throw new NeonError("capacity");
          if (offset + 2 > payload.length) throw new NeonError("format");
          const size = payload[offset] * 256 + payload[offset + 1];
          offset += 2;
          if (!size || offset + size > payload.length)
            throw new NeonError("format");
          const bytes = payload.subarray(offset, offset + size), memberType = bytes[0] & 31;
          if (memberType < 1 || memberType > 23) throw new NeonError("format");
          forbidden ||= !!(bytes[0] & 128);
          total += size;
          if (total > maxNal) throw new NeonError("capacity");
          units.push(nal(bytes));
          offset += size;
        }
        if (!units.length) throw new NeonError("format");
        events.push(
          forbidden ? result([reading], sequence, {
            kind: "discard",
            reason: "forbidden-bit"
          }) : result([reading], sequence, {
            kind: "nal-units",
            packetization: "stap-a",
            units
          })
        );
        return events;
      }
      if (type !== 28) throw new NeonError("unsupported");
      if (payload.length < 2) throw new NeonError("format");
      const start = !!(payload[1] & 128), end = !!(payload[1] & 64), nalType = payload[1] & 31, header = payload[0] & 224 | nalType;
      if (payload[1] & 32) counts.ignoredReservedFuBits++;
      if (start && end || nalType < 1 || nalType > 23)
        throw new NeonError("format");
      if (start) {
        const dropped = discard("fragment-interrupted");
        if (dropped) events.push(dropped);
        fragment = {
          header,
          timestamp: packet.timestamp,
          start: time,
          readings: [],
          bytes: 0,
          size: 1,
          sequence
        };
      }
      if (!fragment) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "orphan-fragment"
          })
        );
        return events;
      }
      if (fragment.header !== header) throw new NeonError("format");
      fragment.bytes += packet.raw.length;
      fragment.size += payload.length - 2;
      if (fragment.bytes > maxRaw || fragment.size > maxNal || fragment.readings.length >= maxFragments)
        throw new NeonError("capacity");
      fragment.readings.push(reading);
      if (end) {
        const current = fragment;
        fragment = void 0;
        const bytes = new Uint8Array(current.size);
        bytes[0] = current.header;
        let offset = 1;
        for (const part of current.readings) {
          bytes.set(part.packet.payload.subarray(2), offset);
          offset += part.packet.payload.length - 2;
        }
        events.push(
          result(current.readings, current.sequence, {
            kind: "nal-units",
            packetization: "fu-a",
            units: [nal(bytes)]
          })
        );
      }
      return events;
    } catch (error) {
      close();
      throw error instanceof NeonError ? error : new NeonError("format");
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    push,
    close,
    stats: () => ({
      ...counts,
      pendingPackets: fragment?.readings.length ?? 0,
      pendingBytes: fragment?.bytes ?? 0,
      pendingNalBytes: fragment?.size ?? 0
    }),
    expire() {
      check();
      try {
        return expireAt(now());
      } catch (error) {
        close();
        throw error instanceof NeonError ? error : new NeonError("input");
      }
    },
    finish() {
      check();
      const pending = discard("end-of-input");
      close();
      return pending ? [pending] : [];
    }
  });
}
function neonH264AnnexB(units, maxBytes = 16 * 1024 ** 2) {
  neonInteger(maxBytes, 4, 64 * 1024 ** 2);
  if (!Array.isArray(units) || !units.length || units.length > 4096)
    throw new NeonError("input");
  let total = 0;
  for (const unit of units) {
    if (!(unit.bytes instanceof Uint8Array) || !(unit.bytes.buffer instanceof ArrayBuffer) || !unit.bytes.length)
      throw new NeonError("input");
    total += 4 + unit.bytes.length;
    if (total > maxBytes) throw new NeonError("capacity");
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const unit of units) {
    bytes.set([0, 0, 0, 1], offset);
    offset += 4;
    bytes.set(unit.bytes, offset);
    offset += unit.bytes.length;
  }
  return bytes;
}

// src/integrations/neon/h264-headers.ts
var Bits = class {
  constructor(bytes, type) {
    this.bytes = bytes;
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length < 2 || bytes.length > 32 * 1024 ** 2)
      throw new NeonError("input");
    if (bytes[0] & 128 || (bytes[0] & 31) !== type)
      throw new NeonError("format");
  }
  bytes;
  at = 1;
  zeros = 0;
  byte = 0;
  left = 0;
  count = 0;
  u(size) {
    let value = 0;
    for (let i = 0; i < size; i++) {
      if (++this.count > 32768) throw new NeonError("capacity");
      if (!this.left) {
        if (this.at >= this.bytes.length) throw new NeonError("format");
        let byte = this.bytes[this.at++];
        if (this.zeros === 2) {
          if (byte === 3) {
            if (this.at >= this.bytes.length || this.bytes[this.at] > 3)
              throw new NeonError("format");
            this.zeros = 0;
            byte = this.bytes[this.at++];
          } else if (byte < 3) throw new NeonError("format");
        }
        this.zeros = byte === 0 ? this.zeros + 1 : 0;
        this.byte = byte;
        this.left = 8;
      }
      value = value * 2 + (this.byte >> --this.left & 1);
    }
    return value;
  }
  ue(max = 2147483647) {
    let zeros = 0;
    while (this.u(1) === 0) if (++zeros > 31) throw new NeonError("format");
    const value = 2 ** zeros - 1 + this.u(zeros);
    if (value > max) throw new NeonError("format");
    return value;
  }
  se() {
    const n = this.ue(4294967294);
    return n % 2 ? (n + 1) / 2 : -n / 2;
  }
};
function readNeonH264SequenceHeader(bytes) {
  const b = new Bits(bytes, 7), profile = b.u(8), constraints = b.u(8), levelIdc = b.u(8), id = b.ue(31);
  if (constraints & 3) throw new NeonError("format");
  if (![66, 77, 88, 100].includes(profile)) throw new NeonError("unsupported");
  if (!(bytes[0] & 96)) throw new NeonError("format");
  if (profile === 100) {
    const chroma = b.ue(3);
    if (chroma !== 1) throw new NeonError("unsupported");
    const luma = b.ue(6), colour = b.ue(6);
    if (luma || colour) throw new NeonError("unsupported");
    b.u(1);
    if (b.u(1)) {
      for (let i = 0; i < 8; i++)
        if (b.u(1)) {
          let last = 8, next = 8;
          for (let j = 0; j < (i < 6 ? 16 : 64); j++) {
            if (next !== 0) {
              const delta = b.se();
              if (delta < -128 || delta > 127) throw new NeonError("format");
              next = (last + delta + 256) % 256;
            }
            if (next !== 0) last = next;
          }
        }
    }
  }
  const frameNumBits = b.ue(12) + 4, poc = b.ue(2);
  let picOrderCntLsbBits, deltaPicOrderAlwaysZero = false;
  if (poc === 0) picOrderCntLsbBits = b.ue(12) + 4;
  else if (poc === 1) {
    deltaPicOrderAlwaysZero = !!b.u(1);
    b.se();
    b.se();
    const cycle = b.ue(255);
    for (let i = 0; i < cycle; i++) b.se();
  }
  b.ue(16);
  b.u(1);
  const w = b.ue(511) + 1, h = b.ue(511) + 1;
  if (!b.u(1)) throw new NeonError("unsupported");
  b.u(1);
  let left = 0, right = 0, top = 0, bottom = 0;
  if (b.u(1)) {
    left = b.ue(4095) * 2;
    right = b.ue(4095) * 2;
    top = b.ue(4095) * 2;
    bottom = b.ue(4095) * 2;
  }
  b.u(1);
  const codedWidth = w * 16, codedHeight = h * 16, width = codedWidth - left - right, height = codedHeight - top - bottom;
  if (width <= 0 || height <= 0) throw new NeonError("format");
  return Object.freeze({
    id,
    profileIdc: profile,
    constraints,
    levelIdc,
    codec: "avc1." + [profile, constraints, levelIdc].map((n) => n.toString(16).padStart(2, "0")).join(""),
    frameNumBits,
    picOrderCntType: poc,
    picOrderCntLsbBits,
    deltaPicOrderAlwaysZero,
    codedWidth,
    codedHeight,
    crop: Object.freeze({ left, top, width, height }),
    macroblocks: w * h,
    frameMbsOnly: true,
    chromaFormatIdc: 1,
    bitDepth: 8
  });
}
function readNeonH264PictureHeader(bytes) {
  const b = new Bits(bytes, 8), id = b.ue(255), sequenceId = b.ue(31), entropyCodingMode = !!b.u(1), bottomFieldPicOrderInFramePresent = !!b.u(1);
  if (!(bytes[0] & 96)) throw new NeonError("format");
  if (b.ue(7) !== 0) throw new NeonError("unsupported");
  b.ue(31);
  b.ue(31);
  b.u(1);
  if (b.u(2) > 2) throw new NeonError("format");
  const qp = b.se(), qs = b.se(), chroma = b.se();
  if (qp < -26 || qp > 25 || qs < -26 || qs > 25 || chroma < -12 || chroma > 12)
    throw new NeonError("format");
  b.u(1);
  b.u(1);
  if (b.u(1)) throw new NeonError("unsupported");
  return Object.freeze({
    id,
    sequenceId,
    bottomFieldPicOrderInFramePresent,
    entropyCodingMode,
    redundantPicCntPresent: false
  });
}
function readNeonH264SlicePictureId(bytes) {
  const type = bytes?.[0] & 31;
  if (type !== 1 && type !== 5) throw new NeonError("unsupported");
  const b = new Bits(bytes, type);
  b.ue();
  b.ue(9);
  return b.ue(255);
}
function readNeonH264SliceHeader(bytes, picture, sequence) {
  if (!picture || !sequence) throw new NeonError("input");
  neonInteger(picture.id, 0, 255);
  neonInteger(picture.sequenceId, 0, 31);
  neonInteger(sequence.id, 0, 31);
  neonInteger(sequence.frameNumBits, 4, 16);
  neonInteger(sequence.macroblocks, 1, 512 * 512);
  if (sequence.frameMbsOnly !== true || sequence.chromaFormatIdc !== 1 || sequence.bitDepth !== 8 || picture.redundantPicCntPresent !== false || typeof picture.bottomFieldPicOrderInFramePresent !== "boolean" || typeof sequence.deltaPicOrderAlwaysZero !== "boolean" || ![0, 1, 2].includes(sequence.picOrderCntType))
    throw new NeonError("input");
  if (sequence.picOrderCntType === 0)
    neonInteger(sequence.picOrderCntLsbBits, 4, 16);
  const type = bytes?.[0] & 31;
  if (type !== 1 && type !== 5) throw new NeonError("unsupported");
  const b = new Bits(bytes, type), firstMacroblock = b.ue(sequence.macroblocks - 1), sliceType = b.ue(9), pictureId = b.ue(255);
  if (pictureId !== picture.id || picture.sequenceId !== sequence.id)
    throw new NeonError("ownership");
  const frameNum = b.u(sequence.frameNumBits), idr = type === 5, reference = !!(bytes[0] & 96);
  let idrPictureId;
  if (idr) {
    if (!reference || frameNum !== 0 || ![2, 4, 7, 9].includes(sliceType))
      throw new NeonError("format");
    idrPictureId = b.ue(65535);
  }
  let picOrderCntLsb, deltaPicOrderBottom = 0, deltaPicOrder0 = 0, deltaPicOrder1 = 0;
  if (sequence.picOrderCntType === 0) {
    picOrderCntLsb = b.u(sequence.picOrderCntLsbBits);
    if (picture.bottomFieldPicOrderInFramePresent) deltaPicOrderBottom = b.se();
  } else if (sequence.picOrderCntType === 1 && !sequence.deltaPicOrderAlwaysZero) {
    deltaPicOrder0 = b.se();
    if (picture.bottomFieldPicOrderInFramePresent) deltaPicOrder1 = b.se();
  }
  return Object.freeze({
    firstMacroblock,
    sliceType,
    pictureId,
    frameNum,
    reference,
    idr,
    idrPictureId,
    picOrderCntType: sequence.picOrderCntType,
    picOrderCntLsb,
    deltaPicOrderBottom,
    deltaPicOrder0,
    deltaPicOrder1
  });
}
function neonH264StartsNewPicture(a, b) {
  return a.frameNum !== b.frameNum || a.pictureId !== b.pictureId || a.reference !== b.reference || a.idr !== b.idr || a.picOrderCntType === 0 && b.picOrderCntType === 0 && (a.picOrderCntLsb !== b.picOrderCntLsb || a.deltaPicOrderBottom !== b.deltaPicOrderBottom) || a.picOrderCntType === 1 && b.picOrderCntType === 1 && (a.deltaPicOrder0 !== b.deltaPicOrder0 || a.deltaPicOrder1 !== b.deltaPicOrder1) || a.idr && b.idr && a.idrPictureId !== b.idrPictureId;
}

// src/integrations/neon/h264-access-units.ts
function createNeonH264AccessUnitAssembler(options) {
  const maxBytes = neonInteger(
    options.maxAccessUnitBytes ?? 16 * 1024 ** 2,
    64,
    64 * 1024 ** 2
  ), maxNals = neonInteger(options.maxAccessUnitNals ?? 1024, 1, 4096), maxPackets = neonInteger(options.maxAccessUnitPackets ?? 8192, 1, 65536), maxAge = neonInteger(options.maxAccessUnitAgeMs ?? 2e3, 1, 12e4), maxSets = neonInteger(options.maxParameterSetBytes ?? 65536, 1, 1024 ** 2), clock = options.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let lastTime;
  function now() {
    const n = clock();
    if (!Number.isFinite(n) || lastTime !== void 0 && n < lastTime)
      throw new NeonError("input");
    lastTime = n;
    return n;
  }
  const transport = createNeonH264Depacketizer({ ...options, clock: now }), configuration = parseNeonH264Configuration(options.descriptor), sequences = /* @__PURE__ */ new Map(), pictures = /* @__PURE__ */ new Map();
  let setBytes = 0, closed = false, waiting = true, emitted = 0, discarded = 0, units = [], readings = [], seen = /* @__PURE__ */ new Set(), bytes = 0, started, first, last, firstReading, activeSequence, activePicture, sequenceEnded = false, streamEnded = false;
  function parameter(bytes2) {
    if (bytes2.length > 8192) throw new NeonError("capacity");
    const type = bytes2[0] & 31;
    if (type === 7) {
      const header = readNeonH264SequenceHeader(bytes2), old = sequences.get(header.id);
      setBytes += bytes2.length - (old?.bytes.length ?? 0);
      if (setBytes > maxSets) throw new NeonError("capacity");
      sequences.set(header.id, { header, bytes: new Uint8Array(bytes2) });
    } else if (type === 8) {
      const header = readNeonH264PictureHeader(bytes2), old = pictures.get(header.id);
      setBytes += bytes2.length - (old?.bytes.length ?? 0);
      if (setBytes > maxSets) throw new NeonError("capacity");
      pictures.set(header.id, { header, bytes: new Uint8Array(bytes2) });
    } else throw new NeonError("unsupported");
  }
  try {
    for (const bytes2 of configuration.parameterSets) parameter(bytes2);
  } catch (e) {
    transport.close();
    throw e;
  }
  function clearPending() {
    units = [];
    readings = [];
    seen = /* @__PURE__ */ new Set();
    bytes = 0;
    started = void 0;
    first = last = void 0;
    firstReading = void 0;
    activeSequence = void 0;
    activePicture = void 0;
    sequenceEnded = false;
  }
  function close() {
    closed = true;
    transport.close();
    clearPending();
    sequences.clear();
    pictures.clear();
    setBytes = 0;
  }
  function check() {
    if (closed) throw new NeonError("closed");
  }
  function snapshotReading(r) {
    const packet = decodeNeonRtp(r.packet.raw);
    return {
      ...r,
      packet,
      data: packet,
      anchor: r.anchor ? Object.freeze({ ...r.anchor }) : void 0
    };
  }
  function copyNal(n) {
    return {
      type: n.type,
      referenceIdc: n.referenceIdc,
      bytes: new Uint8Array(n.bytes)
    };
  }
  function payload(reason, boundary, boundaryReadings = [], extra) {
    const all = extra ? [...readings, ...extra.raw.readings.filter((r2) => !seen.has(r2))] : readings;
    if (!all.length) return;
    const r = reason ? all[0] : firstReading, raw = {
      source: all[0].source,
      descriptor: all[0].descriptor,
      readings: all.map(snapshotReading),
      boundaryReadings: boundaryReadings.map(snapshotReading)
    }, common = {
      sensor: r.sensor,
      ssrc: r.packet.ssrc,
      rtpTimestamp: r.packet.timestamp,
      timestampUnixNs: r.timestampUnixNs,
      units: units.map(copyNal)
    };
    if (reason) {
      discarded++;
      return healthReading({ ...common, kind: "discard", reason }, raw);
    }
    emitted++;
    return healthReading(
      {
        ...common,
        kind: "access-unit",
        boundary,
        idr: first.idr,
        firstSlice: first,
        lastSlice: last,
        sequence: activeSequence.header,
        picture: activePicture.header,
        parameterSets: {
          sequence: new Uint8Array(activeSequence.bytes),
          picture: new Uint8Array(activePicture.bytes)
        }
      },
      raw
    );
  }
  function drop(reason, extra) {
    const result = payload(reason, void 0, [], extra);
    clearPending();
    return result ? [result] : [];
  }
  function emit(boundary, evidence = []) {
    const result = first ? payload(void 0, boundary, evidence) : payload("no-picture");
    clearPending();
    return result ? [result] : [];
  }
  function invalidate() {
    waiting = true;
    sequences.clear();
    pictures.clear();
    setBytes = 0;
  }
  function expired(time) {
    if (started !== void 0 && time - started >= maxAge) {
      const out = drop("access-unit-expired");
      invalidate();
      return out;
    }
    return [];
  }
  function append(unit, event, time) {
    if (units.length >= maxNals) throw new NeonError("capacity");
    if (started === void 0) started = time;
    units.push(unit);
    bytes += unit.bytes.length;
    for (const r of event.raw.readings)
      if (!seen.has(r)) {
        if (readings.length >= maxPackets) throw new NeonError("capacity");
        seen.add(r);
        readings.push(r);
        bytes += r.packet.raw.length;
      }
    if (bytes > maxBytes) throw new NeonError("capacity");
  }
  function consume(event, time) {
    const output = [];
    if (event.data.kind === "discard") {
      if (event.data.reason === "duplicate" || event.data.reason === "reordered") {
        const r = event.raw.readings[0];
        output.push(
          healthReading(
            {
              kind: "discard",
              reason: event.data.reason,
              sensor: r.sensor,
              ssrc: r.packet.ssrc,
              rtpTimestamp: r.packet.timestamp,
              timestampUnixNs: r.timestampUnixNs,
              units: []
            },
            {
              ...event.raw,
              readings: event.raw.readings.map(snapshotReading),
              boundaryReadings: []
            }
          )
        );
      } else {
        output.push(...drop(event.data.reason, event));
        invalidate();
      }
      return output;
    }
    if (event.data.sequence.status === "gap") {
      output.push(...drop("sequence-gap", event));
      invalidate();
    }
    for (const unit of event.data.units) {
      const type = unit.type;
      if (![1, 5, 6, 7, 8, 9, 10, 11, 12].includes(type))
        throw new NeonError("unsupported");
      if ([6, 9, 10, 11, 12].includes(type) && unit.referenceIdc !== 0)
        throw new NeonError("format");
      if (streamEnded) throw new NeonError("format");
      if (sequenceEnded && type !== 11) {
        output.push(...emit({ kind: "end-sequence", nalType: 10 }));
        waiting = true;
      }
      if ([6, 7, 8, 9].includes(type) && first)
        output.push(
          ...emit({ kind: "non-vcl", nalType: type }, event.raw.readings)
        );
      if (type === 7 || type === 8) parameter(unit.bytes);
      if (type === 9) {
        if (units.length) throw new NeonError("format");
        if (unit.bytes.length !== 2 || (unit.bytes[1] & 31) !== 16)
          throw new NeonError("format");
      }
      if (type === 1 || type === 5) {
        const p = pictures.get(readNeonH264SlicePictureId(unit.bytes)), s = p && sequences.get(p.header.sequenceId);
        if (!p || !s) {
          append(unit, event, time);
          output.push(...drop("missing-parameter-set"));
          waiting = true;
          continue;
        }
        const slice = readNeonH264SliceHeader(unit.bytes, p.header, s.header);
        if (last && neonH264StartsNewPicture(last, slice))
          output.push(
            ...emit(
              { kind: "next-picture", nalType: type },
              event.raw.readings
            )
          );
        if (!first) {
          if (slice.firstMacroblock !== 0) {
            append(unit, event, time);
            output.push(...drop("incomplete-access-unit"));
            waiting = true;
            continue;
          }
          if (waiting && !slice.idr) {
            append(unit, event, time);
            output.push(...drop("waiting-for-idr"));
            continue;
          }
          waiting = false;
          first = slice;
          activePicture = p;
          activeSequence = s;
          firstReading = event.raw.readings[0];
        } else {
          if (slice.firstMacroblock <= last.firstMacroblock)
            throw new NeonError("unsupported");
          if (firstReading.packet.timestamp !== event.data.rtpTimestamp)
            throw new NeonError("format");
        }
        last = slice;
      } else if ([10, 11, 12].includes(type) && !first)
        throw new NeonError("format");
      if (type === 10 || type === 11) {
        if (unit.bytes.length !== 2 || unit.bytes[1] !== 128)
          throw new NeonError("format");
      }
      append(unit, event, time);
      if (type === 10) {
        sequenceEnded = true;
        waiting = true;
      }
      if (type === 11) {
        output.push(...emit({ kind: "end-stream", nalType: 11 }));
        streamEnded = true;
        waiting = true;
      }
    }
    return output;
  }
  function guarded(operation) {
    check();
    try {
      return operation();
    } catch (e) {
      close();
      throw e instanceof NeonError ? e : new NeonError("format");
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    push(reading) {
      return guarded(() => {
        const events = transport.push(reading), time = now(), out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        return out;
      });
    },
    expire() {
      return guarded(() => {
        const events = transport.expire(), time = now(), out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        return out;
      });
    },
    finish() {
      return guarded(() => {
        const events = transport.finish(), time = now(), out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        out.push(
          ...sequenceEnded ? emit({ kind: "end-sequence", nalType: 10 }) : drop(first ? "incomplete-access-unit" : "no-picture")
        );
        close();
        return out;
      });
    },
    stats: () => ({
      transport: transport.stats(),
      emittedAccessUnits: emitted,
      discardedAccessUnits: discarded,
      waitingForIdr: waiting,
      pendingNals: units.length,
      pendingPackets: readings.length,
      pendingBytes: bytes,
      parameterSetBytes: setBytes
    })
  });
}

// src/integrations/neon/video-decoder.ts
function createNeonVideoDecoder(input) {
  const options = { ...input }, maxPending = neonInteger(options.maxPendingPictures ?? 8, 1, 32), maxPendingBytes = neonInteger(
    options.maxPendingBytes ?? 32 * 1024 ** 2,
    1024,
    256 * 1024 ** 2
  ), maxOutput = neonInteger(
    options.maxOutputBytes ?? 64 * 1024 ** 2,
    4,
    256 * 1024 ** 2
  ), timeout = neonInteger(options.timeoutMs ?? 1e4, 1, 12e4), hardware = options.hardwareAcceleration ?? "no-preference";
  if (typeof options.onResult !== "function" || !["no-preference", "prefer-hardware", "prefer-software"].includes(hardware))
    throw new NeonError("input");
  if (options.signal?.aborted) throw new NeonError("aborted");
  const assembler = createNeonH264AccessUnitAssembler(options), lifetime = new AbortController(), pending = /* @__PURE__ */ new Map(), waiters = /* @__PURE__ */ new Set(), interruptions = /* @__PURE__ */ new Set();
  let closed = false, failure, busy = false, native, Chunk, activeSequence, activePicture, generation = 0, epochSerial = 0, lastOutputTimestamp, retained = 0, submitted = 0, delivered = 0, lastRtp, unwrapped = 0n, tail = Promise.resolve(), sinkTail = Promise.resolve();
  const notify = () => {
    for (const wake of waiters) wake();
    waiters.clear();
  };
  const check = () => {
    if (failure) throw failure;
    if (closed) throw new NeonError("closed");
  };
  const safeClose = (frame) => {
    try {
      frame?.close();
    } catch {
    }
  };
  function release() {
    safeClose(native);
    native = void 0;
    activeSequence = activePicture = void 0;
    lastRtp = void 0;
    unwrapped = 0n;
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      safeClose(item.frame);
      item.frame = void 0;
      item.event = void 0;
    }
    pending.clear();
    retained = 0;
    tail = Promise.resolve();
    sinkTail = Promise.resolve();
  }
  function close() {
    if (closed) return;
    closed = true;
    epochSerial++;
    lifetime.abort();
    options.signal?.removeEventListener("abort", abortLifetime);
    assembler.close();
    release();
    for (const interrupt of interruptions)
      interrupt(failure ?? new NeonError("closed"));
    interruptions.clear();
    notify();
  }
  function fail(error) {
    if (closed) return;
    failure = error instanceof NeonError ? error : new NeonError(
      error?.name === "NotSupportedError" ? "unsupported" : "format"
    );
    close();
  }
  function abortLifetime() {
    fail(new NeonError("aborted"));
  }
  options.signal?.addEventListener("abort", abortLifetime, { once: true });
  if (options.signal?.aborted) abortLifetime();
  async function changed() {
    check();
    await new Promise((resolve) => waiters.add(resolve));
    check();
  }
  function raw(event) {
    return { ...event.raw, accessUnit: event.data };
  }
  async function deliver(result) {
    check();
    const delivery = sinkTail.then(() => {
      check();
      return options.onResult(result, lifetime.signal);
    });
    sinkTail = delivery.then(
      () => {
      },
      () => {
      }
    );
    try {
      await delivery;
    } catch {
      throw new NeonError("upstream");
    }
    check();
  }
  async function discard(event, reason) {
    const { sensor, ssrc, rtpTimestamp, timestampUnixNs } = event.data;
    await deliver(
      healthReading(
        {
          kind: "discard",
          reason,
          sensor,
          ssrc,
          rtpTimestamp,
          timestampUnixNs
        },
        raw(event)
      )
    );
  }
  function complete(item) {
    clearTimeout(item.timer);
    pending.delete(item.timestamp);
    retained -= item.bytes;
    item.event = void 0;
    notify();
  }
  async function convert(item) {
    check();
    const frame = item.frame, event = item.event;
    try {
      const rect = frame.visibleRect, expected = event.data.sequence.crop;
      for (const n of [frame.codedWidth, frame.codedHeight])
        neonInteger(n, 1, 8192);
      if (!rect || ![rect.x, rect.y, rect.width, rect.height].every(
        Number.isSafeInteger
      ) || rect.x < 0 || rect.y < 0 || rect.width !== expected.width || rect.height !== expected.height || rect.x + rect.width > frame.codedWidth || rect.y + rect.height > frame.codedHeight || frame.timestamp !== item.timestamp)
        throw new NeonError("format");
      neonInteger(frame.displayWidth, 1, 65536);
      neonInteger(frame.displayHeight, 1, 65536);
      const size = rect.width * rect.height * 4;
      if (size > maxOutput) throw new NeonError("capacity");
      const pixels = new Uint8Array(size), geometry = {
        codedWidth: frame.codedWidth,
        codedHeight: frame.codedHeight,
        visibleRect: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height
        },
        displayWidth: frame.displayWidth,
        displayHeight: frame.displayHeight
      }, colour = frame.colorSpace;
      const color = {
        primaries: colour.primaries,
        transfer: colour.transfer,
        matrix: colour.matrix,
        fullRange: colour.fullRange
      };
      await frame.copyTo(pixels, {
        format: "RGBA",
        rect: geometry.visibleRect,
        layout: [{ offset: 0, stride: rect.width * 4 }]
      });
      check();
      safeClose(frame);
      item.frame = void 0;
      const { sensor, ssrc, rtpTimestamp, timestampUnixNs } = event.data;
      await deliver(
        healthReading(
          {
            kind: "rgba",
            format: "rgba8",
            width: rect.width,
            height: rect.height,
            stride: rect.width * 4,
            pixels,
            codec: event.data.sequence.codec,
            sensor,
            ssrc,
            rtpTimestamp,
            timestampUnixNs,
            relativeRtpTicks: item.ticks,
            decoderTimestampUs: item.timestamp,
            decoderGeneration: item.generation,
            decoderGeometry: geometry,
            decoderColorSpace: color
          },
          raw(event)
        )
      );
      delivered++;
      complete(item);
    } finally {
      safeClose(item.frame);
      item.frame = void 0;
    }
  }
  function output(frame, epoch) {
    if (closed || epoch !== epochSerial) {
      safeClose(frame);
      return;
    }
    const item = pending.get(frame.timestamp);
    if (!item || item.received || lastOutputTimestamp !== void 0 && frame.timestamp <= lastOutputTimestamp) {
      safeClose(frame);
      fail(new NeonError("format"));
      return;
    }
    item.received = true;
    lastOutputTimestamp = frame.timestamp;
    item.frame = frame;
    tail = tail.then(() => convert(item)).catch(fail);
  }
  const equal = (a, b) => !!a && a.length === b.length && a.every((n, i) => n === b[i]);
  async function drain() {
    if (!native) return;
    await native.flush();
    check();
    await tail;
    check();
    for (const item of [...pending.values()]) {
      if (item.event) await discard(item.event, "decoder-no-output");
      complete(item);
    }
  }
  async function reset() {
    await drain();
    epochSerial++;
    safeClose(native);
    native = void 0;
    activeSequence = activePicture = void 0;
    lastRtp = void 0;
    unwrapped = 0n;
    lastOutputTimestamp = void 0;
  }
  function open(event) {
    const Backend = options.VideoDecoder ?? globalThis.VideoDecoder;
    Chunk = options.EncodedVideoChunk ?? globalThis.EncodedVideoChunk;
    if (typeof Backend !== "function" || typeof Chunk !== "function")
      throw new NeonError("unsupported");
    generation++;
    const epoch = ++epochSerial;
    const created = new Backend({
      output: (frame) => output(frame, epoch),
      error: (error) => {
        if (epoch === epochSerial) fail(error);
      }
    });
    if (closed) {
      safeClose(created);
      check();
    }
    native = created;
    native.configure({
      codec: event.data.sequence.codec,
      hardwareAcceleration: hardware,
      optimizeForLatency: true
    });
    check();
    activeSequence = new Uint8Array(event.data.parameterSets.sequence);
    activePicture = new Uint8Array(event.data.parameterSets.picture);
  }
  function footprint(event) {
    return 4096 + event.data.units.reduce((n, u) => n + u.bytes.length, 0) + event.raw.readings.reduce((n, r) => n + r.packet.raw.length, 0) + event.raw.boundaryReadings.reduce((n, r) => n + r.packet.raw.length, 0) + event.data.parameterSets.sequence.length + event.data.parameterSets.picture.length;
  }
  function chunkBytes(event) {
    const units = event.data.units;
    if (!event.data.idr) return neonH264AnnexB(units, 64 * 1024 ** 2);
    const nals = [], rest = units[0]?.type === 9 ? units.slice(1) : units;
    if (units[0]?.type === 9) nals.push(units[0]);
    for (const bytes of [
      event.data.parameterSets.sequence,
      event.data.parameterSets.picture
    ])
      nals.push({
        type: bytes[0] & 31,
        referenceIdc: bytes[0] >> 5 & 3,
        bytes
      });
    nals.push(...rest.filter((n) => n.type !== 7 && n.type !== 8));
    return neonH264AnnexB(nals, 64 * 1024 ** 2);
  }
  async function submit(event) {
    const size = event.data.sequence.crop.width * event.data.sequence.crop.height * 4;
    if (size > maxOutput) throw new NeonError("capacity");
    if (native && (!equal(activeSequence, event.data.parameterSets.sequence) || !equal(activePicture, event.data.parameterSets.picture)))
      await reset();
    if (!native) {
      if (!event.data.idr) {
        await discard(event, "decoder-waiting-for-idr");
        return;
      }
      open(event);
    }
    const bytes = footprint(event);
    if (bytes > maxPendingBytes) throw new NeonError("capacity");
    while (pending.size >= maxPending || retained + bytes > maxPendingBytes)
      await changed();
    check();
    if (lastRtp !== void 0) {
      const delta = (event.data.rtpTimestamp - lastRtp + 2147483648 >>> 0) - 2147483648;
      unwrapped += BigInt(delta);
    }
    lastRtp = event.data.rtpTimestamp;
    const numerator = unwrapped * 1000000n, us = numerator >= 0n ? numerator / 90000n : -((-numerator + 89999n) / 90000n), timestamp = Number(us);
    if (!Number.isSafeInteger(timestamp) || pending.has(timestamp))
      throw new NeonError("format");
    const item = {
      event,
      bytes,
      timestamp,
      ticks: unwrapped,
      generation,
      timer: setTimeout(() => fail(new NeonError("deadline")), timeout),
      received: false
    };
    pending.set(timestamp, item);
    retained += bytes;
    submitted++;
    native.decode(
      new Chunk({
        type: event.data.idr ? "key" : "delta",
        timestamp,
        data: chunkBytes(event)
      })
    );
    check();
  }
  async function consume(event) {
    if (event.data.kind === "access-unit") await submit(event);
    else {
      if (!["duplicate", "reordered"].includes(event.data.reason))
        await reset();
      await tail;
      check();
      await discard(event, event.data.reason);
    }
  }
  async function operation(work, request = {}) {
    check();
    if (busy) throw new NeonError("busy");
    if (request.signal?.aborted) throw new NeonError("aborted");
    busy = true;
    const abort = () => fail(new NeonError("aborted")), timer = setTimeout(() => fail(new NeonError("deadline")), timeout);
    request.signal?.addEventListener("abort", abort, { once: true });
    if (request.signal?.aborted) abort();
    let interrupt = () => {
    };
    const interrupted = new Promise((_, reject) => {
      interrupt = reject;
      interruptions.add(interrupt);
      if (closed) reject(failure ?? new NeonError("closed"));
    });
    try {
      await Promise.race([work(), interrupted]);
      check();
    } catch (error) {
      fail(error);
      throw failure ?? error;
    } finally {
      clearTimeout(timer);
      interruptions.delete(interrupt);
      request.signal?.removeEventListener("abort", abort);
      busy = false;
      notify();
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    get error() {
      return failure;
    },
    close,
    push(reading, request) {
      return operation(async () => {
        for (const event of assembler.push(reading)) await consume(event);
      }, request);
    },
    expire(request) {
      return operation(async () => {
        for (const event of assembler.expire()) await consume(event);
      }, request);
    },
    async finish(request) {
      await operation(async () => {
        const events = assembler.finish();
        for (const event of events)
          if (event.data.kind === "access-unit") await submit(event);
        await drain();
        for (const event of events)
          if (event.data.kind === "discard")
            await discard(event, event.data.reason);
      }, request);
      close();
    },
    stats: () => ({
      assembler: assembler.stats(),
      submittedPictures: submitted,
      deliveredPictures: delivered,
      pendingPictures: pending.size,
      pendingBytes: retained,
      decoderGenerations: generation
    })
  });
}

// src/integrations/neon/aac-config.ts
function readNeonAacAudioSpecificConfig(input) {
  const description = neonBytes(input, 64);
  if (description.length < 2) throw new NeonError("format");
  let position = 0;
  const take = (n) => {
    if (position + n > description.length * 8) throw new NeonError("format");
    let v = 0;
    for (let i = 0; i < n; i++, position++)
      v = v * 2 + (description[position >> 3] >> 7 - (position & 7) & 1);
    return v;
  };
  const audioObjectType = take(5);
  if (audioObjectType !== 2) throw new NeonError("unsupported");
  const samplingFrequencyIndex = take(4), rates = [
    96e3,
    88200,
    64e3,
    48e3,
    44100,
    32e3,
    24e3,
    22050,
    16e3,
    12e3,
    11025,
    8e3,
    7350
  ];
  if (samplingFrequencyIndex === 13 || samplingFrequencyIndex === 14)
    throw new NeonError("format");
  const sampleRate = samplingFrequencyIndex === 15 ? take(24) : rates[samplingFrequencyIndex];
  if (!sampleRate) throw new NeonError("format");
  const channelConfiguration = take(4);
  if (channelConfiguration < 1 || channelConfiguration > 7)
    throw new NeonError("unsupported");
  const frameSamples = take(1) ? 960 : 1024;
  if (take(1) || take(1)) throw new NeonError("unsupported");
  let signaledSbr;
  if (description.length * 8 - position > 7) {
    if (take(11) !== 695 || take(5) !== 5 || take(1) !== 0)
      throw new NeonError("unsupported");
    signaledSbr = false;
  }
  if (description.length * 8 - position > 7) throw new NeonError("unsupported");
  while (position < description.length * 8)
    if (take(1)) throw new NeonError("format");
  return {
    audioObjectType: 2,
    codec: "mp4a.40.2",
    sampleRate,
    samplingFrequencyIndex,
    channelConfiguration,
    channels: channelConfiguration === 7 ? 8 : channelConfiguration,
    frameSamples,
    signaledSbr,
    description
  };
}
function parseNeonAacConfiguration(descriptor) {
  if (!descriptor || descriptor.sensor !== "audio" || typeof descriptor.encoding !== "string" || descriptor.encoding.toLowerCase() !== "mpeg4-generic")
    throw new NeonError("unsupported");
  neonInteger(descriptor.payloadType, 0, 127);
  neonInteger(descriptor.clockRate, 1, 16777215);
  if (typeof descriptor.sdp !== "string" || descriptor.sdp.length > 262144 || typeof descriptor.fmtp !== "string" || descriptor.fmtp.length > 16384)
    throw new NeonError("input");
  const fields = descriptor.fmtp.split(";"), attributes = /* @__PURE__ */ Object.create(null);
  if (fields.length > 128) throw new NeonError("capacity");
  for (const field of fields) {
    if (!field.trim()) continue;
    const split = field.indexOf("="), name = field.slice(0, split).trim().toLowerCase(), value = field.slice(split + 1).trim();
    if (split < 1 || !name || !/^[a-z0-9!#$&^_.+\-]+$/.test(name) || !value || /[^\x20-\x7e]/.test(value) || Object.hasOwn(attributes, name))
      throw new NeonError("format");
    attributes[name] = value;
  }
  function decimal(name, required = false) {
    const value = attributes[name];
    if (value === void 0) {
      if (required) throw new NeonError("format");
      return 0;
    }
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > 4294967295)
      throw new NeonError("format");
    return Number(value);
  }
  if (attributes.mode?.toLowerCase() !== "aac-hbr" || decimal("streamtype", true) !== 5)
    throw new NeonError("unsupported");
  const profileLevelId = decimal("profile-level-id", true);
  if (profileLevelId > 255) throw new NeonError("format");
  if (decimal("sizelength", true) !== 13 || decimal("indexlength", true) !== 3 || decimal("indexdeltalength", true) !== 3)
    throw new NeonError("unsupported");
  if (Object.hasOwn(attributes, "constantsize"))
    throw new NeonError("unsupported");
  for (const key of [
    "ctsdeltalength",
    "dtsdeltalength",
    "randomaccessindication",
    "streamstateindication",
    "auxiliarydatasizelength",
    "maxdisplacement",
    "de-interleavebuffersize"
  ])
    if (decimal(key) !== 0) throw new NeonError("unsupported");
  if (attributes.objecttype !== void 0 && decimal("objecttype") !== 64)
    throw new NeonError("unsupported");
  const hex = attributes.config;
  if (!hex || hex.length % 2 || !/^[a-fA-F0-9]+$/.test(hex))
    throw new NeonError("format");
  if (hex.length > 128) throw new NeonError("capacity");
  const asc = readNeonAacAudioSpecificConfig(
    Uint8Array.from(hex.match(/../g), (s) => parseInt(s, 16))
  );
  if (descriptor.clockRate !== asc.sampleRate)
    throw new NeonError("unsupported");
  if (descriptor.channels !== void 0) {
    neonInteger(descriptor.channels, 1, 256);
    if (descriptor.channels !== asc.channels) throw new NeonError("format");
  }
  if (attributes.constantduration !== void 0 && decimal("constantduration") !== asc.frameSamples)
    throw new NeonError("unsupported");
  return {
    ...asc,
    mode: "AAC-hbr",
    clockRate: descriptor.clockRate,
    durationTicks: asc.frameSamples,
    sizeLength: 13,
    indexLength: 3,
    indexDeltaLength: 3,
    profileLevelId,
    attributes: Object.freeze(attributes)
  };
}

// src/integrations/neon/aac.ts
function createNeonAacDepacketizer(options) {
  let source;
  try {
    source = createSource(options.source);
  } catch {
    throw new NeonError("input");
  }
  const descriptor = Object.freeze({ ...options.descriptor }), configuration = parseNeonAacConfiguration(descriptor), maxAu = neonInteger(options.maxAccessUnitBytes ?? 8191, 1, 8191), maxUnits = neonInteger(options.maxAggregationUnits ?? 128, 1, 4095), maxRaw = neonInteger(
    options.maxRetainedBytes ?? 1024 ** 2,
    12,
    8 * 1024 ** 2
  ), maxFragments = neonInteger(options.maxFragments ?? 1024, 1, 65536), maxAge = neonInteger(options.maxFragmentAgeMs ?? 2e3, 1, 12e4), clock = options.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let closed = false, ssrc = options.expectedSsrc, lastSequence, lastRaw, lastNow, poisonedTimestamp, lastCompletedTimestamp;
  if (ssrc !== void 0) neonInteger(ssrc, 0, 4294967295);
  let fragment;
  const counts = {
    receivedPackets: 0,
    emittedAccessUnits: 0,
    discardedFragments: 0,
    missingSequenceNumbers: 0,
    duplicatePackets: 0,
    reorderedPackets: 0
  };
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  const now = () => {
    const time = clock();
    if (!Number.isFinite(time) || lastNow !== void 0 && time < lastNow)
      throw new NeonError("input");
    lastNow = time;
    return time;
  };
  function close() {
    closed = true;
    fragment = void 0;
    lastRaw = void 0;
    poisonedTimestamp = void 0;
  }
  function snapshot(reading) {
    if (!reading || reading.sensor !== "audio" || !reading.source || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => reading.source[k] !== source[k]
    ))
      throw new NeonError("ownership");
    if (!reading.descriptor || [
      "sensor",
      "encoding",
      "clockRate",
      "payloadType",
      "fmtp",
      "sdp",
      "channels"
    ].some((k) => reading.descriptor[k] !== descriptor[k]))
      throw new NeonError("ownership");
    if (!Number.isFinite(reading.receivedTimeMs) || reading.timestampUnixNs !== void 0 && typeof reading.timestampUnixNs !== "bigint")
      throw new NeonError("format");
    const packet = decodeNeonRtp(reading.packet.raw);
    if (packet.payloadType !== descriptor.payloadType)
      throw new NeonError("ownership");
    if (ssrc === void 0) ssrc = packet.ssrc;
    else if (ssrc !== packet.ssrc) throw new NeonError("ownership");
    return {
      ...reading,
      source,
      descriptor,
      packet,
      data: packet,
      anchor: reading.anchor ? Object.freeze({ ...reading.anchor }) : void 0
    };
  }
  function result(readings, sequence, body) {
    const first = readings[0];
    if (body.kind === "access-units")
      counts.emittedAccessUnits += body.units.length;
    return healthReading(
      {
        sensor: "audio",
        ssrc: first.packet.ssrc,
        rtpTimestamp: first.packet.timestamp,
        timestampUnixNs: first.timestampUnixNs,
        sequence,
        ...body,
        ...body.kind === "access-units" ? {
          configuration: {
            ...configuration,
            description: new Uint8Array(configuration.description)
          }
        } : {}
      },
      { source, descriptor, readings }
    );
  }
  function drop(reason) {
    if (!fragment) return;
    const old = fragment;
    fragment = void 0;
    poisonedTimestamp = old.timestamp;
    counts.discardedFragments++;
    return result(old.readings, old.sequence, { kind: "discard", reason });
  }
  function expireAt(time) {
    return fragment && time - fragment.start >= maxAge ? [drop("fragment-expired")] : [];
  }
  function unit(bytes, index, timestamp) {
    return {
      bytes,
      size: bytes.length,
      header: Object.freeze({
        index: index === 0 ? 0 : void 0,
        indexDelta: index === 0 ? void 0 : 0
      }),
      offsetTicks: index * configuration.durationTicks,
      rtpTimestamp: timestamp + index * configuration.durationTicks >>> 0,
      durationTicks: configuration.durationTicks
    };
  }
  function completed(timestamp, count) {
    lastCompletedTimestamp = timestamp + (count - 1) * configuration.durationTicks >>> 0;
  }
  function push(input) {
    check();
    try {
      const reading = snapshot(input), packet = reading.packet, payload = packet.payload, time = now(), events = expireAt(time);
      counts.receivedPackets++;
      const delta = lastSequence === void 0 ? void 0 : (packet.sequence - lastSequence + 65536) % 65536, sequence = {
        status: delta === void 0 ? "first" : delta === 0 ? "duplicate" : delta >= 32768 ? "reordered" : delta === 1 ? "next" : "gap",
        missing: delta !== void 0 && delta > 1 && delta < 32768 ? delta - 1 : 0
      };
      if (sequence.status === "duplicate") {
        if (!lastRaw || packet.raw.length !== lastRaw.length || packet.raw.some((v, i) => v !== lastRaw[i]))
          throw new NeonError("format");
        counts.duplicatePackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "duplicate" })
        ];
      }
      if (sequence.status === "reordered") {
        counts.reorderedPackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "reordered" })
        ];
      }
      lastSequence = packet.sequence;
      lastRaw = new Uint8Array(packet.raw);
      counts.missingSequenceNumbers += sequence.missing;
      if (sequence.status === "gap") {
        const dropped = drop("sequence-gap");
        if (dropped) events.push(dropped);
      }
      if (fragment && fragment.timestamp !== packet.timestamp)
        events.push(drop("timestamp-changed"));
      if (poisonedTimestamp !== void 0 && poisonedTimestamp !== packet.timestamp)
        poisonedTimestamp = void 0;
      if (payload.length < 5) throw new NeonError("format");
      const headerBits = payload[0] * 256 + payload[1];
      if (!headerBits || headerBits % 16) throw new NeonError("format");
      const count = headerBits / 16, bodyOffset = 2 + headerBits / 8;
      if (count > maxUnits) throw new NeonError("capacity");
      if (bodyOffset >= payload.length) throw new NeonError("format");
      const sizes = [];
      let total = 0;
      for (let i = 0; i < count; i++) {
        const header = payload[2 + i * 2] * 256 + payload[3 + i * 2], size = header >>> 3, index = header & 7;
        if (!size) throw new NeonError("format");
        if (size > maxAu) throw new NeonError("capacity");
        if (index !== 0)
          throw new NeonError(i === 0 ? "format" : "unsupported");
        sizes.push(size);
        total += size;
      }
      const body = payload.subarray(bodyOffset);
      if (total < body.length || count > 1 && total !== body.length)
        throw new NeonError("format");
      if (poisonedTimestamp === packet.timestamp) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "orphan-fragment"
          })
        );
        return events;
      }
      if (lastCompletedTimestamp !== void 0 && (packet.timestamp - lastCompletedTimestamp | 0) <= 0)
        throw new NeonError("unsupported");
      if (total === body.length) {
        if (!packet.marker) throw new NeonError("format");
        if (fragment) events.push(drop("fragment-interrupted"));
        const units = [];
        let offset = 0;
        for (let i = 0; i < count; i++) {
          units.push(
            unit(body.subarray(offset, offset + sizes[i]), i, packet.timestamp)
          );
          offset += sizes[i];
        }
        completed(packet.timestamp, count);
        events.push(
          result([reading], sequence, {
            kind: "access-units",
            packetization: "complete",
            units
          })
        );
        return events;
      }
      if (!fragment) {
        if (packet.marker) {
          poisonedTimestamp = packet.timestamp;
          events.push(
            result([reading], sequence, {
              kind: "discard",
              reason: "orphan-fragment"
            })
          );
          return events;
        }
        fragment = {
          timestamp: packet.timestamp,
          size: total,
          start: time,
          readings: [],
          bytes: 0,
          payloadBytes: 0,
          sequence
        };
      }
      if (fragment.size !== total) throw new NeonError("format");
      if (fragment.readings.length >= maxFragments || fragment.bytes + packet.raw.length > maxRaw)
        throw new NeonError("capacity");
      fragment.readings.push(reading);
      fragment.bytes += packet.raw.length;
      fragment.payloadBytes += body.length;
      if (fragment.payloadBytes > fragment.size || !packet.marker && fragment.payloadBytes === fragment.size)
        throw new NeonError("format");
      if (packet.marker) {
        if (fragment.payloadBytes !== fragment.size) {
          events.push(drop("incomplete-fragment"));
          return events;
        }
        const current = fragment;
        fragment = void 0;
        const bytes = new Uint8Array(current.size);
        let offset = 0;
        for (const part of current.readings) {
          bytes.set(part.packet.payload.subarray(4), offset);
          offset += part.packet.payload.length - 4;
        }
        completed(packet.timestamp, 1);
        events.push(
          result(current.readings, current.sequence, {
            kind: "access-units",
            packetization: "fragmented",
            units: [unit(bytes, 0, current.timestamp)]
          })
        );
      }
      return events;
    } catch (error) {
      close();
      throw error instanceof NeonError ? error : new NeonError("format");
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    push,
    close,
    expire() {
      check();
      try {
        return expireAt(now());
      } catch (error) {
        close();
        throw error instanceof NeonError ? error : new NeonError("input");
      }
    },
    finish() {
      check();
      const pending = drop("end-of-input");
      close();
      return pending ? [pending] : [];
    },
    stats: () => ({
      ...counts,
      pendingPackets: fragment?.readings.length ?? 0,
      pendingBytes: fragment?.bytes ?? 0,
      pendingAccessUnitBytes: fragment?.payloadBytes ?? 0
    })
  });
}

// src/integrations/neon/audio-decoder.ts
function createNeonAudioDecoder(input) {
  const options = { ...input }, config = parseNeonAacConfiguration(options.descriptor), depacketizer = createNeonAacDepacketizer(options), maxUnits = neonInteger(options.maxPendingUnits ?? 32, 1, 256), maxBytes = neonInteger(
    options.maxPendingBytes ?? 8 * 1024 ** 2,
    1024,
    64 * 1024 ** 2
  ), maxOutputs = neonInteger(options.maxPendingOutputs ?? 32, 1, 256), maxPcm = neonInteger(
    options.maxPendingPcmBytes ?? 8 * 1024 ** 2,
    4,
    64 * 1024 ** 2
  ), maxOutput = neonInteger(
    options.maxOutputBytes ?? 4 * 1024 ** 2,
    4,
    64 * 1024 ** 2
  ), timeout = neonInteger(options.timeoutMs ?? 1e4, 1, 12e4), lifetime = new AbortController(), pending = [], jobs = /* @__PURE__ */ new Set(), waiters = /* @__PURE__ */ new Set(), interruptions = /* @__PURE__ */ new Set();
  if (typeof options.onResult !== "function") throw new NeonError("input");
  if (config.sampleRate > 384e3) throw new NeonError("unsupported");
  if (options.signal?.aborted) throw new NeonError("aborted");
  let closed = false, busy = false, failure, native, Chunk, generation = 0, epoch = 0, lastRtp, nextSample = 0, outputEnd = 0, retained = 0, pcmBytes = 0, submitted = 0, delivered = 0, frames = 0, unrepresented = 0, tail = Promise.resolve();
  const source = createSource(options.source), descriptor = Object.freeze({ ...options.descriptor });
  const notify = () => {
    for (const wake of waiters) wake();
    waiters.clear();
  };
  const safeClose = (value) => {
    try {
      value?.close();
    } catch {
    }
  };
  const check = () => {
    if (failure) throw failure;
    if (closed) throw new NeonError("closed");
  };
  function close() {
    if (closed) return;
    closed = true;
    epoch++;
    lifetime.abort();
    depacketizer.close();
    safeClose(native);
    native = void 0;
    options.signal?.removeEventListener("abort", abortLifetime);
    for (const item of pending) {
      clearTimeout(item.timer);
      item.input = void 0;
    }
    pending.length = 0;
    for (const job of jobs) {
      job.result = void 0;
      job.items.length = 0;
    }
    jobs.clear();
    retained = pcmBytes = 0;
    tail = Promise.resolve();
    for (const reject of interruptions)
      reject(failure ?? new NeonError("closed"));
    interruptions.clear();
    notify();
  }
  function fail(error) {
    if (closed) return;
    failure = error instanceof NeonError ? error : new NeonError(
      error?.name === "NotSupportedError" ? "unsupported" : "format"
    );
    close();
  }
  function abortLifetime() {
    fail(new NeonError("aborted"));
  }
  options.signal?.addEventListener("abort", abortLifetime, { once: true });
  if (options.signal?.aborted) abortLifetime();
  async function changed() {
    check();
    await new Promise((r) => waiters.add(r));
    check();
  }
  function prune() {
    for (let i = pending.length - 1; i >= 0; i--) {
      const item = pending[i];
      if (item.cursor === item.frames && item.refs === 0) {
        clearTimeout(item.timer);
        retained -= item.bytes;
        item.input = void 0;
        pending.splice(i, 1);
      }
    }
    notify();
  }
  function raw(contributions, encoded) {
    return {
      source,
      descriptor,
      contributions,
      encoded: encoded ?? [
        ...new Set(contributions.map((c) => c.input.encoded))
      ]
    };
  }
  function enqueue(result, items, bytes = 0) {
    check();
    if (jobs.size >= maxOutputs || pcmBytes + bytes > maxPcm)
      throw new NeonError("capacity");
    const job = { result, items: [...new Set(items)], bytes };
    for (const item of job.items) item.refs++;
    jobs.add(job);
    pcmBytes += bytes;
    const delivery = tail.then(async () => {
      check();
      const value = job.result;
      try {
        await options.onResult(value, lifetime.signal);
      } catch {
        throw new NeonError("upstream");
      }
      check();
      if (value.data.kind === "pcm") {
        delivered++;
        frames += value.data.frames;
      } else if (value.data.reason === "decoder-unrepresented")
        unrepresented += value.data.frames;
      for (const item of job.items) item.refs--;
      pcmBytes -= job.bytes;
      jobs.delete(job);
      job.result = void 0;
      job.items.length = 0;
      prune();
    });
    tail = delivery.catch((error) => fail(error));
  }
  function missing(item, until) {
    if (until <= item.cursor) return;
    const count = until - item.cursor;
    enqueue(
      healthReading(
        {
          kind: "discard",
          sensor: "audio",
          reason: "decoder-unrepresented",
          frames: count
        },
        raw([
          {
            input: item.input,
            offsetFrames: item.cursor,
            frames: count,
            outputOffsetFrames: void 0
          }
        ])
      ),
      [item]
    );
    item.cursor = until;
  }
  function output(frame, token) {
    if (closed || token !== epoch) {
      safeClose(frame);
      return;
    }
    try {
      if (frame.sampleRate !== config.sampleRate || frame.numberOfChannels !== config.channels || ![
        "u8",
        "s16",
        "s32",
        "f32",
        "u8-planar",
        "s16-planar",
        "s32-planar",
        "f32-planar"
      ].includes(frame.format ?? "") || !Number.isSafeInteger(frame.timestamp) || frame.timestamp < 0 || !Number.isSafeInteger(frame.duration) || frame.duration < 0)
        throw new NeonError("format");
      if (!Number.isSafeInteger(frame.numberOfFrames) || frame.numberOfFrames < 1)
        throw new NeonError("format");
      const length = frame.numberOfFrames, size = length * config.channels * 4;
      if (size > maxOutput || pcmBytes + size > maxPcm || jobs.size >= maxOutputs)
        throw new NeonError("capacity");
      const start = Number(
        (BigInt(frame.timestamp) * BigInt(config.sampleRate) + 500000n) / 1000000n
      ), end = start + length;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < outputEnd || start < 0 || Math.abs(frame.timestamp - start * 1e6 / config.sampleRate) > 1 || Math.abs(frame.duration - length * 1e6 / config.sampleRate) > 1 || end > nextSample)
        throw new NeonError("format");
      const contributions = [], items = [];
      let accounted = 0;
      for (const item of pending) {
        const from = Math.max(start, item.start), to = Math.min(end, item.start + item.frames);
        if (to <= from) continue;
        if (from - item.start < item.cursor) throw new NeonError("format");
        contributions.push({
          input: item.input,
          offsetFrames: from - item.start,
          frames: to - from,
          outputOffsetFrames: from - start
        });
        items.push(item);
        accounted += to - from;
      }
      if (accounted !== length) throw new NeonError("format");
      const planes = Array.from(
        { length: config.channels },
        (_, planeIndex) => {
          const values = new Float32Array(length);
          frame.copyTo(values, { planeIndex, format: "f32-planar" });
          return values;
        }
      );
      check();
      for (const item of pending)
        missing(item, Math.min(item.frames, Math.max(0, start - item.start)));
      enqueue(
        healthReading(
          {
            kind: "pcm",
            sensor: "audio",
            format: "f32-planar",
            planes,
            sampleRate: frame.sampleRate,
            channels: frame.numberOfChannels,
            frames: length,
            decoderTimestampUs: frame.timestamp,
            decoderDurationUs: frame.duration,
            decoderGeneration: generation,
            nativeFormat: frame.format
          },
          raw(contributions)
        ),
        items,
        size
      );
      for (let i = 0; i < items.length; i++)
        items[i].cursor = contributions[i].offsetFrames + contributions[i].frames;
      outputEnd = end;
      prune();
    } catch (error) {
      fail(error);
    } finally {
      safeClose(frame);
    }
  }
  function open() {
    const host = globalThis, Backend = options.AudioDecoder ?? host.AudioDecoder;
    Chunk = options.EncodedAudioChunk ?? host.EncodedAudioChunk;
    if (typeof Backend !== "function" || typeof Chunk !== "function")
      throw new NeonError("unsupported");
    generation++;
    const token = ++epoch;
    const created = new Backend({
      output: (frame) => output(frame, token),
      error: (error) => {
        if (token === epoch) fail(error);
      }
    });
    if (closed) {
      safeClose(created);
      check();
    }
    native = created;
    native.configure({
      codec: config.codec,
      description: new Uint8Array(config.description),
      sampleRate: config.sampleRate,
      numberOfChannels: config.channels
    });
    check();
  }
  async function drain() {
    if (native) await native.flush();
    check();
    await tail;
    check();
    for (const item of [...pending]) {
      while (jobs.size >= maxOutputs) await changed();
      missing(item, item.frames);
    }
    await tail;
    check();
    prune();
  }
  async function reset() {
    await drain();
    epoch++;
    safeClose(native);
    native = void 0;
    lastRtp = void 0;
    nextSample = outputEnd = 0;
  }
  async function consume(event) {
    if (event.data.kind === "discard") {
      if (!["duplicate", "reordered"].includes(event.data.reason))
        await reset();
      while (jobs.size >= maxOutputs) await changed();
      enqueue(
        healthReading(
          {
            kind: "discard",
            sensor: "audio",
            reason: event.data.reason,
            frames: void 0
          },
          raw([], [event])
        ),
        []
      );
      await tail;
      check();
      return;
    }
    const units = event.data.units.map((unit) => ({
      ...unit,
      bytes: new Uint8Array(unit.bytes)
    })), rawBytes = event.raw.readings.reduce(
      (n, r) => n + r.packet.raw.length,
      0
    );
    if (native && event.data.sequence.status === "gap") {
      await reset();
      while (jobs.size >= maxOutputs) await changed();
      enqueue(
        healthReading(
          {
            kind: "discard",
            sensor: "audio",
            reason: "sequence-gap",
            frames: void 0
          },
          raw([], [event])
        ),
        []
      );
    }
    for (let index = 0; index < units.length; index++) {
      const unit = units[index];
      if (lastRtp !== void 0 && unit.rtpTimestamp - lastRtp >>> 0 !== config.frameSamples)
        await reset();
      if (!native) open();
      const bytes = 4096 + 2 * unit.bytes.length + rawBytes;
      if (bytes > maxBytes) throw new NeonError("capacity");
      while (pending.length >= maxUnits || retained + bytes > maxBytes || jobs.size >= maxOutputs || pcmBytes >= maxPcm)
        await changed();
      check();
      const timestamp = Number(
        BigInt(nextSample) * 1000000n / BigInt(config.sampleRate)
      );
      if (!Number.isSafeInteger(timestamp) || !Number.isSafeInteger(nextSample + config.frameSamples))
        throw new NeonError("capacity");
      const item = {
        input: {
          encoded: event,
          unitIndex: index,
          relativeRtpTicks: BigInt(nextSample),
          decoderTimestampUs: timestamp,
          decoderGeneration: generation
        },
        start: nextSample,
        frames: config.frameSamples,
        cursor: 0,
        refs: 0,
        bytes,
        timer: setTimeout(() => fail(new NeonError("deadline")), timeout)
      };
      pending.push(item);
      retained += bytes;
      nextSample += config.frameSamples;
      lastRtp = unit.rtpTimestamp;
      submitted++;
      native.decode(
        new Chunk({
          type: "key",
          timestamp,
          duration: Math.round(config.frameSamples * 1e6 / config.sampleRate),
          data: unit.bytes
        })
      );
      check();
    }
  }
  async function operation(work, request = {}) {
    check();
    if (busy) throw new NeonError("busy");
    if (request.signal?.aborted) throw new NeonError("aborted");
    busy = true;
    const abort = () => fail(new NeonError("aborted")), timer = setTimeout(() => fail(new NeonError("deadline")), timeout);
    request.signal?.addEventListener("abort", abort, { once: true });
    if (request.signal?.aborted) abort();
    let reject = () => {
    };
    const interrupted = new Promise((_, r) => {
      reject = r;
      interruptions.add(r);
      if (closed) r(failure ?? new NeonError("closed"));
    });
    try {
      await Promise.race([work(), interrupted]);
      check();
    } catch (error) {
      fail(error);
      throw failure ?? error;
    } finally {
      clearTimeout(timer);
      interruptions.delete(reject);
      request.signal?.removeEventListener("abort", abort);
      busy = false;
      notify();
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    get error() {
      return failure;
    },
    close,
    push(reading, request) {
      return operation(async () => {
        for (const event of depacketizer.push(reading)) await consume(event);
      }, request);
    },
    expire(request) {
      return operation(async () => {
        for (const event of depacketizer.expire()) await consume(event);
      }, request);
    },
    async finish(request) {
      await operation(async () => {
        const events = depacketizer.finish();
        for (const event of events) await consume(event);
        await drain();
        await tail;
        check();
      }, request);
      close();
    },
    stats: () => ({
      depacketizer: depacketizer.stats(),
      submittedUnits: submitted,
      deliveredBlocks: delivered,
      deliveredFrames: frames,
      unrepresentedFrames: unrepresented,
      pendingUnits: pending.length,
      pendingBytes: retained,
      pendingOutputs: jobs.size,
      pendingPcmBytes: pcmBytes,
      decoderGenerations: generation
    })
  });
}

// src/integrations/neon/rtsp-interleaved.ts
function createNeonRtspInterleavedDecoder(options = {}) {
  const maxBuffered = neonInteger(
    options.maxBufferedBytes ?? 1024 ** 2,
    1024,
    8 * 1024 ** 2
  ), maxHeader = neonInteger(options.maxHeaderBytes ?? 32768, 32, 65536), maxBody = neonInteger(options.maxBodyBytes ?? 262144, 0, 1024 ** 2), maxPacket = neonInteger(options.maxPacketBytes ?? 65535, 1, 65535), maxFragments = neonInteger(options.maxFragments ?? 1024, 1, 65536), maxRecords = neonInteger(options.maxRecordsPerPush ?? 256, 1, 4096);
  let closed = false, head = 0, available = 0, retained = 0, fragments = 0, completed = 0, state = "start", prefixUsed = 0, headerUsed = 0, rolling = 0, length = 0, status = 0, headers, header;
  const chunks = [], prefix = new Uint8Array(4);
  function close() {
    closed = true;
    chunks.length = 0;
    head = available = retained = fragments = prefixUsed = headerUsed = 0;
    header = void 0;
    headers = void 0;
    state = "start";
  }
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  function take(count, target, targetOffset = 0) {
    while (count) {
      const part = chunks[head], n = Math.min(count, part.bytes.length - part.offset);
      target.set(
        part.bytes.subarray(part.offset, part.offset + n),
        targetOffset
      );
      part.offset += n;
      targetOffset += n;
      count -= n;
      available -= n;
      if (part.offset === part.bytes.length) {
        retained -= part.bytes.length;
        chunks[head++] = void 0;
      }
    }
    if (head && head === chunks.length) {
      chunks.length = 0;
      head = 0;
    } else if (head >= 1024 && head > chunks.length / 2) {
      chunks.splice(0, head);
      head = 0;
    }
  }
  function controlHeader() {
    const lines = new TextDecoder("utf-8", { fatal: true }).decode(header.subarray(0, headerUsed - 4)).split("\r\n"), match = /^RTSP\/1\.0 ([1-5][0-9]{2})(?: [\x20-\x7e]*)?$/.exec(
      lines.shift()
    );
    if (!match) throw new NeonError("format");
    status = Number(match[1]);
    const values = /* @__PURE__ */ Object.create(null);
    for (const line of lines) {
      const m = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+):[ \t]*([\x20-\x7e\t]*)$/.exec(
        line
      );
      if (!m) throw new NeonError("format");
      const key = m[1].toLowerCase();
      if (Object.hasOwn(values, key)) throw new NeonError("format");
      values[key] = m[2].trim();
    }
    const declared = values["content-length"] ?? "0";
    if (!/^[0-9]+$/.test(declared)) throw new NeonError("format");
    length = Number(declared);
    if (!Number.isSafeInteger(length) || length > maxBody)
      throw new NeonError("capacity");
    headers = Object.freeze(values);
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    push(input) {
      check();
      try {
        if (!(input instanceof Uint8Array) || input.length === 0)
          throw new NeonError("input");
        if (retained + input.length > maxBuffered)
          throw new NeonError("capacity");
        const bytes = neonBytes(input, maxBuffered);
        chunks.push({ bytes, offset: 0 });
        available += bytes.length;
        retained += bytes.length;
        if (++fragments > maxFragments) throw new NeonError("capacity");
        const results = [];
        for (; ; ) {
          if (state === "start") {
            if (!available) break;
            if (results.length >= maxRecords) throw new NeonError("capacity");
            const first = chunks[head].bytes[chunks[head].offset];
            if (first === 36) {
              state = "packet-header";
              prefixUsed = 0;
            } else if (first === 82) {
              state = "control-header";
              header ??= new Uint8Array(maxHeader);
              headerUsed = rolling = 0;
            } else throw new NeonError("format");
          }
          if (state === "packet-header") {
            const n = Math.min(4 - prefixUsed, available);
            take(n, prefix, prefixUsed);
            prefixUsed += n;
            if (prefixUsed < 4) break;
            length = prefix[2] * 256 + prefix[3];
            if (!length) throw new NeonError("format");
            if (length > maxPacket) throw new NeonError("capacity");
            state = "packet-body";
          }
          if (state === "packet-body") {
            if (available < length) break;
            const raw = new Uint8Array(4 + length);
            raw.set(prefix);
            take(length, raw, 4);
            results.push({
              kind: "interleaved",
              channel: prefix[1],
              bytes: raw.subarray(4),
              raw
            });
            completed++;
            state = "start";
            prefixUsed = 0;
            fragments = available ? 1 : 0;
            continue;
          }
          if (state === "control-header") {
            while (available) {
              if (headerUsed >= maxHeader) throw new NeonError("capacity");
              take(1, header, headerUsed);
              const byte = header[headerUsed++];
              if (byte !== 13 && byte !== 10 && byte !== 9 && (byte < 32 || byte > 126))
                throw new NeonError("format");
              rolling = (rolling << 8 | byte) >>> 0;
              if (rolling === 218762506) {
                controlHeader();
                state = "control-body";
                break;
              }
            }
            if (state === "control-header") break;
          }
          if (state === "control-body") {
            if (available < length) break;
            const raw = new Uint8Array(headerUsed + length);
            raw.set(header.subarray(0, headerUsed));
            take(length, raw, headerUsed);
            results.push({
              kind: "response",
              status,
              headers,
              body: raw.subarray(headerUsed),
              raw
            });
            completed++;
            state = "start";
            headerUsed = 0;
            headers = void 0;
            fragments = available ? 1 : 0;
          }
        }
        return results;
      } catch (error) {
        close();
        throw error instanceof NeonError ? error : new NeonError("format");
      }
    },
    finish() {
      check();
      const partial = state !== "start" || available > 0;
      close();
      if (partial) throw new NeonError("format");
    },
    stats: () => ({
      partial: state !== "start" || available > 0,
      completedRecords: completed,
      bufferedBytes: available + prefixUsed + headerUsed,
      retainedChunkBytes: retained,
      fragments
    })
  });
}

// src/integrations/neon/websocket-stream.ts
var ownedSockets = /* @__PURE__ */ new WeakSet();
function hostName(input) {
  if (typeof input !== "string" || !input || input.length > 255 || /[\s/\\?#@%]/.test(input))
    throw new NeonError("input");
  let url;
  try {
    url = new URL(
      "http://" + (input.includes(":") && !input.startsWith("[") ? "[" + input + "]" : input) + "/"
    );
  } catch {
    throw new NeonError("input");
  }
  if (url.port || url.username || url.password || url.pathname !== "/")
    throw new NeonError("input");
  return url.hostname;
}
function createNeonWebSocketStreamFactory(input) {
  const options = { ...input }, host = hostName(options.host), secure = options.secure ?? false, timeout = neonInteger(options.timeoutMs ?? 1e4, 1, 12e4), closeTimeout = neonInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), partialTimeout = neonInteger(options.partialTimeoutMs ?? 1e4, 1, 12e4), maxPackets = neonInteger(options.maxQueuedPackets ?? 128, 1, 4096), maxBytes = neonInteger(
    options.maxQueuedBytes ?? 1024 ** 2,
    1024,
    64 * 1024 ** 2
  ), maxSend = neonInteger(options.maxSendBytes ?? 65536, 128, 1024 ** 2);
  if (typeof secure !== "boolean" || options.keepAlive !== void 0 && typeof options.keepAlive !== "boolean" || options.socketFactory !== void 0 && typeof options.socketFactory !== "function")
    throw new NeonError("input");
  if (options.payloadType !== void 0)
    neonInteger(options.payloadType, 0, 127);
  createNeonRtspInterleavedDecoder(options).close();
  return async function open(selected, signal) {
    if (signal?.aborted) throw new NeonError("aborted");
    const sensor = { ...selected };
    if (!sensor.connected || sensor.conn_type !== "WEBSOCKET" || !["rtsp", "ws", "wss"].includes(sensor.protocol) || !["gaze", "world", "eyes", "imu", "eye_events", "audio"].includes(
      sensor.sensor
    ) || typeof sensor.params !== "string" || sensor.params.length > 4096 || /[\x00-\x20\x7f#\\]/.test(sensor.params))
      throw new NeonError("input");
    if (hostName(sensor.ip) !== host || sensor.protocol === "wss" && !secure)
      throw new NeonError("ownership");
    neonInteger(sensor.port, 1, 65535);
    const authority = host + ":" + sensor.port, wsUrl = new URL((secure ? "wss://" : "ws://") + authority + "/").href, uri = new URL(
      "rtsp://" + authority + "/" + (sensor.params ? "?" + sensor.params : "")
    ).href, parser = createNeonRtspInterleavedDecoder(options), queue = [];
    let socket;
    try {
      if (!options.socketFactory && typeof globalThis.WebSocket !== "function")
        throw new NeonError("unsupported");
      socket = options.socketFactory ? options.socketFactory(wsUrl, "binary") : new WebSocket(wsUrl, "binary");
    } catch (error) {
      parser.close();
      throw error instanceof NeonError ? error : new NeonError("transport");
    }
    if (!socket || typeof socket.send !== "function" || typeof socket.close !== "function" || typeof socket.addEventListener !== "function" || typeof socket.removeEventListener !== "function" || ownedSockets.has(socket) || socket.readyState !== 0)
      throw new NeonError("ownership");
    ownedSockets.add(socket);
    let closed = false, stopping = false, reason = new NeonError("closed"), reading = false, queueHead = 0, queuedBytes = 0, cseq = 0, session, channels, stage = "startup", closing, keepalive, partialTimer, nativeTimer, wait, waitError, pending;
    let readyResolve = () => {
    }, readyReject = () => {
    }, closedResolve = () => {
    };
    const ready = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
    }), nativeClosed = new Promise((resolve) => {
      closedResolve = resolve;
    });
    void ready.catch(() => {
    });
    const setupTimer = setTimeout(
      () => fail(new NeonError("deadline")),
      timeout
    ), abort = () => fail(new NeonError("aborted"));
    function detach() {
      socket.removeEventListener("open", onOpen);
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("error", onError);
    }
    function confirmNative(value) {
      clearTimeout(nativeTimer);
      socket.removeEventListener("close", onClose);
      if (value) ownedSockets.delete(socket);
      closedResolve(value);
    }
    function stopReads() {
      waitError?.(reason);
      wait = waitError = void 0;
      queue.length = 0;
      queueHead = queuedBytes = 0;
    }
    function cleanup(error = reason) {
      if (closed) return;
      closed = true;
      reason = error;
      stopping = true;
      clearTimeout(setupTimer);
      clearTimeout(partialTimer);
      clearInterval(keepalive);
      signal?.removeEventListener("abort", abort);
      readyReject(error);
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(error);
        pending = void 0;
      }
      stopReads();
      parser.close();
      detach();
      try {
        socket.close(1e3, "health-codec");
      } catch {
      }
      if (socket.readyState === 3) confirmNative(true);
      else
        nativeTimer = setTimeout(
          () => confirmNative(socket.readyState === 3),
          closeTimeout
        );
    }
    function fail(error) {
      cleanup(error instanceof NeonError ? error : new NeonError("transport"));
    }
    function onOpen() {
      if (closed) return;
      if (socket.url !== wsUrl || socket.protocol !== "binary" || socket.readyState !== 1) {
        fail(new NeonError("ownership"));
        return;
      }
      readyResolve();
    }
    function onError() {
      fail(new NeonError("transport"));
    }
    function onClose() {
      confirmNative(true);
      if (!closed)
        fail(new NeonError(parser.stats().partial ? "format" : "closed"));
    }
    function checkedSession(header) {
      const [id, ...parts] = header.split(";").map((s) => s.trim());
      if (!id || id.length > 256 || !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(id))
        throw new NeonError("format");
      let seconds = 60;
      const seen = /* @__PURE__ */ new Set();
      for (const field of parts) {
        const m = /^([A-Za-z][A-Za-z0-9_-]*)=([\x21-\x7e]+)$/.exec(field);
        if (!m || seen.has(m[1].toLowerCase())) throw new NeonError("format");
        seen.add(m[1].toLowerCase());
        if (m[1].toLowerCase() === "timeout") {
          if (!/^[0-9]+$/.test(m[2]) || Number(m[2]) < 1 || Number(m[2]) > 86400)
            throw new NeonError("format");
          seconds = Number(m[2]);
        }
      }
      return { id, seconds };
    }
    function accept(record) {
      if (record.kind === "response") {
        if (!pending || !/^[0-9]+$/.test(record.headers.cseq ?? "") || Number(record.headers.cseq) !== pending.sequence)
          throw new NeonError("format");
        if (session && record.headers.session && checkedSession(record.headers.session).id !== session)
          throw new NeonError("ownership");
        const request2 = pending;
        pending = void 0;
        clearTimeout(request2.timer);
        if (record.status !== 200) {
          const error = new NeonError("upstream", record.status);
          request2.reject(error);
          throw error;
        }
        request2.resolve(record);
        return;
      }
      if (stage !== "play" || !channels) throw new NeonError("format");
      const kind = record.channel === channels[0] ? "rtp" : record.channel === channels[1] ? "rtcp" : void 0;
      if (!kind) throw new NeonError("ownership");
      if (stopping) return;
      const packet = {
        kind,
        bytes: record.bytes,
        receivedTimeMs: Date.now()
      };
      if (wait) {
        const resolve = wait;
        wait = waitError = void 0;
        resolve(packet);
        return;
      }
      const charge = record.bytes.length + 132;
      if (queue.length - queueHead >= maxPackets || queuedBytes + charge > maxBytes)
        throw new NeonError("capacity");
      queue.push(packet);
      queuedBytes += charge;
    }
    const onMessage = (event) => {
      if (closed) return;
      try {
        if (socket.url !== wsUrl) throw new NeonError("ownership");
        const bytes = event.data;
        if (!(bytes instanceof ArrayBuffer)) throw new NeonError("format");
        const before = parser.stats().completedRecords;
        for (const record of parser.push(new Uint8Array(bytes))) {
          if (closed) break;
          accept(record);
        }
        const stats = parser.stats();
        if (!stats.partial) {
          clearTimeout(partialTimer);
          partialTimer = void 0;
        } else if (!partialTimer || stats.completedRecords !== before) {
          clearTimeout(partialTimer);
          partialTimer = setTimeout(
            () => fail(new NeonError("deadline")),
            partialTimeout
          );
        }
      } catch (error) {
        fail(error);
      }
    };
    function request(method, target = uri, fields = {}, budget = timeout) {
      if (closed) return Promise.reject(reason);
      if (pending) return Promise.reject(new NeonError("busy"));
      const sequence = ++cseq;
      if (!Number.isSafeInteger(sequence))
        return Promise.reject(new NeonError("capacity"));
      let resolve, reject;
      const response = new Promise((r, j) => {
        resolve = r;
        reject = j;
      });
      const timer = setTimeout(() => fail(new NeonError("deadline")), budget);
      pending = {
        sequence,
        resolve,
        reject,
        timer,
        settled: response.then(
          () => {
          },
          () => {
          }
        )
      };
      try {
        const values = {
          CSeq: String(sequence),
          ...session ? { Session: session } : {},
          ...fields
        }, bytes = new TextEncoder().encode(
          `${method} ${target} RTSP/1.0\r
` + Object.entries(values).map(([k, v]) => `${k}: ${v}\r
`).join("") + "\r\n"
        );
        if (!Number.isSafeInteger(socket.bufferedAmount) || socket.bufferedAmount < 0 || socket.bufferedAmount + bytes.length > maxSend)
          throw new NeonError("capacity");
        socket.send(bytes);
      } catch (error) {
        fail(error);
      }
      return response;
    }
    function targetUri(value, base) {
      let url;
      try {
        url = new URL(value, base);
      } catch {
        throw new NeonError("format");
      }
      if (url.protocol !== "rtsp:" || url.hostname !== host || Number(url.port || 554) !== sensor.port || url.username || url.password || url.hash || /[\x00-\x20\x7f\\]/.test(value))
        throw new NeonError("ownership");
      return url.href;
    }
    async function bound2(promise, ms) {
      let timer;
      try {
        return await Promise.race([
          promise,
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new NeonError("deadline")), ms);
          })
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      socket.binaryType = "arraybuffer";
      socket.addEventListener("open", onOpen);
      socket.addEventListener("error", onError);
      socket.addEventListener("close", onClose);
      socket.addEventListener("message", onMessage);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      await ready;
      if (closed) throw reason;
      await request("OPTIONS");
      if (closed) throw reason;
      const description = await request("DESCRIBE", uri, {
        Accept: "application/sdp"
      });
      if (closed) throw reason;
      if (!/^application\/sdp(?:\s*;.*)?$/i.test(
        description.headers["content-type"] ?? ""
      ))
        throw new NeonError("format");
      const sdp = new TextDecoder("utf-8", { fatal: true }).decode(
        description.body
      ), selection = parseNeonSdp(
        sdp,
        sensor.sensor,
        options.payloadType
      ), base = description.headers["content-base"] ? targetUri(description.headers["content-base"], uri) : uri, control = selection.control && selection.control !== "*" ? targetUri(selection.control, base) : uri, aggregate = selection.sessionControl && selection.sessionControl !== "*" ? targetUri(selection.sessionControl, base) : uri, setup = await request("SETUP", control, {
        Transport: "RTP/AVP/TCP;unicast;interleaved=0-1"
      }), fields = (setup.headers.transport ?? "").split(";").map((v) => v.trim()), transport = fields.shift();
      if (closed) throw reason;
      if (transport?.toUpperCase() !== "RTP/AVP/TCP")
        throw new NeonError("unsupported");
      const attributes = /* @__PURE__ */ new Map();
      for (const field of fields) {
        const m = /^([A-Za-z][A-Za-z0-9_-]*)(?:=([\x21-\x7e]+))?$/.exec(field);
        if (!m || attributes.has(m[1].toLowerCase()))
          throw new NeonError("format");
        attributes.set(m[1].toLowerCase(), m[2] ?? "");
      }
      if (!attributes.has("unicast") || attributes.has("multicast") || attributes.has("client_port") || attributes.has("server_port"))
        throw new NeonError("unsupported");
      const selectedChannels = attributes.get("interleaved");
      if (attributes.has("mode") && !["PLAY", '"PLAY"'].includes(attributes.get("mode").toUpperCase()))
        throw new NeonError("unsupported");
      if (selectedChannels !== void 0) {
        const match = /^([0-9]+)-([0-9]+)$/.exec(selectedChannels);
        if (!match) throw new NeonError("format");
        const pair = [Number(match[1]), Number(match[2])];
        if (pair.some((n) => n > 255) || pair[0] === pair[1])
          throw new NeonError("format");
        channels = pair;
      } else channels = [0, 1];
      if (!setup.headers.session) throw new NeonError("format");
      const negotiated = checkedSession(setup.headers.session);
      session = negotiated.id;
      stage = "play";
      await request("PLAY", aggregate, { Range: "npt=0.000-" });
      if (closed) throw reason;
      clearTimeout(setupTimer);
      if (options.keepAlive !== false)
        keepalive = setInterval(
          () => {
            if (!closed && !stopping && !pending)
              void request("OPTIONS", aggregate).catch(fail);
          },
          Math.min(3e4, negotiated.seconds * 500)
        );
      return Object.freeze({
        descriptor: Object.freeze({ ...selection.descriptor }),
        get closed() {
          return closed;
        },
        async read() {
          if (reading) throw new NeonError("busy");
          if (closed || stopping) throw reason;
          reading = true;
          try {
            if (queueHead < queue.length) {
              const packet = queue[queueHead];
              queue[queueHead++] = void 0;
              queuedBytes -= packet.bytes.length + 132;
              if (queueHead === queue.length) {
                queue.length = queueHead = 0;
              } else if (queueHead >= 1024 && queueHead > queue.length / 2) {
                queue.splice(0, queueHead);
                queueHead = 0;
              }
              return packet;
            }
            return await new Promise((resolve, reject) => {
              wait = resolve;
              waitError = reject;
            });
          } finally {
            reading = false;
          }
        },
        close() {
          if (closing) return closing;
          stopping = true;
          clearInterval(keepalive);
          stopReads();
          closing = (async () => {
            const started = performance.now();
            let confirmed = false;
            try {
              if (!closed) {
                if (pending) await bound2(pending.settled, closeTimeout);
                if (!closed) {
                  const remaining = Math.max(
                    1,
                    closeTimeout - (performance.now() - started)
                  );
                  await bound2(
                    request("TEARDOWN", aggregate, {}, remaining),
                    remaining
                  );
                  confirmed = true;
                }
              }
            } catch {
            } finally {
              cleanup();
            }
            let native = false;
            try {
              native = await bound2(
                nativeClosed,
                Math.max(1, closeTimeout - (performance.now() - started))
              );
            } catch {
              confirmNative(socket.readyState === 3);
            }
            return { forced: !confirmed || !native };
          })();
          return closing;
        },
        stats: () => ({
          queuedPackets: queue.length - queueHead,
          queuedBytes,
          bufferedInputBytes: parser.stats().bufferedBytes,
          completedRecords: parser.stats().completedRecords,
          requests: cseq,
          stopping
        })
      });
    } catch (error) {
      fail(error);
      throw error instanceof NeonError ? error : new NeonError("transport");
    }
  };
}
export {
  NeonError,
  connectNeon,
  createNeonAacDepacketizer,
  createNeonAudioDecoder,
  createNeonClient,
  createNeonH264AccessUnitAssembler,
  createNeonH264Depacketizer,
  createNeonRtspInterleavedDecoder,
  createNeonVideoDecoder,
  createNeonWebSocketStreamFactory,
  decodeNeonEyeEvent,
  decodeNeonGaze,
  decodeNeonImu,
  decodeNeonRtcp,
  decodeNeonRtp,
  decodeNeonTimeEcho,
  encodeNeonTimeEcho,
  neonBytes,
  neonDevice,
  neonEyeStateFields,
  neonEyelidFields,
  neonH264AnnexB,
  neonH264StartsNewPicture,
  neonInteger,
  neonMonocularFields,
  neonObject,
  neonUnixNanoseconds,
  parseNeonAacConfiguration,
  parseNeonH264Configuration,
  parseNeonJson,
  parseNeonSdp,
  readNeonAacAudioSpecificConfig,
  readNeonH264PictureHeader,
  readNeonH264SequenceHeader,
  readNeonH264SliceHeader,
  readNeonH264SlicePictureId,
  selectNeonSensor,
  stringifyNeonJson,
  validateNeonStatusEntry
};
