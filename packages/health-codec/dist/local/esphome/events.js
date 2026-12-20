// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/esphome/events.ts
import { EsphomeWebError as E3 } from "./error.js";

// src/integrations/esphome/web-codec.ts
import { EsphomeWebError as E } from "./error.js";

// src/integrations/esphome/web-schema.ts
var esphomeWebSchemas = {
  sensor: { state: "string", value: "number|null", uom: "string?" },
  binary_sensor: { state: "string", value: "boolean" },
  text_sensor: { state: "string", value: "string" },
  switch: { state: "string", value: "boolean" },
  button: {},
  fan: {
    state: "string",
    value: "boolean",
    speed_level: "number?",
    speed_count: "number?",
    oscillation: "boolean?"
  },
  light: {
    value: "string",
    state: "string?",
    color: "color",
    brightness: "number?",
    color_mode: "string?",
    color_temp: "number?",
    white_value: "number?",
    effect: "string?",
    effect_index: "number?",
    effect_count: "number?",
    effects: "string[]?"
  },
  cover: {
    state: "string",
    value: "number",
    current_operation: "string",
    position: "number?",
    tilt: "number?",
    assumed_state: "boolean?"
  },
  number: {
    state: "string",
    value: "string",
    min_value: "string?",
    max_value: "string?",
    step: "string?",
    mode: "number?",
    uom: "string?"
  },
  date: { state: "string", value: "string" },
  time: { state: "string", value: "string" },
  datetime: { state: "string", value: "string" },
  text: {
    state: "string",
    value: "string",
    min_length: "number",
    max_length: "number",
    pattern: "string",
    mode: "number?"
  },
  select: { state: "string", value: "string", option: "string[]?" },
  climate: {
    state: "string",
    mode: "string",
    action: "string?",
    fan_mode: "string?",
    custom_fan_mode: "string?",
    preset: "string?",
    custom_preset: "string?",
    swing_mode: "string?",
    current_temperature: "string?",
    current_humidity: "string?",
    target_temperature: "string?",
    target_temperature_low: "string?",
    target_temperature_high: "string?",
    max_temp: "string?",
    min_temp: "string?",
    step: "number?",
    temperature_unit: "number?",
    modes: "string[]?",
    fan_modes: "string[]?",
    custom_fan_modes: "string[]?",
    swing_modes: "string[]?",
    presets: "string[]?",
    custom_presets: "string[]?"
  },
  lock: { state: "string", value: "number" },
  valve: {
    state: "string",
    value: "number",
    current_operation: "string",
    position: "number?"
  },
  alarm_control_panel: { state: "string", value: "number" },
  water_heater: {
    state: "string",
    value: "number",
    modes: "string[]?",
    min_temp: "number?",
    max_temp: "number?",
    step: "number?",
    temperature_unit: "number?",
    current_temperature: "number?",
    target_temperature_low: "number?",
    target_temperature_high: "number?",
    target_temperature: "number?",
    away: "boolean?",
    is_on: "boolean?"
  },
  infrared: {
    state: "string",
    value: "number",
    supports_transmitter: "boolean",
    supports_receiver: "boolean"
  },
  radio_frequency: {
    state: "string",
    value: "number",
    supports_transmitter: "boolean",
    supports_receiver: "boolean",
    frequency_min: "number?",
    frequency_max: "number?"
  },
  event: {
    event_type: "string?",
    event_types: "string[]?",
    device_class: "string?"
  },
  update: {
    state: "string",
    value: "string",
    current_version: "string?",
    title: "string?",
    summary: "string?",
    release_url: "string?"
  }
};
for (const schema of Object.values(esphomeWebSchemas)) Object.freeze(schema);
Object.freeze(esphomeWebSchemas);

