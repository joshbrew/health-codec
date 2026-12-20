// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/home-assistant/rest-types.ts
var HomeAssistantRestError = class extends Error {
  constructor(code, status) {
    super("Home Assistant REST " + code);
    this.code = code;
    this.status = status;
    this.name = "HomeAssistantRestError";
  }
  code;
  status;
};

// src/integrations/home-assistant/rest-validation.ts
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new HomeAssistantRestError("protocol");
  return v;
};
var text = (v, max = 2048) => {
  if (typeof v !== "string" || !v.trim() || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new HomeAssistantRestError("input");
  return v;
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new HomeAssistantRestError("input");
  return v;
};
function fields(v, keys) {
  const o = object(v), out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new HomeAssistantRestError("input");
    out[k] = d.value;
  }
  return out;
}
var entityId = (v) => {
  const s = text(v, 255);
  if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(s)) throw new HomeAssistantRestError("input");
  return s;
};
function selection(v, allowed) {
  if (!Array.isArray(v) || !v.length || v.length > 256) throw new HomeAssistantRestError("input");
  const ids = v.map(entityId);
  if (new Set(ids).size !== ids.length || allowed && ids.some((id) => !allowed.has(id)))
    throw new HomeAssistantRestError("input");
  return Object.freeze(ids);
}
function range(start, end) {
  const date = (v) => {
    const s = text(v, 128), m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,9}))?(Z|[+-](\d\d):(\d\d))$/.exec(
      s
    );
    if (!m) throw new HomeAssistantRestError("input");
    const year = +m[1], month = +m[2], days = [
      31,
      year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
      31,
      30,
      31,
      30,
      31,
      31,
      30,
      31,
      30,
      31
    ];
    if (month < 1 || month > 12 || +m[3] < 1 || +m[3] > days[month - 1] || +m[4] > 23 || +m[5] > 59 || +m[6] > 59 || +m[9] > 23 || +m[10] > 59)
      throw new HomeAssistantRestError("input");
    const whole = s.replace(/\.\d+/, ""), ms = Date.parse(whole);
    if (!Number.isFinite(ms)) throw new HomeAssistantRestError("input");
    return {
      s,
      ns: BigInt(ms) * 1000000n + BigInt((m[7] ?? "").padEnd(9, "0"))
    };
  };
  const a = date(start), b = date(end);
  if (a.ns >= b.ns || b.ns - a.ns > 31n * 86400n * 1000000000n)
    throw new HomeAssistantRestError("input");
  return { start: a.s, end: b.s };
}
function json(text2, empty = false) {
  if (empty && text2 === "") return null;
  let v;
  try {
    v = JSON.parse(text2);
  } catch {
    throw new HomeAssistantRestError("protocol");
  }
  let nodes = 0;
  const visit = (v2, d) => {
    if (++nodes > 131072 || d > 24) throw new HomeAssistantRestError("capacity");
    if (typeof v2 === "number" && !Number.isFinite(v2)) throw new HomeAssistantRestError("protocol");
    if (v2 && typeof v2 === "object")
      for (const x of Object.values(v2)) visit(x, d + 1);
  };
  visit(v, 0);
  return v;
}
function state(v, history = false) {
  const s = object(v);
  if (typeof s.state !== "string" || typeof s.last_changed !== "string")
    throw new HomeAssistantRestError("protocol");
  if (!history || s.entity_id !== void 0) {
    entityId(s.entity_id);
    object(s.attributes);
    if (typeof s.last_updated !== "string") throw new HomeAssistantRestError("protocol");
  } else if (Object.hasOwn(s, "attributes") || Object.hasOwn(s, "last_updated")) {
    throw new HomeAssistantRestError("protocol");
  }
  if (!history) {
    const c = object(s.context);
    if (typeof c.id !== "string" || ["parent_id", "user_id"].some(
      (k) => c[k] !== null && typeof c[k] !== "string"
    ) || s.last_reported !== void 0 && typeof s.last_reported !== "string")
      throw new HomeAssistantRestError("protocol");
  }
  return s;
}
function config(v) {
  const o = object(v);
  if (typeof o.version !== "string" || typeof o.time_zone !== "string" || !Array.isArray(o.components) || o.components.some((s) => typeof s !== "string") || Object.values(object(o.unit_system)).some((s) => typeof s !== "string") || ["state", "location_name"].some(
    (k) => o[k] !== void 0 && typeof o[k] !== "string"
  ) || ["latitude", "longitude", "elevation"].some(
    (k) => o[k] !== void 0 && typeof o[k] !== "number"
  ))
    throw new HomeAssistantRestError("protocol");
  return v;
}
function services(v) {
  if (!Array.isArray(v)) throw new HomeAssistantRestError("protocol");
  for (const raw of v) {
    const d = object(raw);
    if (typeof d.domain !== "string") throw new HomeAssistantRestError("protocol");
    for (const raw2 of Object.values(object(d.services))) {
      const s = object(raw2);
      if (["name", "description"].some(
        (k) => s[k] !== void 0 && typeof s[k] !== "string"
      ))
        throw new HomeAssistantRestError("protocol");
      if (s.fields !== void 0)
        for (const raw3 of Object.values(object(s.fields))) {
          const f = object(raw3);
          if (["name", "description"].some(
            (k) => f[k] !== void 0 && typeof f[k] !== "string"
          ) || f.required !== void 0 && typeof f.required !== "boolean")
            throw new HomeAssistantRestError("protocol");
        }
      if (s.response !== void 0) {
        const r = object(s.response);
        if (r.optional !== void 0 && typeof r.optional !== "boolean")
          throw new HomeAssistantRestError("protocol");
      }
    }
  }
  return v;
}

