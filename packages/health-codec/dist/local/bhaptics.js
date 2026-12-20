// src/integrations/bhaptics/client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}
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

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text2) {
  let length = 0;
  for (const c of text2) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text2, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text2.length && " \r\n	".includes(text2[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text2.length) {
      const c = text2[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text2.slice(start, at));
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
    const c = text2[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text2.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text2[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text2[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text2[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text2[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text2.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text2);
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
  if (at !== text2.length) return fail();
  return value;
}

// src/integrations/bhaptics/input.ts
var BhapticsError = class extends Error {
  constructor(code, native) {
    super("bHaptics: " + code);
    this.code = code;
    this.native = native;
    this.name = "BhapticsError";
  }
  code;
  native;
};
var fields = (v, keys) => hapticsFields(v, keys, () => new BhapticsError("input"));
var integer = (v, min, max) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new BhapticsError("input");
  return v;
};
var number = (v, min, max) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new BhapticsError("input");
  return v;
};
var text = (v, max = 256) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new BhapticsError("input");
  return v;
};
var positions = Object.freeze([
  "Vest",
  "ForearmL",
  "ForearmR",
  "Head",
  "HandL",
  "HandR",
  "FootL",
  "FootR",
  "GloveL",
  "GloveR"
]);
function targets(v) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new BhapticsError("input");
  const out = /* @__PURE__ */ Object.create(null);
  const keys = Reflect.ownKeys(v);
  if (keys.length > 128) throw new BhapticsError("input");
  for (const k of keys) {
    if (typeof k !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(k) || ["constructor", "prototype", "__proto__"].includes(k))
      throw new BhapticsError("input");
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (!d.enumerable || !("value" in d)) throw new BhapticsError("input");
    const t = fields(d.value, ["position", "deviceIndex", "motorCount"]);
    if (!positions.includes(t.position))
      throw new BhapticsError("input");
    out[k] = Object.freeze({
      position: t.position,
      deviceIndex: integer(t.deviceIndex, 0, 2147483647),
      motorCount: integer(t.motorCount, 1, 256)
    });
  }
  return Object.freeze(out);
}
function array(v, min, max, limit = 256) {
  if (!Array.isArray(v) || v.length < 1 || v.length > limit || Reflect.ownKeys(v).length !== v.length + 1)
    throw new BhapticsError("input");
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d))
      throw new BhapticsError("input");
    out.push(number(d.value, min, max));
  }
  return out;
}
function json(raw) {
  if (typeof raw !== "string" || raw.length > 1048576)
    throw new BhapticsError("protocol");
  const v = parseBoundedJson(
    raw,
    1e5,
    16,
    () => new BhapticsError("protocol")
  );
  if (!Array.isArray(v) || v.length > 4096 || v.some((r) => !r || typeof r !== "object" || Array.isArray(r)))
    throw new BhapticsError("protocol");
  return { rawText: raw, data: v };
}
function readBhapticsDevices(raw) {
  const r = json(raw);
  for (const d of r.data) {
    for (const k of ["position", "battery", "vsm"])
      if (typeof d[k] !== "number" || !Number.isFinite(d[k]))
        throw new BhapticsError("protocol");
    for (const k of ["deviceName", "address"])
      if (typeof d[k] !== "string") throw new BhapticsError("protocol");
    for (const k of ["connected", "paired", "audioJackIn"])
      if (typeof d[k] !== "boolean") throw new BhapticsError("protocol");
  }
  return Object.freeze(r);
}
function readBhapticsMappings(raw) {
  const r = json(raw);
  for (const d of r.data)
    if (typeof d.eventName !== "string" || typeof d.eventTime !== "number" || !Number.isFinite(d.eventTime))
      throw new BhapticsError("protocol");
  return Object.freeze(r);
}

