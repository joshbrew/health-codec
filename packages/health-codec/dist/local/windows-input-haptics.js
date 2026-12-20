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

// src/integrations/windows-haptics/client.ts
import { ownCueSession } from "./haptics-cue-session.js";

// src/integrations/windows-haptics/types.ts
var WindowsInputHapticsError = class extends Error {
  constructor(code, native) {
    super("Windows input haptics " + code);
    this.code = code;
    this.native = native;
    this.name = "WindowsInputHapticsError";
  }
  code;
  native;
};

// src/integrations/windows-haptics/request.ts
var windowsHapticsFields = (v, keys) => hapticsFields(v, keys, () => new WindowsInputHapticsError("input"));
var integer = (v, min, max) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
function windowsHapticsTicks(v, minimum) {
  if (typeof v === "number")
    return integer(v, minimum, Number.MAX_SAFE_INTEGER);
  return typeof v === "string" && /^[1-9][0-9]{15,18}$/.test(v) && BigInt(v) > BigInt(Number.MAX_SAFE_INTEGER) && BigInt(v) <= 9223372036854775807n;
}
function windowsHapticsReadTicks(v) {
  if (typeof v === "number")
    return integer(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  if (typeof v !== "string" || !/^-?[1-9][0-9]{15,18}$/.test(v)) return false;
  const n = BigInt(v);
  return (n > BigInt(Number.MAX_SAFE_INTEGER) || n < -BigInt(Number.MAX_SAFE_INTEGER)) && n >= -9223372036854775808n && n <= 9223372036854775807n;
}
function windowsHapticsPlay(input) {
  const r = windowsHapticsFields(input, [
    "kind",
    "waveform",
    "waveformFallback",
    "intensity",
    "playDurationTicks",
    "playCount",
    "replayPauseIntervalTicks"
  ]);
  if (!integer(r.waveform, 0, 65535) || !integer(r.waveformFallback, 0, 65535) || r.waveform === 0 && r.waveformFallback !== 0)
    throw new WindowsInputHapticsError("input");
  const intensity = () => {
    if (typeof r.intensity !== "number" || !Number.isFinite(r.intensity) || r.intensity < 0 || r.intensity > 1)
      throw new WindowsInputHapticsError("input");
  };
  const keys = ["kind", "waveform", "waveformFallback"];
  if (r.kind === "waveform") {
    if (Object.hasOwn(r, "intensity")) {
      intensity();
      keys.push("intensity");
    }
  } else if (r.kind === "duration") {
    intensity();
    keys.push("intensity", "playDurationTicks");
    if (!windowsHapticsTicks(r.playDurationTicks, 1)) throw new WindowsInputHapticsError("input");
  } else if (r.kind === "play-count") {
    intensity();
    keys.push("intensity", "playCount", "replayPauseIntervalTicks");
    if (!integer(r.playCount, 1, 2147483647) || !windowsHapticsTicks(r.replayPauseIntervalTicks, 0))
      throw new WindowsInputHapticsError("input");
  } else throw new WindowsInputHapticsError("input");
  if (Object.keys(r).some((k) => !keys.includes(k))) throw new WindowsInputHapticsError("input");
  return Object.freeze({ ...r });
}

// src/integrations/windows-haptics/client.ts
var time = (v) => integer(v, 0, Number.MAX_SAFE_INTEGER);
var session = (s) => typeof s === "string" && s.length > 0 && s.length <= 256;
function state(v) {
  if (!v || v.platform !== "windows" || v.routing !== "input-thread" || !integer(v.threadId, 1, 4294967295) || !["apiPresent", "supported", "hostActive"].every(
    (k) => typeof v[k] === "boolean"
  ) || !(v.devicePresent === null || typeof v.devicePresent === "boolean") || !(v.currentDeviceType === null || integer(v.currentDeviceType, -2147483648, 2147483647)) || !Array.isArray(v.methods) || v.methods.length > 5 || new Set(v.methods).size !== v.methods.length || !v.methods.every(
    (k) => [
      "waveform",
      "waveform-intensity",
      "duration",
      "play-count",
      "stop"
    ].includes(k)
  ) || !v.knownWaveforms || typeof v.knownWaveforms !== "object" || Array.isArray(v.knownWaveforms) || Object.keys(v.knownWaveforms).length > 128 || !Object.entries(v.knownWaveforms).every(
    ([k, id]) => k.length > 0 && k.length <= 128 && integer(id, 0, 65535)
  ))
    return false;
  if (!v.apiPresent && (v.supported || v.methods.length || v.currentDeviceType !== null || v.controller !== null))
    return false;
  const c = v.controller;
  return c === null || !!c && typeof c.id === "string" && c.id.length <= 4096 && [
    "isIntensitySupported",
    "isPlayCountSupported",
    "isPlayDurationSupported",
    "isReplayPauseIntervalSupported"
  ].every(
    (k) => typeof c[k] === "boolean"
  ) && Array.isArray(c.supportedFeedback) && c.supportedFeedback.length <= 4096 && c.supportedFeedback.every(
    (f) => !!f && integer(f.waveform, 0, 65535) && windowsHapticsReadTicks(f.durationTicks)
  );
}
async function connectWindowsInputHaptics(input, signal) {
  const o = windowsHapticsFields(input, [
    "bridge",
    "signal",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "clock"
  ]), bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function" || o.clock !== void 0 && typeof o.clock !== "function")
    throw new WindowsInputHapticsError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!integer(n, 1, 6e4)) throw new WindowsInputHapticsError("input");
    return n;
  }, requestMs = budget(o.requestTimeoutMs, 5e3), clock = input.clock ?? Date.now, signals = [input.signal, signal, bridge.signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new WindowsInputHapticsError("input"));
  let lastNativeClose;
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: async (session2) => lastNativeClose = await bridge.request("close", { session: session2 }),
    requestMs,
    closeMs: budget(o.closeTimeoutMs, 2e3),
    signals,
    error: (code, raw) => raw instanceof WindowsInputHapticsError ? raw : new WindowsInputHapticsError(code, raw),
    validOpen: (v) => !!v && session(v.session) && state(v.state) && time(v.nativeTimeMs),
    validClose: (v, s) => !!v && v.session === s && v.released === true && v.possibleOutput === false && (v.stopResult === null || v.stopResult === true)
  });
  const methods = new Set(owner.opened.state.methods), thread = owner.opened.state.threadId, available = owner.opened.state.apiPresent && owner.opened.state.supported;
  const requireMethod = (method) => {
    if (!available || !methods.has(method)) throw new WindowsInputHapticsError("unsupported");
  };
  return Object.freeze({
    api: Object.freeze({
      bridge,
      opened: owner.opened,
      get lastNativeClose() {
        return lastNativeClose;
      }
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile: () => owner.opened,
    close: owner.close,
    async play(input2, signal2) {
      const cue = windowsHapticsPlay(input2);
      requireMethod(
        cue.kind === "waveform" ? Object.hasOwn(cue, "intensity") ? "waveform-intensity" : "waveform" : cue.kind
      );
      const method = cue.kind === "waveform" ? "TrySendHapticWaveform" : cue.kind === "duration" ? "TrySendHapticWaveformForDuration" : "TrySendHapticWaveformForPlayCount";
      return owner.run(async (session2) => {
        const now = clock();
        if (!time(now) || !time(now + requestMs)) throw new WindowsInputHapticsError("input");
        const raw = await bridge.request("play", {
          session: session2,
          cue,
          expiresAtMs: now + requestMs
        });
        if (!raw || raw.session !== session2 || raw.method !== method || typeof raw.result !== "boolean" || !time(raw.nativeTimeMs))
          throw new WindowsInputHapticsError("protocol");
        return raw;
      }, signal2);
    },
    async stop(signal2) {
      requireMethod("stop");
      return owner.run(async (session2) => {
        const raw = await bridge.request("stop", { session: session2 });
        if (!raw || raw.session !== session2 || raw.method !== "TryStopFeedback" || typeof raw.result !== "boolean" || !time(raw.nativeTimeMs))
          throw new WindowsInputHapticsError("protocol");
        return raw;
      }, signal2);
    },
    async snapshot(signal2) {
      return owner.run(async (session2) => {
        const raw = await bridge.request("snapshot", { session: session2 });
        if (!raw || raw.session !== session2 || !state(raw.state) || raw.state.threadId !== thread || !time(raw.nativeTimeMs))
          throw new WindowsInputHapticsError("protocol");
        return raw;
      }, signal2);
    }
  });
}

// src/integrations/windows-haptics/device.ts
import { healthReady, healthReading } from "../api/index.js";
function windowsInputHapticsDevice(options) {
  let active, lastClose, starting = false;
  return Object.freeze({
    id: "windows-input-haptics",
    transport: "windows-input-haptics",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new WindowsInputHapticsError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(r, c) {
      windowsHapticsFields(r, []);
      if (starting || active && !active.closed) throw new WindowsInputHapticsError("busy");
      starting = true;
      try {
        active = await connectWindowsInputHaptics(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      lastClose = await c.session.close();
      if (active === c.session) active = void 0;
    },
    async getProfile(r, c) {
      windowsHapticsFields(r ?? {}, []);
      if (c.signal.aborted) throw new WindowsInputHapticsError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r, c) => c.session.play(r, c.signal),
      stop: (r, c) => {
        windowsHapticsFields(r ?? {}, []);
        return c.session.stop(c.signal);
      },
      snapshot: (r, c) => {
        windowsHapticsFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      }
    })
  });
}

// src/integrations/windows-haptics/host.ts
var cache = /* @__PURE__ */ new WeakMap();
function createWindowsInputHapticsBridge(host) {
  if (!host || typeof host.request !== "function") throw new WindowsInputHapticsError("unavailable");
  const old = cache.get(host);
  if (old) return old;
  const bridge = Object.freeze({
    host,
    signal: host.signal,
    async request(method, request) {
      let raw;
      try {
        raw = await host.request(method, request);
      } catch (error) {
        throw new WindowsInputHapticsError("native", error);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new WindowsInputHapticsError("protocol");
      const r = raw;
      if (!r.ok) throw new WindowsInputHapticsError("native", r.error);
      return r.value;
    }
  });
  cache.set(host, bridge);
  return bridge;
}

// src/integrations/windows-haptics/port.ts
import {
  createHapticsMessagePortHost
} from "./haptics-port.js";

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
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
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
  const string = () => {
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
    if (c === '"') return string();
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
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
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

// src/integrations/windows-haptics/port.ts
var channel = "health-codec.windows-input-haptics";
var armName = "__healthCodecWindowsInputBootstrap";
var prefix = (token) => '{"channel":"' + channel + '","token":"' + token + '",';
function capture(method, input) {
  if (method === "open") {
    windowsHapticsFields(input, []);
    return {};
  }
  if (!["play", "stop", "snapshot", "close"].includes(method))
    throw new WindowsInputHapticsError("input");
  const r = windowsHapticsFields(
    input,
    method === "play" ? ["session", "cue", "expiresAtMs"] : ["session"]
  );
  if (typeof r.session !== "string" || !r.session.length || r.session.length > 256)
    throw new WindowsInputHapticsError("input");
  if (method !== "play") return { session: r.session };
  if (!integer(r.expiresAtMs, 0, Number.MAX_SAFE_INTEGER)) throw new WindowsInputHapticsError("input");
  return {
    session: r.session,
    cue: windowsHapticsPlay(r.cue),
    expiresAtMs: r.expiresAtMs
  };
}
var spec = Object.freeze({
  protocol: "windows-input-haptics",
  channel,
  armName,
  maxUnits: 1048576,
  maxValues: 131072,
  maxDepth: 16,
  capture,
  error: WindowsInputHapticsError
});
function createWindowsInputHapticsPortHost(port, token) {
  return createHapticsMessagePortHost(
    port,
    token,
    spec
  );
}
function bootstrap(window, options, once) {
  const o = windowsHapticsFields(options, [
    "webview",
    "signal",
    "transferTimeoutMs",
    "onHost",
    "onError"
  ]), signal = options.signal, ms = o.transferTimeoutMs ?? 1e4;
  assertHapticsSignal(signal, () => new WindowsInputHapticsError("input"));
  if (!window || window.top !== window || typeof options.onHost !== "function" || options.onError !== void 0 && typeof options.onError !== "function" || !integer(ms, 1, 6e4))
    throw new WindowsInputHapticsError("input");
  if (signal?.aborted) throw new WindowsInputHapticsError("aborted");
  if (Object.hasOwn(window, armName)) throw new WindowsInputHapticsError("busy");
  const webview = options.webview ?? window.chrome?.webview;
  if (!webview || !["postMessage", "addEventListener", "removeEventListener"].every(
    (k) => typeof webview[k] === "function"
  ))
    throw new WindowsInputHapticsError("unavailable");
  let closed = false, sealed = false, token, current, timer;
  const report = (error) => {
    try {
      void Promise.resolve(options.onError?.(error)).catch(() => {
      });
    } catch {
    }
  };
  function unlisten() {
    sealed = true;
    clearTimeout(timer);
    timer = void 0;
    webview.removeEventListener("message", offer);
    if (window[armName] === arm)
      delete window[armName];
  }
  function close() {
    if (closed) return;
    closed = true;
    unlisten();
    window.removeEventListener("pagehide", gone);
    signal?.removeEventListener("abort", aborted);
    current?.close();
  }
  const gone = () => {
    close();
    report(new WindowsInputHapticsError("closed"));
  }, aborted = () => {
    close();
    report(new WindowsInputHapticsError("aborted"));
  };
  const arm = (value) => {
    if (closed || sealed || token !== void 0 || typeof value !== "string" || !/^[a-zA-Z0-9-]{16,80}$/.test(value))
      return false;
    token = value;
    timer = setTimeout(() => {
      token = void 0;
      timer = void 0;
      report(new WindowsInputHapticsError("deadline"));
      if (once) close();
    }, ms);
    return true;
  };
  const offer = (event) => {
    if (closed || sealed || !token || typeof event.data !== "string" || event.data.length > 256)
      return;
    let r;
    try {
      r = parseBoundedJson(event.data, 8, 2, () => new WindowsInputHapticsError("protocol"));
    } catch {
      return;
    }
    if (r.channel !== channel || r.token !== token || r.type !== "port" || Object.keys(r).some((k) => !["channel", "token", "type"].includes(k)))
      return;
    const owned = token;
    token = void 0;
    clearTimeout(timer);
    timer = void 0;
    current?.close();
    const events = new EventTarget();
    let portClosed = false;
    const receive = (e) => {
      const data = e.data;
      if (typeof data === "string") {
        const bound = /^\{"channel":"health-codec\.windows-input-haptics","token":"([a-zA-Z0-9-]{16,80})",/.exec(
          data
        );
        if (bound && bound[1] !== owned) return;
        if (data === prefix(owned) + '"type":"port"}') return;
      }
      const message = new Event("message");
      Object.defineProperty(message, "data", { value: data });
      events.dispatchEvent(message);
    };
    const port = {
      postMessage: (data) => webview.postMessage(data),
      start() {
        webview.addEventListener("message", receive);
      },
      close() {
        if (portClosed) return;
        portClosed = true;
        webview.removeEventListener("message", receive);
      },
      addEventListener: (type, listener) => events.addEventListener(type, listener),
      removeEventListener: (type, listener) => events.removeEventListener(type, listener)
    };
    try {
      const base = createWindowsInputHapticsPortHost(port, owned), host = Object.freeze({
        webview,
        port: base.port,
        protocol: base.protocol,
        signal: base.signal,
        get closed() {
          return base.closed;
        },
        close: base.close,
        request: base.request
      });
      current = host;
      if (once) {
        unlisten();
        host.signal.addEventListener("abort", close, { once: true });
      }
      try {
        void Promise.resolve(options.onHost(host)).catch((error) => {
          host.close();
          report(error);
        });
      } catch (error) {
        host.close();
        report(error);
      }
    } catch (error) {
      port.close();
      close();
      report(error);
    }
  };
  Object.defineProperty(window, armName, { value: arm, configurable: true });
  webview.addEventListener("message", offer);
  window.addEventListener("pagehide", gone, { once: true });
  signal?.addEventListener("abort", aborted, { once: true });
  if (signal?.aborted) aborted();
  return Object.freeze({
    get closed() {
      return closed;
    },
    close
  });
}
function installWindowsInputHapticsBootstrap(window, options) {
  return bootstrap(window, options, false);
}
function waitForWindowsInputHapticsHost(window, options = {}) {
  return new Promise((resolve, reject) => {
    let binding, timer, done = false;
    try {
      const o = windowsHapticsFields(options, ["webview", "signal", "timeoutMs"]), ms = o.timeoutMs ?? 1e4;
      if (!integer(ms, 1, 6e4)) throw new WindowsInputHapticsError("input");
      timer = setTimeout(() => {
        if (!done) {
          done = true;
          binding?.close();
          reject(new WindowsInputHapticsError("deadline"));
        }
      }, ms);
      binding = bootstrap(
        window,
        {
          webview: options.webview,
          signal: options.signal,
          transferTimeoutMs: ms,
          onHost: (host) => {
            if (done) {
              host.close();
              return;
            }
            done = true;
            clearTimeout(timer);
            resolve(host);
          },
          onError: (error) => {
            if (!done) {
              done = true;
              clearTimeout(timer);
              binding?.close();
              reject(error);
            }
          }
        },
        true
      );
    } catch (error) {
      clearTimeout(timer);
      reject(error);
    }
  });
}
export {
  WindowsInputHapticsError,
  connectWindowsInputHaptics,
  createWindowsInputHapticsBridge,
  createWindowsInputHapticsPortHost,
  installWindowsInputHapticsBootstrap,
  waitForWindowsInputHapticsHost,
  windowsInputHapticsDevice
};