// src/integrations/home-assistant/rest-http.ts
var httpKeys = [
  "url",
  "allowInsecureLocal",
  "fetch",
  "signal",
  "clock",
  "operationTimeoutMs",
  "closeTimeoutMs",
  "maxResponseBytes",
  "maxPendingRequests"
];
function homeAssistantHttpBase(value, insecure = false) {
  let u;
  try {
    u = new URL(text(value));
  } catch {
    throw new HomeAssistantRestError("input");
  }
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || u.search || u.hash)
    throw new HomeAssistantRestError("input");
  const h = u.hostname, local = h === "localhost" || h.endsWith(".local") || h === "[::1]" || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^\[f[cd][\da-f:]+\]$/i.test(h);
  if (u.protocol === "http:" && (!insecure || !local)) throw new HomeAssistantRestError("input");
  u.pathname = u.pathname.replace(/\/$/, "").replace(/\/api$/, "").replace(/\/$/, "");
  return u.href.replace(/\/$/, "");
}
function createHomeAssistantHttp(input) {
  const o = fields(input, httpKeys);
  if (o.allowInsecureLocal !== void 0 && typeof o.allowInsecureLocal !== "boolean" || o.fetch !== void 0 && typeof o.fetch !== "function" || o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new HomeAssistantRestError("input");
  const base = homeAssistantHttpBase(
    o.url,
    o.allowInsecureLocal
  ), nativeFetch = o.fetch ?? globalThis.fetch, clock = o.clock ?? Date.now, timeout = integer(o.operationTimeoutMs ?? 1e4, 1, 6e4), closeTimeout = integer(o.closeTimeoutMs ?? 2e3, 1, 1e4), maximum = integer(o.maxResponseBytes ?? 4194304, 1024, 33554432), capacity = integer(o.maxPendingRequests ?? 4, 1, 32);
  if (typeof nativeFetch !== "function") throw new HomeAssistantRestError("input");
  let closed = false, closeResult, closing;
  const jobs = /* @__PURE__ */ new Set();
  function close() {
    if (closing) return closing;
    closed = true;
    let resolve;
    closing = new Promise((r) => {
      resolve = r;
    });
    o.signal?.removeEventListener(
      "abort",
      lifetimeAbort
    );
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
  function lifetimeAbort() {
    void close();
  }
  o.signal?.addEventListener("abort", lifetimeAbort, { once: true });
  if (o.signal?.aborted) void close();
  function request(path, validate, options = {}) {
    if (options.signal !== void 0 && !(options.signal instanceof AbortSignal))
      return Promise.reject(new HomeAssistantRestError("input"));
    if (closed || options.signal?.aborted)
      return Promise.reject(new HomeAssistantRestError("closed"));
    if (jobs.size >= capacity) return Promise.reject(new HomeAssistantRestError("capacity"));
    const controller = new AbortController(), deadline = performance.now() + timeout;
    let rejectAborted, settled = false, finish;
    const aborted = new Promise((_, reject) => {
      rejectAborted = reject;
    }), done = new Promise((r) => finish = r), job = {
      abort() {
        controller.abort();
        rejectAborted(new HomeAssistantRestError("closed"));
      },
      done
    };
    jobs.add(job);
    const abort = () => {
      job.abort();
      void close();
    }, timer = setTimeout(() => {
      controller.abort();
      rejectAborted(new HomeAssistantRestError("deadline"));
      void close();
    }, timeout);
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) abort();
    const work = (async () => {
      let response;
      try {
        const headers = new Headers({ Accept: "application/json" });
        if (options.token !== void 0) {
          let token;
          try {
            token = typeof options.token === "function" ? await options.token() : options.token;
          } catch {
            throw new HomeAssistantRestError("unauthorized");
          }
          text(token, 16384);
          headers.set("Authorization", "Bearer " + token);
        }
        if (closed || controller.signal.aborted) throw new HomeAssistantRestError("closed");
        if (options.form)
          headers.set("Content-Type", "application/x-www-form-urlencoded");
        const url = base + path;
        response = await nativeFetch(url, {
          method: options.form ? "POST" : "GET",
          headers,
          body: options.form?.toString(),
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer"
        });
        if (closed || controller.signal.aborted) throw new HomeAssistantRestError("closed");
        if (response.redirected || response.url && new URL(response.url).href !== new URL(url).href)
          throw new HomeAssistantRestError("protocol");
        if (response.status !== 200) {
          const status = response.status;
          throw new HomeAssistantRestError(
            status === 401 ? "unauthorized" : status === 403 ? "forbidden" : status === 404 ? "not-found" : status === 429 ? "rate-limit" : "http",
            status
          );
        }
        if (!options.empty && !/^application\/(?:[a-z0-9.+-]+\+)?json(?:\s*;|$)/i.test(
          response.headers.get("content-type") ?? ""
        ))
          throw new HomeAssistantRestError("protocol");
        const length = response.headers.get("content-length");
        if (length !== null && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length))))
          throw new HomeAssistantRestError("protocol");
        if (length !== null && Number(length) > maximum)
          throw new HomeAssistantRestError("capacity");
        let buffer = new Uint8Array(0), size = 0, reads = 0;
        const reader = response.body?.getReader();
        if (reader)
          try {
            for (; ; ) {
              const { done: done2, value: value2 } = await reader.read();
              if (done2) break;
              if (++reads > 131072) throw new HomeAssistantRestError("capacity");
              if ((reads & 255) === 0 && performance.now() >= deadline) {
                rejectAborted(new HomeAssistantRestError("deadline"));
                void close();
                throw new HomeAssistantRestError("deadline");
              }
              if (closed || controller.signal.aborted) throw new HomeAssistantRestError("closed");
              if (!(value2 instanceof Uint8Array)) throw new HomeAssistantRestError("protocol");
              const next = size + value2.byteLength;
              if (next > maximum) throw new HomeAssistantRestError("capacity");
              if (next > buffer.byteLength) {
                const grown = new Uint8Array(
                  Math.min(
                    maximum,
                    Math.max(next, buffer.byteLength * 2, 4096)
                  )
                );
                grown.set(buffer.subarray(0, size));
                buffer = grown;
              }
              buffer.set(value2, size);
              size = next;
            }
          } finally {
            try {
              await reader.cancel();
            } catch {
            }
            reader.releaseLock();
          }
        const bytes = size === buffer.byteLength ? buffer : buffer.slice(0, size);
        let body;
        try {
          body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new HomeAssistantRestError("protocol");
        }
        if (options.empty && body !== "") throw new HomeAssistantRestError("protocol");
        const value = json(body, options.empty);
        validate(value);
        if (closed || controller.signal.aborted) throw new HomeAssistantRestError("closed");
        const receivedTimeMs = clock();
        if (!Number.isFinite(receivedTimeMs)) throw new HomeAssistantRestError("input");
        let nodes = 0;
        const count = (v) => {
          nodes++;
          if (v && typeof v === "object")
            for (const x of Object.values(v)) count(x);
        };
        count(value);
        return Object.freeze({
          data: value,
          raw: Object.freeze({
            bytes,
            text: body,
            message: value,
            status: response.status,
            receivedTimeMs,
            retainedBytes: bytes.length + body.length * 4 + nodes * 128 + 1024
          })
        });
      } catch (error) {
        controller.abort();
        if (response?.body && !response.body.locked)
          try {
            await response.body.cancel();
          } catch {
          }
        throw error instanceof HomeAssistantRestError ? error : new HomeAssistantRestError("transport");
      } finally {
        settled = true;
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
        jobs.delete(job);
        finish();
      }
    })();
    return Promise.race([work, aborted]).finally(() => {
      if (!settled) {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
      }
    });
  }
  return Object.freeze({
    base,
    fetch: nativeFetch,
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    request,
    close
  });
}