// src/integrations/bhaptics/client.ts
async function connectBhaptics(options, login, signal) {
  const o = fields(options, [
    "sdk",
    "targets",
    "eventKeys",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxDurationMs",
    "maxOwnedRequests",
    "signal"
  ]);
  const l = fields(login, ["appId", "apiKey", "remote"]);
  const appId = text(l.appId, 1024), apiKey = text(l.apiKey, 4096), remote = l.remote === void 0 ? void 0 : text(l.remote, 2048);
  const configured = targets(o.targets), sdk = options.sdk;
  if (!sdk || typeof sdk !== "object" && typeof sdk !== "function")
    throw new BhapticsError("input");
  const requestMs = integer(o.requestTimeoutMs ?? 5e3, 1, 6e4), closeMs = integer(o.closeTimeoutMs ?? 2e3, 1, 6e4), maxDuration = integer(o.maxDurationMs ?? 5e3, 1, 6e4), maxOwned = integer(o.maxOwnedRequests ?? 256, 1, 4096);
  const signals = [o.signal, signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals)
    assertHapticsSignal(s, () => new BhapticsError("input"));
  const eventKeys = /* @__PURE__ */ new Set();
  if (o.eventKeys !== void 0) {
    if (!Array.isArray(o.eventKeys) || o.eventKeys.length > 1024 || Reflect.ownKeys(o.eventKeys).length !== o.eventKeys.length + 1)
      throw new BhapticsError("input");
    for (let i = 0; i < o.eventKeys.length; i++) {
      const d = Object.getOwnPropertyDescriptor(o.eventKeys, String(i));
      if (!d || !("value" in d)) throw new BhapticsError("input");
      const k = text(d.value);
      if (eventKeys.has(k)) throw new BhapticsError("input");
      eventKeys.add(k);
    }
  }
  const methods = [
    "registry_and_initialize",
    "remote_registry_and_initialize",
    "close",
    "is_connected",
    "get_device_info_json",
    "get_haptic_mappings_json",
    "get_event_time",
    "is_playing_event_by_request_id",
    "play_with_start_time",
    "play_loop",
    "play_dot",
    "play_path",
    "play_glove",
    "stop_by_request_id"
  ];
  const native = {};
  for (const k of methods) {
    const fn = sdk[k];
    if (typeof fn !== "function") throw new BhapticsError("input");
    native[k] = fn.bind(sdk);
  }
  const owned = /* @__PURE__ */ new Set(), inFlight = /* @__PURE__ */ new Set();
  let closing = false, unknownOutput = false, lastNativeClose;
  const boolean = (v) => {
    if (typeof v !== "boolean") throw new BhapticsError("protocol");
    return v;
  };
  const connected = async () => boolean(await native.is_connected());
  const perform = (fn) => {
    const p = Promise.resolve().then(fn);
    inFlight.add(p);
    void p.then(
      () => inFlight.delete(p),
      () => inFlight.delete(p)
    );
    return p;
  };
  async function stopOne(id) {
    if (!await connected()) throw new BhapticsError("unavailable");
    const stopResult = await native.stop_by_request_id(id);
    if (stopResult !== void 0) throw new BhapticsError("protocol");
    if (!await connected()) throw new BhapticsError("unavailable");
    const playing = boolean(await native.is_playing_event_by_request_id(id));
    if (!await connected()) throw new BhapticsError("unavailable");
    if (!playing) owned.delete(id);
    return Object.freeze({
      requestId: id,
      stopResult,
      playing,
      outcome: playing ? "sdk-reported-playing" : "sdk-reported-inactive"
    });
  }
  const owner = await ownCueSession({
    target: sdk,
    requestMs,
    closeMs,
    signals,
    error: (code, raw) => raw instanceof BhapticsError ? raw : new BhapticsError(code, raw),
    async open() {
      try {
        const initialized = await (remote === void 0 ? native.registry_and_initialize(appId, apiKey, "") : native.remote_registry_and_initialize(remote, appId, apiKey, ""));
        return {
          session: "application-sdk",
          initialized: boolean(initialized),
          error: void 0,
          failed: false
        };
      } catch (error) {
        return {
          session: "application-sdk",
          initialized: false,
          error,
          failed: true
        };
      }
    },
    validOpen: (v) => typeof v.initialized === "boolean",
    async close() {
      closing = true;
      await Promise.allSettled([...inFlight]);
      const stopped = [], errors = [];
      for (const id of [...owned])
        try {
          stopped.push(await stopOne(id));
        } catch (e) {
          errors.push(e);
        }
      let sdkDisconnected = false;
      try {
        const result = await native.close();
        if (result !== void 0) throw new BhapticsError("protocol");
        sdkDisconnected = !await connected();
      } catch (e) {
        errors.push(e);
      }
      const possibleOutput = unknownOutput || owned.size > 0;
      return lastNativeClose = Object.freeze({
        released: !possibleOutput && sdkDisconnected && !errors.length,
        possibleOutput,
        sdkDisconnected,
        stopped: Object.freeze(stopped),
        errors: Object.freeze(errors)
      });
    },
    validClose: (v) => v.released === true
  });
  if (owner.opened.failed) {
    await owner.close();
    throw new BhapticsError("native", owner.opened.error);
  }
  function run(fn, s) {
    const p = owner.run(() => perform(fn), s);
    void p.catch(() => {
      if (unknownOutput) void owner.close();
    });
    return p;
  }
  const alive = () => {
    if (closing || owner.closed) throw new BhapticsError("closed");
  };
  const target = (name) => {
    const k = text(name, 64);
    if (!Object.hasOwn(configured, k)) throw new BhapticsError("input");
    const t = configured[k];
    return { ...t, position: positions.indexOf(t.position) };
  };
  const motorArray = (v) => array(v, 0, 100).map((x) => integer(x, 0, 100));
  async function dispatch(fn) {
    alive();
    try {
      return await fn();
    } catch (e) {
      unknownOutput = true;
      throw e;
    }
  }
  function prepare(request) {
    const base = fields(request, [
      "kind",
      "target",
      "motorValues",
      "duration",
      "x",
      "y",
      "intensity",
      "motors",
      "playtimes",
      "shapes",
      "repeatCount",
      "eventKey",
      "deviceIndex",
      "startTime",
      "interval",
      "maxCount",
      "intensityRatio",
      "durationRatio",
      "offsetX",
      "offsetY"
    ]);
    switch (base.kind) {
      case "dot": {
        const r = fields(request, [
          "kind",
          "target",
          "motorValues",
          "duration"
        ]), t = target(r.target), v = motorArray(r.motorValues), duration = integer(r.duration, 1, maxDuration);
        if (v.length !== t.motorCount) throw new BhapticsError("input");
        return async () => dispatch(
          () => native.play_dot(
            t.position,
            duration,
            new Int32Array(v),
            t.deviceIndex
          )
        );
      }
      case "path": {
        const r = fields(request, [
          "kind",
          "target",
          "x",
          "y",
          "intensity",
          "duration"
        ]), t = target(r.target), x = array(r.x, 0, 1), y = array(r.y, 0, 1), v = motorArray(r.intensity), duration = integer(r.duration, 1, maxDuration);
        if (x.length !== y.length || x.length !== v.length)
          throw new BhapticsError("input");
        return async () => dispatch(
          () => native.play_path(
            t.position,
            duration,
            new Float32Array(x),
            new Float32Array(y),
            new Int32Array(v),
            t.deviceIndex
          )
        );
      }
      case "glove": {
        const r = fields(request, [
          "kind",
          "target",
          "motors",
          "playtimes",
          "shapes",
          "repeatCount"
        ]), t = target(r.target), v = motorArray(r.motors), times = array(r.playtimes, 1, 8).map((x) => integer(x, 1, 8)), shapes = array(r.shapes, 0, 2).map((x) => integer(x, 0, 2)), count = integer(r.repeatCount, 1, 1e4);
        if (![8, 9].includes(t.position) || t.motorCount !== 8 || v.length !== 8 || times.length !== 8 || shapes.length !== 8 || times.some((x) => ![1, 2, 4, 6, 8].includes(x)) || Math.max(...times) * 5 * count > maxDuration)
          throw new BhapticsError("input");
        return async () => dispatch(
          () => native.play_glove(
            t.position,
            new Int32Array(v),
            new Int32Array(times),
            new Int32Array(shapes),
            count
          )
        );
      }
      case "event":
      case "loop": {
        const loop = base.kind === "loop", r = fields(request, [
          "kind",
          "eventKey",
          "deviceIndex",
          "intensityRatio",
          "durationRatio",
          "offsetX",
          "offsetY",
          ...loop ? ["interval", "maxCount"] : ["startTime"]
        ]);
        const key = text(r.eventKey), index = integer(r.deviceIndex, 0, 2147483647), intensity = number(r.intensityRatio ?? 1, 0, 2), ratio = number(r.durationRatio ?? 1, Number.MIN_VALUE, 6e4), angle = number(r.offsetX ?? 0, 0, 360), offset = number(r.offsetY ?? 0, -0.5, 0.5), start = loop ? 0 : integer(r.startTime ?? 0, 0, 6e4), interval = loop ? integer(r.interval, 0, 6e4) : 0, count = loop ? integer(r.maxCount, 1, 6e4) : 1;
        if (!eventKeys.has(key)) throw new BhapticsError("input");
        return async () => {
          const duration = await native.get_event_time(key);
          if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0)
            throw new BhapticsError("unavailable");
          if (start >= duration || duration * ratio * count + interval * (count - 1) > maxDuration)
            throw new BhapticsError("input");
          alive();
          if (!await connected()) throw new BhapticsError("unavailable");
          alive();
          return dispatch(
            () => loop ? native.play_loop(
              key,
              intensity,
              ratio,
              angle,
              offset,
              interval,
              count,
              index
            ) : native.play_with_start_time(
              key,
              start,
              intensity,
              ratio,
              angle,
              offset,
              index
            )
          );
        };
      }
      default:
        throw new BhapticsError("input");
    }
  }
  return Object.freeze({
    api: Object.freeze({
      sdk,
      initialized: owner.opened.initialized,
      targets: configured,
      eventKeys: Object.freeze([...eventKeys]),
      get lastNativeCloseResult() {
        return lastNativeClose;
      }
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    close: owner.close,
    async play(request, s) {
      const send = prepare(request);
      return run(async () => {
        alive();
        if (owned.size >= maxOwned) throw new BhapticsError("busy");
        if (!await connected()) throw new BhapticsError("unavailable");
        alive();
        const id = await send();
        if (typeof id !== "number" || !Number.isInteger(id) || id < -2147483648 || id > 2147483647 || owned.has(id)) {
          unknownOutput = true;
          throw new BhapticsError("protocol");
        }
        owned.add(id);
        return Object.freeze({
          requestId: id,
          outcome: "sdk-request-id",
          physicalOutput: "unknown"
        });
      }, s);
    },
    stop(request = {}, s) {
      const r = fields(request, ["requestId"]);
      const id = r.requestId === void 0 ? void 0 : integer(r.requestId, -2147483648, 2147483647);
      return run(async () => {
        if (id !== void 0 && !owned.has(id))
          throw new BhapticsError("input");
        const results = [];
        for (const value of id === void 0 ? [...owned] : [id])
          results.push(await stopOne(value));
        return Object.freeze(results);
      }, s);
    },
    devices(s) {
      return run(
        async () => readBhapticsDevices(await native.get_device_info_json()),
        s
      );
    },
    mappings(s) {
      return run(
        async () => readBhapticsMappings(await native.get_haptic_mappings_json()),
        s
      );
    },
    status(s) {
      return run(async () => {
        const isConnected = await connected();
        const requests = [];
        if (isConnected)
          for (const requestId of owned) {
            const playing = boolean(
              await native.is_playing_event_by_request_id(requestId)
            );
            requests.push(Object.freeze({ requestId, playing }));
          }
        return Object.freeze({
          connected: isConnected,
          requests: Object.freeze(requests),
          unknownOutput
        });
      }, s);
    }
  });
}

// src/integrations/bhaptics/device.ts
import { healthReady, healthReading } from "../api/index.js";
function bhapticsDevice(options) {
  let active, starting = false, lastClose;
  return Object.freeze({
    id: "bhaptics",
    transport: "bhaptics-player",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new BhapticsError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(request, c) {
      if (starting || active && !active.closed)
        throw new BhapticsError("busy");
      starting = true;
      try {
        active = await connectBhaptics(options, request, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      lastClose = await c.session.close();
      if (active === c.session) active = void 0;
    },
    async getProfile(request, c) {
      fields(request ?? {}, []);
      if (c.signal.aborted) throw new BhapticsError("aborted");
      return healthReading(
        {
          protocol: "bhaptics-player",
          initialized: c.session.api.initialized,
          targets: c.session.api.targets,
          eventKeys: c.session.api.eventKeys
        },
        { initialized: c.session.api.initialized }
      );
    },
    async getDevices(request, c) {
      fields(request ?? {}, []);
      const result = await c.session.devices(c.signal);
      return healthReading(result.data, result.rawText);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      stop: (r, c) => c.session.stop(r ?? {}, c.signal),
      status: (r, c) => {
        fields(r ?? {}, []);
        return c.session.status(c.signal);
      },
      mappings: (r, c) => {
        fields(r ?? {}, []);
        return c.session.mappings(c.signal);
      }
    })
  });
}
export {
  BhapticsError,
  bhapticsDevice,
  connectBhaptics,
  readBhapticsDevices,
  readBhapticsMappings
};