// src/integrations/esphome/web-codec.ts
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new E("protocol");
  return v;
}
function text(v, max = 2048) {
  if (typeof v !== "string" || !v.trim() || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new E("input");
  return v;
}
function fields(v, keys) {
  const o = object(v), out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
function integer(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new E("input");
  return v;
}
function esphomeWebEntityId(spec) {
  return [
    spec.domain,
    ...spec.device === void 0 ? [] : [spec.device],
    spec.name
  ].join("/");
}
function selectors(input) {
  const raw = object(input), keys = Object.keys(raw);
  if (!keys.length || keys.length > 256) throw new E("input");
  const map = fields(raw, keys), out = /* @__PURE__ */ Object.create(null);
  for (const [key, v] of Object.entries(map)) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(key)) throw new E("input");
    const s = fields(v, ["domain", "name", "device"]);
    if (typeof s.domain !== "string" || !Object.hasOwn(esphomeWebSchemas, s.domain))
      throw new E("input");
    for (const k of ["name", "device"])
      if (k === "name" || s[k] !== void 0) {
        const t = text(s[k], 120);
        if (t === "." || t === ".." || /[\/\\]/.test(t) || new TextEncoder().encode(t).length > 120)
          throw new E("input");
      }
    out[key] = Object.freeze({ ...s });
  }
  return Object.freeze(out);
}
function baseUrl(input, allow = false) {
  let u;
  try {
    u = new URL(text(input));
  } catch {
    throw new E("input");
  }
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || u.search || u.hash)
    throw new E("input");
  const h = u.hostname, local = h === "localhost" || h.endsWith(".local") || h === "[::1]" || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^\[f[cd][\da-f:]+\]$/i.test(h);
  if (u.protocol === "http:" && (!allow || !local)) throw new E("input");
  return u.href.replace(/\/$/, "");
}
function parse(text2) {
  let v;
  try {
    v = JSON.parse(text2);
  } catch {
    throw new E("protocol");
  }
  let nodes = 0;
  const visit = (v2, d) => {
    if (++nodes > 16384 || d > 24) throw new E("capacity");
    if (typeof v2 === "number" && !Number.isFinite(v2)) throw new E("protocol");
    if (v2 && typeof v2 === "object")
      for (const x of Object.values(v2)) visit(x, d + 1);
  };
  visit(v, 0);
  return {
    value: object(v),
    retainedBytes: text2.length * 4 + nodes * 128 + 1024
  };
}
function validateEsphomeWebState(value, spec) {
  const v = object(value), require2 = (x) => {
    if (!x) throw new E("protocol");
  };
  require2(v.id === esphomeWebEntityId(spec));
  for (const [k, expected] of Object.entries({
    domain: spec.domain,
    name: spec.name,
    device: spec.device
  }))
    if (Object.hasOwn(v, k)) require2(v[k] === expected);
  for (const [k, t] of Object.entries({
    name: "string",
    device: "string",
    icon: "string",
    entity_category: "number",
    is_disabled_by_default: "boolean",
    sorting_weight: "number",
    sorting_group: "string",
    ...esphomeWebSchemas[spec.domain]
  })) {
    const optional = t.endsWith("?") || [
      "name",
      "device",
      "icon",
      "entity_category",
      "is_disabled_by_default",
      "sorting_weight",
      "sorting_group"
    ].includes(k);
    if (!Object.hasOwn(v, k)) {
      require2(optional);
      continue;
    }
    const type = t.replace(/\?$/, ""), x = v[k];
    if (type === "number|null") require2(x === null || typeof x === "number");
    else if (type === "string[]")
      require2(Array.isArray(x) && x.every((v2) => typeof v2 === "string"));
    else if (type === "color") {
      const c = object(x);
      for (const k2 of ["r", "g", "b", "c", "w"])
        if (c[k2] !== void 0)
          require2(
            typeof c[k2] === "number" && Number.isInteger(c[k2]) && c[k2] >= 0 && c[k2] <= 255
          );
    } else require2(typeof x === type);
  }
  return v;
}

