// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset2 = 0) {
    super(`Health file import failed: ${code} at ${offset2}`);
    this.code = code;
    this.offset = offset2;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length2 = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length2 += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length2;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string2 = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string2();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object2 = c === "{", result = object2 ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object2 ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object2) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string2();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object2 ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/integrations/senso/error.ts
var SensoError = class extends Error {
  constructor(code) {
    super("Senso: " + code);
    this.code = code;
    this.name = "SensoError";
  }
  code;
};

// src/local/haptics-request.ts
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/senso/options.ts
var fields = (v, keys) => hapticsFields(v, keys, () => new SensoError("input"));
var limit = (v, def, max) => {
  const n = v === void 0 ? def : v;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1 || n > max) throw new SensoError("input");
  return n;
};
function protocol(v) {
  if (v !== "dk3" && v !== "driver") throw new SensoError("input");
  return v;
}
function decodeOptions(input, extra = []) {
  const o = fields(input, ["protocol", "maxFrameBytes", "maxValues", "maxDepth", ...extra]);
  return { ...o, protocol: protocol(o.protocol), maxFrameBytes: limit(o.maxFrameBytes, 1048576, 16777216), maxValues: limit(o.maxValues, 65536, 1048576), maxDepth: limit(o.maxDepth, 32, 128) };
}
var mac = (v) => typeof v === "string" && /^(?:[\da-fA-F]{2}:){5}[\da-fA-F]{2}$/.test(v);
var typed = Object.getPrototypeOf(Uint8Array.prototype);
var get = (k) => Object.getOwnPropertyDescriptor(typed, k).get;
var tag = get(Symbol.toStringTag);
var buffer = get("buffer");
var offset = get("byteOffset");
var length = get("byteLength");
function byteView(input) {
  try {
    if (tag.call(input) !== "Uint8Array") throw new SensoError("input");
    const b = buffer.call(input);
    if (!(b instanceof ArrayBuffer)) throw new SensoError("input");
    return new Uint8Array(b, offset.call(input), length.call(input));
  } catch {
    throw new SensoError("input");
  }
}

// src/integrations/senso/reader.ts
var decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var encoder = new TextEncoder();
var bad = () => {
  throw new SensoError("format");
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return bad();
  return v;
}
function number(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return bad();
  return v;
}
function integer(v) {
  number(v);
  if (!Number.isSafeInteger(v)) return bad();
}
function string(v) {
  if (typeof v !== "string") return bad();
  return v;
}
function hand(v) {
  if (v !== "lh" && v !== "rh") return bad();
}
function vector(v, n) {
  if (!Array.isArray(v) || n !== void 0 && v.length !== n) return bad();
  for (const x of v) number(x);
}
function optional(o, keys, check) {
  for (const k of keys) if (Object.hasOwn(o, k)) check(o[k]);
}
function sensor(v, palm = false) {
  const o = object(v);
  vector(o.quat, 4);
  if (palm) vector(o.pos, 3);
  optional(o, ["pos", "spd", "acc", "grv", "lia"], (v2) => vector(v2, 3));
  optional(o, ["delta", "tilt"], number);
}
function frameKind(packet, p) {
  if (typeof packet.type !== "string" || !packet.type.length || packet.type.length > 256) return bad();
  if (!["position", ...p === "dk3" ? ["raw_data", "state"] : ["gesture"]].includes(packet.type)) return "unknown";
  if (!mac(packet.src)) return bad();
  optional(packet, ["version", "fullname", "name"], string);
  if (packet.type === "position") {
    string(packet.name);
    const d = object(packet.data);
    hand(d.type);
    sensor(d.palm, true);
    optional(d, ["wrist", "shoulder"], (v) => sensor(v));
    if (!Array.isArray(d.fingers) || d.fingers.length !== 5) return bad();
    for (const f of d.fingers) {
      const o = object(f);
      vector(o.ang, 2);
      optional(o, ["quat", "q", "quat2"], (v) => vector(v, 4));
      optional(o, ["pos", "grv", "lia", "grv2", "lia2"], (v) => vector(v, 3));
      optional(o, ["bend", "spd"], number);
    }
    optional(d, ["m0", "m1", "m2"], (v) => vector(v, 3));
    optional(d, ["gests"], (v) => vector(v));
    optional(d, ["ts"], (v) => {
      if (!/^\d+$/.test(string(v))) bad();
    });
    optional(d, ["bones"], (v) => {
      for (const [k, x] of Object.entries(object(v))) {
        if (!/^bone_(0|[1-9]\d*)$/.test(k)) bad();
        vector(x, 4);
      }
    });
    optional(d, ["battery", "temperature"], (v) => {
      if (Array.isArray(v)) v.forEach(integer);
      else integer(v);
    });
    optional(d, ["h_rssi", "h_gain", "g_rssi", "g_gain"], number);
  } else if (packet.type === "gesture") {
    const d = object(packet.data);
    hand(d.hand);
    string(d.name);
    if (!Array.isArray(d.fingers) || d.fingers.length > 5) return bad();
    for (const n of d.fingers) if (!Number.isInteger(n) || n < 0 || n > 4) bad();
  } else if (packet.type === "raw_data") {
    string(packet.version);
    string(packet.name);
    hand(packet.glove);
    for (const [k, v] of Object.entries(object(packet.data))) {
      if (/^imu_(0|[1-9]\d*)$/.test(k)) vector(v, 8);
    }
  } else {
    string(packet.version);
    hand(packet.glove);
    optional(packet, ["mode", "frames_rx", "frames_tx", "battery", "v_b", "v_p"], integer);
    optional(packet, ["calibrated", "temperature"], number);
    optional(packet, ["hw_info"], string);
  }
  return packet.type;
}
function decodeOwnedSensoMessage(bytes, options) {
  const c = decodeOptions(options);
  if (!bytes.byteLength) throw new SensoError("format");
  if (bytes.byteLength > c.maxFrameBytes) throw new SensoError("capacity");
  let text;
  try {
    text = decoder.decode(bytes);
  } catch {
    throw new SensoError("format");
  }
  const packet = object(parseBoundedJson(text, c.maxValues, c.maxDepth, (code) => new SensoError(code))), kind = frameKind(packet, c.protocol);
  return Object.freeze({ protocol: c.protocol, kind, packet, raw: Object.freeze({ bytes, text }) });
}
function decodeSensoMessage(input, options) {
  const c = decodeOptions(options);
  let bytes;
  if (typeof input === "string") {
    let n;
    try {
      n = utf8Length(input);
    } catch {
      throw new SensoError("format");
    }
    if (n > c.maxFrameBytes) throw new SensoError("capacity");
    bytes = encoder.encode(input);
  } else {
    const view = byteView(input);
    if (view.byteLength > c.maxFrameBytes) throw new SensoError("capacity");
    bytes = new Uint8Array(view);
  }
  return decodeOwnedSensoMessage(bytes, { protocol: c.protocol, maxFrameBytes: c.maxFrameBytes, maxValues: c.maxValues, maxDepth: c.maxDepth });
}

