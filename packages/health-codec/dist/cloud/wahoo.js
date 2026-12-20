// src/integrations/wahoo/cloud/wahoo.ts
import { CloudError, parseCloudJson } from "./helpers.js";
var origin = "https://api.wahooligan.com";
var base = origin + "/v1";
var encoder = new TextEncoder();
var day = 864e5;
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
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
var instant = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v)) return;
  const n = Date.parse(v);
  return Number.isSafeInteger(n) && n >= 0 ? n : void 0;
};
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
var wahooReadScopes = Object.freeze(["user_read", "email", "workouts_read", "power_zones_read", "plans_read", "routes_read", "offline_data"]);
function scopeList(v) {
  if (typeof v !== "string" || v.length > 2048) throw new CloudError("protocol");
  const values = [...new Set(v.trim().split(/\s+/))].sort();
  if (!values.includes("user_read") || values.some((s) => !wahooReadScopes.includes(s))) throw new CloudError("forbidden");
  return values;
}
function createWahooDataClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const headers = Object.freeze({ authorization: "Bearer " + secret(options.accessToken) }), subject = options.providerUserId === void 0 ? void 0 : id(options.providerUserId);
  const owner = (v, profile = false) => {
    if (subject !== void 0 && (profile || v.user_id !== void 0) && id(profile ? v.id : v.user_id) !== subject) throw new CloudError("forbidden");
    return v;
  };
  const get = async (path, query = {}) => {
    const q = new URLSearchParams(query), result = await options.request({ url: base + path + (q.size ? "?" + q : ""), headers, numericMode: "lossless-integers" });
    return result.data;
  };
  const single = async (path, expected) => {
    const row = owner(object(await get(path)));
    if (id(row.id) !== expected) throw new CloudError("protocol");
    return row;
  };
  const list = async (path, externalId) => {
    const rows = await get(path, externalId === void 0 ? {} : { external_id: text(externalId, 512) });
    if (!Array.isArray(rows) || rows.length > 500) throw new CloudError("capacity");
    return rows.map((row) => owner(object(row)));
  };
  const client = Object.freeze({
    async user() {
      return owner(object(await get("/user")), true);
    },
    async workouts(input = {}) {
      const page = integer(input.page ?? 1, 1, 1e6), size = integer(input.perPage ?? 30, 1, 100), data = object(await get("/workouts", { page: String(page), per_page: String(size) }));
      if (!Array.isArray(data.workouts) || data.workouts.length > size || integer(data.page, 1) !== page || integer(data.per_page, 1, 100) > size) throw new CloudError("protocol");
      integer(data.total);
      if (data.workouts.length > data.per_page) throw new CloudError("protocol");
      for (const row of data.workouts) owner(object(row));
      return data;
    },
    workout(value) {
      const key = id(value);
      return single("/workouts/" + key, key);
    },
    async workoutSummary(value) {
      const data = await get("/workouts/" + id(value) + "/workout_summary");
      return data === null ? null : owner(object(data));
    },
    plans: (externalId) => list("/plans", externalId),
    plan(value) {
      const key = id(value);
      return single("/plans/" + key, key);
    },
    plansForWorkout: (value) => list("/workouts/" + id(value) + "/plans"),
    routes: (externalId) => list("/routes", externalId),
    route(value) {
      const key = id(value);
      return single("/routes/" + key, key);
    },
    powerZones: () => list("/power_zones"),
    powerZone(value) {
      const key = id(value);
      return single("/power_zones/" + key, key);
    }
  });
  return client;
}
async function revokeWahooAccess(options) {
  await options.request({ url: base + "/permissions", method: "DELETE", headers: { authorization: "Bearer " + secret(options.accessToken) }, allowEmptyResponse: true });
}
var scopesByMetric = Object.freeze({ profile: ["user_read"], workouts: ["user_read", "workouts_read"], "workout-summaries": ["user_read", "workouts_read"], plans: ["user_read", "plans_read"], routes: ["user_read", "routes_read"], "power-zones": ["user_read", "power_zones_read"] });
function createWahooProvider(options) {
  const clientId = secret(options.clientId), providerId = text(options.id ?? "wahoo", 128), mode = options.oauthMode ?? "pkce";
  if (!["sandbox", "production"].includes(options.environment) || !["pkce", "confidential"].includes(mode) || !/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError("invalid-input");
  let redirect;
  try {
    redirect = new URL(options.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const appSecret = mode === "confidential" ? secret(options.clientSecret) : void 0;
  if (mode === "pkce" && options.clientSecret !== void 0) throw new CloudError("invalid-input");
  const keyBytes = options.credentialBindingKey === void 0 ? appSecret ? encoder.encode(appSecret) : void 0 : options.credentialBindingKey;
  if (!keyBytes || options.credentialBindingKey !== void 0 && (!(keyBytes instanceof Uint8Array) || keyBytes.length !== 32)) throw new CloudError("invalid-input");
  const key = crypto.subtle.importKey("raw", new Uint8Array(keyBytes), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const requested = scopeList((options.scopes ?? ["user_read", "workouts_read", "offline_data"]).join(" "));
  const size = integer(options.pageSize ?? 20, 1, 50), recent = integer(options.recentPages ?? 1, 1, 100), maxPages = integer(options.maxHistoryPages ?? 1e4, recent, 1e6);
  const interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 31536e6), summaryInterval = integer(options.summarySyncIntervalMs ?? 216e5, interval, 31536e6), reconcile = integer(options.fullReconciliationMs ?? day, interval, 31536e6);
  const metrics = /* @__PURE__ */ Object.create(null);
  for (const [metric, scopes] of Object.entries(scopesByMetric)) metrics[metric] = { scopes, minIntervalMs: metric === "workout-summaries" ? summaryInterval : interval };
  const tag = hash(JSON.stringify([providerId, clientId, options.environment, size, recent, maxPages, reconcile]));
  const message = (c, meta) => encoder.encode(JSON.stringify([providerId, clientId, options.environment, mode, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  async function metadata(c) {
    const saved = object(c.providerData), binding = secret(saved.binding), meta = object(saved.meta);
    if (c.kind !== "oauth2" || !/^[a-f0-9]{64}$/.test(binding) || meta.mode !== mode || mode === "pkce" && (typeof meta.verifier !== "string" || !/^[A-Za-z0-9._~-]{43,128}$/.test(meta.verifier))) throw new CloudError("forbidden");
    scopeList(c.scopes.join(" "));
    if (c.scopes.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
    if (!await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (s) => parseInt(s, 16)), message(c, meta))) throw new CloudError("forbidden");
    return meta;
  }
  const request = async (ctx, input) => {
    const result = await ctx.request(input), remaining = result.headers["x-ratelimit-remaining"], reset = result.headers["x-ratelimit-reset"];
    if (remaining && /^\s*\d{1,9}\s*,\s*\d{1,9}\s*,\s*\d{1,9}\s*$/.test(remaining) && remaining.split(",").map(Number).includes(0)) {
      const delay = reset && /^\d{1,8}$/.test(reset) && Number(reset) > 0 && Number(reset) <= 31536e3 ? Number(reset) * 1e3 : day;
      await ctx.deferRequestsUntil(ctx.nowMs + delay);
    }
    return result;
  };
  const client = (ctx) => createWahooDataClient({ request: (r) => request(ctx, r), accessToken: ctx.credential.accessToken, ...ctx.target.providerUserId ? { providerUserId: ctx.target.providerUserId } : {} });
  const token = async (ctx, fields, ceiling, verifier) => {
    const raw = object((await request(ctx, { url: origin + "/oauth/token", method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_id: clientId, ...appSecret ? { client_secret: appSecret } : {}, ...fields }), numericMode: "lossless-integers" })).data);
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const scopes = scopeList(raw.scope);
    if (scopes.some((s) => !ceiling.includes(s))) throw new CloudError("forbidden");
    const life = integer(raw.expires_in, 1, 31536e3), accessToken = secret(raw.access_token), refreshToken = raw.refresh_token === void 0 ? void 0 : secret(raw.refresh_token);
    if (fields.grant_type === "refresh_token" && !refreshToken) throw new CloudError("protocol");
    const extras = /* @__PURE__ */ Object.create(null);
    for (const [k, v] of Object.entries(raw)) if (!["access_token", "refresh_token"].includes(k)) extras[k] = v;
    const meta = { mode, raw: extras, ...verifier ? { verifier } : {} };
    const c = { kind: "oauth2", accessToken, ...refreshToken ? { refreshToken } : {}, expiresAtMs: ctx.nowMs + life * 1e3, scopes };
    const binding = hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta))));
    return { ...c, providerData: { meta, binding } };
  };
  function record(metric, row, expectedSubject, recordId) {
    if (row.user_id !== void 0 && id(row.user_id) !== expectedSubject) throw new CloudError("forbidden");
    const revision = row.updated_at, observed = instant(row.starts);
    if (revision !== void 0 && revision !== null && instant(revision) === void 0) throw new CloudError("protocol");
    if (row.deleted !== void 0 && typeof row.deleted !== "boolean") throw new CloudError("protocol");
    return { id: recordId ?? id(row.id), ...revision == null ? {} : { revision }, ...observed === void 0 ? {} : { observedTimeMs: observed }, ...row.deleted === true ? { deleted: true } : {}, data: row };
  }
  const stamp = (summary) => {
    const revision = instant(summary.updated_at);
    return revision === void 0 ? null : id(summary.id) + ":" + String(revision);
  };
  return {
    id: providerId,
    environment: options.environment,
    origins: [origin],
    authKinds: ["oauth2"],
    metrics,
    maxConcurrency: 1,
    rate: { ...options.rate ?? { app: options.environment === "sandbox" ? [{ limit: 25, windowMs: 3e5 }, { limit: 100, windowMs: 36e5 }, { limit: 250, windowMs: day }] : [{ limit: 200, windowMs: 3e5 }, { limit: 1e3, windowMs: 36e5 }, { limit: 5e3, windowMs: day }] }, resetAfterHeader: "x-ratelimit-reset" },
    oauth: { authorizationUrl: origin + "/oauth/authorize", clientId, redirectUri: redirect.href, scopes: requested, pkce: mode === "pkce" ? "S256" : { unsupportedReason: "Wahoo documents PKCE for portal Confidential? No applications. This host explicitly selected the separate confidential client-secret flow." } },
    async exchangeCode(ctx) {
      if (ctx.redirectUri !== redirect.href || ctx.requestedScopes.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
      if (mode === "pkce" && (!ctx.verifier || !/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier)) || mode === "confidential" && ctx.verifier !== void 0) throw new CloudError("forbidden");
      return token(ctx, { grant_type: "authorization_code", code: secret(ctx.code), redirect_uri: redirect.href, ...ctx.verifier ? { code_verifier: ctx.verifier } : {} }, ctx.requestedScopes, ctx.verifier);
    },
    async refresh(ctx) {
      const meta = await metadata(ctx.credential);
      return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken), ...mode === "pkce" ? { code_verifier: meta.verifier } : {} }, ctx.credential.scopes, typeof meta.verifier === "string" ? meta.verifier : void 0);
    },
    async verify(ctx) {
      await metadata(ctx.credential);
      const row = await client(ctx).user();
      return { providerUserId: id(row.id), scopes: [...ctx.credential.scopes] };
    },
    async fetchPage(ctx) {
      await metadata(ctx.credential);
      if (!Object.hasOwn(metrics, ctx.metric) || ctx.notification) throw new CloudError("invalid-input");
      const subject = id(ctx.target.providerUserId), api = client(ctx);
      if (!["workouts", "workout-summaries"].includes(ctx.metric)) {
        if (ctx.metric === "profile") {
          const row = await api.user();
          if (id(row.id) !== subject) throw new CloudError("forbidden");
          return { records: [record(ctx.metric, row, subject)], cursor: null, hasMore: false };
        }
        const rows2 = ctx.metric === "plans" ? await api.plans() : ctx.metric === "routes" ? await api.routes() : await api.powerZones();
        return { records: rows2.map((row) => record(ctx.metric, row, subject)), cursor: null, hasMore: false };
      }
      let cursor;
      const fresh = (lastFullMs = ctx.nowMs, full = true, memo = []) => ({ v: 1, tag: "", subject, metric: ctx.metric, page: 1, done: false, full, lastFullMs, fingerprint: null, more: false, pending: [], memo });
      if (ctx.cursor === null) cursor = fresh();
      else {
        const saved = object(ctx.cursor);
        if (saved.v !== 1 || saved.tag !== await tag || saved.subject !== subject || saved.metric !== ctx.metric || typeof saved.done !== "boolean" || typeof saved.full !== "boolean" || typeof saved.more !== "boolean" || !Array.isArray(saved.pending) || saved.pending.length > size || !Array.isArray(saved.memo) || saved.memo.length > 64 || saved.fingerprint !== null && (typeof saved.fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(saved.fingerprint))) throw new CloudError("protocol");
        integer(saved.page, 1, maxPages + 1);
        integer(saved.lastFullMs, 0, ctx.nowMs);
        for (const p of saved.pending) {
          const value = object(p);
          id(value.id);
          if (value.stamp !== null) text(value.stamp, 128);
        }
        for (const entry of saved.memo) {
          if (!Array.isArray(entry) || entry.length !== 2) throw new CloudError("protocol");
          id(entry[0]);
          text(entry[1], 128);
        }
        cursor = structuredClone(saved);
        if (cursor.done) {
          const full = ctx.nowMs - cursor.lastFullMs >= reconcile;
          cursor = fresh(full ? ctx.nowMs : cursor.lastFullMs, full, cursor.memo);
        }
      }
      cursor.tag = await tag;
      if (cursor.pending.length) {
        const pending = cursor.pending[0], summary = await api.workoutSummary(pending.id);
        cursor.pending.shift();
        if (summary !== null) record(ctx.metric, summary, subject);
        if (summary !== null && summary.workout !== void 0 && id(object(summary.workout).id) !== pending.id) throw new CloudError("forbidden");
        const currentStamp = summary === null ? null : stamp(summary);
        cursor.memo = cursor.memo.filter(([key2]) => key2 !== pending.id);
        if (currentStamp !== null) cursor.memo.push([pending.id, currentStamp]);
        if (cursor.memo.length > 64) cursor.memo.shift();
        cursor.done = !cursor.pending.length && !cursor.more;
        if (cursor.done && cursor.full) cursor.lastFullMs = ctx.nowMs;
        const data2 = { workoutId: pending.id, summary };
        return { records: [{ ...record(ctx.metric, data2, subject, pending.id), ...summary && typeof summary.updated_at === "string" ? { revision: summary.updated_at } : {} }], cursor, hasMore: !cursor.done };
      }
      if (cursor.page > maxPages) throw new CloudError("capacity");
      const data = await api.workouts({ page: cursor.page, perPage: size }), rows = data.workouts.map(object), fingerprint = await hash(JSON.stringify(rows.map((r) => id(r.id))));
      if (rows.length && cursor.fingerprint === fingerprint) throw new CloudError("protocol");
      cursor.fingerprint = fingerprint;
      cursor.more = rows.length > 0 && cursor.page * data.per_page < data.total && (cursor.full || cursor.page < recent);
      cursor.page++;
      let records = [];
      if (ctx.metric === "workouts") records = rows.map((row) => record(ctx.metric, row, subject));
      else {
        for (const row of rows) {
          const workoutId = id(row.id);
          record("workouts", row, subject);
          if (row.workout_summary === null) {
            cursor.memo = cursor.memo.filter(([key2]) => key2 !== workoutId);
            records.push({ id: workoutId, data: { workoutId, summary: null } });
            continue;
          }
          const currentStamp = row.workout_summary === void 0 ? null : stamp(object(row.workout_summary));
          if (!cursor.full && currentStamp !== null && cursor.memo.some(([key2, rev]) => key2 === workoutId && rev === currentStamp)) continue;
          cursor.pending.push({ id: workoutId, stamp: currentStamp });
        }
      }
      cursor.done = !cursor.more && !cursor.pending.length;
      if (cursor.done && cursor.full) cursor.lastFullMs = ctx.nowMs;
      return { records, cursor, hasMore: !cursor.done };
    }
  };
}
async function parseWahooWebhookHint(input) {
  if (!(input.body instanceof Uint8Array) || input.body.length > 65536) throw new CloudError("capacity");
  let raw;
  try {
    raw = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(input.body), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  const expected = await crypto.subtle.digest("SHA-256", encoder.encode(secret(input.webhookToken))), actual = await crypto.subtle.digest("SHA-256", encoder.encode(secret(raw.webhook_token)));
  let difference = 0;
  const a = new Uint8Array(expected), b = new Uint8Array(actual);
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  if (difference !== 0) throw new CloudError("forbidden");
  if (raw.event_type !== "workout_summary") throw new CloudError("protocol");
  const providerUserId = id(object(raw.user).id), summary = object(raw.workout_summary), summaryId = id(summary.id), workoutId = id(object(summary.workout).id);
  if (summary.user_id !== void 0 && id(summary.user_id) !== providerUserId) throw new CloudError("forbidden");
  const updatedAt = instant(summary.updated_at) === void 0 ? void 0 : summary.updated_at;
  return { id: await hash(JSON.stringify([providerUserId, workoutId, summaryId, updatedAt ?? null])), providerUserId, workoutId, summaryId, ...updatedAt ? { updatedAt } : {}, authentication: "shared-token-no-signed-freshness" };
}
function createWahooFileClient(options) {
  if (!Array.isArray(options.allowedOrigins) || !options.allowedOrigins.length || options.allowedOrigins.length > 8 || typeof options.authorizeFile !== "function" || typeof options.requestBytes !== "function") throw new CloudError("invalid-input");
  const origins = options.allowedOrigins.map((value) => {
    let u;
    try {
      u = new URL(value);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.protocol !== "https:" || u.href !== u.origin + "/" || u.username || u.password) throw new CloudError("invalid-input");
    return u.origin;
  });
  const maxResponseBytes = integer(options.maxResponseBytes ?? 8388608, 1, 33554432);
  return Object.freeze({ async download(record, kind) {
    if (!["activity-fit", "route-fit", "plan-json"].includes(kind)) throw new CloudError("invalid-input");
    const raw = text(object(object(record).file).url, 8192);
    let u;
    try {
      u = new URL(raw);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.protocol !== "https:" || !origins.includes(u.origin) || u.username || u.password || u.hash) throw new CloudError("forbidden");
    await options.authorizeFile({ url: u.href, kind });
    const result = await options.requestBytes({ url: u.href, maxResponseBytes });
    if (!(result.bytes instanceof Uint8Array) || result.bytes.length > maxResponseBytes) throw new CloudError("capacity");
    return { kind, bytes: result.bytes.slice(), contentType: text(result.contentType, 256) };
  } });
}
function readWahooPlan(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length > 1048576) throw new CloudError("capacity");
  let raw;
  try {
    raw = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(bytes), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  const header = object(raw.header);
  if (typeof header.version !== "string" || !/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(header.version) || !Array.isArray(raw.intervals)) throw new CloudError("protocol");
  let nodes = 0;
  const stack = [{ value: raw, depth: 0 }];
  while (stack.length) {
    const { value, depth } = stack.pop();
    if (++nodes > 65536 || depth > 32) throw new CloudError("capacity");
    if (value && typeof value === "object") {
      const items = Array.isArray(value) ? value : Object.values(value);
      if (items.length + stack.length > 65536) throw new CloudError("capacity");
      for (const item of items) stack.push({ value: item, depth: depth + 1 });
    }
  }
  return raw;
}
export {
  createWahooDataClient,
  createWahooFileClient,
  createWahooProvider,
  parseWahooWebhookHint,
  readWahooPlan,
  revokeWahooAccess,
  wahooReadScopes
};