// src/integrations/esphome/sse.ts
import { EsphomeWebError as E2 } from "./error.js";
function createEsphomeSseDecoder(maxFrameBytes = 65536) {
  const maximum = integer(maxFrameBytes, 1, 1048576), decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let buffer = new Uint8Array(0), used = 0, start = 0, cr = false, first = true, active = false, ended = false, lastId = "", id, retry, event = "", data = [], hasData = false;
  const append = (b) => {
    if (used === maximum) throw new E2("capacity");
    if (used === buffer.length) {
      const grown = new Uint8Array(
        Math.min(maximum, Math.max(used + 1, buffer.length * 2, 1024))
      );
      grown.set(buffer);
      buffer = grown;
    }
    buffer[used++] = b;
  };
  const line = (end) => {
    let s;
    try {
      s = decoder.decode(buffer.subarray(start, end));
    } catch {
      throw new E2("protocol");
    }
    if (first) {
      first = false;
      if (s.startsWith("\uFEFF")) s = s.slice(1);
    }
    start = used;
    if (s === "") {
      let result;
      if (hasData) {
        const bytes = buffer.slice(0, used), text2 = decoder.decode(bytes), body = data.join("\n"), retryMs = retry !== void 0 && /^\d+$/.test(retry) && Number.isSafeInteger(Number(retry)) ? Number(retry) : void 0;
        result = Object.freeze({
          bytes,
          text: text2,
          event: event || "message",
          data: body,
          id,
          lastEventId: lastId,
          retryText: retry,
          retryMs,
          retainedBytes: bytes.length + text2.length * 2 + body.length * 2 + lastId.length * 2 + 1024
        });
      }
      used = 0;
      start = 0;
      event = "";
      data = [];
      hasData = false;
      id = void 0;
      retry = void 0;
      return result;
    }
    if (s.startsWith(":")) return;
    const colon = s.indexOf(":"), field = colon < 0 ? s : s.slice(0, colon);
    let value = colon < 0 ? "" : s.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") {
      hasData = true;
      data.push(value);
    } else if (field === "event") event = value;
    else if (field === "id" && !value.includes("\0")) {
      id = value;
      lastId = value;
    } else if (field === "retry" && /^\d+$/.test(value)) retry = value;
  };
  return Object.freeze({
    *push(chunk) {
      if (ended || active || !(chunk instanceof Uint8Array))
        throw new E2("input");
      active = true;
      try {
        for (const b of chunk) {
          if (cr) {
            cr = false;
            if (b === 10) {
              append(b);
              const f2 = line(used - 2);
              if (f2) yield f2;
              continue;
            }
            const f = line(used - 1);
            if (f) yield f;
          }
          append(b);
          if (b === 13) cr = true;
          else if (b === 10) {
            const f = line(used - 1);
            if (f) yield f;
          }
        }
      } finally {
        active = false;
      }
    },
    finish() {
      if (active) throw new E2("input");
      if (ended) return [];
      const f = cr ? line(used - 1) : void 0;
      ended = true;
      buffer = new Uint8Array(0);
      used = start = 0;
      data = [];
      return f ? [f] : [];
    }
  });
}

