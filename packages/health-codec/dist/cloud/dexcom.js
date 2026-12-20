// src/integrations/dexcom/cloud/dexcom.ts
import { CloudError } from "./helpers.js";
var day = 864e5;
var encoder = new TextEncoder();
var temporal = ["egvs", "events", "calibrations", "alerts"];
var dexcomReads = Object.freeze({ egvs: "/v3/users/self/egvs", events: "/v3/users/self/events", calibrations: "/v3/users/self/calibrations", alerts: "/v3/users/self/alerts", devices: "/v3/users/self/devices", "data-range": "/v3/users/self/dataRange" });
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
}
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function origin(o) {
  if (o.environment !== void 0 && !["production", "sandbox"].includes(o.environment) || o.region !== void 0 && !["us", "eu", "jp"].includes(o.region) || o.environment !== "production" && o.region !== void 0 && o.region !== "us") throw new CloudError("invalid-input");
  return o.environment !== "production" ? "https://sandbox-api.dexcom.com" : { us: "https://api.dexcom.com", eu: "https://api.dexcom.eu", jp: "https://api.dexcom.jp" }[o.region ?? "us"];
}
function instant(v) {
  const s = text(v, 40), m = /^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,9}))?(Z|[+-]\d\d:\d\d)?$/.exec(s);
  if (!m || Number(m[2]) > 23 || Number(m[3]) > 59 || Number(m[4]) > 59) throw new CloudError("invalid-input");
  const date = Date.parse(m[1]);
  if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== m[1] || m[6] && m[6] !== "Z" && (Number(m[6].slice(1, 3)) > 23 || Number(m[6].slice(4)) > 59)) throw new CloudError("invalid-input");
  const n = Date.parse(s + (m[6] ? "" : "Z"));
  if (!Number.isFinite(n) || n < 0) throw new CloudError("invalid-input");
  return n;
}
var wireTime = (n) => new Date(integer(n, 0, Date.UTC(9998, 0, 1))).toISOString().slice(0, -1);
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
function envelope(v, metric, expected) {
  const o = object(v);
  text(o.recordType, 64);
  text(o.recordVersion, 64);
  const user = text(o.userId, 512);
  if (expected !== void 0 && user !== expected) throw new CloudError("forbidden");
  const singular = metric === "data-range" ? "dataRange" : metric === "egvs" ? "egv" : metric === "calibrations" ? "calibration" : metric === "events" ? "event" : metric === "alerts" ? "alert" : "device";
  if (![singular, metric].includes(o.recordType)) throw new CloudError("protocol");
  if (metric !== "data-range") {
    if (!Array.isArray(o.records)) throw new CloudError("protocol");
    for (const row of o.records) object(row);
  } else for (const k of ["egvs", "events", "calibrations"]) if (o[k] !== void 0 && o[k] !== null) {
    const r = object(o[k]);
    for (const bound of ["start", "end"]) {
      const p = object(r[bound]);
      instant(p.systemTime);
      text(p.displayTime, 40);
    }
    if (instant(object(r.end).systemTime) < instant(object(r.start).systemTime)) throw new CloudError("protocol");
  }
  return o;
}
function createDexcomDataClient(options) {
  const base = origin(options), access = secret(options.accessToken), subject = options.providerUserId === void 0 ? void 0 : text(options.providerUserId);
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  async function read(metric, input) {
    if (!Object.hasOwn(dexcomReads, metric)) throw new CloudError("invalid-input");
    const p = object(input), q = new URLSearchParams(), allowed = metric === "devices" ? [] : metric === "data-range" ? ["lastSyncTime"] : ["startDate", "endDate"];
    if (Object.keys(p).some((k) => !allowed.includes(k))) throw new CloudError("invalid-input");
    if (metric === "data-range") {
      if (p.lastSyncTime !== void 0) q.set("lastSyncTime", wireTime(instant(p.lastSyncTime)));
    } else if (metric !== "devices") {
      const from = instant(p.startDate), to = instant(p.endDate);
      if (to <= from || to - from > 30 * day) throw new CloudError("invalid-input");
      q.set("startDate", wireTime(from));
      q.set("endDate", wireTime(to));
    }
    return envelope((await options.request({ url: base + dexcomReads[metric] + (q.size ? "?" + q : ""), headers: { authorization: "Bearer " + access, accept: "application/json" }, numericMode: "lossless-integers" })).data, metric, subject);
  }
  return Object.freeze({ egvs: (w) => read("egvs", w), events: (w) => read("events", w), calibrations: (w) => read("calibrations", w), alerts: (w) => read("alerts", w), devices: () => read("devices", {}), dataRange: (p = {}) => read("data-range", p) });
}
function createDexcomProvider(options) {
  const base = origin(options), environment = options.environment ?? "sandbox", providerId = text(options.id ?? "dexcom", 128), clientId = secret(options.clientId), clientSecret = secret(options.clientSecret);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError("invalid-input");
  let redirect;
  try {
    redirect = new URL(options.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const redirectUri = redirect.href;
  const branches = [...options.metrics ?? ["egvs", "events", "calibrations", "alerts", "devices", "data-range"]];
  if (!branches.length || new Set(branches).size !== branches.length || branches.some((m) => !Object.hasOwn(dexcomReads, m))) throw new CloudError("invalid-input");
  const interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 365 * day), overlap = integer(options.uploadOverlapMs ?? 3e5, 0, 30 * day), alertDays = integer(options.recentAlertDays ?? 7, 1, 365), fullEvery = integer(options.fullReconciliationMs ?? 30 * day, interval, 365 * day), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e5), partBytes = integer(options.maxPartBytes ?? 512 * 1024, 1024, 3 * 1024 * 1024), start = options.historyStartMs === void 0 ? void 0 : integer(options.historyStartMs, 0, Date.UTC(9998, 0, 1));
  const config = [providerId, base, clientId, redirectUri, branches, interval, overlap, alertDays, fullEvery, maxPages, partBytes, start ?? null], tag = hash(JSON.stringify(config)), key = crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const message = (c, meta) => encoder.encode(JSON.stringify([config, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  const seal = async (c, meta) => ({ ...c, providerData: { meta, binding: hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta)))) } });
  async function validate(c) {
    if (c.kind !== "oauth2" || c.scopes.length !== 1 || c.scopes[0] !== "offline_access") throw new CloudError("forbidden");
    secret(c.accessToken);
    secret(c.refreshToken);
    integer(c.expiresAtMs, 1);
    const p = object(c.providerData), meta = object(p.meta), binding = text(p.binding, 64);
    if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (h) => parseInt(h, 16)), message(c, meta))) throw new CloudError("forbidden");
    text(meta.user);
    integer(meta.refreshUntil, 1);
    return meta;
  }
  const api = (ctx, user) => createDexcomDataClient({ request: ctx.request, accessToken: ctx.credential.accessToken, environment, region: options.region, providerUserId: user });
  async function token(ctx, body, previous) {
    let raw;
    try {
      raw = object((await ctx.request({ url: base + "/v3/oauth2/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }).toString() })).data);
    } catch (e) {
      if (e instanceof CloudError && e.upstreamStatus === 400) throw new CloudError("reauthorization-required");
      throw e;
    }
    const accessToken = secret(raw.access_token), refreshToken = secret(raw.refresh_token);
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer" || previous && refreshToken === previous.refreshToken) throw new CloudError("protocol");
    const expiresAtMs = ctx.nowMs + integer(raw.expires_in, 1, 31536e3) * 1e3, refreshSeconds = raw.refresh_expires_in === void 0 ? 31536e3 : integer(raw.refresh_expires_in, 0, 31536e3);
    const credential = { kind: "oauth2", accessToken, refreshToken, expiresAtMs, scopes: ["offline_access"] }, refreshUntil = ctx.nowMs + (refreshSeconds || 31536e3) * 1e3;
    if (previous) return seal(credential, { ...object(object(previous.providerData).meta), refreshUntil });
    const proof = await createDexcomDataClient({ request: ctx.request, accessToken, environment, region: options.region }).dataRange();
    return seal(credential, { user: text(proof.userId), refreshUntil });
  }
  const metrics = {};
  for (const m of branches) metrics[m] = { scopes: ["offline_access"], minIntervalMs: interval };
  const record = async (id, data) => ({ id, revision: await hash(JSON.stringify(data)), data });
  return {
    id: providerId,
    environment,
    origins: [base],
    authKinds: ["oauth2"],
    metrics,
    maxConcurrency: 1,
    rate: { app: [{ limit: 6e4, windowMs: 36e5 }] },
    oauth: { authorizationUrl: base + "/v3/oauth2/login", clientId, redirectUri, scopes: ["offline_access"], pkce: { unsupportedReason: "The public confidential Dexcom v3 OAuth contract does not document PKCE support." } },
    async exchangeCode(ctx) {
      if (ctx.redirectUri !== redirectUri || ctx.verifier !== void 0 || ctx.requestedScopes.length !== 1 || ctx.requestedScopes[0] !== "offline_access" || ctx.target.environment !== environment) throw new CloudError("forbidden");
      const c = await token(ctx, { grant_type: "authorization_code", code: text(ctx.code, 8192), redirect_uri: redirectUri });
      if (ctx.target.providerUserId !== void 0 && object(object(c.providerData).meta).user !== ctx.target.providerUserId) throw new CloudError("forbidden");
      return c;
    },
    async refresh(ctx) {
      const meta = await validate(ctx.credential);
      if (ctx.target.environment !== environment || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== meta.user) throw new CloudError("forbidden");
      if (ctx.nowMs >= Number(meta.refreshUntil)) throw new CloudError("reauthorization-required");
      return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken) }, ctx.credential);
    },
    async verify(ctx) {
      const meta = await validate(ctx.credential);
      if (ctx.target.environment !== environment || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== meta.user) throw new CloudError("forbidden");
      await api(ctx, text(meta.user)).dataRange();
      return { providerUserId: text(meta.user), scopes: ["offline_access"] };
    },
    async fetchPage(ctx) {
      const meta = await validate(ctx.credential), user = text(ctx.target.providerUserId), metric = ctx.metric;
      if (ctx.target.environment !== environment || meta.user !== user || !Object.hasOwn(metrics, metric) || ctx.notification) throw new CloudError("forbidden");
      const client = api(ctx, user);
      let newCycle = false;
      let c;
      if (ctx.cursor === null) c = { v: 1, tag: await tag, account: ctx.target.id, user, metric, done: true, floor: start ?? Math.max(0, Math.floor(ctx.nowMs / day) * day - 30 * day), lastSync: 0, lastFull: 0, anchor: 0, full: true, root: 0, end: 0, stack: [], part: 0, cycle: "", pages: 0 };
      else {
        c = JSON.parse(JSON.stringify(ctx.cursor));
        if (c.v !== 1 || c.tag !== await tag || c.account !== ctx.target.id || c.user !== user || c.metric !== metric || encoder.encode(JSON.stringify(c)).length > 8192 || typeof c.done !== "boolean" || typeof c.full !== "boolean" || !Array.isArray(c.stack) || c.stack.length > 64 || typeof c.cycle !== "string" || c.cycle.length > 64) throw new CloudError("protocol");
        for (const n of [c.floor, c.lastSync, c.lastFull, c.anchor, c.root, c.end, c.part, c.pages]) integer(n, 0, Date.UTC(9998, 0, 1));
        for (const pair of c.stack) if (!Array.isArray(pair) || pair.length !== 2 || integer(pair[0]) < c.root || integer(pair[1]) <= pair[0] || pair[1] > Math.min(Math.floor(c.root / day) * day + day, c.end)) throw new CloudError("protocol");
        if (c.part > maxPages || c.pages > maxPages || !c.done && (c.root > c.end || c.floor > c.root)) throw new CloudError("protocol");
      }
      const finish = () => {
        c.done = true;
        c.lastSync = c.anchor;
        if (c.full) c.lastFull = c.anchor;
      }, page = (records2 = []) => ({ records: records2, cursor: c, hasMore: !c.done });
      if (c.done) {
        newCycle = true;
        c.full = !c.lastSync || ctx.nowMs - c.lastFull >= fullEvery;
        c.anchor = ctx.nowMs;
        c.end = ctx.nowMs + 1;
        c.root = Math.max(c.floor, Math.floor((c.full ? c.floor : ctx.nowMs - alertDays * day) / day) * day);
        c.stack = [];
        c.part = 0;
        c.pages = 0;
        c.cycle = await hash(JSON.stringify([c.tag, user, metric, c.anchor]));
        c.done = false;
        if (!c.full && temporal.includes(metric) && metric !== "alerts") {
          const raw2 = await client.dataRange({ lastSyncTime: wireTime(Math.max(0, c.lastSync - overlap)) }), range = raw2[metric];
          if (range === void 0 || range === null) {
            finish();
            return page();
          }
          const r = object(range), from2 = instant(object(r.start).systemTime), to2 = instant(object(r.end).systemTime);
          c.root = Math.max(c.floor, Math.floor(from2 / day) * day);
          c.end = Math.min(c.end, Math.floor(to2 / day) * day + day);
        }
      }
      if (metric === "devices" || metric === "data-range") {
        const raw2 = metric === "devices" ? await client.devices() : await client.dataRange();
        if (encoder.encode(JSON.stringify(raw2)).length > partBytes) throw new CloudError("capacity");
        finish();
        return page([await record(metric, { kind: "snapshot", cycle: c.cycle, raw: raw2 })]);
      }
      if (c.root >= c.end) {
        finish();
        return page();
      }
      if (newCycle) return page();
      if (c.pages >= maxPages) throw new CloudError("capacity");
      const end = Math.min(Math.floor(c.root / day) * day + day, c.end);
      if (!c.stack.length) c.stack.push([c.root, end]);
      const [from, to] = c.stack.shift();
      let raw;
      try {
        raw = await client[metric]({ startDate: wireTime(from), endDate: wireTime(to) });
        if (encoder.encode(JSON.stringify(raw)).length > partBytes) throw new CloudError("capacity");
      } catch (e) {
        if (!(e instanceof CloudError) || e.code !== "capacity" && e.upstreamStatus !== 413 || to - from <= 1 || c.stack.length >= 63) throw e;
        const mid = from + Math.floor((to - from) / 2);
        c.stack.unshift([from, mid], [mid, to]);
        c.pages++;
        return page();
      }
      c.pages++;
      const windowId = await hash(JSON.stringify([c.tag, user, metric, c.root])), records = [await record(windowId + ":" + c.part, { kind: "window-part", windowId, cycle: c.cycle, part: c.part, metric, from, to, clock: "Dexcom nominal device systemTime; not verified UTC", raw })];
      c.part++;
      if (!c.stack.length) {
        records.push(await record(windowId + ":manifest", { kind: "window-manifest", windowId, cycle: c.cycle, parts: c.part, metric, from: c.root, to: end, boundaries: "[from,to)", absence: "complete query result only; not account-wide deletion proof" }));
        c.root = Math.floor(c.root / day) * day + day;
        c.part = 0;
        if (c.root >= c.end) finish();
      }
      return page(records);
    }
  };
}
function assembleDexcomWindows(records) {
  const manifests = [], parts = /* @__PURE__ */ new Map();
  for (const r of records) {
    if (r.deleted || !r.data || typeof r.data !== "object" || Array.isArray(r.data)) continue;
    const d = object(r.data);
    if (d.kind === "window-manifest") manifests.push(d);
    if (d.kind === "window-part") {
      const id = text(d.windowId, 64);
      let p = parts.get(id);
      if (!p) {
        p = /* @__PURE__ */ new Map();
        parts.set(id, p);
      }
      p.set(integer(d.part), d);
    }
  }
  return manifests.map((m) => {
    const active = [];
    for (let i = 0; i < integer(m.parts, 1, 1e5); i++) {
      const p = parts.get(text(m.windowId, 64))?.get(i);
      if (!p || p.cycle !== m.cycle) return { windowId: m.windowId, status: "updating", parts: [] };
      active.push(p);
    }
    return { windowId: m.windowId, status: "complete", metric: m.metric, from: m.from, to: m.to, parts: active };
  });
}
export {
  assembleDexcomWindows,
  createDexcomDataClient,
  createDexcomProvider,
  dexcomReads
};