// src/integrations/home-assistant/rest-client.ts
function createHomeAssistantRestClient(input) {
  const o = fields(input, [
    ...httpKeys,
    "accessToken",
    "targetUserId",
    "connectionId",
    "entityIds",
    "allowContextLogbook"
  ]), ids = selection(o.entityIds), allowed = new Set(ids), token = o.accessToken;
  if (typeof token !== "function") text(token, 16384);
  if (o.allowContextLogbook !== void 0 && typeof o.allowContextLogbook !== "boolean")
    throw new HomeAssistantRestError("input");
  const source = createSource({
    targetUserId: text(o.targetUserId),
    connectionId: text(o.connectionId),
    deviceId: "home-assistant",
    transport: "http"
  }), http = createHomeAssistantHttp(
    Object.fromEntries(
      httpKeys.filter((k) => o[k] !== void 0).map((k) => [k, o[k]])
    )
  );
  const read = (path, validate, input2 = {}) => {
    const q = fields(input2, ["signal"]);
    return http.request(path, validate, {
      token,
      signal: q.signal
    }).then(
      (r) => Object.freeze({
        data: r.data,
        raw: Object.freeze({ ...r.raw, source })
      })
    );
  };
  const expect = (test) => {
    if (!test) throw new HomeAssistantRestError("protocol");
  };
  return Object.freeze({
    fetch: http.fetch,
    source,
    get closed() {
      return http.closed;
    },
    get closeResult() {
      return http.closeResult;
    },
    close: http.close,
    status: (q = {}) => read("/api/", (v) => expect(typeof object(v).message === "string"), q),
    getConfig: (q = {}) => read("/api/config", config, q),
    coreState: (q = {}) => read(
      "/api/core/state",
      (v) => {
        const a = object(v), r = object(a.recorder_state);
        expect(
          typeof a.state === "string" && typeof r.migration_in_progress === "boolean" && typeof r.migration_is_live === "boolean"
        );
      },
      q
    ),
    components: (q = {}) => read(
      "/api/components",
      (v) => expect(Array.isArray(v) && v.every((x) => typeof x === "string")),
      q
    ),
    getStates: (q = {}) => read(
      "/api/states",
      (v) => {
        expect(Array.isArray(v));
        for (const row of v) state(row);
      },
      q
    ),
    getState(id, q = {}) {
      entityId(id);
      if (!allowed.has(id)) throw new HomeAssistantRestError("input");
      return read(
        "/api/states/" + encodeURIComponent(id),
        (v) => expect(state(v).entity_id === id),
        q
      );
    },
    getServices: (q = {}) => read("/api/services", services, q),
    events: (q = {}) => read(
      "/api/events",
      (v) => {
        expect(Array.isArray(v));
        for (const row of v) {
          const e = object(row);
          expect(
            typeof e.event === "string" && Number.isSafeInteger(e.listener_count) && e.listener_count >= 0
          );
        }
      },
      q
    ),
    history(query) {
      const q = fields(query, [
        "start",
        "end",
        "entityIds",
        "minimalResponse",
        "noAttributes",
        "significantChangesOnly",
        "skipInitialState",
        "signal"
      ]), r = range(q.start, q.end), selected = selection(q.entityIds ?? ids, allowed), queryIds = new Set(selected), params = new URLSearchParams({
        filter_entity_id: selected.join(","),
        end_time: r.end
      });
      for (const [k, native] of [
        ["minimalResponse", "minimal_response"],
        ["noAttributes", "no_attributes"],
        ["skipInitialState", "skip_initial_state"]
      ]) {
        if (q[k] !== void 0 && typeof q[k] !== "boolean")
          throw new HomeAssistantRestError("input");
        if (q[k] === true) params.set(native, "");
      }
      if (q.significantChangesOnly !== void 0) {
        if (typeof q.significantChangesOnly !== "boolean") throw new HomeAssistantRestError("input");
        params.set(
          "significant_changes_only",
          q.significantChangesOnly ? "1" : "0"
        );
      }
      return read(
        "/api/history/period/" + encodeURIComponent(r.start) + "?" + params,
        (v) => {
          expect(Array.isArray(v));
          const groups = /* @__PURE__ */ new Set();
          for (const group of v) {
            expect(Array.isArray(group));
            let id;
            for (const raw of group) {
              const row = state(raw, true);
              if (row.entity_id !== void 0) {
                expect(queryIds.has(row.entity_id));
                if (id === void 0) id = row.entity_id;
                else expect(id === row.entity_id);
              } else expect(q.minimalResponse === true && id !== void 0);
            }
            if (id !== void 0) {
              expect(!groups.has(id));
              groups.add(id);
            } else expect(group.length === 0);
          }
        },
        { signal: q.signal }
      );
    },
    logbook(query) {
      const q = fields(query, [
        "start",
        "end",
        "entityIds",
        "contextId",
        "signal"
      ]), r = range(q.start, q.end), params = new URLSearchParams({ end_time: r.end });
      let selected;
      if (q.contextId !== void 0) {
        if (q.entityIds !== void 0 || o.allowContextLogbook !== true)
          throw new HomeAssistantRestError("input");
        params.set("context_id", text(q.contextId, 128));
      } else {
        const chosen = selection(q.entityIds ?? ids, allowed);
        selected = new Set(chosen);
        params.set("entity", chosen.join(","));
      }
      return read(
        "/api/logbook/" + encodeURIComponent(r.start) + "?" + params,
        (v) => {
          expect(Array.isArray(v));
          for (const raw of v) {
            const row = object(raw);
            expect(typeof row.when === "string");
            for (const k of [
              "entity_id",
              "name",
              "domain",
              "state",
              "context_user_id",
              "context_entity_id",
              "context_entity_id_name",
              "context_domain",
              "context_state",
              "context_name"
            ])
              expect(
                row[k] === void 0 || row[k] === null || typeof row[k] === "string"
              );
            for (const k of [
              "icon",
              "context_event_type",
              "context_source",
              "context_service"
            ])
              expect(row[k] === void 0 || typeof row[k] === "string");
            if (row.attributes !== void 0) object(row.attributes);
            if (selected && typeof row.entity_id === "string")
              expect(selected.has(row.entity_id));
          }
        },
        { signal: q.signal }
      );
    }
  });
}

