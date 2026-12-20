// src/integrations/honor/cloud/auth.ts
import { CloudError } from "./helpers.js";
var honorAccountOrigin = "https://hnoauth-login.cloud.honor.com";
var honorAuthText = (v, max = 16384) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f\\]/.test(v)) throw new CloudError("invalid-input");
  return v;
};
var honorAuthInteger = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
};
var honorAuthObject = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function honorReadScopes(input) {
  if (!Array.isArray(input) || !input.length || input.length > 64) throw new CloudError("invalid-input");
  return Object.freeze([...new Set(input.map((s) => {
    honorAuthText(s, 256);
    if (s !== "openid" && !/^https:\/\/www\.hihonor\.com\/healthkit\/[a-z]+\.read$/.test(s)) throw new CloudError("invalid-input");
    return s;
  }))].sort());
}
var abort = (signal) => {
  if (signal.aborted) throw new CloudError("closed");
};
var resultError = (r, headers) => {
  const status = headers["nsp_status"];
  if (status !== void 0 && status !== "0" && status !== "200") throw new CloudError(status === "403" ? "forbidden" : status === "6" || status === "102" ? "reauthorization-required" : "provider-error");
  if (r.error !== void 0 || r.sub_error !== void 0) {
    const sub = r.sub_error;
    throw new CloudError([11205, 31204, 20155, 20156].includes(sub) ? "reauthorization-required" : sub === 60005 ? "transient" : r.error === 1203 && ![12303, 12304, 31202, 31218].includes(sub) ? "transient" : "provider-error");
  }
};
function createHonorOAuth(options) {
  const appId = honorAuthText(options.appId, 256), secret = honorAuthText(options.clientSecret), redirect = honorAuthText(options.redirectUri, 2048), ceiling = honorReadScopes(["openid", ...options.scopes]);
  const url = new URL(redirect), maxCached = honorAuthInteger(options.maxCachedTokens ?? 128, 1, 4096);
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) throw new CloudError("invalid-input");
  const redirectUri = url.href;
  const config = Object.freeze({ authorizationUrl: honorAccountOrigin + "/oauth2/v3/authorize", clientId: appId, redirectUri, scopes: ceiling, authorizationParameters: Object.freeze({ access_type: "offline" }), pkce: Object.freeze({ unsupportedReason: "The public HONOR confidential authorize/code2at references specify client_secret and do not document PKCE parameters or S256 enforcement;no automatic downgrade from an attempted PKCE exchange." }) });
  const cache = /* @__PURE__ */ new Map();
  const post = async (ctx, path, form) => {
    abort(ctx.signal);
    let response;
    try {
      response = await ctx.request({ url: honorAccountOrigin + path, method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() });
    } catch (e) {
      abort(ctx.signal);
      if (e instanceof CloudError) throw e;
      throw new CloudError("provider-error");
    }
    abort(ctx.signal);
    const row = honorAuthObject(response.data);
    resultError(row, response.headers);
    return response;
  };
  const tokenInfo = async (ctx, accessToken) => {
    binding(ctx);
    const access = honorAuthText(accessToken);
    const digest2 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(access)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    abort(ctx.signal);
    let existing = cache.get(digest2);
    if (existing?.response) {
      if (existing.expiresAtMs <= ctx.nowMs) throw new CloudError("reauthorization-required");
      return structuredClone(existing.response);
    }
    if (existing?.pending) {
      const response = await existing.pending;
      abort(ctx.signal);
      if (existing.expiresAtMs <= ctx.nowMs) throw new CloudError("reauthorization-required");
      return structuredClone(response);
    }
    for (const [k, v] of cache) if (v.response && v.expiresAtMs <= ctx.nowMs) cache.delete(k);
    if (cache.size >= maxCached) throw new CloudError("capacity");
    const entry = { expiresAtMs: 0 };
    cache.set(digest2, entry);
    entry.pending = (async () => {
      const response = await post(ctx, "/rest.php?nsp_svc=hihonor.oauth2.user.getTokenInfo", { access_token: access, open_id: "OPENID" }), row = honorAuthObject(response.data);
      if (row.client_id !== appId) throw new CloudError("forbidden");
      honorAuthText(row.open_id, 2048);
      honorAuthInteger(row.expire_in, 1, 31536e3);
      const granted = honorReadScopes(honorAuthText(row.scope, 16384).split(/\s+/).filter(Boolean));
      if (!granted.includes("openid") || granted.some((s) => !ceiling.includes(s)) || row.union_id !== void 0 && typeof row.union_id !== "string") throw new CloudError("forbidden");
      if (new TextEncoder().encode(JSON.stringify(response)).length > 65536) throw new CloudError("capacity");
      entry.expiresAtMs = honorAuthInteger(ctx.nowMs + Number(row.expire_in) * 1e3);
      entry.response = structuredClone(response);
      delete entry.pending;
      return structuredClone(entry.response);
    })().catch((e) => {
      cache.delete(digest2);
      throw e;
    });
    return entry.pending;
  };
  const binding = (ctx) => {
    if (ctx.target.providerId !== "honor") throw new CloudError("forbidden");
    honorAuthInteger(ctx.nowMs);
    abort(ctx.signal);
  };
  const verify = async (ctx) => {
    binding(ctx);
    if (ctx.credential.kind !== "oauth2") throw new CloudError("forbidden");
    const info = (await tokenInfo(ctx, ctx.credential.accessToken)).data, grants = honorReadScopes(info.scope.split(/\s+/).filter(Boolean));
    if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== info.open_id || grants.some((s) => !ctx.credential.scopes.includes(s))) throw new CloudError("forbidden");
    return { providerUserId: info.open_id, scopes: grants };
  };
  const token = async (ctx, form, requested, previous) => {
    binding(ctx);
    const response = await post(ctx, "/oauth2/v3/token", { ...form, client_id: appId, client_secret: secret }), raw = honorAuthObject(response.data);
    if (raw.token_type !== "Bearer") throw new CloudError("protocol");
    const accessToken = honorAuthText(raw.access_token), grants = honorReadScopes(honorAuthText(raw.scope).split(/\s+/).filter(Boolean));
    let seconds = honorAuthInteger(raw.expires_in, 1, 31536e3);
    if (!grants.includes("openid") || grants.some((s) => !ceiling.includes(s) || !requested.includes(s))) throw new CloudError("forbidden");
    let subject;
    if (previous) {
      const meta = honorAuthObject(previous.providerData);
      subject = honorAuthText(ctx.target.providerUserId, 2048);
      if (meta.v !== 1 || meta.appId !== appId || meta.subject !== subject) throw new CloudError("forbidden");
    } else {
      const info = (await tokenInfo(ctx, accessToken)).data;
      subject = info.open_id;
      seconds = Math.min(seconds, info.expire_in);
      const actual = honorReadScopes(info.scope.split(/\s+/).filter(Boolean));
      if (actual.length !== grants.length || actual.some((s) => !grants.includes(s)) || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== subject) throw new CloudError("forbidden");
    }
    return {
      kind: "oauth2",
      accessToken,
      expiresAtMs: honorAuthInteger(ctx.nowMs + seconds * 1e3),
      scopes: grants,
      ...raw.refresh_token === void 0 ? previous?.refreshToken ? { refreshToken: previous.refreshToken } : {} : { refreshToken: honorAuthText(raw.refresh_token) },
      providerData: { v: 1, appId, subject }
    };
  };
  return Object.freeze({
    config,
    /** Successful results cached per token in this host instance until expire_in. A private copy protects future verification from caller mutation. Cache is bounded; restart requires fresh verification. */
    tokenInfo,
    verify,
    /** CloudEngine callback only: validates its persisted redirect/requested scope binding; no public state/code exchange shortcut. */
    exchange: async (ctx) => {
      if (ctx.redirectUri !== redirectUri || ctx.verifier !== void 0 || !ctx.requestedScopes.includes("openid") || ctx.requestedScopes.some((s) => !ceiling.includes(s))) throw new CloudError("forbidden");
      return token(ctx, { grant_type: "authorization_code", code: honorAuthText(ctx.code), redirect_uri: redirectUri }, ctx.requestedScopes);
    },
    refresh: async (ctx) => {
      if (ctx.credential.kind !== "oauth2" || !ctx.credential.scopes.includes("openid")) throw new CloudError("forbidden");
      const meta = honorAuthObject(ctx.credential.providerData);
      if (meta.v !== 1 || meta.appId !== appId || meta.subject !== ctx.target.providerUserId) throw new CloudError("forbidden");
      return token(ctx, { grant_type: "refresh_token", refresh_token: honorAuthText(ctx.credential.refreshToken) }, ctx.credential.scopes, ctx.credential);
    },
    /** Privileged host operation: revokes HONOR's AT/RT pair. Also disconnect the local CloudEngine account, even if remote revocation fails. */
    revoke: async (ctx) => {
      binding(ctx);
      if (ctx.credential.kind !== "oauth2") throw new CloudError("forbidden");
      await verify(ctx);
      const result = await post(ctx, "/oauth2/v3/revoke", { token: honorAuthText(ctx.credential.accessToken) });
      if (Object.keys(honorAuthObject(result.data)).length) throw new CloudError("protocol");
      const access = honorAuthText(ctx.credential.accessToken), digest2 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(access)))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const cached = cache.get(digest2);
      if (cached) cached.expiresAtMs = 0;
      return result;
    }
  });
}

