// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/esphome/web-client.ts
import { EsphomeWebError as E2 } from "./error.js";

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

// src/integrations/esphome/web-client.ts
var webOptionKeys = [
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
  "maxResponseBytes",
  "maxPendingRequests"
];
function esphomeWebBasicAuthorization(username, password) {
  const u = text(username, 512);
  if (u.includes(":") || typeof password !== "string" || password.length > 8192)
    throw new E2("input");
  const bytes = new TextEncoder().encode(u + ":" + password);
  return "Basic " + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
}
function createEsphomeWebClient(entities, input) {
  const selected = selectors(entities), o = fields(input, webOptionKeys), auth = o.authorization;
  if (o.allowInsecureLocal !== void 0 && typeof o.allowInsecureLocal !== "boolean" || o.fetch !== void 0 && typeof o.fetch !== "function" || o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new E2("input");
  if (auth !== void 0 && typeof auth !== "function") text(auth, 16384);
  const base = baseUrl(o.url, o.allowInsecureLocal), source = createSource({
    targetUserId: text(o.targetUserId),
    connectionId: text(o.connectionId),
    deviceId: "esphome-web",
    transport: "http"
  }), nativeFetch = o.fetch ?? globalThis.fetch, clock = o.clock ?? Date.now, timeout = integer(o.operationTimeoutMs ?? 1e4, 1, 6e4), closeTimeout = integer(o.closeTimeoutMs ?? 2e3, 1, 1e4), maximum = integer(o.maxResponseBytes ?? 262144, 1024, 4194304), capacity = integer(o.maxPendingRequests ?? 2, 1, 16), life = o.signal;
  if (typeof nativeFetch !== "function") throw new E2("input");
  let closed = false, closing, closeResult;
  const jobs = /* @__PURE__ */ new Set();
  function close() {
    if (closing) return closing;
    closed = true;
    let resolve;
    closing = new Promise((r) => resolve = r);
    life?.removeEventListener("abort", abortLifetime);
    for (const j of jobs) j.abort();
    void (async () => {
      let timer;
      await Promise.race([
        Promise.allSettled([...jobs].map((j) => j.done)),
        new Promise((r) => {
          timer = setTimeout(r, closeTimeout);
        })
      ]);
      clearTimeout(timer);
      closeResult = Object.freeze({
        forced: jobs.size > 0,
        pendingRequests: jobs.size
      });
      resolve(closeResult);
    })();
    return closing;
  }
  function abortLifetime() {
    void close();
  }
  life?.addEventListener("abort", abortLifetime, { once: true });
  if (life?.aborted) void close();
  const requestOptions = (input2) => {
    const q = fields(input2 ?? {}, ["detail", "signal"]);
    if (q.detail !== void 0 && !["state", "all"].includes(q.detail) || q.signal !== void 0 && !(q.signal instanceof AbortSignal))
      throw new E2("input");
    return q;
  };
  function getEntity(key, input2) {
    if (typeof key !== "string" || !Object.hasOwn(selected, key))
      throw new E2("input");
    const q = requestOptions(input2);
    if (closed || q.signal?.aborted) return Promise.reject(new E2("closed"));
    if (jobs.size >= capacity) return Promise.reject(new E2("capacity"));
    const spec = selected[key], url = new URL(
      base + "/" + [
        spec.domain,
        ...spec.device === void 0 ? [] : [spec.device],
        spec.name
      ].map(encodeURIComponent).join("/")
    );
    if (q.detail !== "state") url.searchParams.set("detail", "all");
    const controller = new AbortController(), deadline = performance.now() + timeout;
    let reject, finish, settled = false;
    const interrupted = new Promise((_, r) => reject = r), done = new Promise((r) => finish = r), job = {
      abort() {
        controller.abort();
        reject(new E2("closed"));
      },
      done
    };
    jobs.add(job);
    const expire = () => {
      reject(new E2("deadline"));
      controller.abort();
      void close();
    }, abort = () => {
      job.abort();
      void close();
    }, timer = setTimeout(expire, timeout);
    q.signal?.addEventListener("abort", abort, { once: true });
    if (q.signal?.aborted) abort();
    const work = (async () => {
      let response;
      const check = () => {
        if (closed || controller.signal.aborted) throw new E2("closed");
      };
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          check();
          let authorization;
          try {
            authorization = typeof auth === "function" ? await auth({
              url: url.href,
              method: "GET",
              ...response ? {
                challenge: response.headers.get("www-authenticate") ?? void 0
              } : {},
              signal: controller.signal
            }) : auth;
          } catch {
            throw new E2("unauthorized");
          }
          check();
          const headers = new Headers({ Accept: "application/json" });
          if (authorization !== void 0)
            headers.set("Authorization", text(authorization, 16384));
          if (response) {
            try {
              await response.body?.cancel();
            } catch {
            }
            check();
          }
          response = await nativeFetch(url.href, {
            method: "GET",
            headers,
            signal: controller.signal,
            redirect: "error",
            credentials: "omit",
            cache: "no-store",
            referrerPolicy: "no-referrer"
          });
          check();
          if (response.redirected || response.url && new URL(response.url).href !== url.href)
            throw new E2("protocol");
          if (attempt === 0 && response.status === 401 && typeof auth === "function" && response.headers.has("www-authenticate")) {
            const challenge = response.headers.get("www-authenticate");
            if (challenge.length > 4096 || /[\r\n]/.test(challenge))
              throw new E2("protocol");
            continue;
          }
          break;
        }
        if (!response) throw new E2("transport");
        if (response.status !== 200) {
          const s = response.status;
          throw new E2(
            s === 401 ? "unauthorized" : s === 403 ? "forbidden" : s === 404 ? "not-found" : s === 429 ? "rate-limit" : "http",
            s
          );
        }
        if (!/^application\/(?:[a-z0-9.+-]+\+)?json(?:\s*;|$)/i.test(
          response.headers.get("content-type") ?? ""
        ))
          throw new E2("protocol");
        const length = response.headers.get("content-length");
        if (length !== null && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length))))
          throw new E2("protocol");
        if (length !== null && Number(length) > maximum)
          throw new E2("capacity");
        let buffer = new Uint8Array(0), size = 0, reads = 0;
        const reader = response.body?.getReader();
        if (reader)
          try {
            for (; ; ) {
              const { done: done2, value } = await reader.read();
              if (done2) break;
              if (++reads > 131072) throw new E2("capacity");
              if ((reads & 255) === 0 && performance.now() >= deadline) {
                expire();
                throw new E2("deadline");
              }
              check();
              if (!(value instanceof Uint8Array)) throw new E2("protocol");
              const next = size + value.byteLength;
              if (next > maximum) throw new E2("capacity");
              if (next > buffer.length) {
                const grown = new Uint8Array(
                  Math.min(maximum, Math.max(next, buffer.length * 2, 4096))
                );
                grown.set(buffer.subarray(0, size));
                buffer = grown;
              }
              buffer.set(value, size);
              size = next;
            }
          } finally {
            try {
              await reader.cancel();
            } catch {
            }
            reader.releaseLock();
          }
        const bytes = size === buffer.length ? buffer : buffer.slice(0, size);
        let body;
        try {
          body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new E2("protocol");
        }
        const parsed = parse(body);
        validateEsphomeWebState(parsed.value, spec);
        check();
        const receivedTimeMs = clock();
        if (typeof receivedTimeMs !== "number" || !Number.isFinite(receivedTimeMs))
          throw new E2("input");
        return Object.freeze({
          data: parsed.value,
          raw: Object.freeze({
            bytes,
            text: body,
            message: parsed.value,
            source,
            receivedTimeMs,
            retainedBytes: parsed.retainedBytes + bytes.length,
            status: response.status
          })
        });
      } catch (error) {
        controller.abort();
        if (response?.body && !response.body.locked)
          try {
            await response.body.cancel();
          } catch {
          }
        throw error instanceof E2 ? error : new E2("transport");
      } finally {
        settled = true;
        clearTimeout(timer);
        q.signal?.removeEventListener("abort", abort);
        jobs.delete(job);
        finish();
      }
    })();
    return Promise.race([work, interrupted]).finally(() => {
      if (!settled) {
        clearTimeout(timer);
        q.signal?.removeEventListener("abort", abort);
      }
    });
  }
  return Object.freeze({
    fetch: nativeFetch,
    entities: selected,
    source,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    getEntity,
    async getAll(input2) {
      const q = requestOptions(input2), out = /* @__PURE__ */ Object.create(null), seen = /* @__PURE__ */ new Map();
      for (const [key, spec] of Object.entries(selected)) {
        const id = esphomeWebEntityId(spec);
        if (!seen.has(id)) seen.set(id, await getEntity(key, q));
        out[key] = seen.get(id);
      }
      return Object.freeze(out);
    },
    close
  });
}