// src/integrations/home-assistant/rest-auth.ts
var clientId = (value) => {
  const s = text(value), u = (() => {
    try {
      return new URL(s);
    } catch {
      throw new HomeAssistantRestError("input");
    }
  })();
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password || u.hash || u.search)
    throw new HomeAssistantRestError("input");
  return s;
};
function createHomeAssistantAuthClient(options) {
  const http = createHomeAssistantHttp(options), token = (v, initial) => {
    const t = object(v), valid = (s) => typeof s === "string" && !!s.trim() && s.length <= 16384 && !/[\x00-\x1f\x7f]/.test(s);
    if (!valid(t.access_token) || initial && !valid(t.refresh_token) || t.token_type !== "Bearer" || typeof t.expires_in !== "number" || !Number.isSafeInteger(t.expires_in) || t.expires_in <= 0)
      throw new HomeAssistantRestError("protocol");
    if (t.ha_auth_provider !== void 0 && typeof t.ha_auth_provider !== "string")
      throw new HomeAssistantRestError("protocol");
  };
  return Object.freeze({
    fetch: http.fetch,
    get closed() {
      return http.closed;
    },
    close: http.close,
    authorizationUrl(input) {
      if (http.closed) throw new HomeAssistantRestError("closed");
      const o = fields(input, [
        "clientId",
        "redirectUri",
        "state",
        "codeChallenge"
      ]), client = clientId(o.clientId), redirect = text(o.redirectUri), state2 = text(o.state, 512);
      let u;
      try {
        u = new URL(redirect);
      } catch {
        throw new HomeAssistantRestError("input");
      }
      if (u.username || u.password || u.hash || ["javascript:", "data:", "file:"].includes(u.protocol))
        throw new HomeAssistantRestError("input");
      const url = new URL(http.base + "/auth/authorize");
      url.searchParams.set("client_id", client);
      url.searchParams.set("redirect_uri", redirect);
      url.searchParams.set("state", state2);
      if (o.codeChallenge !== void 0) {
        const c = text(o.codeChallenge, 43);
        if (!/^[A-Za-z0-9_-]{43}$/.test(c)) throw new HomeAssistantRestError("input");
        url.searchParams.set("code_challenge", c);
        url.searchParams.set("code_challenge_method", "S256");
      }
      return url.href;
    },
    exchangeCode(input) {
      const o = fields(input, ["clientId", "code", "codeVerifier", "signal"]), form = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId(o.clientId),
        code: text(o.code, 8192)
      });
      if (o.codeVerifier !== void 0) {
        const v = text(o.codeVerifier, 128);
        if (!/^[A-Za-z0-9._~-]{43,128}$/.test(v)) throw new HomeAssistantRestError("input");
        form.set("code_verifier", v);
      }
      return http.request(
        "/auth/token",
        (v) => token(v, true),
        { form, signal: o.signal }
      );
    },
    refresh(input) {
      const o = fields(input, ["clientId", "refreshToken", "signal"]), form = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId(o.clientId),
        refresh_token: text(o.refreshToken, 16384)
      });
      return http.request(
        "/auth/token",
        (v) => token(v, false),
        { form, signal: o.signal }
      );
    },
    revoke(input) {
      const o = fields(input, ["refreshToken", "signal"]), form = new URLSearchParams({ token: text(o.refreshToken, 16384) });
      return http.request(
        "/auth/revoke",
        (v) => {
          if (v !== null) throw new HomeAssistantRestError("protocol");
        },
        { form, empty: true, signal: o.signal }
      );
    }
  });
}

