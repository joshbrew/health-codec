// src/integrations/oura/cloud/oura.ts
import { CloudError, parseCloudJson, verifyHmacSha256 } from "./helpers.js";
var api = "https://api.ouraring.com";
var day = 864e5;
var encoder = new TextEncoder();
var object = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CloudError("protocol");
  return value;
};
var text = (value, max = 512) => {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value)) throw new CloudError("invalid-input");
  return value;
};
var identifier = (value) => {
  const id = text(value);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id)) throw new CloudError("protocol");
  return id;
};
var integer = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new CloudError("invalid-input");
  return value;
};
var hex = (value) => Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");
var sha = async (value) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
var knownScopes = Object.freeze(["email", "personal", "daily", "heartrate", "workout", "tag", "session", "spo2", "heart_health"]);
var scopes = (value) => {
  if (typeof value !== "string" || value.length > 2048) throw new CloudError("protocol");
  const result = [...new Set(value.trim().split(/\s+/).filter(Boolean).map((scope) => scope.startsWith("extapi:") ? scope.slice(7) : scope))];
  if (result.some((scope) => !knownScopes.includes(scope))) throw new CloudError("protocol");
  return result;
};
var dateTime = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value)) return;
  const parsed = Date.parse(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : void 0;
};
var https = (value, loopback = false) => {
  const url = new URL(value);
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(loopback && url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname))) throw new CloudError("invalid-input");
  return url.href;
};
var definitions = [
  ["daily-activity", "daily_activity", "daily", "date"],
  ["daily-cardiovascular-age", "daily_cardiovascular_age", "heart_health", "date"],
  ["daily-readiness", "daily_readiness", "daily", "date"],
  ["daily-resilience", "daily_resilience", "daily", "date"],
  ["daily-sleep", "daily_sleep", "daily", "date"],
  ["daily-spo2", "daily_spo2", "spo2", "date"],
  ["daily-stress", "daily_stress", "daily", "date"],
  ["enhanced-tags", "enhanced_tag", "tag", "date"],
  ["heart-rate", "heartrate", "heartrate", "series"],
  ["rest-mode", "rest_mode_period", "daily", "date"],
  ["ring-battery", "ring_battery_level", "", "series"],
  ["ring-configuration", "ring_configuration", "", "all"],
  ["sessions", "session", "session", "date"],
  ["sleep", "sleep", "daily", "date"],
  ["sleep-time", "sleep_time", "daily", "date"],
  ["tags", "tag", "tag", "date"],
  ["vo2-max", "vO2_max", "heart_health", "date"],
  ["workouts", "workout", "workout", "date"]
];
var ouraCollections = Object.freeze(Object.fromEntries(definitions.map(([metric, route, scope, mode]) => [metric, Object.freeze({ route, scope, mode, byId: mode !== "series", webhookType: route === "vO2_max" ? "vo2_max" : mode !== "series" ? route : null })])));
var ouraScopes = knownScopes;
function reader(options, sandbox) {
  const start = integer(options.historyStartMs, 0, 864e13), window = integer(options.windowDays ?? 30, 1, 90) * day;
  const reconcile = integer(options.reconciliationDays ?? 7, 1, 3650) * day;
  const interval = integer(options.minimumSyncIntervalMs ?? 1e3, 1e3, 31536e6);
  const prefix = `/v2/${sandbox ? "sandbox/" : ""}usercollection/`;
  const metrics = {};
  for (const [metric, , scope] of definitions) metrics[metric] = { scopes: sandbox ? ["sandbox"] : scope ? [scope] : [], minIntervalMs: interval };
  if (!sandbox) metrics["personal-info"] = { scopes: [], minIntervalMs: interval };
  const get = async (ctx, route, params) => {
    const url = new URL(prefix + route, api);
    if (params) url.search = params.toString();
    return object((await ctx.request({ url: url.href, headers: { authorization: `Bearer ${sandbox ? "health-codec-public-sandbox" : ctx.credential.accessToken}` }, numericMode: "lossless-integers" })).data);
  };
  const makeRecord = async (metric, row) => {
    const collection = ouraCollections[metric];
    let id;
    if (collection?.mode === "series") {
      const timestamp = dateTime(row.timestamp);
      if (timestamp === void 0) throw new CloudError("protocol");
      id = await sha(JSON.stringify([timestamp, metric === "heart-rate" ? row.source ?? null : null]));
    } else id = identifier(row.id);
    const observed = dateTime(row.timestamp) ?? dateTime(row.bedtime_start) ?? dateTime(row.start_datetime) ?? dateTime(row.start_time);
    return { id, ...observed === void 0 ? {} : { observedTimeMs: observed }, data: row };
  };
  const fetchPage = async (ctx) => {
    if (ctx.metric.startsWith("events-") && !sandbox) return { records: [], cursor: ctx.cursor, hasMore: false };
    if (ctx.metric === "personal-info" && !sandbox) return { records: [await makeRecord(ctx.metric, await get(ctx, "personal_info"))], cursor: null, hasMore: false };
    const definition = ouraCollections[ctx.metric];
    if (!definition) throw new CloudError("invalid-input");
    if (ctx.notification) {
      if (sandbox || !definition.byId) throw new CloudError("protocol");
      const n = ctx.notification, id = identifier(n.objectId);
      if (n.deleted) return { records: [{ id, deleted: true, revision: String(n.eventTimeMs) }], cursor: ctx.cursor, hasMore: false };
      let row;
      try {
        row = await get(ctx, `${definition.route}/${encodeURIComponent(id)}`);
      } catch (error) {
        if (error instanceof CloudError && error.upstreamStatus === 404) throw new CloudError("transient", void 0, 404);
        throw error;
      }
      if (identifier(row.id) !== id) throw new CloudError("protocol");
      return { records: [await makeRecord(ctx.metric, row)], cursor: ctx.cursor, hasMore: false };
    }
    const tag = await sha(JSON.stringify([prefix, start, window, reconcile]));
    let cursor;
    if (ctx.cursor === null) cursor = { v: 1, tag, subject: text(ctx.target.providerUserId), metric: ctx.metric, start, end: start, until: ctx.nowMs, next: null, done: false };
    else {
      cursor = structuredClone(object(ctx.cursor));
      if (cursor.v !== 1 || cursor.tag !== tag || cursor.subject !== ctx.target.providerUserId || cursor.metric !== ctx.metric || typeof cursor.done !== "boolean" || cursor.next !== null && (typeof cursor.next !== "string" || cursor.next.length > 8192)) throw new CloudError("protocol");
      for (const n of [cursor.start, cursor.end, cursor.until]) integer(n, 0, 864e13);
      if (cursor.start > cursor.end || cursor.end > cursor.until) throw new CloudError("protocol");
      if (cursor.done) cursor = { ...cursor, start: Math.max(start, cursor.until - reconcile), end: Math.max(start, cursor.until - reconcile), until: ctx.nowMs, next: null, done: false };
    }
    if (cursor.start > ctx.nowMs || cursor.until > ctx.nowMs) throw new CloudError("invalid-input");
    if (!cursor.next) cursor.end = Math.min(cursor.until, cursor.start + window);
    const params = new URLSearchParams();
    if (definition.mode !== "all") {
      const series = definition.mode === "series";
      params.set(series ? "start_datetime" : "start_date", new Date(cursor.start).toISOString().slice(0, series ? void 0 : 10));
      params.set(series ? "end_datetime" : "end_date", new Date(cursor.end).toISOString().slice(0, series ? void 0 : 10));
    }
    if (cursor.next) params.set("next_token", cursor.next);
    const body = await get(ctx, definition.route, params);
    if (!Array.isArray(body.data) || body.data.length > 1e4 || body.next_token !== null && body.next_token !== void 0 && (typeof body.next_token !== "string" || !body.next_token.length || body.next_token.length > 8192)) throw new CloudError("protocol");
    const next = body.next_token;
    if (next && next === cursor.next) throw new CloudError("protocol");
    const records = await Promise.all(body.data.map((row) => makeRecord(ctx.metric, object(row))));
    const unique = [...new Map(records.map((record) => [record.id, record])).values()];
    cursor.next = next ?? null;
    if (!next) {
      cursor.done = definition.mode === "all" || cursor.end >= cursor.until;
      if (!cursor.done) cursor.start = cursor.end;
    }
    return { records: unique, cursor, hasMore: !cursor.done };
  };
  return { metrics, fetchPage, get };
}
function createOuraProvider(options) {
  const clientId = text(options.clientId), secret = text(options.clientSecret, 16384), redirectUri = https(options.redirectUri, true);
  const requested = [...new Set(options.scopes ?? ["personal", "daily", "heartrate", "workout", "tag", "session", "spo2", "heart_health"])];
  if (!requested.length || requested.some((scope) => !knownScopes.includes(scope))) throw new CloudError("invalid-input");
  if (options.authorizationMode !== void 0 && !["legacy", "universal-link"].includes(options.authorizationMode)) throw new CloudError("invalid-input");
  const reads = reader(options, false), providerId = identifier(options.id ?? "oura");
  const webhookAge = integer(options.webhookMaxAgeMs ?? 39e5, 6e4, day);
  for (const [metric, definition] of Object.entries(ouraCollections)) if (definition.byId) reads.metrics[`events-${metric}`] = { ...reads.metrics[metric] };
  const key = crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const binding = async (token2, candidates, probe) => hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, encoder.encode(JSON.stringify([clientId, providerId, token2, candidates, probe])))));
  async function token(ctx, params, ceiling) {
    const body = object((await ctx.request({ url: `${api}/oauth/token`, method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...params, client_id: clientId, client_secret: secret }).toString() })).data);
    if (typeof body.token_type !== "string" || body.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const access = text(body.access_token, 16384), refresh = text(body.refresh_token, 16384), expires = integer(body.expires_in, 1, 31536e3);
    const probe = body.scope === void 0, granted = probe ? [...ceiling] : scopes(body.scope);
    if (granted.some((scope) => !ceiling.includes(scope))) throw new CloudError("forbidden");
    return {
      kind: "oauth2",
      accessToken: access,
      refreshToken: refresh,
      scopes: granted,
      expiresAtMs: ctx.nowMs + expires * 1e3,
      providerData: { candidates: granted, probe, binding: await binding(access, granted, probe) }
    };
  }
  return {
    id: providerId,
    environment: "production",
    origins: [api],
    authKinds: ["oauth2"],
    metrics: reads.metrics,
    rate: options.rate ?? { app: [{ limit: 5e3, windowMs: 3e5 }], account: [{ limit: 5e3, windowMs: 3e5 }] },
    maxConcurrency: 2,
    oauth: { clientId, redirectUri, scopes: requested, pkce: "S256", authorizationUrl: options.authorizationMode === "universal-link" ? "https://developer.ouraring.com/authorize" : "https://cloud.ouraring.com/oauth/authorize" },
    async exchangeCode(ctx) {
      if (!ctx.verifier) throw new CloudError("forbidden");
      return token(ctx, { grant_type: "authorization_code", code: ctx.code, redirect_uri: ctx.redirectUri, code_verifier: ctx.verifier }, ctx.requestedScopes);
    },
    async refresh(ctx) {
      return token(ctx, { grant_type: "refresh_token", refresh_token: text(ctx.credential.refreshToken, 16384) }, ctx.credential.scopes);
    },
    async verify(ctx) {
      const data = object(ctx.credential.providerData);
      if (!Array.isArray(data.candidates) || data.candidates.some((scope) => typeof scope !== "string" || !knownScopes.includes(scope)) || typeof data.probe !== "boolean") throw new CloudError("forbidden");
      const candidates = data.candidates;
      const expected = await binding(ctx.credential.accessToken, candidates, data.probe);
      if (data.binding !== expected || ctx.credential.scopes.some((scope) => !candidates.includes(scope))) throw new CloudError("forbidden");
      const identity = await reads.get(ctx, "personal_info");
      let granted = [...ctx.credential.scopes];
      if (data.probe) {
        granted = [];
        if (ctx.credential.scopes.includes("email") && typeof identity.email === "string" && identity.email.length) granted.push("email");
        if (ctx.credential.scopes.includes("personal") && ["age", "weight", "height", "biological_sex"].some((field) => identity[field] !== void 0 && identity[field] !== null)) granted.push("personal");
        const probes = { daily: "daily_activity", heartrate: "heartrate", workout: "workout", tag: "enhanced_tag", session: "session", spo2: "daily_spo2", heart_health: "daily_cardiovascular_age" };
        for (const scope of ctx.credential.scopes) if (probes[scope]) {
          const series = scope === "heartrate", end = new Date(ctx.nowMs).toISOString(), begin = new Date(Math.max(0, ctx.nowMs - day)).toISOString();
          const params = new URLSearchParams({ [series ? "start_datetime" : "start_date"]: series ? begin : begin.slice(0, 10), [series ? "end_datetime" : "end_date"]: series ? end : end.slice(0, 10), fields: series ? "timestamp" : "id" });
          try {
            const result = await reads.get(ctx, probes[scope], params);
            if (!Array.isArray(result.data)) throw new CloudError("protocol");
            granted.push(scope);
          } catch (error) {
            if (!(error instanceof CloudError) || error.code !== "forbidden" || error.upstreamStatus !== 403) throw error;
          }
        }
      }
      return { providerUserId: identifier(identity.id), scopes: granted };
    },
    fetchPage: reads.fetchPage,
    async verifyWebhook({ headers, body, nowMs }) {
      const timestamp = headers["x-oura-timestamp"], signature = headers["x-oura-signature"];
      if (!/^\d{10,13}$/.test(timestamp ?? "")) throw new CloudError("forbidden");
      const epoch = Number(timestamp) * (timestamp.length === 13 ? 1 : 1e3);
      if (!Number.isSafeInteger(epoch) || nowMs - epoch > webhookAge || epoch > nowMs + 3e5) throw new CloudError("forbidden");
      const message = new Uint8Array(encoder.encode(timestamp).length + body.length);
      message.set(encoder.encode(timestamp));
      message.set(body, encoder.encode(timestamp).length);
      if (!await verifyHmacSha256(encoder.encode(secret), message, signature)) throw new CloudError("forbidden");
      let event;
      try {
        event = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body)));
      } catch {
        throw new CloudError("protocol");
      }
      const metric = Object.keys(ouraCollections).find((name) => ouraCollections[name].webhookType === event.data_type);
      if (!metric || !["create", "update", "delete"].includes(event.event_type)) throw new CloudError("protocol");
      const eventTimeMs = dateTime(event.event_time);
      if (eventTimeMs === void 0 || eventTimeMs > nowMs + 3e5) throw new CloudError("protocol");
      const objectId = identifier(event.object_id), subject = identifier(event.user_id);
      const id = await sha(JSON.stringify([subject, event.data_type, objectId, event.event_type, event.event_time]));
      return {
        id,
        providerUserId: subject,
        metrics: [],
        objects: [{ metric, notification: { objectId, eventTimeMs, deleted: event.event_type === "delete" } }],
        records: [{ metric: `events-${metric}`, record: { id, observedTimeMs: eventTimeMs, data: event } }]
      };
    }
  };
}
function createOuraSandboxProvider(options) {
  const reads = reader(options, true);
  return {
    id: identifier(options.id ?? "oura-sandbox"),
    environment: "sandbox",
    origins: [api],
    authKinds: ["api-key"],
    metrics: reads.metrics,
    rate: options.rate ?? { app: [{ limit: 100, windowMs: 6e4 }] },
    maxConcurrency: 1,
    async verify(ctx) {
      if (ctx.credential.accessToken !== "public-synthetic" || ctx.credential.scopes.join(" ") !== "sandbox") throw new CloudError("forbidden");
      return { providerUserId: "oura-generated-sandbox", scopes: ["sandbox"] };
    },
    fetchPage: reads.fetchPage
  };
}
function createOuraSubscriptionClient(options) {
  const headers = Object.freeze({ "x-client-id": text(options.clientId), "x-client-secret": text(options.clientSecret, 16384), "content-type": "application/json" });
  const request = options.request;
  if (typeof request !== "function") throw new CloudError("invalid-input");
  const call = async (suffix, method, body) => (await request({ url: `${api}/v2/webhook/subscription${suffix}`, method, headers, ...body === void 0 ? {} : { body: JSON.stringify(body) } })).data;
  const validate = (value, partial) => {
    const result = { verification_token: text(value.verificationToken, 256) };
    if (value.verificationToken.length < 32 || value.verificationToken === headers["x-client-secret"]) throw new CloudError("invalid-input");
    if (value.callbackUrl !== void 0) {
      const url = new URL(https(value.callbackUrl));
      if (url.search) throw new CloudError("invalid-input");
      result.callback_url = url.href;
    }
    if (value.eventType !== void 0) {
      if (!["create", "update", "delete"].includes(value.eventType)) throw new CloudError("invalid-input");
      result.event_type = value.eventType;
    }
    if (value.dataType !== void 0) {
      if (!Object.values(ouraCollections).some((item) => item.webhookType === value.dataType)) throw new CloudError("invalid-input");
      result.data_type = value.dataType;
    }
    if (!partial && ["callback_url", "event_type", "data_type"].some((field) => result[field] === void 0)) throw new CloudError("invalid-input");
    return result;
  };
  const client = Object.freeze({
    list: () => call("", "GET"),
    get: (id) => call(`/${identifier(id)}`, "GET"),
    create: (input) => call("", "POST", validate(input, false)),
    update: (id, input) => call(`/${identifier(id)}`, "PUT", validate(input, true)),
    renew: (id) => call(`/renew/${identifier(id)}`, "PUT"),
    delete: (id) => call(`/${identifier(id)}`, "DELETE")
  });
  return client;
}
function createOuraDataClient(options) {
  if (typeof options.request !== "function" || options.sandbox !== void 0 && typeof options.sandbox !== "boolean" || options.sandbox && options.accessToken !== void 0) throw new CloudError("invalid-input");
  const sandbox = options.sandbox === true;
  const authorization = `Bearer ${sandbox ? "health-codec-public-sandbox" : text(options.accessToken, 16384)}`;
  const prefix = `${api}/v2/${sandbox ? "sandbox/" : ""}usercollection/`, request = options.request;
  const read = async (route, query = new URLSearchParams()) => object((await request({ url: prefix + route + (query.size ? `?${query}` : ""), headers: { authorization }, numericMode: "lossless-integers" })).data);
  const definition = (metric) => {
    if (!Object.hasOwn(ouraCollections, metric)) throw new CloudError("invalid-input");
    return ouraCollections[metric];
  };
  return Object.freeze({
    /** One bounded native page; calendar labels for daily collections, offset timestamps for time series. Follow next_token explicitly. @see https://cloud.ouraring.com/v2/docs */
    list(metric, input = {}) {
      const d = definition(metric), query = new URLSearchParams();
      if (d.mode === "all" && (input.start !== void 0 || input.end !== void 0)) throw new CloudError("invalid-input");
      const parsed = [];
      for (const [key, value] of [["start", input.start], ["end", input.end]]) if (value !== void 0) {
        let valid = dateTime(value);
        if (d.mode !== "series" && /^\d{4}-\d\d-\d\d$/.test(value)) {
          const parsedDate = Date.parse(value);
          if (Number.isFinite(parsedDate) && new Date(parsedDate).toISOString().slice(0, 10) === value) valid = parsedDate;
        }
        if (valid === void 0) throw new CloudError("invalid-input");
        parsed.push(valid);
        query.set(`${key}_${d.mode === "series" ? "datetime" : "date"}`, value);
      }
      if (parsed.length === 2 && parsed[0] > parsed[1]) throw new CloudError("invalid-input");
      if (input.nextToken !== void 0) query.set("next_token", text(input.nextToken, 8192));
      if (input.fields !== void 0) {
        if (!Array.isArray(input.fields) || !input.fields.length || input.fields.length > 128 || input.fields.some((field) => typeof field !== "string" || !/^[A-Za-z_][A-Za-z0-9_.]{0,127}$/.test(field))) throw new CloudError("invalid-input");
        query.set("fields", [...new Set(input.fields)].join(","));
      }
      return read(d.route, query);
    },
    /** Exact document ID. Time series have no document-by-ID route. Native nullable fields remain nullable. */
    get(metric, objectId) {
      const d = definition(metric);
      if (!d.byId) throw new CloudError("invalid-input");
      return read(`${d.route}/${identifier(objectId)}`);
    },
    /** Latest native time-series response. A missing sample is not interpolated. */
    latest(metric) {
      const d = definition(metric);
      if (d.mode !== "series") throw new CloudError("invalid-input");
      return read(d.route, new URLSearchParams({ latest: "true" }));
    },
    /** Production personal information; sandbox does not expose this route. Scope restrictions still apply. */
    personalInfo() {
      if (sandbox) throw new CloudError("invalid-input");
      return read("personal_info");
    }
  });
}
async function answerOuraWebhookChallenge(expectedToken, verificationToken, challenge) {
  text(expectedToken, 256);
  if (expectedToken.length < 32 || verificationToken.length > 256) throw new CloudError("forbidden");
  const key = await crypto.subtle.importKey("raw", encoder.encode(expectedToken), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(verificationToken))));
  if (!await verifyHmacSha256(encoder.encode(expectedToken), encoder.encode(expectedToken), signature)) throw new CloudError("forbidden");
  return { challenge: text(challenge, 4096) };
}
export {
  answerOuraWebhookChallenge,
  createOuraDataClient,
  createOuraProvider,
  createOuraSandboxProvider,
  createOuraSubscriptionClient,
  ouraCollections,
  ouraScopes
};