// src/integrations/esphome/events.ts
var eventOptionKeys = [
  "url",
  "targetUserId",
  "connectionId",
  "allowInsecureLocal",
  "authorization",
  "fetch",
  "signal",
  "clock",
  "operationTimeoutMs",
  "closeTimeoutMs",
  "includeLogs",
  "includeUnknownEvents",
  "maxFrameBytes",
  "maxChunkBytes",
  "maxCacheBytes",
  "maxPendingEvents",
  "maxPendingBytes",
  "idleTimeoutMs"
];
async function connectEsphomeEvents(entities, input, callbacks = {}) {
  const selected = selectors(entities), o = fields(input, eventOptionKeys), hooks = fields(callbacks, [
    "filter",
    "push",
    "fail"
  ]);
  for (const v of Object.values(hooks))
    if (v !== void 0 && typeof v !== "function") throw new E3("input");
  for (const k of ["allowInsecureLocal", "includeLogs", "includeUnknownEvents"])
    if (o[k] !== void 0 && typeof o[k] !== "boolean") throw new E3("input");
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal) || o.fetch !== void 0 && typeof o.fetch !== "function" || o.clock !== void 0 && typeof o.clock !== "function")
    throw new E3("input");
  const auth = o.authorization;
  if (auth !== void 0 && typeof auth !== "function") text(auth, 16384);
  const url = baseUrl(o.url, o.allowInsecureLocal) + "/events", source = createSource({
    targetUserId: text(o.targetUserId),
    connectionId: text(o.connectionId),
    deviceId: "esphome-web",
    transport: "sse"
  }), nativeFetch = o.fetch ?? globalThis.fetch, clock = o.clock ?? Date.now, operation = integer(o.operationTimeoutMs ?? 1e4, 1, 6e4), closeTimeout = integer(o.closeTimeoutMs ?? 2e3, 1, 1e4), frameLimit = integer(o.maxFrameBytes ?? 65536, 128, 1048576), chunkLimit = integer(o.maxChunkBytes ?? 1048576, 128, 8388608), cacheLimit = integer(o.maxCacheBytes ?? 4194304, 1024, 67108864), pendingLimit = integer(o.maxPendingEvents ?? 4, 1, 64), pendingBytesLimit = integer(o.maxPendingBytes ?? 1048576, 1024, 67108864), idle = integer(o.idleTimeoutMs ?? 45e3, 0, 3e5), life = o.signal;
  if (typeof nativeFetch !== "function") throw new E3("input");
  if (life?.aborted) throw new E3("closed");
  const byId = /* @__PURE__ */ new Map();
  for (const [key, spec] of Object.entries(selected)) {
    const id = esphomeWebEntityId(spec);
    byId.set(id, [...byId.get(id) ?? [], key]);
  }
  const controller = new AbortController(), decoder = createEsphomeSseDecoder(frameLimit), latest = /* @__PURE__ */ new Map(), metadata = /* @__PURE__ */ new Map(), groups = /* @__PURE__ */ new Map();
  let config, ping, response, reader, closed = false, live = false, closing, closeResult, workDone = false, cacheBytes = 0, pushing = 0, pushingBytes = 0, lastActivity = performance.now(), idleTimer;
  const counts = {
    bytesReceived: 0,
    eventsReceived: 0,
    selectedStates: 0,
    ignoredStates: 0,
    ignoredLogs: 0,
    unknownEvents: 0
  };
  let readyResolve, readyReject, workResolve;
  const ready = new Promise((r, j) => {
    readyResolve = r;
    readyReject = j;
  }), done = new Promise((r) => workResolve = r);
  void ready.catch(() => {
  });
  const waiters = /* @__PURE__ */ new Set();
  function close() {
    if (closing) return closing;
    closed = true;
    let resolve;
    closing = new Promise((r) => resolve = r);
    clearTimeout(startupTimer);
    clearTimeout(idleTimer);
    life?.removeEventListener("abort", aborted);
    readyReject(new E3("closed"));
    for (const w of waiters) {
      w.cleanup();
      w.reject(new E3("closed"));
    }
    waiters.clear();
    latest.clear();
    metadata.clear();
    groups.clear();
    config = void 0;
    ping = void 0;
    cacheBytes = 0;
    controller.abort();
    const cancel = reader ? Promise.resolve().then(() => reader.cancel()).catch(() => {
    }) : Promise.resolve();
    void (async () => {
      let timer;
      let settled = false;
      await Promise.race([
        Promise.allSettled([done, cancel]).then(() => {
          settled = true;
        }),
        new Promise((r) => {
          timer = setTimeout(r, closeTimeout);
        })
      ]);
      clearTimeout(timer);
      closeResult = Object.freeze({
        forced: !settled,
        pendingRequests: settled ? 0 : 1
      });
      resolve(closeResult);
    })();
    return closing;
  }
  function fail(error) {
    if (closed) return;
    readyReject(error);
    try {
      hooks.fail?.(error);
    } catch {
    }
    void close();
  }
  function aborted() {
    fail(new E3("closed"));
  }
  life?.addEventListener("abort", aborted, { once: true });
  const startupTimer = setTimeout(() => fail(new E3("deadline")), operation);
  if (life?.aborted) aborted();
  function idleCheck() {
    if (closed || !idle) return;
    const remaining = idle - (performance.now() - lastActivity);
    if (remaining <= 0) {
      fail(new E3("deadline"));
      return;
    }
    idleTimer = setTimeout(idleCheck, remaining);
  }
  function emit(event) {
    if (!live || !hooks.push || closed) return;
    if (hooks.filter) {
      const accept = hooks.filter(event);
      if (typeof accept !== "boolean") throw new E3("input");
      if (!accept) return;
    }
    const size = event.raw.retainedBytes;
    if (pushing >= pendingLimit || pushingBytes + size > pendingBytesLimit)
      throw new E3("capacity");
    const result = hooks.push(event);
    if (result && typeof result.then === "function") {
      pushing++;
      pushingBytes += size;
      void Promise.resolve(result).then(
        () => {
          pushing--;
          pushingBytes -= size;
        },
        () => {
          pushing--;
          pushingBytes -= size;
          fail(new E3("capacity"));
        }
      );
    }
  }
  function measure() {
    const raw = /* @__PURE__ */ new Set();
    let n = 1024;
    for (const x of [
      config,
      ping,
      ...latest.values(),
      ...metadata.values(),
      ...groups.values()
    ])
      if (x) {
        raw.add(x.raw);
        n += 512;
      }
    for (const f of raw) n += f.retainedBytes;
    if (n > cacheLimit) throw new E3("capacity");
    cacheBytes = n;
  }
  function handle(frame) {
    if (closed) return;
    counts.eventsReceived++;
    lastActivity = performance.now();
    const receivedTimeMs = clock();
    if (typeof receivedTimeMs !== "number" || !Number.isFinite(receivedTimeMs))
      throw new E3("input");
    const jsonFrame = () => {
      const parsed = parse(frame.data);
      return {
        value: parsed.value,
        raw: Object.freeze({
          ...frame,
          source,
          receivedTimeMs,
          message: parsed.value,
          retainedBytes: frame.retainedBytes + parsed.retainedBytes
        })
      };
    };
    if (frame.event === "state") {
      const { value, raw: raw2 } = jsonFrame();
      if (typeof value.id !== "string") throw new E3("protocol");
      const keys = byId.get(value.id);
      if (!keys) {
        counts.ignoredStates++;
        return;
      }
      for (const key of keys) validateEsphomeWebState(value, selected[key]);
      const events = [];
      for (const key of keys) {
        const event = Object.freeze({
          kind: "state",
          key,
          data: value,
          raw: raw2
        });
        latest.set(key, event);
        if (Object.hasOwn(value, "name") && Object.hasOwn(value, "domain"))
          metadata.set(key, event);
        events.push(event);
      }
      measure();
      for (const event of events) {
        counts.selectedStates++;
        for (const w of waiters)
          if (w.key === event.key) {
            w.cleanup();
            waiters.delete(w);
            w.resolve(event);
          }
        emit(event);
      }
      return;
    }
    if (frame.event === "ping") {
      const { value, raw: raw2 } = jsonFrame();
      if (typeof value.uptime !== "number" || !Number.isInteger(value.uptime) || value.uptime < 0 || value.uptime > 4294967295)
        throw new E3("protocol");
      if (Object.hasOwn(value, "title")) {
        if (typeof value.title !== "string" || typeof value.comment !== "string" || typeof value.ota !== "boolean" || typeof value.log !== "boolean" || typeof value.lang !== "string")
          throw new E3("protocol");
        config = Object.freeze({
          kind: "configuration",
          data: value,
          raw: raw2
        });
        measure();
        readyResolve();
        emit(config);
      } else {
        ping = Object.freeze({
          kind: "ping",
          data: value,
          raw: raw2
        });
        measure();
        emit(ping);
      }
      return;
    }
    if (frame.event === "sorting_group") {
      const { value, raw: raw2 } = jsonFrame();
      if (typeof value.name !== "string" || typeof value.sorting_weight !== "number")
        throw new E3("protocol");
      if (!groups.has(value.name) && groups.size >= 128)
        throw new E3("capacity");
      const event = Object.freeze({
        kind: "sorting-group",
        data: value,
        raw: raw2
      });
      groups.set(value.name, event);
      measure();
      emit(event);
      return;
    }
    const raw = Object.freeze({
      ...frame,
      source,
      receivedTimeMs,
      message: frame.data
    });
    if (frame.event === "log") {
      if (o.includeLogs !== true) {
        counts.ignoredLogs++;
        return;
      }
      emit({ kind: "log", data: frame.data, raw });
      return;
    }
    counts.unknownEvents++;
    if (o.includeUnknownEvents === true)
      emit({
        kind: "unknown",
        event: frame.event,
        data: frame.data,
        raw
      });
  }
  function snapshot() {
    if (closed || !config) throw new E3("closed");
    return Object.freeze({
      kind: "cache-replay",
      configuration: config,
      ping,
      entities: Object.freeze(Object.fromEntries(latest)),
      metadata: Object.freeze(Object.fromEntries(metadata)),
      unobservedKeys: Object.freeze(
        Object.keys(selected).filter((k) => !latest.has(k))
      ),
      sortingGroups: Object.freeze([...groups.values()]),
      events: Object.freeze([
        config,
        ...ping ? [ping] : [],
        ...groups.values(),
        ...latest.values()
      ]),
      retainedBytes: cacheBytes
    });
  }
  const work = (async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (closed) throw new E3("closed");
        let authorization;
        try {
          authorization = typeof auth === "function" ? await auth({
            url,
            method: "GET",
            ...response ? {
              challenge: response.headers.get("www-authenticate") ?? void 0
            } : {},
            signal: controller.signal
          }) : auth;
        } catch {
          throw new E3("unauthorized");
        }
        if (closed) throw new E3("closed");
        const headers = new Headers({ Accept: "text/event-stream" });
        if (authorization !== void 0)
          headers.set("Authorization", text(authorization, 16384));
        if (response) {
          try {
            await response.body?.cancel();
          } catch {
          }
          if (closed) throw new E3("closed");
        }
        response = await nativeFetch(url, {
          method: "GET",
          headers,
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer"
        });
        if (closed) throw new E3("closed");
        if (response.redirected || response.url && new URL(response.url).href !== url)
          throw new E3("protocol");
        if (attempt === 0 && response.status === 401 && typeof auth === "function" && response.headers.has("www-authenticate")) {
          const c = response.headers.get("www-authenticate");
          if (c.length > 4096 || /[\r\n]/.test(c)) throw new E3("protocol");
          continue;
        }
        break;
      }
      if (!response) throw new E3("transport");
      if (response.status !== 200) {
        const s = response.status;
        throw new E3(
          s === 401 ? "unauthorized" : s === 403 ? "forbidden" : s === 404 ? "not-found" : s === 429 ? "rate-limit" : "http",
          s
        );
      }
      if (!/^text\/event-stream(?:\s*;|$)/i.test(
        response.headers.get("content-type") ?? ""
      ) || !response.body)
        throw new E3("protocol");
      reader = response.body.getReader();
      lastActivity = performance.now();
      if (idle) idleTimer = setTimeout(idleCheck, idle);
      let empty = 0, turnBytes = 0, turnEvents = 0, reads = 0;
      for (; ; ) {
        const next = await reader.read();
        if (closed) break;
        if (next.done) {
          for (const f of decoder.finish()) handle(f);
          throw new E3("closed");
        }
        if (!(next.value instanceof Uint8Array)) throw new E3("protocol");
        if (next.value.byteLength > chunkLimit) throw new E3("capacity");
        const chunk = new Uint8Array(next.value);
        if (!chunk.length) {
          if (++empty > 128) throw new E3("capacity");
        } else empty = 0;
        counts.bytesReceived += chunk.length;
        turnBytes += chunk.length;
        for (const frame of decoder.push(chunk)) {
          handle(frame);
          if (closed) break;
          if (++turnEvents >= 64) {
            turnEvents = 0;
            await new Promise((r) => setTimeout(r, 0));
            if (closed) break;
          }
        }
        if (closed) break;
        if (turnBytes >= 65536 || ++reads >= 128) {
          turnBytes = reads = 0;
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    } catch (error) {
      fail(error instanceof E3 ? error : new E3("transport"));
    } finally {
      try {
        decoder.finish();
      } catch {
      }
      try {
        await reader?.cancel();
      } catch {
      }
      try {
        reader?.releaseLock();
      } catch {
      }
      if (response?.body && !response.body.locked)
        try {
          await response.body.cancel();
        } catch {
        }
      workDone = true;
      workResolve();
    }
  })();
  void work.catch(() => {
  });
  try {
    await ready;
    if (closed) throw new E3("closed");
    clearTimeout(startupTimer);
    live = true;
  } catch (error) {
    await close();
    throw error;
  }
  return Object.freeze({
    fetch: nativeFetch,
    response,
    entities: selected,
    source,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    configuration() {
      if (closed || !config) throw new E3("closed");
      return config;
    },
    snapshot,
    entity(key) {
      if (!Object.hasOwn(selected, key)) throw new E3("input");
      if (closed) throw new E3("closed");
      return latest.get(key);
    },
    async current(key, request) {
      if (!Object.hasOwn(selected, key)) throw new E3("input");
      const q = fields(request ?? {}, ["signal"]), signal = q.signal;
      if (signal !== void 0 && !(signal instanceof AbortSignal))
        throw new E3("input");
      if (closed) throw new E3("closed");
      if (signal?.aborted) {
        void close();
        throw new E3("closed");
      }
      const cached = latest.get(key);
      if (cached) return cached;
      if (waiters.size >= 64) throw new E3("capacity");
      return new Promise((resolve, reject) => {
        const abort = () => {
          waiter.cleanup();
          waiters.delete(waiter);
          reject(new E3("closed"));
          void close();
        }, timer = setTimeout(() => {
          waiter.cleanup();
          waiters.delete(waiter);
          reject(new E3("deadline"));
          fail(new E3("deadline"));
        }, operation), waiter = {
          key,
          resolve,
          reject,
          cleanup() {
            clearTimeout(timer);
            signal?.removeEventListener("abort", abort);
          }
        };
        waiters.add(waiter);
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) abort();
      });
    },
    stats() {
      return Object.freeze({ ...counts, cacheBytes, pendingPushes: pushing });
    },
    close
  });
}