// src/integrations/senso/writer.ts
var bad2 = () => {
  throw new SensoError("input");
};
var encoder2 = new TextEncoder();
var fingers = ["thumb", "index", "middle", "third", "little"];
function integer2(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max) return bad2();
  return v;
}
function motor(v, dk3) {
  if (typeof v === "number") {
    integer2(v, 0, dk3 ? 6 : 4);
    return v;
  }
  if (typeof v !== "string" || ![...fingers, ...dk3 ? ["wrist"] : []].includes(v)) return bad2();
  return v;
}
function effect(v) {
  if (typeof v === "number") return integer2(v, 0, Number.MAX_SAFE_INTEGER);
  if (typeof v !== "string" || v.length > 256 || !/^\d+(?: +\d+){0,7}$/.test(v)) return bad2();
  return v;
}
function json(v) {
  if (typeof v === "number") return Object.is(v, -0) ? "-0" : String(v);
  if (typeof v === "string") return JSON.stringify(v);
  return "{" + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ":" + json(x)).join(",") + "}";
}
function encodeSensoCommand(request, options) {
  const o = fields(options, ["protocol", "transport"]), p = protocol(o.protocol);
  if (o.transport !== "tcp" && o.transport !== "udp") return bad2();
  const first = fields(request, ["type", "dst", "data", "param", "value"]), type = first.type;
  let value, scope;
  if (p === "driver") {
    if (type === "vibration") {
      const r = fields(request, ["type", "dst", "data"]);
      if (!mac(r.dst)) return bad2();
      const d = fields(r.data, ["type", "dur", "str"]);
      value = { dst: r.dst, type, data: { type: motor(d.type, false), dur: integer2(d.dur, 0, 65536), str: integer2(d.str, 0, 10) } };
      scope = "output";
    } else if (type === "orientation") {
      const r = fields(request, ["type", "data"]), d = fields(r.data, ["type", "yaw"]);
      if (d.type !== "hmd" || typeof d.yaw !== "number" || !Number.isFinite(d.yaw)) return bad2();
      value = { type, data: { type: "hmd", yaw: d.yaw } };
      scope = "orientation";
    } else return bad2();
  } else {
    if (["adapters", "scan", "connect", "disconnect", "ping"].includes(type)) {
      fields(request, ["type"]);
      value = { type };
      scope = type === "scan" || type === "adapters" || type === "ping" ? "query" : "connection";
    } else if (type === "configure") {
      const r = fields(request, ["type", "param", "value"]);
      if (r.param === "mac") {
        if (!mac(r.value)) return bad2();
        value = { type, param: r.param, value: r.value };
      } else if (r.param === "left" || r.param === "right") {
        if (Object.hasOwn(r, "value") && r.value !== "1") return bad2();
        value = { type, param: r.param, ...Object.hasOwn(r, "value") ? { value: r.value } : {} };
      } else return bad2();
      scope = "configuration";
    } else if (type === "vibration") {
      const r = fields(request, ["type", "data"]), d = fields(r.data, ["type", "code"]);
      value = { type, data: { type: motor(d.type, true), code: effect(d.code) } };
      scope = "output";
    } else return bad2();
  }
  const text = json(value) + (o.transport === "tcp" ? "\n" : "");
  return Object.freeze({ protocol: p, transport: o.transport, text, bytes: encoder2.encode(text), scope });
}