// src/integrations/esphome/web-device.ts
import {
  healthGetters,
  healthAction,
  healthReady,
  healthReading
} from "../../api/index.js";
import { EsphomeWebError as E3 } from "./error.js";
function esphomeWebDevice(bindings, input) {
  const map = selectors(
    fields(
      bindings,
      Object.keys(healthGetters).filter(
        (k) => !["profile", "events", "devices"].includes(k)
      )
    )
  ), o = fields(
    input,
    webOptionKeys.filter((k) => k !== "signal")
  );
  baseUrl(o.url, o.allowInsecureLocal);
  text(o.targetUserId);
  text(o.connectionId);
  let current, lastCloseResult, opening = false;
  const active = (context) => {
    if (!current || current.closed || current !== context.session || context.signal.aborted)
      throw new E3("closed");
    return current.client;
  };
  const request = (input2, signal) => {
    const q = fields(input2 ?? {}, ["detail", "signal"]);
    if (q.signal !== void 0 && !(q.signal instanceof AbortSignal))
      throw new E3("input");
    return {
      ...q,
      signal: q.signal ? AbortSignal.any([signal, q.signal]) : signal
    };
  };
  const readers = {};
  for (const metric of Object.keys(map))
    readers[healthGetters[metric]] = async (q, c) => {
      const r = await active(c).getEntity(
        metric,
        request(q, c.signal)
      );
      return healthReading(r.data, r.raw);
    };
  return Object.freeze({
    id: "esphome-web",
    transport: "http",
    ...readers,
    api: Object.freeze({
      connection() {
        if (!current || current.closed) throw new E3("closed");
        return current;
      },
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    async setup(input2, context) {
      const s = fields(input2, ["authorization", "webServerReady"]);
      if (s.webServerReady !== void 0 && typeof s.webServerReady !== "boolean")
        throw new E3("input");
      if (s.webServerReady === false)
        return healthAction({
          kind: "native-permission",
          description: "Enable ESPHome web_server on the selected firmware and authorize this app origin/network route. Supply exact current entity/sub-device names;no firmware is flashed by this library. Clear webServerReady:false when ready."
        });
      if (opening || current && !current.closed) throw new E3("capacity");
      if (s.authorization !== void 0 && o.authorization !== void 0)
        throw new E3("input");
      opening = true;
      lastCloseResult = void 0;
      const life = new AbortController(), signal = AbortSignal.any([context.signal, life.signal]);
      let client;
      try {
        client = createEsphomeWebClient(map, {
          ...o,
          ...s.authorization === void 0 ? {} : { authorization: s.authorization },
          signal
        });
        const native = client, session = Object.freeze({
          client: native,
          get closed() {
            return native.closed;
          },
          async close() {
            life.abort();
            const result = await native.close();
            lastCloseResult = result;
            return result;
          }
        });
        await native.getEntity(
          Object.keys(map)[0],
          { detail: "all", signal }
        );
        if (signal.aborted) throw new E3("closed");
        current = session;
        return healthReady(session);
      } catch (error) {
        life.abort();
        if (client) lastCloseResult = await client.close();
        throw error;
      } finally {
        opening = false;
      }
    },
    async disconnect(context) {
      if (current === context.session) await current.close();
    },
    async getProfile(q, c) {
      const r = await active(c).getAll(request(q, c.signal));
      return healthReading(r);
    }
  });
}

// src/local/esphome/web.ts
import { EsphomeWebError } from "./error.js";
export {
  EsphomeWebError,
  createEsphomeWebClient,
  esphomeWebBasicAuthorization,
  esphomeWebDevice,
  esphomeWebEntityId,
  esphomeWebSchemas
};
