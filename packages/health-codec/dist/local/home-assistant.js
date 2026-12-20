// src/integrations/home-assistant/device.ts
import { callbackDevice } from "../api/local.js";
import { healthAction, healthGetters, healthReading } from "../api/index.js";

// src/integrations/home-assistant/types.ts
var HomeAssistantError = class extends Error {
  constructor(code) {
    super("Home Assistant " + code);
    this.code = code;
    this.name = "HomeAssistantError";
  }
  code;
};

// src/integrations/home-assistant/codec.ts
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new HomeAssistantError("protocol");
  return v;
}
function text(v, max = 512) {
  if (typeof v !== "string" || !v.trim().length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new HomeAssistantError("input");
  return v;
}
function integer(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new HomeAssistantError("input");
  return v;
}
function entityId(v) {
  const s = text(v, 255);
  if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(s))
    throw new HomeAssistantError("input");
  return s;
}
function fields(v, keys) {
  const o = object(v), out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new HomeAssistantError("input");
    out[k] = d.value;
  }
  return out;
}
function parseFrame(input, maximum) {
  if (typeof input !== "string") throw new HomeAssistantError("protocol");
  if (input.length > maximum || new TextEncoder().encode(input).length > maximum)
    throw new HomeAssistantError("capacity");
  let message;
  try {
    message = JSON.parse(input);
  } catch {
    throw new HomeAssistantError("protocol");
  }
  let nodes = 0;
  const visit = (v, depth) => {
    if (++nodes > 16384 || depth > 24) throw new HomeAssistantError("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new HomeAssistantError("protocol");
    if (v && typeof v === "object")
      for (const x of Object.values(v)) visit(x, depth + 1);
  };
  visit(message, 0);
  return {
    message: object(message),
    retainedBytes: input.length * 4 + nodes * 128 + 1024
  };
}
function cacheSize(value, limit) {
  let bytes = 0;
  const visit = (v) => {
    bytes += 128 + (typeof v === "string" ? v.length * 2 : 0);
    if (bytes > limit) throw new HomeAssistantError("capacity");
    if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        bytes += k.length * 2;
        visit(x);
      }
  };
  visit(value);
  return bytes;
}
function seconds(v) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 864e10)
    throw new HomeAssistantError("protocol");
  return v;
}
function context(v, previous) {
  if (typeof v === "string")
    return {
      id: text(v),
      parent_id: previous?.parent_id ?? null,
      user_id: previous?.user_id ?? null
    };
  const c = object(v), id = Object.hasOwn(c, "id") ? c.id : previous?.id;
  if (typeof id !== "string") throw new HomeAssistantError("protocol");
  for (const k of ["parent_id", "user_id"])
    if (Object.hasOwn(c, k) && c[k] !== null && typeof c[k] !== "string")
      throw new HomeAssistantError("protocol");
  return {
    id: text(id),
    parent_id: Object.hasOwn(c, "parent_id") ? c.parent_id : previous?.parent_id ?? null,
    user_id: Object.hasOwn(c, "user_id") ? c.user_id : previous?.user_id ?? null
  };
}
function applyHomeAssistantEntityEvent(event, selected, previous) {
  const e = object(event), next = new Map(previous), changed = /* @__PURE__ */ new Set();
  if (Object.keys(e).some((k) => !["a", "c", "r"].includes(k)))
    throw new HomeAssistantError("protocol");
  const own = (id) => {
    if (!selected.has(id) || changed.has(id))
      throw new HomeAssistantError("protocol");
    changed.add(id);
  };
  if (e.a !== void 0)
    for (const [id, raw] of Object.entries(object(e.a))) {
      own(id);
      const v = object(raw);
      if (typeof v.s !== "string") throw new HomeAssistantError("protocol");
      const lc = seconds(v.lc);
      next.set(
        id,
        Object.freeze({
          entityId: id,
          state: v.s,
          attributes: object(v.a),
          context: context(v.c),
          lastChangedSeconds: lc,
          lastUpdatedSeconds: v.lu === void 0 ? lc : seconds(v.lu)
        })
      );
    }
  if (e.c !== void 0)
    for (const [id, raw] of Object.entries(object(e.c))) {
      own(id);
      const old = next.get(id);
      if (!old) throw new HomeAssistantError("protocol");
      const d = object(raw), plus = d["+"] === void 0 ? {} : object(d["+"]), minus = d["-"] === void 0 ? {} : object(d["-"]);
      if (Object.keys(d).some((k) => k !== "+" && k !== "-") || Object.keys(plus).some(
        (k) => !["s", "a", "c", "lc", "lu"].includes(k)
      ) || Object.keys(minus).some((k) => k !== "a"))
        throw new HomeAssistantError("protocol");
      const attributes = Object.assign(
        /* @__PURE__ */ Object.create(null),
        old.attributes
      );
      if (plus.a !== void 0) Object.assign(attributes, object(plus.a));
      if (minus.a !== void 0) {
        if (!Array.isArray(minus.a) || minus.a.length > 4096)
          throw new HomeAssistantError("protocol");
        for (const k of minus.a) {
          if (typeof k !== "string") throw new HomeAssistantError("protocol");
          delete attributes[k];
        }
      }
      if (plus.s !== void 0 && typeof plus.s !== "string")
        throw new HomeAssistantError("protocol");
      const lc = plus.lc === void 0 ? old.lastChangedSeconds : seconds(plus.lc), lu = plus.lu === void 0 ? plus.lc === void 0 ? old.lastUpdatedSeconds : lc : seconds(plus.lu);
      next.set(
        id,
        Object.freeze({
          entityId: id,
          state: plus.s === void 0 ? old.state : plus.s,
          attributes,
          context: plus.c === void 0 ? old.context : context(plus.c, old.context),
          lastChangedSeconds: lc,
          lastUpdatedSeconds: lu
        })
      );
    }
  if (e.r !== void 0) {
    if (!Array.isArray(e.r) || e.r.length > selected.size)
      throw new HomeAssistantError("protocol");
    for (const id of e.r) {
      if (typeof id !== "string") throw new HomeAssistantError("protocol");
      own(id);
      next.delete(id);
    }
  }
  return { next, changed };
}
function homeAssistantValue(observation) {
  const s = observation.entity, state = s?.state ?? null, status = observation.status === "present" ? state === "unavailable" ? "unavailable" : state === "unknown" ? "unknown" : "available" : observation.status;
  let value;
  if (status === "available" && typeof state === "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(state)) {
    const n = Number(state);
    if (Number.isFinite(n)) value = n;
  }
  const unit = s?.attributes.unit_of_measurement;
  if (unit !== void 0 && typeof unit !== "string")
    throw new HomeAssistantError("protocol");
  return {
    entityId: observation.entityId,
    state,
    status,
    value,
    unit,
    attributes: s?.attributes ?? /* @__PURE__ */ Object.create(null),
    lastChangedSeconds: s?.lastChangedSeconds,
    lastUpdatedSeconds: s?.lastUpdatedSeconds
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/home-assistant/client.ts
function homeAssistantUrl(input, allowInsecureLocal = false) {
  let u;
  try {
    u = new URL(text(input, 2048));
  } catch {
    throw new HomeAssistantError("input");
  }
  if (u.username || u.password || u.search || u.hash || !["https:", "wss:", "http:", "ws:"].includes(u.protocol))
    throw new HomeAssistantError("input");
  const local = u.hostname === "localhost" || u.hostname.endsWith(".local") || /^127\./.test(u.hostname) || u.hostname === "[::1]" || /^10\./.test(u.hostname) || /^192\.168\./.test(u.hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname) || /^\[f[cd][\da-f:]+\]$/i.test(u.hostname);
  if (["http:", "ws:"].includes(u.protocol) && (!allowInsecureLocal || !local))
    throw new HomeAssistantError("input");
  u.protocol = ["http:", "ws:"].includes(u.protocol) ? "ws:" : "wss:";
  const p = u.pathname.replace(/\/$/, "");
  u.pathname = p.endsWith("/api/websocket") ? p : p + "/api/websocket";
  return u.href;
}
function homeAssistantOptions(input) {
  const o = fields(input, [
    "url",
    "accessToken",
    "targetUserId",
    "connectionId",
    "entityIds",
    "allowInsecureLocal",
    "expectedUserId",
    "socketFactory",
    "signal",
    "clock",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "maxMessageBytes",
    "maxCacheBytes",
    "maxPendingRequests",
    "maxPendingBatches"
  ]);
  if (o.allowInsecureLocal !== void 0 && typeof o.allowInsecureLocal !== "boolean" || o.socketFactory !== void 0 && typeof o.socketFactory !== "function" || o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new HomeAssistantError("input");
  if (typeof o.accessToken !== "function") text(o.accessToken, 8192);
  text(o.targetUserId);
  text(o.connectionId);
  if (o.expectedUserId !== void 0) text(o.expectedUserId);
  if (!Array.isArray(o.entityIds) || !o.entityIds.length || o.entityIds.length > 256)
    throw new HomeAssistantError("input");
  const ids = o.entityIds.map(entityId);
  if (new Set(ids).size !== ids.length) throw new HomeAssistantError("input");
  return Object.freeze({
    ...o,
    url: homeAssistantUrl(o.url, o.allowInsecureLocal),
    entityIds: Object.freeze(ids),
    operationTimeoutMs: integer(o.operationTimeoutMs ?? 1e4, 1, 6e4),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 2e3, 1, 1e4),
    maxMessageBytes: integer(o.maxMessageBytes ?? 1048576, 1024, 16777216),
    maxCacheBytes: integer(o.maxCacheBytes ?? 8388608, 1024, 67108864),
    maxPendingRequests: integer(o.maxPendingRequests ?? 8, 1, 64),
    maxPendingBatches: integer(o.maxPendingBatches ?? 4, 1, 64)
  });
}
async function connectHomeAssistant(input, hooks = {}) {
  const callbacks = fields(hooks, ["filter", "push", "fail"]);
  for (const value of Object.values(callbacks))
    if (value !== void 0 && typeof value !== "function")
      throw new HomeAssistantError("input");
  hooks = Object.freeze(callbacks);
  const o = homeAssistantOptions(input), timeout = o.operationTimeoutMs, closeTimeout = o.closeTimeoutMs, selected = new Set(o.entityIds), clock = o.clock ?? Date.now;
  if (o.signal?.aborted) throw new HomeAssistantError("closed");
  let token;
  token = await new Promise((resolve, reject) => {
    const done = (error, value) => {
      clearTimeout(timer);
      o.signal?.removeEventListener("abort", abort);
      error ? reject(error) : resolve(value);
    }, abort = () => done(new HomeAssistantError("closed")), timer = setTimeout(
      () => done(new HomeAssistantError("deadline")),
      timeout
    );
    o.signal?.addEventListener("abort", abort, { once: true });
    Promise.resolve().then(
      () => typeof o.accessToken === "function" ? o.accessToken() : o.accessToken
    ).then(
      (v) => {
        try {
          done(void 0, text(v, 8192));
        } catch {
          done(new HomeAssistantError("input"));
        }
      },
      () => done(new HomeAssistantError("unauthorized"))
    );
  });
  if (o.signal?.aborted) throw new HomeAssistantError("closed");
  let socket;
  try {
    socket = o.socketFactory ? o.socketFactory(o.url) : new WebSocket(o.url);
  } catch {
    throw new HomeAssistantError("transport");
  }
  if (!socket || ["send", "close", "addEventListener", "removeEventListener"].some(
    (k) => typeof socket[k] !== "function"
  ))
    throw new HomeAssistantError("input");
  const source = createSource({
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    deviceId: "home-assistant",
    transport: "websocket"
  }), pending = /* @__PURE__ */ new Map();
  let sequence = 0, subscription = 0, phase = "auth-required", version = "", closing = false, closed = false, initial = false, subscribed = false, live = false, closeResult, closePromise, finishClose, unsubscribe = 0, unsubscribed = false, cacheBytes = 0;
  let entities = /* @__PURE__ */ new Map(), observations = /* @__PURE__ */ new Map(), pushing = 0, pushingBytes = 0;
  let readyResolve, readyReject;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  void ready.catch(() => {
  });
  const startupTimer = setTimeout(
    () => fatal(new HomeAssistantError("deadline")),
    timeout
  );
  const clearPending = (error) => {
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    pending.clear();
  };
  function send(message2) {
    if (socket.readyState !== 1) throw new HomeAssistantError("transport");
    if ((socket.bufferedAmount ?? 0) > o.maxMessageBytes)
      throw new HomeAssistantError("capacity");
    try {
      socket.send(JSON.stringify(message2));
    } catch {
      throw new HomeAssistantError("transport");
    }
  }
  function request(type, data = {}, pong = false) {
    if (closed || closing || phase !== "commands")
      return Promise.reject(new HomeAssistantError("closed"));
    if (pending.size >= o.maxPendingRequests)
      return Promise.reject(new HomeAssistantError("capacity"));
    const id = ++sequence;
    if (!Number.isSafeInteger(id))
      return Promise.reject(new HomeAssistantError("capacity"));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        const e = new HomeAssistantError("deadline");
        reject(e);
        fatal(e);
      }, timeout);
      pending.set(id, { resolve, reject, timer, pong });
      try {
        send({ id, type, ...data });
      } catch (error) {
        clearTimeout(timer);
        pending.delete(id);
        reject(error);
        fatal(error);
      }
    });
  }
  function detach() {
    socket.removeEventListener("message", message);
    socket.removeEventListener("close", ended);
    socket.removeEventListener("error", errored);
    o.signal?.removeEventListener("abort", aborted);
  }
  function close() {
    if (closePromise) return closePromise;
    closing = true;
    clearTimeout(startupTimer);
    clearPending(new HomeAssistantError("closed"));
    readyReject(new HomeAssistantError("closed"));
    closePromise = new Promise((resolve) => {
      let completed = false;
      const timer = setTimeout(() => {
        try {
          socket.close(1e3);
        } catch {
        }
        finish(socket.readyState === 3);
      }, closeTimeout);
      const finish = (socketClosed) => {
        if (completed) return;
        completed = true;
        clearTimeout(timer);
        closed = true;
        detach();
        entities.clear();
        observations.clear();
        cacheBytes = 0;
        closeResult = Object.freeze({
          forced: !socketClosed,
          socketClosed,
          unsubscribeAcknowledged: unsubscribed
        });
        resolve(closeResult);
      };
      finishClose = finish;
      const shut = () => {
        try {
          socket.close(1e3);
        } catch {
        }
        if (socket.readyState === 3) finish(true);
      };
      if (socket.readyState === 3) {
        finish(true);
        return;
      }
      if (subscription && socket.readyState === 1) {
        unsubscribe = ++sequence;
        try {
          send({ id: unsubscribe, type: "unsubscribe_events", subscription });
        } catch {
          shut();
        }
      } else shut();
    });
    return closePromise;
  }
  function fatal(e) {
    if (closing || closed) return;
    readyReject(e);
    try {
      hooks.fail?.(e);
    } catch {
    }
    void close();
  }
  function ended() {
    if (!closing) fatal(new HomeAssistantError("closed"));
    finishClose?.(true);
  }
  function errored() {
    fatal(new HomeAssistantError("transport"));
  }
  function aborted() {
    fatal(new HomeAssistantError("closed"));
  }
  function snapshot() {
    if (closed || closing || !initial) throw new HomeAssistantError("closed");
    return Object.freeze({
      kind: "cache-replay",
      source,
      observations: Object.freeze([...observations.values()]),
      retainedBytes: cacheBytes
    });
  }
  async function authenticated() {
    try {
      if (o.expectedUserId && object(await request("auth/current_user")).id !== o.expectedUserId)
        throw new HomeAssistantError("forbidden");
      subscription = sequence + 1;
      await request("subscribe_entities", { entity_ids: [...selected] });
      subscribed = true;
      if (initial) readyResolve();
    } catch (error) {
      fatal(
        error instanceof HomeAssistantError ? error : new HomeAssistantError("protocol")
      );
    }
  }
  function message(event) {
    if (closed) return;
    try {
      const parsed = parseFrame(event.data, o.maxMessageBytes), m = parsed.message;
      if (closing) {
        if (m.id === unsubscribe && m.type === "result") {
          unsubscribed = m.success === true;
          try {
            socket.close(1e3);
          } catch {
          }
          if (socket.readyState === 3) finishClose?.(true);
        }
        return;
      }
      if (phase === "auth-required") {
        if (m.type !== "auth_required" || typeof m.ha_version !== "string")
          throw new HomeAssistantError("protocol");
        version = m.ha_version;
        phase = "auth-result";
        send({ type: "auth", access_token: token });
        token = "";
        return;
      }
      if (phase === "auth-result") {
        if (m.type === "auth_invalid")
          throw new HomeAssistantError("unauthorized");
        if (m.type !== "auth_ok" || typeof m.ha_version !== "string")
          throw new HomeAssistantError("protocol");
        version = m.ha_version;
        phase = "commands";
        void authenticated();
        return;
      }
      if (m.type === "result" || m.type === "pong") {
        const p = pending.get(m.id);
        if (!p) return;
        if (m.type === "pong" !== p.pong)
          throw new HomeAssistantError("protocol");
        pending.delete(m.id);
        clearTimeout(p.timer);
        if (m.type === "result" && m.success !== true) {
          const code = m.error && typeof m.error === "object" && !Array.isArray(m.error) ? m.error.code : void 0;
          p.reject(
            new HomeAssistantError(
              code === "unauthorized" ? "forbidden" : "protocol"
            )
          );
          return;
        }
        p.resolve(m.result);
        return;
      }
      if (m.type !== "event" || m.id !== subscription)
        throw new HomeAssistantError("protocol");
      const update = applyHomeAssistantEntityEvent(
        m.event,
        selected,
        entities
      ), now = clock();
      if (typeof now !== "number" || !Number.isFinite(now))
        throw new HomeAssistantError("input");
      const frame = Object.freeze({
        text: event.data,
        message: m,
        retainedBytes: parsed.retainedBytes
      }), next = new Map(observations), changed = initial ? [...update.changed] : [...selected];
      for (const id of changed) {
        const entity = update.next.get(id) ?? null;
        next.set(
          id,
          Object.freeze({
            entityId: id,
            status: entity ? "present" : initial ? "removed" : "not-present",
            entity,
            receivedTimeMs: now,
            frame
          })
        );
      }
      const frames = /* @__PURE__ */ new Set();
      let bytes = 0;
      for (const observation of next.values()) {
        frames.add(observation.frame);
        bytes += cacheSize(observation.entity, o.maxCacheBytes - bytes) + 1024;
      }
      for (const f of frames) bytes += f.retainedBytes;
      if (bytes > o.maxCacheBytes) throw new HomeAssistantError("capacity");
      const batch = Object.freeze({
        kind: initial ? "update" : "initial",
        source,
        observations: Object.freeze(changed.map((id) => next.get(id))),
        retainedBytes: bytes
      });
      entities = update.next;
      observations = next;
      cacheBytes = bytes;
      if (!initial) {
        initial = true;
        if (subscribed) readyResolve();
      } else if (live && hooks.push) {
        if (hooks.filter) {
          const accept = hooks.filter(batch);
          if (typeof accept !== "boolean")
            throw new HomeAssistantError("input");
          if (!accept) return;
        }
        if (pushing >= o.maxPendingBatches || pushingBytes + bytes > o.maxCacheBytes)
          throw new HomeAssistantError("capacity");
        const result = hooks.push(batch);
        if (result && typeof result.then === "function") {
          pushing++;
          pushingBytes += bytes;
          void Promise.resolve(result).then(
            () => {
              pushing--;
              pushingBytes -= bytes;
            },
            () => {
              pushing--;
              pushingBytes -= bytes;
              fatal(new HomeAssistantError("capacity"));
            }
          );
        }
      }
    } catch (error) {
      fatal(
        error instanceof HomeAssistantError ? error : new HomeAssistantError("protocol")
      );
    }
  }
  socket.addEventListener("message", message);
  socket.addEventListener("close", ended);
  socket.addEventListener("error", errored);
  o.signal?.addEventListener("abort", aborted, { once: true });
  if (o.signal?.aborted) aborted();
  try {
    await ready;
    clearTimeout(startupTimer);
    if (closing) throw new HomeAssistantError("closed");
    live = true;
  } catch (error) {
    const result = await close(), e = error instanceof HomeAssistantError ? error : new HomeAssistantError("transport");
    Object.defineProperty(e, "closeResult", { value: result });
    throw e;
  }
  const validate = (value, test) => {
    if (!test(value)) throw new HomeAssistantError("protocol");
    return value;
  };
  return Object.freeze({
    socket,
    get closed() {
      return closing || closed;
    },
    get serverVersion() {
      return version;
    },
    source,
    get closeResult() {
      return closeResult;
    },
    snapshot,
    entity(id) {
      entityId(id);
      if (!selected.has(id)) throw new HomeAssistantError("input");
      if (closing || closed) throw new HomeAssistantError("closed");
      return observations.get(id);
    },
    async currentUser() {
      return validate(
        await request("auth/current_user"),
        (v) => !!v && typeof v.id === "string" && (v.name === null || typeof v.name === "string") && typeof v.is_owner === "boolean" && typeof v.is_admin === "boolean" && Array.isArray(v.credentials) && v.credentials.every(
          (c) => c && typeof c.auth_provider_type === "string" && (c.auth_provider_id === null || typeof c.auth_provider_id === "string")
        ) && Array.isArray(v.mfa_modules) && v.mfa_modules.every(
          (m) => m && typeof m.id === "string" && typeof m.name === "string" && typeof m.enabled === "boolean"
        )
      );
    },
    async getConfig() {
      return validate(
        await request("get_config"),
        (v) => !!v && typeof v.version === "string" && typeof v.time_zone === "string" && !!object(v.unit_system) && Object.values(v.unit_system).every((x) => typeof x === "string") && Array.isArray(v.components) && v.components.every((x) => typeof x === "string") && ["state", "location_name"].every(
          (k) => v[k] === void 0 || typeof v[k] === "string"
        ) && ["latitude", "longitude", "elevation"].every(
          (k) => v[k] === void 0 || typeof v[k] === "number"
        )
      );
    },
    async getStates() {
      return validate(
        await request("get_states"),
        (v) => Array.isArray(v) && v.every(
          (s) => s && typeof s.entity_id === "string" && typeof s.state === "string" && !!object(s.attributes) && typeof s.last_changed === "string" && typeof s.last_updated === "string" && (s.last_reported === void 0 || typeof s.last_reported === "string") && s.context && typeof s.context.id === "string" && ["parent_id", "user_id"].every(
            (k) => s.context[k] === null || typeof s.context[k] === "string"
          )
        )
      );
    },
    async getServices() {
      const value = object(await request("get_services"));
      for (const domain of Object.values(value))
        for (const service of Object.values(object(domain))) {
          const s = object(service);
          for (const k of ["name", "description"])
            if (s[k] !== void 0 && typeof s[k] !== "string")
              throw new HomeAssistantError("protocol");
          if (s.fields !== void 0)
            for (const field of Object.values(object(s.fields))) {
              const f = object(field);
              if (f.required !== void 0 && typeof f.required !== "boolean" || ["name", "description"].some(
                (k) => f[k] !== void 0 && typeof f[k] !== "string"
              ))
                throw new HomeAssistantError("protocol");
            }
          if (s.response !== void 0) {
            const r = object(s.response);
            if (r.optional !== void 0 && typeof r.optional !== "boolean")
              throw new HomeAssistantError("protocol");
          }
        }
      return value;
    },
    async ping() {
      await request("ping", {}, true);
    },
    close
  });
}

