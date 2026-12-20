// src/integrations/concept2/cloud/concept2.ts
import { CloudError, parseCloudJson } from "./helpers.js";
var encoder = new TextEncoder();
var day = 864e5;
var accept = "application/vnd.c2logbook.v1+json";
function origin(environment) {
  if (!["sandbox", "production"].includes(environment)) throw new CloudError("invalid-input");
  return environment === "sandbox" ? "https://log-dev.concept2.com" : "https://log.concept2.com";
}
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function secret(v) {
  const value = text(v, 16384);
  if (/\s/.test(value)) throw new CloudError("invalid-input");
  return value;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = typeof v === "number" ? String(integer(v, 1)) : text(v, 32);
  if (!/^[1-9][0-9]{0,31}$/.test(s)) throw new CloudError("protocol");
  return s;
}
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
var concept2ReadScopes = Object.freeze(["user:read", "results:read"]);
var concept2MachineTypes = Object.freeze(["rower", "skierg", "bike", "dynamic", "slides", "paddle", "water", "snow", "rollerski", "multierg"]);
var concept2MetadataHeaders = Object.freeze(["X-Client-Version", "X-PM-Version", "X-Firmware-Version", "X-Device", "X-Device-OS", "X-Device-OS-Version", "X-Erg-Model-Type", "X-Other"]);
function scopes(v) {
  const values = typeof v === "string" ? v.trim().split(/[\s,]+/) : v;
  if (!Array.isArray(values) || values.length > 2 || !values.includes("user:read") || values.some((s) => !concept2ReadScopes.includes(s))) throw new CloudError("forbidden");
  return [...new Set(values)].sort();
}
function calendar(v) {
  const s = text(v, 19), m = /^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d):(\d\d))?$/.exec(s);
  if (!m) throw new CloudError("invalid-input");
  const value = Date.parse(s.replace(" ", "T") + (s.length === 10 ? "T00:00:00Z" : "Z"));
  if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, s.length).replace("T", " ") !== s) throw new CloudError("invalid-input");
  return s;
}
var utc = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
function pageQuery(v = {}) {
  return { page: String(integer(v.page ?? 1, 1, 1e6)), number: String(integer(v.number ?? 50, 1, 250)) };
}
function metadataHeaders(values = {}) {
  const out = /* @__PURE__ */ Object.create(null);
  for (const [key, value] of Object.entries(values)) {
    if (!concept2MetadataHeaders.includes(key)) throw new CloudError("invalid-input");
    out[key] = text(value, 512);
  }
  return out;
}
function createConcept2DataClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const host = origin(options.environment), headers = Object.freeze({ ...metadataHeaders(options.metadataHeaders), accept, authorization: "Bearer " + secret(options.accessToken) }), subject = options.providerUserId === void 0 ? void 0 : id(options.providerUserId);
  const owner = (row, profile = false) => {
    if (subject !== void 0 && id(profile ? row.id : row.user_id) !== subject) throw new CloudError("forbidden");
  };
  const get = async (path, query = {}) => {
    const q = new URLSearchParams(query);
    return object((await options.request({ url: host + path + (q.size ? "?" + q : ""), headers, numericMode: "lossless-integers" })).data);
  };
  const client = Object.freeze({
    async user() {
      const raw = await get("/api/users/me");
      owner(object(raw.data), true);
      return raw;
    },
    async results(input = {}) {
      const q = pageQuery(input);
      if (input.from !== void 0) q.from = calendar(input.from);
      if (input.to !== void 0) q.to = calendar(input.to);
      if (q.from && q.to && q.from > q.to) throw new CloudError("invalid-input");
      if (input.updatedAfter !== void 0) q.updated_after = calendar(input.updatedAfter);
      if (input.type !== void 0) {
        if (!concept2MachineTypes.includes(input.type)) throw new CloudError("invalid-input");
        q.type = input.type;
      }
      const raw = await get("/api/users/me/results", q);
      if (!Array.isArray(raw.data) || raw.data.length > Number(q.number)) throw new CloudError("protocol");
      for (const row of raw.data) {
        const value = object(row);
        id(value.id);
        owner(value);
      }
      return raw;
    },
    async result(resultId, include = []) {
      const key = id(resultId);
      if (!Array.isArray(include) || include.length > 3 || include.some((v) => !["strokes", "metadata", "user"].includes(v))) throw new CloudError("invalid-input");
      const raw = await get("/api/users/me/results/" + key, include.length ? { include: [...new Set(include)].join(",") } : {}), row = object(raw.data);
      owner(row);
      if (id(row.id) !== key) throw new CloudError("protocol");
      return raw;
    },
    async strokes(resultId) {
      const raw = await get("/api/users/me/results/" + id(resultId) + "/strokes");
      if (!Array.isArray(raw.data)) throw new CloudError("protocol");
      return raw;
    }
  });
  return client;
}
function createConcept2PublicClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const host = origin(options.environment ?? "production");
  const read = async (path, input = {}) => {
    const q = new URLSearchParams(pageQuery(input)), raw = (await options.request({ url: host + "/api/challenges" + path + "?" + q, headers: { accept }, numericMode: "lossless-integers" })).data;
    if (Array.isArray(raw)) {
      if (raw.length) throw new CloudError("protocol");
      return { data: raw, raw };
    }
    const envelope = object(raw);
    if (!Object.keys(envelope).length) return { data: [], raw };
    if (!Array.isArray(envelope.data)) throw new CloudError("protocol");
    return { data: envelope.data, raw };
  };
  return Object.freeze({ all: (input) => read("", input), current: (input) => read("/current", input), upcoming: (days = 30, input) => read("/upcoming/" + integer(days, 0, 3660), input), recent: (days = 30, input) => read("/recent/" + integer(days, 0, 3660), input), season: (season, input) => read("/season/" + integer(season, 1900, 2200), input), events: (year, input) => read("/events/" + integer(year, 1900, 2200), input) });
}
function createConcept2FileClient(options) {
  if (typeof options.requestBytes !== "function") throw new CloudError("invalid-input");
  const host = origin(options.environment), maxResponseBytes = integer(options.maxResponseBytes ?? 8388608, 1, 33554432), client = createConcept2DataClient(options);
  return Object.freeze({ async download(resultId, format) {
    if (!["csv", "fit", "tcx"].includes(format)) throw new CloudError("invalid-input");
    const key = id(resultId);
    await client.result(key);
    const result = await options.requestBytes({ url: host + "/api/users/me/results/" + key + "/export/" + format, headers: { authorization: "Bearer " + secret(options.accessToken), accept: "application/octet-stream", ...metadataHeaders(options.metadataHeaders) }, maxResponseBytes });
    if (!(result.bytes instanceof Uint8Array) || result.bytes.length > maxResponseBytes) throw new CloudError("capacity");
    return { format, bytes: result.bytes.slice(), contentType: text(result.contentType, 256) };
  } });
}
function createConcept2Provider(options) {
  const host = origin(options.environment), providerId = text(options.id ?? "concept2", 128), kind = options.authentication?.kind;
  if (!["oauth2", "personal-token"].includes(kind) || !/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError("invalid-input");
  const requested = scopes(options.scopes ?? concept2ReadScopes), historyStart = options.historyStart === void 0 ? void 0 : calendar(options.historyStart);
  const size = integer(options.pageSize ?? 25, 1, 100), maxPages = integer(options.maxHistoryPages ?? 1e4, 1, 1e6), interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 31536e6), overlap = integer(options.overlapMs ?? 3e5, 1e3, 30 * day), fullEvery = integer(options.fullReconciliationMs ?? Math.max(day, interval), interval, 31536e6);
  const extraHeaders = metadataHeaders(options.metadataHeaders), oauth = options.authentication.kind === "oauth2" ? options.authentication : void 0;
  const clientId = oauth ? secret(oauth.clientId) : "", clientSecret = oauth ? secret(oauth.clientSecret) : "";
  let redirectUri = "";
  if (oauth) {
    let u;
    try {
      u = new URL(oauth.redirectUri);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.username || u.password || u.hash || u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(u.hostname))) throw new CloudError("invalid-input");
    redirectUri = u.href;
  }
  const key = oauth ? crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]) : void 0;
  const message = (c, meta) => encoder.encode(JSON.stringify([providerId, host, clientId, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  const tag = hash(JSON.stringify([providerId, host, clientId, kind, size, historyStart ?? null, maxPages, overlap, fullEvery]));
  async function validate(c) {
    const granted = scopes(c.scopes);
    if (c.kind !== kind || granted.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
    if (oauth) {
      const p = object(c.providerData), binding = secret(p.binding), meta = object(p.meta);
      if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (s) => parseInt(s, 16)), message(c, meta))) throw new CloudError("forbidden");
    }
  }
  const client = (ctx) => createConcept2DataClient({ environment: options.environment, request: ctx.request, accessToken: ctx.credential.accessToken, metadataHeaders: extraHeaders, ...ctx.target.providerUserId ? { providerUserId: ctx.target.providerUserId } : {} });
  const record = async (row, subject, recordId) => {
    if (row.user_id !== void 0 && id(row.user_id) !== subject) throw new CloudError("forbidden");
    const rawUtc = row.date_utc, observed = typeof rawUtc === "string" ? Date.parse(calendar(rawUtc).replace(" ", "T") + (rawUtc.length === 10 ? "T00:00:00Z" : "Z")) : void 0;
    return { id: recordId ?? id(row.id), revision: await hash(JSON.stringify(row)), ...observed === void 0 ? {} : { observedTimeMs: observed }, data: row };
  };
  const token = async (ctx, fields, ceiling) => {
    const raw = object((await ctx.request({ url: host + "/oauth/access_token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...fields, scope: ceiling.join(",") }).toString(), numericMode: "lossless-integers" })).data);
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const granted = raw.scope === void 0 ? [...ceiling] : scopes(raw.scope);
    if (granted.some((s) => !ceiling.includes(s))) throw new CloudError("forbidden");
    const life = integer(raw.expires_in, 1, 31536e3), accessToken = secret(raw.access_token), refreshToken = secret(raw.refresh_token), extras = /* @__PURE__ */ Object.create(null);
    for (const [k, v] of Object.entries(raw)) if (!["access_token", "refresh_token"].includes(k)) extras[k] = v;
    const c = { kind: "oauth2", accessToken, refreshToken, expiresAtMs: ctx.nowMs + life * 1e3, scopes: granted }, meta = { scopeSource: raw.scope === void 0 ? "explicit-request-requires-resource-probes" : "token-and-resource-probes", raw: extras };
    const binding = hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta))));
    return { ...c, providerData: { meta, binding } };
  };
  const metrics = { profile: { scopes: ["user:read"], minIntervalMs: interval } };
  for (const name of ["results", "result-details", "strokes"]) metrics[name] = { scopes: ["user:read", "results:read"], minIntervalMs: interval, objectReconciliation: true };
  async function objectRecord(ctx, metric, resultId) {
    const api = client(ctx), subject = id(ctx.target.providerUserId);
    if (metric !== "strokes") {
      try {
        return await record(object((await api.result(resultId, metric === "result-details" ? ["metadata", "user"] : [])).data), subject);
      } catch (error) {
        if (!(error instanceof CloudError && error.upstreamStatus === 404)) throw error;
        return { id: resultId, deleted: true };
      }
    }
    try {
      return await record({ resultId, availability: "available", response: await api.strokes(resultId) }, subject, resultId);
    } catch (error) {
      if (!(error instanceof CloudError && error.upstreamStatus === 404)) throw error;
      try {
        await api.result(resultId);
        return await record({ resultId, availability: "unavailable", response: null }, subject, resultId);
      } catch (parentError) {
        if (!(parentError instanceof CloudError && parentError.upstreamStatus === 404)) throw parentError;
        return { id: resultId, deleted: true };
      }
    }
  }
  const provider = {
    id: providerId,
    environment: options.environment,
    origins: [host],
    authKinds: [kind],
    metrics,
    maxConcurrency: 1,
    // A deliberately modest host budget, not a claimed provider limit. Upstream documents no fixed quota.
    rate: options.rate ?? { app: [{ limit: 60, windowMs: 6e4 }, { limit: 2e3, windowMs: day }] },
    async verify(ctx) {
      await validate(ctx.credential);
      const api = client(ctx), user = object((await api.user()).data), subject = id(user.id);
      if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== subject) throw new CloudError("forbidden");
      if (ctx.credential.scopes.includes("results:read")) {
        const proof = await api.results({ number: 1 });
        for (const item of proof.data) if (id(object(item).user_id) !== subject) throw new CloudError("forbidden");
      }
      return { providerUserId: subject, scopes: [...ctx.credential.scopes] };
    },
    async fetchPage(ctx) {
      await validate(ctx.credential);
      const subject = id(ctx.target.providerUserId), api = client(ctx);
      if (!Object.hasOwn(metrics, ctx.metric)) throw new CloudError("invalid-input");
      if (ctx.notification) {
        if (!metrics[ctx.metric].objectReconciliation) throw new CloudError("invalid-input");
        return { records: [await objectRecord(ctx, ctx.metric, id(ctx.notification.objectId))], cursor: ctx.cursor, hasMore: false };
      }
      if (ctx.metric === "profile") {
        const row = object((await api.user()).data);
        if (id(row.id) !== subject) throw new CloudError("forbidden");
        return { records: [await record(row, subject)], cursor: null, hasMore: false };
      }
      const fresh = (lastCompletedStartMs = 0, lastFullMs = 0) => {
        const full = lastFullMs === 0 || ctx.nowMs - lastFullMs >= fullEvery;
        return { v: 1, tag: "", subject, metric: ctx.metric, page: 1, done: false, since: full ? null : utc(Math.max(0, lastCompletedStartMs - overlap)), cycleStartMs: ctx.nowMs, lastCompletedStartMs, lastFullMs, full, more: false, pending: [], fingerprint: null };
      };
      let cursor;
      if (ctx.cursor === null) cursor = fresh();
      else {
        const saved = object(ctx.cursor);
        if (saved.v !== 1 || saved.tag !== await tag || saved.subject !== subject || saved.metric !== ctx.metric || typeof saved.done !== "boolean" || typeof saved.full !== "boolean" || typeof saved.more !== "boolean" || !Array.isArray(saved.pending) || saved.pending.length > size || saved.fingerprint !== null && (typeof saved.fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(saved.fingerprint))) throw new CloudError("protocol");
        integer(saved.page, 1, maxPages + 1);
        integer(saved.cycleStartMs, 0, ctx.nowMs);
        integer(saved.lastCompletedStartMs, 0, ctx.nowMs);
        integer(saved.lastFullMs, 0, ctx.nowMs);
        if (saved.since !== null) calendar(saved.since);
        for (const value of saved.pending) id(value);
        cursor = structuredClone(saved);
        if (cursor.done) cursor = fresh(cursor.lastCompletedStartMs, cursor.lastFullMs);
      }
      cursor.tag = await tag;
      const finish = () => {
        cursor.done = !cursor.more && !cursor.pending.length;
        if (cursor.done) {
          cursor.lastCompletedStartMs = cursor.cycleStartMs;
          if (cursor.full) cursor.lastFullMs = ctx.nowMs;
        }
      };
      if (cursor.pending.length) {
        const resultId = cursor.pending[0], item = await objectRecord(ctx, ctx.metric, resultId);
        cursor.pending.shift();
        finish();
        return { records: [item], cursor, hasMore: !cursor.done };
      }
      if (cursor.page > maxPages) throw new CloudError("capacity");
      const response = await api.results({ number: size, page: cursor.page, ...historyStart ? { from: historyStart } : {}, ...cursor.since ? { updatedAfter: cursor.since } : {} }), rows = response.data.map(object);
      const fingerprint = await hash(JSON.stringify(rows.map((row) => id(row.id))));
      if (rows.length && cursor.fingerprint === fingerprint) throw new CloudError("protocol");
      cursor.fingerprint = fingerprint;
      const paginationValue = response.meta === void 0 ? void 0 : object(response.meta).pagination, pagination = paginationValue === void 0 ? void 0 : object(paginationValue);
      if (pagination) {
        if (integer(pagination.current_page, 1) !== cursor.page || integer(pagination.per_page, 1, 250) > size) throw new CloudError("protocol");
        integer(pagination.total);
        integer(pagination.total_pages, 0, maxPages * 250);
        integer(pagination.count, 0, 250);
        cursor.more = rows.length > 0 && cursor.page < pagination.total_pages;
      } else cursor.more = rows.length === size;
      cursor.page++;
      const records = [];
      for (const row of rows) {
        if (id(row.user_id) !== subject) throw new CloudError("forbidden");
        if (ctx.metric === "results") records.push(await record(row, subject));
        else cursor.pending.push(id(row.id));
      }
      finish();
      return { records, cursor, hasMore: !cursor.done };
    }
  };
  if (oauth) {
    return {
      ...provider,
      oauth: { authorizationUrl: host + "/oauth/authorize", clientId, redirectUri, scopes: requested, scopeSeparator: ",", pkce: "S256" },
      async exchangeCode(ctx) {
        if (!ctx.verifier || ctx.redirectUri !== redirectUri || ctx.requestedScopes.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
        return token(ctx, { grant_type: "authorization_code", code: secret(ctx.code), redirect_uri: redirectUri, code_verifier: secret(ctx.verifier) }, ctx.requestedScopes);
      },
      async refresh(ctx) {
        await validate(ctx.credential);
        return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken) }, ctx.credential.scopes);
      }
    };
  }
  return provider;
}
function parseConcept2WebhookHint(body) {
  if (!(body instanceof Uint8Array) || body.length > 65536) throw new CloudError("capacity");
  let data;
  try {
    data = object(object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body), "lossless-integers")).data);
  } catch {
    throw new CloudError("protocol");
  }
  if (!["result-added", "result-updated", "result-deleted"].includes(data.type)) throw new CloudError("protocol");
  const result = data.type === "result-deleted" ? void 0 : object(data.result), resultId = id(result?.id ?? data.result_id);
  return { type: data.type, resultId, ...result ? { claimedProviderUserId: id(result.user_id) } : {}, authentication: "none-documented", authoritative: false };
}
export {
  concept2MachineTypes,
  concept2MetadataHeaders,
  concept2ReadScopes,
  createConcept2DataClient,
  createConcept2FileClient,
  createConcept2Provider,
  createConcept2PublicClient,
  parseConcept2WebhookHint
};
