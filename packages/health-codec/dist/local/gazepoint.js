// src/integrations/gazepoint/types.ts
var GazepointError = class extends Error {
  constructor(code, reply) {
    super(`Gazepoint ${code}`);
    this.code = code;
    this.reply = reply;
    this.name = "GazepointError";
  }
  code;
  reply;
};
var gazepointStreamFields = [
  "COUNTER",
  "TIME",
  "TIME_TICK",
  "POG_FIX",
  "POG_LEFT",
  "POG_RIGHT",
  "POG_BEST",
  "PUPIL_LEFT",
  "PUPIL_RIGHT",
  "EYE_LEFT",
  "EYE_RIGHT",
  "CURSOR",
  "USER_DATA",
  "POG_AAC",
  "BLINK",
  "PUPILMM",
  "DIAL",
  "GSR",
  "HR",
  "HR_PULSE",
  "TTL",
  "PIX"
];

// src/integrations/gazepoint/codec.ts
var utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var gazepointRecordFields = {
  CNT: "integer",
  TIME: "number",
  TIME_TICK: "bigint",
  FPOGX: "number",
  FPOGY: "number",
  FPOGS: "number",
  FPOGD: "number",
  FPOGID: "integer",
  FPOGV: "flag",
  LPOGX: "number",
  LPOGY: "number",
  LPOGV: "flag",
  RPOGX: "number",
  RPOGY: "number",
  RPOGV: "flag",
  BPOGX: "number",
  BPOGY: "number",
  BPOGV: "flag",
  LPCX: "number",
  LPCY: "number",
  LPD: "number",
  LPS: "number",
  LPV: "flag",
  RPCX: "number",
  RPCY: "number",
  RPD: "number",
  RPS: "number",
  RPV: "flag",
  LEYEX: "number",
  LEYEY: "number",
  LEYEZ: "number",
  LPUPILD: "number",
  LPUPILV: "flag",
  REYEX: "number",
  REYEY: "number",
  REYEZ: "number",
  RPUPILD: "number",
  RPUPILV: "flag",
  CX: "number",
  CY: "number",
  CS: "integer",
  USER: "string",
  APOGX: "number",
  APOGY: "number",
  APOGV: "flag",
  BKID: "integer",
  BKDUR: "number",
  BKPMIN: "integer",
  LPMM: "number",
  LPMMV: "flag",
  RPMM: "number",
  RPMMV: "flag",
  DIAL: "number",
  DIALV: "flag",
  GSR: "integer",
  GSRV: "flag",
  HR: "integer",
  HRV: "flag",
  HRP: "integer",
  TTL0: "integer",
  TTL1: "integer",
  TTLV: "flag",
  PIXX: "number",
  PIXY: "number",
  PIXS: "number",
  PIXV: "flag"
};
function gazeInteger(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new GazepointError("input");
  return v;
}
function scalar(v, kind) {
  if (v === void 0) throw new GazepointError("format");
  if (kind === "string") return v;
  if (kind === "flag") {
    if (v !== "0" && v !== "1") throw new GazepointError("format");
    return Number(v);
  }
  if (kind === "bigint") {
    if (!/^[+-]?\d{1,20}$/.test(v)) throw new GazepointError("format");
    const b = BigInt(v);
    if (b < -(1n << 63n) || b > (1n << 63n) - 1n)
      throw new GazepointError("format");
    return b;
  }
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v))
    throw new GazepointError("format");
  const n = Number(v);
  if (!Number.isFinite(n) || kind === "integer" && !Number.isSafeInteger(n))
    throw new GazepointError("format");
  return n;
}
var xmlChar = (n) => n === 9 || n === 10 || n === 13 || n >= 32 && n <= 55295 || n >= 57344 && n <= 65533 || n >= 65536 && n <= 1114111;
function unescapeXml(value) {
  value = value.replace(/\t/g, " ");
  let out = "", at = 0;
  for (const match of value.matchAll(/&([^;]{1,32});/g)) {
    const before = value.slice(at, match.index);
    if (before.includes("&")) throw new GazepointError("format");
    out += before;
    const name = match[1], entities = {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'"
    };
    if (Object.hasOwn(entities, name)) out += entities[name];
    else {
      if (!/^#(?:[0-9]{1,8}|x[0-9a-fA-F]{1,6})$/.test(name))
        throw new GazepointError("format");
      const n = name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      if (!xmlChar(n)) throw new GazepointError("format");
      out += String.fromCodePoint(n);
    }
    at = match.index + match[0].length;
  }
  const tail = value.slice(at);
  if (tail.includes("&")) throw new GazepointError("format");
  return out + tail;
}
function calibration(a) {
  const ID = a.ID;
  if (!ID) throw new GazepointError("format");
  if (ID === "CALIB_START_PT" || ID === "CALIB_RESULT_PT") {
    const PT = scalar(a.PT, "integer");
    if (PT < 1 || PT > 256) throw new GazepointError("format");
    return {
      ID,
      PT,
      CALX: scalar(a.CALX, "number"),
      CALY: scalar(a.CALY, "number")
    };
  }
  if (ID !== "CALIB_RESULT") return { ID, extension: true };
  const indices = /* @__PURE__ */ new Set();
  for (const k of Object.keys(a)) {
    const m = /^(?:CALX|CALY|LX|LY|LV|RX|RY|RV)(\d+)$/.exec(k);
    if (m) {
      const i = Number(m[1]);
      if (!Number.isSafeInteger(i) || i < 1 || i > 256 || String(i) !== m[1])
        throw new GazepointError("capacity");
      indices.add(i);
    }
  }
  return {
    ID,
    points: [...indices].sort((a2, b) => a2 - b).map(
      (index) => ({
        index,
        ...Object.fromEntries(
          ["CALX", "CALY", "LX", "LY", "LV", "RX", "RY", "RV"].map((k) => [
            k,
            scalar(
              a[k + index],
              k === "LV" || k === "RV" ? "flag" : "number"
            )
          ])
        )
      })
    )
  };
}
function decodeGazepointMessage(bytes, maxMessageBytes = 65536) {
  gazeInteger(maxMessageBytes, 32, 1048576);
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length > maxMessageBytes)
    throw new GazepointError("capacity");
  let text;
  try {
    text = utf8.decode(bytes);
  } catch {
    throw new GazepointError("format");
  }
  if (!text.endsWith("\r\n")) throw new GazepointError("format");
  text = text.slice(0, -2);
  for (const c of text)
    if (!xmlChar(c.codePointAt(0)) || c === "\r" || c === "\n")
      throw new GazepointError("format");
  const start = /^<(REC|CAL|ACK|NACK|UPDATE)(?=[ \t]|\/)/.exec(text);
  if (!start || !text.endsWith("/>")) throw new GazepointError("format");
  const a = /* @__PURE__ */ Object.create(null);
  let at = start[0].length, count = 0;
  const attr = /[ \t]+([A-Za-z_][A-Za-z0-9_.:-]*)[ \t]*=[ \t]*(?:"([^"<]*)"|'([^'<]*)')/y;
  while (at < text.length - 2) {
    if (/^[ \t]*$/.test(text.slice(at, -2))) break;
    attr.lastIndex = at;
    const m = attr.exec(text);
    if (!m || Object.hasOwn(a, m[1])) throw new GazepointError("format");
    if (++count > 4096) throw new GazepointError("capacity");
    a[m[1]] = unescapeXml(m[2] ?? m[3]);
    at = attr.lastIndex;
  }
  const base = { raw: Uint8Array.from(bytes), attributes: Object.freeze(a) }, tag = start[1];
  if (tag === "REC") {
    const data = {};
    for (const [key, kind] of Object.entries(gazepointRecordFields))
      if (Object.hasOwn(a, key)) data[key] = scalar(a[key], kind);
    return { ...base, tag, data: Object.freeze(data) };
  }
  if (tag === "CAL") return { ...base, tag, data: calibration(a) };
  if (tag === "UPDATE") {
    const data = {
      ACTIVE_ID: scalar(a.ACTIVE_ID, "integer"),
      MAX_ID: scalar(a.MAX_ID, "integer"),
      X: scalar(a.X, "integer"),
      Y: scalar(a.Y, "integer"),
      WIDTH: scalar(a.WIDTH, "integer"),
      HEIGHT: scalar(a.HEIGHT, "integer")
    };
    if (data.ACTIVE_ID < 0 || data.MAX_ID < data.ACTIVE_ID || data.WIDTH <= 0 || data.HEIGHT <= 0)
      throw new GazepointError("format");
    return { ...base, tag, data: Object.freeze(data) };
  }
  if (!a.ID) throw new GazepointError("format");
  return { ...base, tag, id: a.ID };
}
function createGazepointDecoder(options = {}) {
  const max = gazeInteger(options.maxMessageBytes ?? 65536, 32, 1048576), assembly = new Uint8Array(max);
  let size = 0, messages = 0, failed = false;
  return {
    feed(bytes, emit) {
      if (failed) throw new GazepointError("closed");
      if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length > 1048576 || typeof emit !== "function")
        throw new GazepointError("input");
      try {
        for (let i = 0; i < bytes.length; i++) {
          if (size === max) throw new GazepointError("capacity");
          assembly[size++] = bytes[i];
          if (bytes[i] === 10) {
            const message = decodeGazepointMessage(
              assembly.subarray(0, size),
              max
            );
            size = 0;
            messages++;
            if (emit(message) === false) return i + 1;
          }
        }
        return bytes.length;
      } catch (e) {
        failed = true;
        assembly.fill(0);
        size = 0;
        throw e;
      }
    },
    stats: () => ({ messages, pendingBytes: size }),
    clear() {
      assembly.fill(0);
      size = 0;
      failed = true;
    }
  };
}
var stateIds = /* @__PURE__ */ new Set([
  ...gazepointStreamFields.map((k) => "ENABLE_SEND_" + k),
  "ENABLE_SEND_DATA",
  "CALIBRATE_START",
  "CALIBRATE_SHOW",
  "TRACKER_DISPLAY"
]);
var readOnly = [
  "CALIBRATE_RESULT_SUMMARY",
  "TIME_TICK_FREQUENCY",
  "CAMERA_SIZE",
  "PRODUCT_ID",
  "SERIAL_ID",
  "COMPANY_ID",
  "API_ID"
];
var writable = [
  "CALIBRATE_TIMEOUT",
  "CALIBRATE_DELAY",
  "CALIBRATE_CLEAR",
  "CALIBRATE_RESET",
  "CALIBRATE_ADDPOINT",
  "USER_DATA",
  "SCREEN_SIZE",
  "TRACKER_ID",
  "MARKER_PIX",
  "AAC_FILTER"
];
var gazepointCommandIds = Object.freeze([
  ...stateIds,
  ...writable,
  ...readOnly
]);
function escapeXml(s) {
  for (const c of s)
    if (!xmlChar(c.codePointAt(0))) throw new GazepointError("input");
  return s.replace(
    /[&<>"'\r\n\t]/g,
    (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
      "\r": "&#13;",
      "\n": "&#10;",
      "	": "&#9;"
    })[c]
  );
}
function encodeGazepointCommand(method, id, parameters) {
  if (!gazepointCommandIds.includes(id) || !["GET", "SET"].includes(method) || method === "GET" && parameters !== void 0 || method === "SET" && readOnly.includes(id))
    throw new GazepointError("input");
  let fields = {};
  if (method === "SET") {
    if (!parameters || typeof parameters !== "object" || Array.isArray(parameters) || ![Object.prototype, null].includes(Object.getPrototypeOf(parameters)))
      throw new GazepointError("input");
    fields = { ...parameters };
    const optional = id === "USER_DATA" ? ["DUR"] : id === "TRACKER_DISPLAY" ? ["TRAY"] : [];
    const expected = id === "TRACKER_ID" ? ["ACTIVE_ID"] : id === "MARKER_PIX" ? ["VALUE", "STATE"] : stateIds.has(id) ? ["STATE"] : id === "SCREEN_SIZE" ? ["X", "Y", "WIDTH", "HEIGHT"] : id === "CALIBRATE_ADDPOINT" ? ["X", "Y"] : ["CALIBRATE_CLEAR", "CALIBRATE_RESET"].includes(id) ? [] : ["VALUE"];
    if (Object.keys(fields).some(
      (k) => !expected.includes(k) && !optional.includes(k)
    ) || expected.some((k) => !Object.hasOwn(fields, k)))
      throw new GazepointError("input");
    for (const k of Object.keys(fields)) {
      const v = fields[k];
      if (id === "USER_DATA" && k === "VALUE") {
        if (typeof v !== "string") throw new GazepointError("input");
      } else if (typeof v !== "number" || !Number.isFinite(v) || ["STATE", "TRAY", "DUR"].includes(k) && v !== 0 && v !== 1 || id === "TRACKER_ID" && (!Number.isSafeInteger(v) || v < 1) || id === "AAC_FILTER" && (!Number.isSafeInteger(v) || v < 0) || id === "MARKER_PIX" && k === "VALUE" && v <= 0 || id === "CALIBRATE_TIMEOUT" && v <= 0 || id === "CALIBRATE_DELAY" && v < 0 || id === "SCREEN_SIZE" && (!Number.isSafeInteger(v) || ["WIDTH", "HEIGHT"].includes(k) && v <= 0))
        throw new GazepointError("input");
    }
  }
  const bytes = new TextEncoder().encode(
    `<${method} ID="${id}"${Object.entries(fields).map(([k, v]) => ` ${k}="${escapeXml(String(v))}"`).join("")} />\r
`
  );
  if (bytes.length > 65536) throw new GazepointError("capacity");
  return bytes;
}
function gazepointReply(id, message) {
  if (message.tag !== "ACK" || message.id !== id)
    throw new GazepointError("format");
  const a = message.attributes;
  let data;
  const fields = (map) => Object.fromEntries(
    Object.entries(map).map(([k, kind]) => [k, scalar(a[k], kind)])
  );
  if (stateIds.has(id)) {
    const value = {};
    for (const key of ["STATE", "VALUE"])
      if (Object.hasOwn(a, key))
        value[key] = scalar(a[key], "flag");
    if (!Object.keys(value).length || value.STATE !== void 0 && value.VALUE !== void 0 && value.STATE !== value.VALUE)
      throw new GazepointError("format");
    if (id === "TRACKER_DISPLAY" && a.TRAY !== void 0)
      value.TRAY = scalar(a.TRAY, "flag");
    data = value;
  } else if (id === "TRACKER_ID") {
    const ACTIVE_ID = scalar(a.ACTIVE_ID, "integer"), MAX_ID = scalar(a.MAX_ID, "integer"), SEARCH = scalar(a.SEARCH, "string");
    if (ACTIVE_ID < 0 || MAX_ID < ACTIVE_ID || !SEARCH)
      throw new GazepointError("format");
    data = { ACTIVE_ID, MAX_ID, SEARCH };
  } else if (id === "MARKER_PIX") {
    data = fields({ VALUE: "number", STATE: "flag" });
    if (data.VALUE <= 0)
      throw new GazepointError("format");
  } else if (id === "AAC_FILTER") {
    const VALUE = scalar(a.VALUE, "integer");
    if (VALUE < 0) throw new GazepointError("format");
    data = { VALUE };
  } else if (id === "TIME_TICK_FREQUENCY") {
    const FREQ = scalar(a.FREQ, "bigint");
    if (FREQ <= 0n) throw new GazepointError("format");
    data = { FREQ };
  } else if (id === "CALIBRATE_RESULT_SUMMARY")
    data = fields({ AVE_ERROR: "number", VALID_POINTS: "integer" });
  else if (id === "CALIBRATE_CLEAR" || id === "CALIBRATE_RESET" || id === "CALIBRATE_ADDPOINT") {
    const PTS = scalar(a.PTS, "integer");
    if (PTS < 0 || PTS > 256) throw new GazepointError("capacity");
    data = id === "CALIBRATE_ADDPOINT" ? {
      PTS,
      points: Array.from({ length: PTS }, (_, i) => ({
        index: i + 1,
        X: scalar(a["X" + (i + 1)], "number"),
        Y: scalar(a["Y" + (i + 1)], "number")
      }))
    } : { PTS };
  } else if (id === "SCREEN_SIZE")
    data = fields({
      X: "integer",
      Y: "integer",
      WIDTH: "integer",
      HEIGHT: "integer"
    });
  else if (id === "CAMERA_SIZE")
    data = fields({ WIDTH: "integer", HEIGHT: "integer" });
  else
    data = fields({
      VALUE: id === "CALIBRATE_TIMEOUT" || id === "CALIBRATE_DELAY" ? "number" : "string"
    });
  const result = data;
  if (id === "USER_DATA" && a.DUR !== void 0)
    result.DUR = scalar(a.DUR, "flag");
  if (id === "PRODUCT_ID") {
    for (const key of ["BUS", "RATE"])
      if (a[key] !== void 0) result[key] = scalar(a[key], "string");
  }
  if ((id === "SCREEN_SIZE" || id === "CAMERA_SIZE") && (result.WIDTH <= 0 || result.HEIGHT <= 0) || id === "CALIBRATE_TIMEOUT" && result.VALUE <= 0 || id === "CALIBRATE_DELAY" && result.VALUE < 0 || id === "CALIBRATE_RESULT_SUMMARY" && result.VALID_POINTS < 0)
    throw new GazepointError("format");
  return { data, raw: message };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/gazepoint/client.ts
import { BytePortError } from "./ports.js";
var leases = /* @__PURE__ */ new WeakSet();
var normalized = (e) => e instanceof GazepointError ? e : e instanceof BytePortError ? new GazepointError(e.code) : new GazepointError("transport");
async function connectGazepoint(input) {
  const o = { ...input }, source = createSource(o.source), wire = createGazepointDecoder({ maxMessageBytes: o.maxMessageBytes });
  const timeout = gazeInteger(o.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = gazeInteger(o.closeTimeoutMs ?? 2e3, 1, 3e4), maxChunk = gazeInteger(o.maxChunkBytes ?? 65536, 32, 1048576), maxQueued = gazeInteger(o.maxPendingMessages ?? 64, 1, 4096), maxBytes = gazeInteger(o.maxPendingBytes ?? 1048576, 32, 16777216);
  if (typeof o.openPort !== "function") throw new GazepointError("input");
  const expectedTrackerId = o.expectedTrackerId === void 0 ? void 0 : gazeInteger(o.expectedTrackerId, 1, Number.MAX_SAFE_INTEGER);
  let port, closed = false, busy = false, terminal, closing;
  let pending = new Uint8Array(0), offset = 0, receipt = 0, index = 0, queuedBytes = 0, commands = 0;
  const queued = [], life = new AbortController(), inFlight = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || o.signal?.aborted)
      throw terminal ?? new GazepointError(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {
    });
    return p;
  };
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    const discardedMessages = queued.length, discardedBytes = queuedBytes + pending.length - offset + wire.stats().pendingBytes;
    queued.length = 0;
    queuedBytes = 0;
    pending = new Uint8Array(0);
    offset = 0;
    wire.clear();
    for (const cancel of [...cancels])
      cancel(terminal ?? new GazepointError("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({
          forced,
          portClosed: port?.closed ?? false,
          discardedMessages,
          discardedBytes,
          nativeAcquisitionStopped: false
        });
      }, timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      Promise.resolve().then(async () => {
        const result = await candidate.close();
        await Promise.allSettled([...inFlight]);
        const clean = !result.forced && candidate.closed;
        if (clean && !done) leases.delete(candidate);
        return clean;
      }).then(
        (clean) => finish(!clean),
        () => finish(true)
      );
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new GazepointError("aborted");
    void close();
  };
  async function run(fn) {
    check();
    if (busy) throw new GazepointError("busy");
    busy = true;
    try {
      return await new Promise((resolve, reject) => {
        let done = false;
        const finish = (e, value) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancels.delete(cancel);
          e ? reject(e) : resolve(value);
        }, cancel = (e) => finish(e), deadline = performance.now() + timeout, timer = setTimeout(() => {
          terminal = new GazepointError("deadline");
          finish(terminal);
          void close();
        }, timeout);
        cancels.add(cancel);
        Promise.resolve().then(() => {
          check();
          return fn(deadline);
        }).then(
          (v) => {
            try {
              check();
              finish(void 0, v);
            } catch (e) {
              finish(normalized(e));
            }
          },
          (e) => finish(normalized(e))
        );
      });
    } catch (e) {
      terminal = normalized(e);
      await close();
      throw terminal;
    } finally {
      busy = false;
    }
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await run(async () => {
      const candidate = await o.openPort(life.signal);
      if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.write !== "function" || typeof candidate.close !== "function" || !candidate.ready || typeof candidate.ready.then !== "function")
        throw new GazepointError("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {
      });
      if (closed) {
        void Promise.resolve().then(() => candidate.close()).then((r) => {
          if (!r.forced && candidate.closed) leases.delete(candidate);
        }).catch(() => {
        });
        throw terminal ?? new GazepointError("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    await close();
    throw e;
  }
  const next = async (deadline) => {
    let reads = 0;
    for (; ; ) {
      check();
      if (performance.now() >= deadline) throw new GazepointError("deadline");
      if (++reads % 128 === 0) {
        await new Promise((r) => setTimeout(r, 0));
        check();
      }
      if (offset === pending.length) {
        const part = await track(
          Promise.resolve().then(() => {
            check();
            return port.read();
          })
        );
        check();
        if (!part || !(part.bytes instanceof Uint8Array) || !(part.bytes.buffer instanceof ArrayBuffer) || !part.bytes.length || part.bytes.length > maxChunk || !Number.isFinite(part.receivedTimeMs))
          throw new GazepointError("capacity");
        pending = Uint8Array.from(part.bytes);
        offset = 0;
        receipt = part.receivedTimeMs;
      }
      let message;
      offset += wire.feed(pending.subarray(offset), (v) => {
        message = v;
        return false;
      });
      if (message?.tag === "UPDATE" && expectedTrackerId !== void 0 && message.data.ACTIVE_ID !== expectedTrackerId)
        throw new GazepointError("ownership", message);
      if (message)
        return {
          source,
          message,
          receivedTimeMs: receipt,
          receivedMessageIndex: index++,
          clock: "native-relative-and-cpu-ticks-not-utc"
        };
    }
  };
  async function command(id, bytes, state) {
    return run(async (deadline) => {
      await track(
        Promise.resolve().then(() => {
          check();
          return port.write(bytes);
        })
      );
      check();
      commands++;
      for (; ; ) {
        const b = await next(deadline), m = b.message;
        if (m.tag === "ACK" || m.tag === "NACK") {
          if (m.id !== id) throw new GazepointError("format", m);
          if (m.tag === "NACK") throw new GazepointError("nack", m);
          try {
            const reply = gazepointReply(id, m);
            if (id === "TRACKER_ID" && expectedTrackerId !== void 0 && (reply.data.ACTIVE_ID !== expectedTrackerId || reply.data.SEARCH !== "NONE"))
              throw new GazepointError("ownership");
            if (state !== void 0 && Number(m.attributes.STATE ?? m.attributes.VALUE) !== state)
              throw new GazepointError("format");
            return reply;
          } catch (e) {
            throw new GazepointError(normalized(e).code, m);
          }
        }
        if (queued.length >= maxQueued || queuedBytes + m.raw.length > maxBytes)
          throw new GazepointError("capacity");
        queued.push(b);
        queuedBytes += m.raw.length;
      }
    });
  }
  const connection = Object.freeze({
    get closed() {
      return closed;
    },
    close,
    stats: () => ({
      ...wire.stats(),
      queuedMessages: queued.length,
      queuedBytes,
      commands
    }),
    read: () => run(async (deadline) => {
      const first = queued.shift();
      if (first) {
        queuedBytes -= first.message.raw.length;
        return first;
      }
      return next(deadline);
    }),
    get: (id) => command(id, encodeGazepointCommand("GET", id)),
    set: (id, parameters) => {
      const bytes = encodeGazepointCommand("SET", id, parameters);
      if (id === "TRACKER_ID" && expectedTrackerId !== void 0 && parameters.ACTIVE_ID !== expectedTrackerId)
        throw new GazepointError("ownership");
      const state = "STATE" in parameters ? parameters.STATE : void 0;
      return command(id, bytes, state);
    }
  });
  if (expectedTrackerId !== void 0) await connection.get("TRACKER_ID");
  return connection;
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

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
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
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/gazepoint/events.ts
function gazepointEvents(batch) {
  const m = batch.message, events = [], scope = JSON.stringify([batch.source.connectionId, batch.source.deviceId]);
  const order = {
    kind: "sample",
    index: batch.receivedMessageIndex,
    clockId: scope + ":received-message-order"
  };
  if (m.tag === "CAL")
    events.push({
      clock: order,
      code: { system: "gazepoint:open-gaze:calibration", value: m.data.ID }
    });
  else if (m.tag === "UPDATE")
    events.push({
      clock: order,
      code: {
        system: "gazepoint:open-gaze:tracker",
        value: "active-tracker-update"
      },
      channel: m.data.ACTIVE_ID
    });
  else if (m.tag === "REC" && m.data.USER !== void 0) {
    const clock = m.data.TIME_TICK !== void 0 ? {
      kind: "device",
      value: m.data.TIME_TICK,
      unit: "cpu-tick",
      clockId: scope + ":cpu-ticks"
    } : m.data.TIME !== void 0 ? {
      kind: "device",
      value: m.data.TIME,
      unit: "s",
      clockId: scope + ":initialization-or-calibration"
    } : order;
    events.push({
      clock,
      code: { system: "gazepoint:open-gaze:user", value: m.data.USER }
    });
  }
  return { data: { events }, raw: [batch], done: false };
}

// src/integrations/gazepoint/device.ts
var gazepointGazeKeys = [
  "FPOGX",
  "FPOGY",
  "FPOGS",
  "FPOGD",
  "FPOGID",
  "FPOGV",
  "LPOGX",
  "LPOGY",
  "LPOGV",
  "RPOGX",
  "RPOGY",
  "RPOGV",
  "BPOGX",
  "BPOGY",
  "BPOGV",
  "APOGX",
  "APOGY",
  "APOGV"
];
var gazepointPupilKeys = [
  "LPCX",
  "LPCY",
  "LPD",
  "LPS",
  "LPV",
  "RPCX",
  "RPCY",
  "RPD",
  "RPS",
  "RPV",
  "LEYEX",
  "LEYEY",
  "LEYEZ",
  "LPUPILD",
  "LPUPILV",
  "REYEX",
  "REYEY",
  "REYEZ",
  "RPUPILD",
  "RPUPILV",
  "LPMM",
  "LPMMV",
  "RPMM",
  "RPMMV"
];
function gazepointDevice(metrics, input) {
  if (!Array.isArray(metrics) || !metrics.length || metrics.some(
    (m) => !["gaze", "pupil", "events", "heartRate", "eda"].includes(m)
  ) || new Set(metrics).size !== metrics.length)
    throw new GazepointError("input");
  if (input.fields !== void 0 && (!Array.isArray(input.fields) || input.fields.length > gazepointStreamFields.length || input.fields.some((f) => !gazepointStreamFields.includes(f))))
    throw new GazepointError("input");
  const extraFields = [...new Set(input.fields ?? [])];
  const o = { ...input, source: { ...input.source } }, selected = [...metrics], routes = {};
  for (const metric of selected)
    routes[metric] = {
      read: (c) => c.read(),
      select: (b) => {
        const m = b.message;
        if (metric === "events") {
          const events = gazepointEvents(b).data.events;
          return events.length ? events : void 0;
        }
        if (m.tag !== "REC") return void 0;
        const keys = metric === "gaze" ? gazepointGazeKeys : metric === "pupil" ? gazepointPupilKeys : metric === "heartRate" ? ["HR", "HRV", "HRP"] : ["GSR", "GSRV"], entries = keys.filter((k) => Object.hasOwn(m.data, k)).map((k) => [k, m.data[k]]);
        return entries.length ? Object.fromEntries(entries) : void 0;
      }
    };
  return pullDevice({
    id: "gazepoint:open-gaze-2",
    transport: "gazepoint-tcp",
    routes,
    async connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new GazepointError("ownership");
      const c = await connectGazepoint({ ...o, signal });
      try {
        const fields = ["COUNTER", "TIME", "TIME_TICK"];
        if (selected.includes("gaze"))
          fields.push("POG_FIX", "POG_LEFT", "POG_RIGHT", "POG_BEST");
        if (selected.includes("pupil"))
          fields.push("PUPIL_LEFT", "PUPIL_RIGHT", "EYE_LEFT", "EYE_RIGHT");
        if (selected.includes("events")) fields.push("USER_DATA");
        if (selected.includes("heartRate")) fields.push("HR");
        if (selected.includes("eda")) fields.push("GSR");
        fields.push(...extraFields);
        for (const field of new Set(fields))
          await c.set(`ENABLE_SEND_${field}`, { STATE: 1 });
        await c.set("ENABLE_SEND_DATA", { STATE: 1 });
        return c;
      } catch (e) {
        await c.close();
        throw e;
      }
    }
  });
}
export {
  GazepointError,
  connectGazepoint,
  createGazepointDecoder,
  decodeGazepointMessage,
  encodeGazepointCommand,
  gazepointCommandIds,
  gazepointDevice,
  gazepointEvents,
  gazepointGazeKeys,
  gazepointPupilKeys,
  gazepointRecordFields,
  gazepointReply,
  gazepointStreamFields
};