// src/integrations/honor/cloud/provider.ts
import { CloudError as CloudError2 } from "./helpers.js";
import { createHonorClient, honorHealthOrigins, honorSampleScopes, honorStatisticScopes, honorHealthScopes, honorSportTypes } from "./honor.js";
var day = 864e5;
var digest = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(v))))].map((b) => b.toString(16).padStart(2, "0")).join("");
function createHonorProvider(options) {
  const oauth = createHonorOAuth(options), environment = options.environment ?? "production", floor = honorAuthInteger(options.historyStartMs), window = honorAuthInteger(options.windowMs ?? day, 1, 7 * day), overlap = honorAuthInteger(options.overlapMs ?? window, 1, 180 * day), interval = honorAuthInteger(options.minimumSyncIntervalMs ?? 9e5, 1e3, 7 * day), maxPages = honorAuthInteger(options.maxPagesPerCycle ?? 1e4, 1, 1e5);
  if (!Object.hasOwn(honorHealthOrigins, environment) || !Array.isArray(options.feeds) || !options.feeds.length || options.feeds.length > 64 || !options.rate) throw new CloudError2("invalid-input");
  const appId = honorAuthText(options.appId, 256), secretId = honorAuthText(options.secretId, 4096), maxEntries = options.maxEntries;
  const rate = structuredClone(options.rate), feeds = /* @__PURE__ */ new Map();
  for (const original of options.feeds) {
    const f = structuredClone(original), metric = honorAuthText(f.metric, 128);
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(metric) || ["__proto__", "constructor", "prototype"].includes(metric) || feeds.has(metric)) throw new CloudError2("invalid-input");
    let required;
    if (f.kind === "samples") {
      if (!Object.hasOwn(honorSampleScopes, f.dataType)) throw new CloudError2("invalid-input");
      required = [honorSampleScopes[f.dataType]];
    } else {
      const allowed = f.kind === "statistics" ? honorStatisticScopes : f.kind === "health-records" ? honorHealthScopes : f.kind === "sport-records" ? Object.fromEntries(honorSportTypes.map((t) => [t, "https://www.hihonor.com/healthkit/activityrecord.read"])) : {};
      if (!Array.isArray(f.dataTypes) || !f.dataTypes.length || f.dataTypes.length > Object.keys(allowed).length || new Set(f.dataTypes).size !== f.dataTypes.length || f.dataTypes.some((t) => !Object.hasOwn(allowed, t))) throw new CloudError2("invalid-input");
      required = f.dataTypes.map((t) => allowed[t]);
    }
    const grants = honorReadScopes([...required, ...f.additionalScopes ?? []]);
    if (grants.some((s) => !oauth.config.scopes.includes(s))) throw new CloudError2("forbidden");
    feeds.set(metric, { feed: f, scopes: grants, floor: honorAuthInteger(f.historyStartMs ?? floor) });
  }
  const clientOptions = Object.freeze({ appId, secretId, environment, ...maxEntries === void 0 ? {} : { maxEntries } });
  createHonorClient(() => {
    throw new CloudError2("closed");
  }, clientOptions);
  const tag = digest({ appId, environment, floor, window, overlap, feeds: [...feeds] });
  const provider = {
    id: "honor",
    environment,
    origins: [honorHealthOrigins[environment], honorAccountOrigin],
    authKinds: ["oauth2"],
    oauth: oauth.config,
    metrics: Object.fromEntries([...feeds].map(([metric, f]) => [metric, { scopes: f.scopes, minIntervalMs: interval }])),
    rate,
    maxConcurrency: 2,
    verify: oauth.verify,
    exchangeCode: oauth.exchange,
    refresh: oauth.refresh,
    async fetchPage(ctx) {
      const item = feeds.get(ctx.metric), fingerprint = await tag, subject = honorAuthText(ctx.target.providerUserId, 2048);
      if (ctx.signal.aborted) throw new CloudError2("closed");
      if (ctx.target.providerId !== "honor" || ctx.target.environment !== environment || ctx.credential.kind !== "oauth2" || !item || item.scopes.some((s) => !ctx.credential.scopes.includes(s)) || ctx.notification) throw new CloudError2("forbidden");
      const now = honorAuthInteger(ctx.nowMs, item.floor + 2), bound = { v: 1, tag: fingerprint, account: ctx.target.id, owner: ctx.target.ownerId, user: ctx.target.targetUserId, subject, metric: ctx.metric };
      let cursor;
      if (ctx.cursor === null) cursor = { ...bound, anchor: now - 1, next: item.floor, pages: 0, done: false };
      else {
        const raw = honorAuthObject(ctx.cursor);
        if (Object.keys(raw).length !== 11 || Object.entries(bound).some(([k, v]) => raw[k] !== v) || typeof raw.done !== "boolean") throw new CloudError2("protocol");
        const anchor = honorAuthInteger(raw.anchor, item.floor + 1, now - 1), next = honorAuthInteger(raw.next, item.floor, anchor), pages = honorAuthInteger(raw.pages, 1, maxPages);
        if (raw.done !== (next === anchor)) throw new CloudError2("protocol");
        cursor = { ...bound, anchor, next, pages, done: raw.done };
        if (cursor.done) {
          const start = Math.max(item.floor, item.floor + Math.floor((cursor.anchor - overlap - item.floor) / window) * window);
          cursor = { ...bound, anchor: now - 1, next: start, pages: 0, done: false };
        }
      }
      if (cursor.pages >= maxPages) throw new CloudError2("capacity");
      const fromMs = cursor.next, toMs = Math.min(fromMs + window, cursor.anchor), client = createHonorClient(() => ctx, clientOptions);
      let response;
      try {
        const q = { fromMs, toMs, signal: ctx.signal }, f = item.feed;
        response = f.kind === "samples" ? await client.sampleSets({ ...q, dataTypes: [f.dataType] }) : f.kind === "statistics" ? await client.statistics({ ...q, dataTypes: f.dataTypes }) : f.kind === "health-records" ? await client.healthRecords({ ...q, dataTypes: f.dataTypes }) : await client.sportRecords({ ...q, dataTypes: f.dataTypes });
      } catch (e) {
        if (e instanceof CloudError2 && e.code === "reauthorization-required") throw new CloudError2("unauthorized");
        throw e;
      }
      if (ctx.signal.aborted) throw new CloudError2("closed");
      const body = response.data;
      return {
        records: [{ id: "query:" + await digest([fingerprint, bound.account, bound.owner, bound.user, subject, ctx.metric, fromMs, toMs]), revision: await digest(body), observedTimeMs: now, data: body }],
        cursor: { ...bound, anchor: cursor.anchor, next: toMs, pages: cursor.pages + 1, done: toMs === cursor.anchor },
        hasMore: toMs !== cursor.anchor
      };
    }
  };
  return Object.freeze(provider);
}
export {
  createHonorOAuth,
  createHonorProvider,
  honorAccountOrigin,
  honorReadScopes
};