// src/integrations/senso/framer.ts
var SensoDecoder = class {
  #options;
  #max;
  #chunk;
  #perPush;
  #buffer;
  #used = 0;
  #bytes = 0;
  #frames = 0;
  #unknown = 0;
  #empty = 0;
  #finished = false;
  #error;
  constructor(options) {
    const o = decodeOptions(options, ["maxChunkBytes", "maxFramesPerPush"]);
    this.#options = { protocol: o.protocol, maxFrameBytes: o.maxFrameBytes, maxValues: o.maxValues, maxDepth: o.maxDepth };
    this.#max = o.maxFrameBytes;
    this.#chunk = limit(o.maxChunkBytes, 1048576, 16777216);
    this.#perPush = limit(o.maxFramesPerPush, 256, 16384);
    this.#buffer = new Uint8Array(Math.min(4096, this.#max));
  }
  #append(bytes) {
    const n = this.#used + bytes.length;
    if (n > this.#max) throw new SensoError("capacity");
    if (n > this.#buffer.length) {
      const next = new Uint8Array(Math.min(this.#max, Math.max(n, this.#buffer.length * 2)));
      next.set(this.#buffer.subarray(0, this.#used));
      this.#buffer = next;
    }
    this.#buffer.set(bytes, this.#used);
    this.#used = n;
  }
  push(bytes) {
    if (this.#error) throw this.#error;
    if (this.#finished) throw new SensoError("closed");
    bytes = byteView(bytes);
    try {
      if (bytes.length > this.#chunk || this.#bytes > Number.MAX_SAFE_INTEGER - bytes.length) throw new SensoError("capacity");
      this.#bytes += bytes.length;
      const out = [];
      let start = 0;
      for (let i = 0; i < bytes.length; i++) if (bytes[i] === 10) {
        this.#append(bytes.subarray(start, i));
        start = i + 1;
        if (this.#buffer.subarray(0, this.#used).every((b) => b === 13 || b === 32 || b === 9)) {
          this.#empty++;
          this.#used = 0;
          continue;
        }
        if (out.length >= this.#perPush) throw new SensoError("capacity");
        const frame = decodeOwnedSensoMessage(this.#buffer.slice(0, this.#used), this.#options);
        this.#used = 0;
        this.#frames++;
        if (frame.kind === "unknown") this.#unknown++;
        out.push(frame);
      }
      this.#append(bytes.subarray(start));
      return Object.freeze(out);
    } catch (error) {
      this.#error = error instanceof SensoError ? error : new SensoError("format");
      throw this.#error;
    }
  }
  finish() {
    if (this.#error) throw this.#error;
    if (this.#finished) return;
    this.#finished = true;
    if (this.#used) {
      this.#error = new SensoError("truncated");
      throw this.#error;
    }
  }
  stats() {
    return Object.freeze({ bytes: this.#bytes, frames: this.#frames, unknownFrames: this.#unknown, emptyFrames: this.#empty, bufferedBytes: this.#used, finished: this.#finished, failed: this.#error !== void 0 });
  }
};

// src/integrations/senso/constants.ts
var sensoDk3Effects = /* @__PURE__ */ Object.freeze({
  VibroNone: 0,
  VibroLongBuzzStrong: 58,
  VibroLongBuzzNormal: 69,
  VibroLongBuzzWeak: 64,
  VibroMediumBuzzStrong: 47,
  VibroMediumBuzzNormal: 50,
  VibroMediumBuzzWeak: 51,
  VibroShortBuzzStrong: 7,
  VibroShortBuzzNormal: 8,
  VibroShortBuzzWeak: 9,
  VibroClickStrong: 17,
  VibroClickNormal: 19,
  VibroClickWeak: 20,
  VibroTickStrong: 4,
  VibroTickNormal: 5,
  VibroTickWeak: 6,
  VibroLongDblClickStrong: 10,
  VibroLongDblClickWeak: 11,
  VibroNormalDblClickStrong: 27,
  VibroNormalDblClickWeak: 30,
  VibroShortDblClickStrong: 34,
  VibroShortDblClickWeak: 36,
  VibroPulsingSlow: 52,
  VibroPulsingNormal: 54,
  VibroPulsingFast: 56,
  VibroTripleClick: 12,
  VibroSlowRampUp: 82,
  VibroSlowRampDn: 70,
  VibroNormalRampUp: 84,
  VibroNormalRampDn: 72,
  VibroFastRampUp: 86,
  VibroFastRampDn: 74,
  Vibro_750_ms_Alert: 15,
  Vibro_1000_ms_Alert: 16
});
export {
  SensoDecoder,
  SensoError,
  decodeSensoMessage,
  encodeSensoCommand,
  sensoDk3Effects
};
