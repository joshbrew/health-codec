// src/integrations/myfitnesspal/cloud/myfitnesspal.ts
import { CloudError } from "./helpers.js";
var base = "https://api.myfitnesspal.com/v2";
var day = 864e5;
var encoder = new TextEncoder();
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError("invalid-input");
  return s;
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
function date(v) {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new CloudError("invalid-input");
  return s;
}
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
var scopeList = ["diary", "measurements", "private-exercises", "subscriptions"];
var profileFields = ["profiles", "account", "privacy_preferences", "goal_preferences", "location_preferences", "diary_preferences"];
var diaryFields = ["nutritional_contents", "energy", "exercise", "weight_per_set", "distance", "max_speed", "elevation_change"];
var myFitnessPalReads = Object.freeze({ user: "/users/:userId", measurements: "/measurements", measurement: "/measurements/:measurementId", diary: "/diary", entry: "/diary/:entryId", water: "/diary/water", exercise: "/exercises/:exerciseId", subscriptions: "/subscriptions", subscription: "/subscriptions/:subscriptionId" });
function nextToken(link, path, size, initial) {
  if (!link) return;
  const candidates = [...link.matchAll(/<([^>]+)>\s*;\s*rel\s*=\s*"?next"?(?=\s*(?:,|;|$))/g)];
  if (!candidates.length) {
    if (/rel\s*=\s*"?next/.test(link)) throw new CloudError("protocol");
    return;
  }
  if (candidates.length !== 1 || link.length > 16384) throw new CloudError("protocol");
  let u;
  try {
    u = new URL(candidates[0][1]);
  } catch {
    throw new CloudError("protocol");
  }
  if (u.origin !== "https://api.myfitnesspal.com" || u.pathname !== "/v2" + path || u.username || u.password || u.hash) throw new CloudError("protocol");
  const p = u.searchParams;
  for (const k of new Set(p.keys())) {
    if (k === "fields[]") {
      if (JSON.stringify(p.getAll(k)) !== JSON.stringify(initial.getAll(k))) throw new CloudError("protocol");
    } else if (p.getAll(k).length !== 1 || !["page_token", "max_items"].includes(k) && p.get(k) !== initial.get(k) || !["page_token", "max_items"].includes(k) && !initial.has(k)) throw new CloudError("protocol");
  }
  if (p.has("max_items") && p.get("max_items") !== String(size)) throw new CloudError("protocol");
  return text(p.get("page_token"), 4096);
}
function createMyFitnessPalDataClient(options) {
  const clientId = secret(options.clientId), user = id(options.providerUserId), accessToken = secret(options.accessToken), scopes = [...options.scopes];
  if (typeof options.request !== "function" || scopes.some((s) => !scopeList.includes(s)) || new Set(scopes).size !== scopes.length) throw new CloudError("invalid-input");
  const headers = Object.freeze({ authorization: "Bearer " + accessToken, "mfp-client-id": clientId, "mfp-user-id": user, accept: "application/json" });
  async function get(path, q = new URLSearchParams(), scope, size, expectedQuery = q) {
    if (scope && !scopes.includes(scope)) throw new CloudError("forbidden");
    const response = await options.request({ url: base + path + (q.size ? "?" + q : ""), headers, numericMode: "lossless-integers" }), root = object(response.data);
    let rows;
    if (path === "/diary/water") {
      if (date(root.date) !== q.get("date")) throw new CloudError("protocol");
      if (root.cups === void 0 && root.milliliters === void 0) throw new CloudError("protocol");
      rows = [root];
    } else if (size !== void 0) {
      if (!Array.isArray(root.items) || root.items.length > size) throw new CloudError("protocol");
      rows = root.items;
    } else if (root.item !== void 0) {
      rows = [root.item];
    } else if (path.startsWith("/diary/") && Array.isArray(root.items)) {
      rows = root.items;
    } else throw new CloudError("protocol");
    for (const value of rows) {
      const row = object(value);
      if (row.user_id !== void 0 && id(row.user_id) !== user || row.client_id !== void 0 && text(row.client_id) !== clientId) throw new CloudError("forbidden");
    }
    const token = nextToken(response.headers.link, path, size ?? 100, expectedQuery);
    if (size === void 0 && token) throw new CloudError("protocol");
    return { raw: root, ...token ? { nextPageToken: token } : {} };
  }
  async function exact(path, expected, q = new URLSearchParams(), scope) {
    const p = await get(path, q, scope), root = object(p.raw), rows = root.item !== void 0 ? [root.item] : root.items;
    if (!Array.isArray(rows) || rows.length !== 1 || id(object(rows[0]).id) !== expected) throw new CloudError("protocol");
    return p.raw;
  }
  function collection(path, input, scope, types, fields = []) {
    const d = date(input.date), size = integer(input.maxItems ?? 100, 1, 100), q = new URLSearchParams();
    q.set("entry_date", d);
    if (types?.length) q.set("types", types.join(","));
    for (const f of fields) q.append("fields[]", f);
    q.set("max_items", String(size));
    const requestQuery = input.pageToken === void 0 ? q : new URLSearchParams({ page_token: text(input.pageToken, 4096), max_items: String(size) });
    return get(path, requestQuery, scope, size, q);
  }
  return Object.freeze({
    user: () => {
      const q = new URLSearchParams();
      for (const f of profileFields) q.append("fields[]", f);
      return exact("/users/" + user, user, q);
    },
    measurements: async (p) => collection("/measurements", p, "measurements"),
    measurement: async (measurementId) => exact("/measurements/" + id(measurementId), id(measurementId), void 0, "measurements"),
    diary: async (p) => collection("/diary", p, "diary", ["diary_meal", "exercise", "steps", "steps_aggregate"], diaryFields),
    entry: async (entryId) => {
      const q = new URLSearchParams();
      for (const f of diaryFields) q.append("fields[]", f);
      return exact("/diary/" + id(entryId), id(entryId), q, "diary");
    },
    water: async (d) => get("/diary/water", new URLSearchParams({ date: date(d), user_id: user }), "diary").then((p) => p.raw),
    exercise: async (exerciseId, version) => exact("/exercises/" + id(exerciseId), id(exerciseId), version === void 0 ? void 0 : new URLSearchParams({ version: id(version) }), "private-exercises"),
    subscriptions: async (p = {}) => {
      const q = new URLSearchParams({ max_items: String(integer(p.maxItems ?? 100, 1, 100)) });
      if (p.pageToken !== void 0) q.set("page_token", text(p.pageToken, 4096));
      return get("/subscriptions", q, "subscriptions", Number(q.get("max_items")));
    },
    subscription: async (subscriptionId) => exact("/subscriptions/" + id(subscriptionId), id(subscriptionId), void 0, "subscriptions")
  });
}
function calendar(now, zone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    throw new CloudError("invalid-input");
  }
  const p = Object.fromEntries(parts.map((p2) => [p2.type, p2.value]));
  return Date.parse(date(p.year + "-" + p.month + "-" + p.day));
}
function createMyFitnessPalProvider(options) {
  const providerId = text(options.id ?? "myfitnesspal", 128), clientId = secret(options.clientId), clientSecret = secret(options.clientSecret), zone = text(options.calendarTimeZone, 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError("invalid-input");
  calendar(Date.now(), zone);
  let redirect;
  try {
    redirect = new URL(options.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const redirectUri = redirect.href, scopes = [...options.scopes ?? ["diary", "measurements"]], branches = [...options.metrics ?? ["profile", "diary", "measurements", "water"]];
  if (!scopes.length || scopes.some((s) => !scopeList.includes(s)) || new Set(scopes).size !== scopes.length || !branches.length || branches.some((m) => !["profile", "diary", "measurements", "water", "subscriptions"].includes(m)) || new Set(branches).size !== branches.length || branches.some((m) => m !== "profile" && !scopes.includes(m === "water" ? "diary" : m))) throw new CloudError("invalid-input");
  const interval = integer(options.minimumSyncIntervalMs ?? 6 * 36e5, 6e4, 365 * day), fullEvery = integer(options.fullReconciliationMs ?? 30 * day, interval, 365 * day), overlap = integer(options.recentOverlapDays ?? 7, 1, 365), pageSize = integer(options.pageSize ?? 100, 1, 100), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e5), floor = options.historyStartDate === void 0 ? void 0 : Date.parse(date(options.historyStartDate));
  const config = [providerId, clientId, redirectUri, scopes, branches, zone, interval, fullEvery, overlap, pageSize, maxPages, floor ?? null], tag = hash(JSON.stringify(config)), key = crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const message = (c, meta) => encoder.encode(JSON.stringify([config, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  const seal = async (c, meta) => ({ ...c, providerData: { meta, binding: hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta)))) } });
  async function validate(c) {
    if (c.kind !== "oauth2" || !c.scopes.length || c.scopes.some((s) => !scopes.includes(s))) throw new CloudError("forbidden");
    secret(c.accessToken);
    integer(c.expiresAtMs, 1);
    const p = object(c.providerData), meta = object(p.meta), binding = text(p.binding, 64);
    if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (h) => parseInt(h, 16)), message(c, meta))) throw new CloudError("forbidden");
    if (id(meta.user) !== id(meta.tokenUser)) throw new CloudError("forbidden");
    return meta;
  }
  const api = (ctx, user) => createMyFitnessPalDataClient({ request: ctx.request, clientId, accessToken: ctx.credential.accessToken, providerUserId: user, scopes: ctx.credential.scopes });
  async function token(ctx, body, granted, previous) {
    let raw;
    try {
      raw = object((await ctx.request({ url: base + "/oauth2/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }).toString() })).data);
    } catch (e) {
      if (e instanceof CloudError && e.upstreamStatus === 400) throw new CloudError("reauthorization-required");
      throw e;
    }
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const actual = raw.scope === void 0 ? [...granted] : text(raw.scope, 1024).split(/\s+/);
    if (!actual.length || new Set(actual).size !== actual.length || actual.some((s) => !granted.includes(s))) throw new CloudError("forbidden");
    const tokenUser = id(raw.user_id), user = previous ? id(object(object(previous.providerData).meta).user) : tokenUser, c = { kind: "oauth2", accessToken: secret(raw.access_token), refreshToken: raw.refresh_token === void 0 ? previous?.refreshToken : secret(raw.refresh_token), expiresAtMs: ctx.nowMs + integer(raw.expires_in, 1, 31536e3) * 1e3, scopes: actual };
    return seal(c, { user, tokenUser });
  }
  const metrics = {};
  for (const m of branches) metrics[m] = { scopes: m === "profile" ? [] : [m === "water" ? "diary" : m], minIntervalMs: interval };
  const record = async (id2, data) => ({ id: id2, revision: await hash(JSON.stringify(data)), data });
  return {
    id: providerId,
    environment: "production",
    origins: ["https://api.myfitnesspal.com"],
    authKinds: ["oauth2"],
    metrics,
    maxConcurrency: 1,
    rate: options.rate ?? { app: [{ limit: 60, windowMs: 6e4 }], minRequestSpacingMs: 250 },
    oauth: { authorizationUrl: base + "/oauth2/auth", clientId, redirectUri, scopes, pkce: { unsupportedReason: "The public MyFitnessPal confidential OAuth v2 reference does not document PKCE support." } },
    async exchangeCode(ctx) {
      if (ctx.target.environment !== "production" || ctx.redirectUri !== redirectUri || ctx.verifier !== void 0 || !ctx.requestedScopes.length || ctx.requestedScopes.some((s) => !scopes.includes(s))) throw new CloudError("forbidden");
      const c = await token(ctx, { grant_type: "authorization_code", code: text(ctx.code, 8192), redirect_uri: redirectUri }, ctx.requestedScopes);
      if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== object(object(c.providerData).meta).user) throw new CloudError("forbidden");
      return c;
    },
    async refresh(ctx) {
      const meta = await validate(ctx.credential);
      if (ctx.target.environment !== "production" || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== meta.user) throw new CloudError("forbidden");
      if (!ctx.credential.refreshToken) throw new CloudError("reauthorization-required");
      return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken), user_id: id(meta.user) }, ctx.credential.scopes, ctx.credential);
    },
    async verify(ctx) {
      const meta = await validate(ctx.credential), user = id(meta.user);
      if (ctx.target.environment !== "production" || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== user) throw new CloudError("forbidden");
      await api(ctx, user).user();
      return { providerUserId: user, scopes: ctx.credential.scopes };
    },
    async fetchPage(ctx) {
      const meta = await validate(ctx.credential), user = id(ctx.target.providerUserId), metric = ctx.metric;
      if (ctx.target.environment !== "production" || meta.user !== user || !Object.hasOwn(metrics, metric) || ctx.notification) throw new CloudError("forbidden");
      const client = api(ctx, user), today = calendar(ctx.nowMs, zone);
      let c, newCycle = false;
      if (ctx.cursor === null) c = { v: 1, tag: await tag, account: ctx.target.id, user, metric, zone, done: true, floor: floor ?? today - 7 * day, root: 0, end: 0, lastFull: 0, anchor: 0, full: true, part: 0, token: null, seen: [], cycle: "", pages: 0 };
      else {
        c = JSON.parse(JSON.stringify(ctx.cursor));
        if (c.v !== 1 || c.tag !== await tag || c.account !== ctx.target.id || c.user !== user || c.metric !== metric || c.zone !== zone || typeof c.done !== "boolean" || typeof c.full !== "boolean" || typeof c.cycle !== "string" || c.cycle.length > 64 || !Array.isArray(c.seen) || c.seen.length > 64 || c.seen.some((s) => !/^[a-f0-9]{64}$/.test(s)) || encoder.encode(JSON.stringify(c)).length > 8192) throw new CloudError("protocol");
        for (const n of [c.floor, c.root, c.end, c.lastFull, c.anchor, c.part, c.pages]) integer(n);
        if (c.token !== null) text(c.token, 4096);
        if (c.part > 64 || c.pages > maxPages || !c.done && (c.root < c.floor || c.root > c.end)) throw new CloudError("protocol");
      }
      if (c.done) {
        newCycle = true;
        c.full = !c.anchor || ctx.nowMs - c.lastFull >= fullEvery;
        c.anchor = ctx.nowMs;
        c.root = Math.max(c.floor, c.full ? c.floor : today - (overlap - 1) * day);
        c.end = today + day;
        c.part = 0;
        c.token = null;
        c.seen = [];
        c.pages = 0;
        c.cycle = await hash(JSON.stringify([c.tag, user, metric, c.anchor]));
        c.done = false;
      }
      const finish = () => {
        c.done = true;
        if (c.full) c.lastFull = c.anchor;
      }, page = (records2 = []) => ({ records: records2, cursor: c, hasMore: !c.done });
      if (metric === "profile") {
        const raw2 = await client.user();
        finish();
        return page([await record("profile", { kind: "snapshot", cycle: c.cycle, raw: raw2 })]);
      }
      if (c.root >= c.end) {
        finish();
        return page();
      }
      if (newCycle) return page();
      if (c.pages >= maxPages || c.part >= 64) throw new CloudError("capacity");
      const queryDate = new Date(c.root).toISOString().slice(0, 10);
      let raw, next;
      if (metric === "water") raw = await client.water(queryDate);
      else {
        const p = metric === "subscriptions" ? await client.subscriptions({ maxItems: pageSize, ...c.token ? { pageToken: c.token } : {} }) : await client[metric]({ date: queryDate, maxItems: pageSize, ...c.token ? { pageToken: c.token } : {} });
        raw = p.raw;
        next = p.nextPageToken;
      }
      if (encoder.encode(JSON.stringify(raw)).length > 512 * 1024) throw new CloudError("capacity");
      if (next) {
        const fingerprint = await hash(next);
        if (c.seen.includes(fingerprint)) throw new CloudError("protocol");
        c.seen.push(fingerprint);
      }
      c.pages++;
      const windowId = await hash(JSON.stringify([c.tag, user, metric, metric === "subscriptions" ? "snapshot" : queryDate])), records = [await record(windowId + ":" + c.part, { kind: "window-part", windowId, cycle: c.cycle, part: c.part, metric, date: queryDate, zone, clock: "source calendar day; no inferred observation UTC", raw })];
      c.part++;
      c.token = next ?? null;
      if (!next) {
        records.push(await record(windowId + ":manifest", { kind: "window-manifest", windowId, cycle: c.cycle, parts: c.part, metric, date: queryDate, zone, absence: "complete uploaded result only; no global deletion claim" }));
        c.root += day;
        c.part = 0;
        c.seen = [];
        if (metric === "subscriptions" || c.root >= c.end) finish();
      }
      return page(records);
    }
  };
}
function assembleMyFitnessPalWindows(records) {
  const manifests = [], parts = /* @__PURE__ */ new Map();
  for (const r of records) {
    if (r.deleted || !r.data || typeof r.data !== "object" || Array.isArray(r.data)) continue;
    const d = object(r.data);
    if (d.kind === "window-manifest") manifests.push(d);
    if (d.kind === "window-part") {
      const key = text(d.windowId, 64);
      let p = parts.get(key);
      if (!p) {
        p = /* @__PURE__ */ new Map();
        parts.set(key, p);
      }
      p.set(integer(d.part), d);
    }
  }
  return manifests.map((m) => {
    const active = [];
    for (let i = 0; i < integer(m.parts, 1, 64); i++) {
      const p = parts.get(text(m.windowId, 64))?.get(i);
      if (!p || p.cycle !== m.cycle) return { windowId: m.windowId, status: "updating", parts: [] };
      active.push(p);
    }
    return { windowId: m.windowId, status: "complete", metric: m.metric, date: m.date, zone: m.zone, parts: active };
  });
}
export {
  assembleMyFitnessPalWindows,
  createMyFitnessPalDataClient,
  createMyFitnessPalProvider,
  myFitnessPalReads
};