// src/integrations/home-assistant/rest-device.ts
import {
  healthAction,
  healthReading,
  healthReady,
  healthGetters
} from "../../api/index.js";
function homeAssistantRestDevice(bindings, input) {
  const map = fields(
    bindings,
    Object.keys(healthGetters).filter(
      (k) => !["events", "profile", "devices"].includes(k)
    )
  );
  if (!Object.keys(map).length) throw new HomeAssistantRestError("input");
  for (const id of Object.values(map)) entityId(id);
  const o = fields(input, [
    ...httpKeys.filter((k) => k !== "signal"),
    "accessToken",
    "targetUserId",
    "connectionId",
    "allowContextLogbook"
  ]);
  homeAssistantHttpBase(o.url, o.allowInsecureLocal);
  text(o.targetUserId);
  text(o.connectionId);
  if (o.accessToken !== void 0 && typeof o.accessToken !== "function")
    text(o.accessToken, 16384);
  const ids = [...new Set(Object.values(map))];
  let current, lastCloseResult, opening = false;
  const active = (context) => {
    if (!current || current.closed || current !== context.session || context.signal.aborted)
      throw new HomeAssistantRestError("closed");
    return current.client;
  };
  const readers = {};
  for (const [metric, id] of Object.entries(map))
    readers[healthGetters[metric]] = async (request, context) => {
      const q = fields(request ?? {}, [
        "mode",
        "start",
        "end",
        "minimalResponse",
        "noAttributes",
        "significantChangesOnly",
        "skipInitialState",
        "signal"
      ]), client = active(context), signal = context.signal;
      if (q.signal !== void 0 && !(q.signal instanceof AbortSignal))
        throw new HomeAssistantRestError("input");
      if (q.signal?.aborted) throw new HomeAssistantRestError("closed");
      const signals = q.signal ? AbortSignal.any([signal, q.signal]) : signal;
      if (q.mode === void 0 || q.mode === "current") {
        if (Object.keys(q).some((k) => !["mode", "signal"].includes(k)))
          throw new HomeAssistantRestError("input");
        const r2 = await client.getState(id, { signal: signals });
        return healthReading(
          { kind: "current", entityId: id, record: r2.data },
          r2.raw
        );
      }
      if (q.mode !== "history") throw new HomeAssistantRestError("input");
      const { mode, ...history } = q, r = await client.history({
        ...history,
        entityIds: [id],
        signal: signals
      });
      return healthReading(
        { kind: "history", entityId: id, records: r.data[0] ?? [] },
        r.raw
      );
    };
  return Object.freeze({
    id: "home-assistant-rest",
    transport: "http",
    ...readers,
    api: Object.freeze({
      connection() {
        if (!current || current.closed) throw new HomeAssistantRestError("closed");
        return current;
      },
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    async setup(input2, context) {
      const s = fields(input2, ["accessToken"]);
      if (opening || current && !current.closed) throw new HomeAssistantRestError("capacity");
      if (s.accessToken !== void 0 && o.accessToken !== void 0)
        throw new HomeAssistantRestError("input");
      const token = o.accessToken ?? s.accessToken;
      if (token === void 0)
        return healthAction({
          kind: "token",
          description: "Supply a Home Assistant access token or host-owned token provider for this fixed server. Use the optional native auth client for explicit code exchange/refresh;keep callback state,consent and credential storage in your host."
        });
      opening = true;
      lastCloseResult = void 0;
      const life = new AbortController(), signal = AbortSignal.any([context.signal, life.signal]);
      let client;
      try {
        client = createHomeAssistantRestClient({
          ...o,
          accessToken: token,
          entityIds: ids,
          signal
        });
        const native = client;
        const session = Object.freeze({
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
        await native.status({ signal });
        if (signal.aborted) throw new HomeAssistantRestError("closed");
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
    async getProfile(request, context) {
      const q = fields(request ?? {}, ["signal"]);
      if (q.signal !== void 0 && !(q.signal instanceof AbortSignal))
        throw new HomeAssistantRestError("input");
      const r = await active(context).getConfig({
        signal: q.signal ? AbortSignal.any([context.signal, q.signal]) : context.signal
      });
      return healthReading(r.data, r.raw);
    },
    async getEvents(request, context) {
      const q = fields(request, ["start", "end", "signal"]);
      if (q.signal !== void 0 && !(q.signal instanceof AbortSignal))
        throw new HomeAssistantRestError("input");
      const r = await active(context).logbook({
        ...range(q.start, q.end),
        entityIds: ids,
        signal: q.signal ? AbortSignal.any([context.signal, q.signal]) : context.signal
      });
      return healthReading(r.data, r.raw);
    }
  });
}
export {
  HomeAssistantRestError,
  createHomeAssistantAuthClient,
  createHomeAssistantRestClient,
  homeAssistantRestDevice
};