// src/integrations/home-assistant/device.ts
function homeAssistantDevice(bindings, input) {
  const map = fields(
    bindings,
    Object.keys(healthGetters).filter(
      (k) => !["profile", "events", "devices"].includes(k)
    )
  ), names = Object.keys(map);
  if (!names.length) throw new HomeAssistantError("input");
  for (const v of Object.values(map)) entityId(v);
  const o = fields(input, [
    "url",
    "accessToken",
    "targetUserId",
    "connectionId",
    "allowInsecureLocal",
    "expectedUserId",
    "socketFactory",
    "clock",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "maxMessageBytes",
    "maxCacheBytes",
    "maxPendingRequests",
    "maxPendingBatches",
    "maxBufferedReadings",
    "maxBufferedBytes"
  ]), entityIds = [...new Set(Object.values(map))];
  const { maxBufferedReadings, maxBufferedBytes, ...native } = o;
  const checked = homeAssistantOptions({
    ...native,
    entityIds,
    accessToken: o.accessToken ?? "setup-required"
  });
  let callbacks, lastCloseResult, activeSelect;
  const route = (select) => ({
    select,
    start(connection2) {
      activeSelect = select;
      void callbacks.push(connection2.snapshot()).catch(() => {
      });
    },
    stop() {
      activeSelect = void 0;
    }
  });
  const routes = {
    profile: route((b) => b),
    events: route((b) => b)
  };
  for (const [metric, id] of Object.entries(map))
    routes[metric] = route((b) => {
      const obs = b.observations.find((v) => v.entityId === id);
      return obs ? homeAssistantValue(obs) : void 0;
    });
  const base = callbackDevice({
    id: "home-assistant",
    transport: "websocket",
    bufferWhileIdle: false,
    maxBufferedReadings,
    maxBufferedBytes,
    routes,
    retainedBytes: (b) => b.retainedBytes,
    async connect(setup, cb, signal) {
      callbacks = cb;
      activeSelect = void 0;
      lastCloseResult = void 0;
      try {
        const c = await connectHomeAssistant(
          {
            ...checked,
            accessToken: o.accessToken === void 0 ? setup.accessToken : checked.accessToken,
            signal
          },
          {
            filter: (b) => !!activeSelect && activeSelect(b) !== void 0,
            push: cb.push,
            fail: cb.fail
          }
        );
        return Object.freeze({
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
      } catch (error) {
        if (error instanceof HomeAssistantError)
          lastCloseResult = error.closeResult;
        throw error;
      }
    }
  });
  const cached = {};
  function connection(request) {
    fields(request ?? {}, ["signal"]);
    if (request?.signal?.aborted) throw new HomeAssistantError("closed");
    return base.api.connection();
  }
  for (const [metric, id] of Object.entries(map))
    cached[healthGetters[metric]] = async (request) => {
      const obs = connection(request).entity(id);
      return healthReading(homeAssistantValue(obs), obs);
    };
  const cache = async (request) => {
    const batch = connection(request).snapshot();
    return healthReading(batch);
  };
  return Object.freeze({
    ...base,
    ...cached,
    getProfile: cache,
    getEvents: cache,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    async setup(setup, context2) {
      const s = fields(setup, ["accessToken"]);
      if (s.accessToken !== void 0 && o.accessToken !== void 0)
        throw new HomeAssistantError("input");
      if (o.accessToken === void 0 && s.accessToken === void 0)
        return healthAction({
          kind: "token",
          description: "Supply a Home Assistant long-lived access token or a host-owned token provider for this selected server. The host owns login,refresh and user consent."
        });
      return base.setup(
        s,
        context2
      );
    }
  });
}
export {
  HomeAssistantError,
  applyHomeAssistantEntityEvent,
  connectHomeAssistant,
  homeAssistantDevice,
  homeAssistantUrl,
  homeAssistantValue
};