// src/integrations/esphome/event-device.ts
import { callbackDevice } from "../../api/local.js";
import { healthAction, healthReading, healthGetters } from "../../api/index.js";
import { EsphomeWebError as E4 } from "./error.js";
function esphomeEventDevice(bindings, input) {
  const map = selectors(
    fields(
      bindings,
      Object.keys(healthGetters).filter(
        (k) => !["events", "profile", "devices"].includes(k)
      )
    )
  ), o = fields(input, [
    ...eventOptionKeys.filter((k) => k !== "signal"),
    "maxBufferedReadings",
    "maxBufferedBytes"
  ]), { maxBufferedReadings, maxBufferedBytes, ...native } = o;
  baseUrl(o.url, o.allowInsecureLocal);
  text(o.targetUserId);
  text(o.connectionId);
  let callbacks, activeSelect, connection, lastCloseResult;
  const route = (select) => ({
    select,
    start(c) {
      activeSelect = select;
      void callbacks.push(c.snapshot()).catch(() => {
      });
    },
    stop() {
      activeSelect = void 0;
    }
  }), routes = {
    events: route((r) => r.kind === "cache-replay" ? r.events : [r]),
    profile: route((_r, c) => c.snapshot())
  };
  for (const key of Object.keys(map))
    routes[key] = route((r) => {
      const state = r.kind === "cache-replay" ? r.entities[key] : r.kind === "state" && r.key === key ? r : void 0;
      return state?.data;
    });
  const base = callbackDevice({
    id: "esphome-events",
    transport: "sse",
    bufferWhileIdle: false,
    maxBufferedReadings,
    maxBufferedBytes,
    routes,
    retainedBytes: (r) => r.kind === "cache-replay" ? r.retainedBytes : r.raw.retainedBytes,
    async connect(setup, cb, signal2) {
      callbacks = cb;
      connection = void 0;
      activeSelect = void 0;
      lastCloseResult = void 0;
      const c = await connectEsphomeEvents(
        map,
        {
          ...native,
          ...setup.authorization === void 0 ? {} : { authorization: setup.authorization },
          signal: signal2
        },
        {
          filter: (r) => !!connection && !!activeSelect && activeSelect(r, connection) !== void 0,
          push: cb.push,
          fail: cb.fail
        }
      );
      connection = Object.freeze({
        ...c,
        get closed() {
          return c.closed;
        },
        get closeResult() {
          return c.closeResult;
        },
        async close() {
          const result = await c.close();
          lastCloseResult = result;
          return result;
        }
      });
      return connection;
    }
  });
  const signal = (request, c) => {
    const q = fields(request ?? {}, ["signal"]);
    if (q.signal !== void 0 && !(q.signal instanceof AbortSignal))
      throw new E4("input");
    if (c.signal.aborted) throw new E4("closed");
    return q.signal ? AbortSignal.any([c.signal, q.signal]) : c.signal;
  }, readers = {};
  for (const key of Object.keys(map))
    readers[healthGetters[key]] = async (request, c) => {
      const r = await base.api.connection().current(key, { signal: signal(request, c) });
      return healthReading(r.data, r);
    };
  const snap = (request, c) => {
    if (signal(request, c).aborted) throw new E4("closed");
    return base.api.connection().snapshot();
  };
  return Object.freeze({
    ...base,
    ...readers,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    async setup(input2, c) {
      const s = fields(input2, ["authorization", "webServerReady"]);
      if (s.webServerReady !== void 0 && typeof s.webServerReady !== "boolean")
        throw new E4("input");
      if (s.authorization !== void 0 && o.authorization !== void 0)
        throw new E4("input");
      if (s.webServerReady === false)
        return healthAction({
          kind: "native-permission",
          description: "Enable ESPHome web_server/events on the selected firmware and authorize this origin/network route. Logs require explicit includeLogs and firmware expose_log. No firmware/configuration is changed by this library."
        });
      return base.setup(s, c);
    },
    async getProfile(request, c) {
      const snapshot = snap(request, c);
      return healthReading(snapshot);
    },
    async getEvents(request, c) {
      const snapshot = snap(request, c);
      return healthReading(snapshot.events, snapshot);
    }
  });
}

// src/local/esphome/events.ts
import { EsphomeWebError } from "./error.js";
export {
  EsphomeWebError,
  connectEsphomeEvents,
  createEsphomeSseDecoder,
  esphomeEventDevice
};
