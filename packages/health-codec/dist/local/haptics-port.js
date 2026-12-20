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

// src/local/haptics-port.ts
var cache = /* @__PURE__ */ new WeakMap();
function createHapticsMessagePortHost(port, token, spec) {
  const { channel } = spec, E = spec.error, capture = spec.capture;
  if (!port || ![
    "postMessage",
    "start",
    "close",
    "addEventListener",
    "removeEventListener"
  ].every(
    (k) => typeof port[k] === "function"
  ) || typeof token !== "string" || !/^[a-zA-Z0-9-]{16,80}$/.test(token))
    throw new E("input");
  const existing = cache.get(port);
  if (existing) {
    if (existing.token !== token || existing.channel !== channel)
      throw new E("busy");
    return existing.host;
  }
  const lifetime = new AbortController(), pending = /* @__PURE__ */ new Map();
  let closed = false, sequence = 0;
  function close() {
    if (closed) return;
    closed = true;
    port.removeEventListener("message", receive);
    port.removeEventListener("messageerror", badMessage);
    for (const p of pending.values()) p.reject(new E("closed"));
    pending.clear();
    try {
      port.postMessage(JSON.stringify({ channel, token, type: "detach" }));
    } catch {
    }
    try {
      port.close();
    } catch {
    }
    lifetime.abort();
  }
  const badMessage = () => close();
  const receive = (event) => {
    if (closed) return;
    try {
      const transferred = event.ports;
      if (transferred?.length) {
        for (const p2 of transferred)
          try {
            p2.close();
          } catch {
          }
        throw new E("protocol");
      }
      const data = event.data;
      if (typeof data !== "string" || data.length > spec.maxUnits)
        throw new E("protocol");
      const fail = () => new E("protocol");
      const r = spec.nativeFloats ? parseBoundedJson(data, spec.maxValues, spec.maxDepth, fail, {
        unsafeIntegers: "number"
      }) : parseBoundedJson(data, spec.maxValues, spec.maxDepth, fail);
      if (!r || typeof r !== "object" || r.channel !== channel || r.token !== token)
        throw new E("protocol");
      if (r.type === "closed") {
        if (Object.keys(r).some((k) => !["channel", "token", "type"].includes(k)))
          throw new E("protocol");
        close();
        return;
      }
      if (Object.keys(r).some(
        (k) => !["channel", "token", "id", "reply"].includes(k)
      ) || !Number.isInteger(r.id) || Number(r.id) < 1 || Number(r.id) > 2147483647 || !r.reply || typeof r.reply !== "object" || Array.isArray(r.reply) || typeof r.reply.ok !== "boolean")
        throw new E("protocol");
      const p = pending.get(Number(r.id));
      if (!p) throw new E("protocol");
      pending.delete(Number(r.id));
      p.resolve(r.reply);
    } catch {
      close();
    }
  };
  const host = Object.freeze({
    port,
    protocol: spec.protocol,
    signal: lifetime.signal,
    get closed() {
      return closed;
    },
    close,
    async request(method, request) {
      if (closed) throw new E("closed");
      const owned = capture(method, request);
      if (pending.size >= (method === "close" ? 16 : 15) || sequence >= 2147483647)
        throw new E("busy");
      const id = ++sequence;
      const payload = JSON.stringify({
        channel,
        token,
        id,
        method,
        request: owned
      });
      if (payload.length > spec.maxUnits) throw new E("input");
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        try {
          port.postMessage(payload);
        } catch (e) {
          pending.delete(id);
          reject(new E("native", e));
          close();
        }
      });
    }
  });
  cache.set(port, { token, channel, host });
  port.addEventListener("message", receive);
  port.addEventListener("messageerror", badMessage);
  try {
    port.start();
    port.postMessage(JSON.stringify({ channel, token, type: "ready" }));
  } catch (e) {
    close();
    throw new E("unavailable", e);
  }
  return host;
}
function bootstrap(window, options, once, spec) {
  const { channel, armName } = spec, E = spec.error, fields = (v, keys) => hapticsFields(v, keys, () => new E("input"));
  fields(options, ["onHost", "onError", "signal", "transferTimeoutMs"]);
  const signal = options.signal, ms = options.transferTimeoutMs ?? 1e4;
  assertHapticsSignal(signal, () => new E("input"));
  if (!window || window.top !== window || typeof options.onHost !== "function" || options.onError !== void 0 && typeof options.onError !== "function" || !Number.isSafeInteger(ms) || ms < 1 || ms > 6e4)
    throw new E("input");
  if (signal?.aborted) throw new E("aborted");
  if (Object.hasOwn(window, armName)) throw new E("busy");
  const onHost = options.onHost, onError = options.onError;
  let closed = false, sealed = false, token, current, timer;
  const report = (e) => {
    try {
      void Promise.resolve(onError?.(e)).catch(() => {
      });
    } catch {
    }
  };
  function unlisten() {
    sealed = true;
    clearTimeout(timer);
    timer = void 0;
    window.removeEventListener("message", receive);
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
    report(new E("closed"));
  }, aborted = () => {
    close();
    report(new E("aborted"));
  };
  const arm = (value) => {
    if (closed || sealed || token !== void 0 || typeof value !== "string" || !/^[a-zA-Z0-9-]{16,80}$/.test(value))
      return false;
    token = value;
    timer = setTimeout(() => {
      token = void 0;
      timer = void 0;
      report(new E("deadline"));
      if (once) close();
    }, ms);
    return true;
  };
  const receive = (event) => {
    const discard = () => {
      for (const p of event.ports ?? [])
        try {
          p.close();
        } catch {
        }
    };
    if (closed || sealed || !token || typeof event.data !== "string" || event.data.length > 256) {
      discard();
      return;
    }
    let data;
    try {
      data = parseBoundedJson(
        event.data,
        8,
        2,
        () => new E("protocol")
      );
    } catch {
      discard();
      return;
    }
    if (data?.channel !== channel || data?.token !== token || data?.type !== "port" || Object.keys(data).some((k) => !["channel", "token", "type"].includes(k))) {
      discard();
      return;
    }
    if (event.ports.length !== 1) {
      discard();
      report(new E("protocol"));
      close();
      return;
    }
    try {
      const host = createHapticsMessagePortHost(event.ports[0], token, spec);
      token = void 0;
      clearTimeout(timer);
      timer = void 0;
      current?.close();
      current = host;
      if (once) {
        unlisten();
        host.signal.addEventListener("abort", () => close(), { once: true });
      }
      try {
        void Promise.resolve(onHost(host)).catch((e) => {
          host.close();
          report(e);
        });
      } catch (e) {
        host.close();
        report(e);
      }
    } catch (e) {
      report(e);
      close();
    }
  };
  Object.defineProperty(window, armName, { value: arm, configurable: true });
  window.addEventListener("message", receive);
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
function installHapticsBootstrap(window, options, spec) {
  return bootstrap(window, options, false, spec);
}
function waitForHapticsHost(window, options, spec) {
  const E = spec.error, fields = (v, keys) => hapticsFields(v, keys, () => new E("input"));
  return new Promise((resolve, reject) => {
    let binding;
    let done = false;
    let timer;
    try {
      const o = fields(options, ["signal", "timeoutMs"]), ms = o.timeoutMs ?? 1e4;
      if (!Number.isSafeInteger(ms) || Number(ms) < 1 || Number(ms) > 6e4)
        throw new E("input");
      timer = setTimeout(() => {
        if (!done) {
          done = true;
          binding?.close();
          reject(new E("deadline"));
        }
      }, Number(ms));
      binding = bootstrap(
        window,
        {
          signal: options.signal,
          transferTimeoutMs: Number(ms),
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
        true,
        spec
      );
    } catch (e) {
      clearTimeout(timer);
      reject(e);
    }
  });
}
export {
  createHapticsMessagePortHost,
  installHapticsBootstrap,
  waitForHapticsHost
};
