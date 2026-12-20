// src/integrations/polar/cloud/polar-accesslink.ts
import { CloudError, parseCloudJson, verifyHmacSha256 } from "./helpers.js";
var origin = "https://www.polaraccesslink.com";
var base = `${origin}/v3`;
var day = 864e5;
var encoder = new TextEncoder();
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
var text = (v, max = 512) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
};
var opaque = (v) => {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError("invalid-input");
  return s;
};
var decimal = (v) => {
  const s = typeof v === "number" ? String(integer(v, 1, Number.MAX_SAFE_INTEGER)) : text(v, 19);
  if (!/^[1-9][0-9]{0,18}$/.test(s) || BigInt(s) > 9223372036854775807n) throw new CloudError("protocol");
  return s;
};
var date = (v) => {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s + "T00:00:00Z")) || (/* @__PURE__ */ new Date(s + "T00:00:00Z")).toISOString().slice(0, 10) !== s) throw new CloudError("invalid-input");
  return s;
};
var time = (v) => {
  if (typeof v !== "string" || !/(Z|[+-]\d\d:\d\d)$/.test(v)) return;
  const n = Date.parse(v);
  return Number.isSafeInteger(n) && n >= 0 ? n : void 0;
};
var hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
var digest = async (s) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(s))));
var basic = (id, secret) => {
  if (id.includes(":")) throw new CloudError("invalid-input");
  return `Basic ${btoa(String.fromCharCode(...encoder.encode(text(id, 256) + ":" + text(secret, 4096))))}`;
};
function queryRange(input = {}, required = false, maxDays = 28) {
  const query = new URLSearchParams();
  if (input.from === void 0 && input.to === void 0 && !required) return query;
  const from = date(input.from), to = date(input.to);
  if (from > to || (Date.parse(to) - Date.parse(from)) / day >= maxDays) throw new CloudError("invalid-input");
  query.set("from", from);
  query.set("to", to);
  return query;
}
function flags(query, input, names) {
  for (const name of names) {
    const v = input[name];
    if (v !== void 0) {
      if (typeof v !== "boolean") throw new CloudError("invalid-input");
      query.set(name, String(v));
    }
  }
  return query;
}
function subject(value) {
  if (typeof value === "number" || typeof value === "string" && /^\d+$/.test(value)) return decimal(value);
  const u = new URL(text(value));
  if (!["https://www.polaraccesslink.com", "https://polaraccesslink.com"].includes(u.origin) || u.search || u.hash || !/^\/v3\/users\/[1-9][0-9]*$/.test(u.pathname)) throw new CloudError("protocol");
  return decimal(u.pathname.split("/").at(-1));
}
var polarAccessLinkScope = "accesslink.read_all";
var polarWebhookEvents = Object.freeze(["EXERCISE", "SLEEP", "CONTINUOUS_HEART_RATE", "SLEEP_WISE_CIRCADIAN_BEDTIME", "SLEEP_WISE_ALERTNESS", "ACTIVITY_SUMMARY", "PHYSICAL_INFORMATION"]);
function createPolarAccessLinkClient(options) {
  const request = options.request, user = decimal(options.userId), headers = Object.freeze({ authorization: `Bearer ${text(options.accessToken, 16384)}` }), limit = integer(options.maxExportBytes ?? 8388608, 1, 33554432);
  if (typeof request !== "function") throw new CloudError("invalid-input");
  const send = async (path, method = "GET", body, query) => (await request({ url: base + path + (query?.size ? "?" + query : ""), method, headers: { ...headers, ...body === void 0 ? {} : { "content-type": "application/json" } }, ...body === void 0 ? {} : { body: JSON.stringify(body) }, numericMode: "lossless-integers", ...method === "PUT" ? { allowEmptyResponse: true } : {} })).data;
  const download = async (path, query) => {
    if (!options.requestBytes) throw new CloudError("invalid-input");
    const result = await options.requestBytes({ url: base + path + (query?.size ? "?" + query : ""), headers: { ...headers, accept: path.endsWith("/fit") ? "application/octet-stream" : "application/xml" }, maxResponseBytes: limit });
    if (!(result.bytes instanceof Uint8Array) || result.bytes.length > limit) throw new CloudError("capacity");
    return { bytes: new Uint8Array(result.bytes), contentType: text(result.contentType, 256) };
  };
  const transaction = (kind, id) => {
    if (!["exercise", "activity", "physical"].includes(kind)) throw new CloudError("invalid-input");
    const name = kind === "physical" ? "physical-information" : kind;
    return `/users/${user}/${name}-transactions` + (id === void 0 ? "" : "/" + decimal(id));
  };
  const resource = (kind, tx, id) => transaction(kind, tx) + "/" + (kind === "physical" ? "physical-informations" : kind === "activity" ? "activities" : "exercises") + "/" + decimal(id);
  const biosensing = (kind, input) => send("/users/biosensing/" + kind, "GET", void 0, queryRange(input));
  const client = Object.freeze({
    user: () => send("/users/" + user),
    register: (memberId) => send("/users", "POST", { "member-id": text(memberId, 128) }),
    unregister: () => send("/users/" + user, "DELETE"),
    physicalInfo: () => send("/users/physical-info"),
    exercises: (input = {}) => send("/exercises", "GET", void 0, flags(new URLSearchParams(), input, ["samples", "zones", "route"])),
    exercise: (id, input = {}) => send("/exercises/" + opaque(id), "GET", void 0, flags(new URLSearchParams(), input, ["samples", "zones", "route"])),
    exportExercise: (id, format) => {
      if (!["fit", "tcx", "gpx"].includes(format)) throw new CloudError("invalid-input");
      return download("/exercises/" + opaque(id) + "/" + format);
    },
    activities: (input = {}) => send("/users/activities", "GET", void 0, flags(queryRange(input), input, ["steps", "activity_zones", "inactivity_stamps"])),
    activity: (d, input = {}) => send("/users/activities/" + date(d), "GET", void 0, flags(new URLSearchParams(), input, ["steps", "activity_zones", "inactivity_stamps"])),
    activitySamples: (input = {}) => send("/users/activities/samples", "GET", void 0, queryRange(input)),
    activitySamplesForDate: (d) => send("/users/activities/samples/" + date(d)),
    sleep: () => send("/users/sleep"),
    sleepForDate: (d) => send("/users/sleep/" + date(d)),
    availableSleep: () => send("/users/sleep/available"),
    nightlyRecharge: () => send("/users/nightly-recharge"),
    nightlyRechargeForDate: (d) => send("/users/nightly-recharge/" + date(d)),
    continuousHeartRate: (input) => send("/users/continuous-heart-rate", "GET", void 0, queryRange(input, true)),
    continuousHeartRateForDate: (d) => send("/users/continuous-heart-rate/" + date(d)),
    cardioLoad: () => send("/users/cardio-load"),
    cardioLoadForDate: (d) => send("/users/cardio-load/" + date(d)),
    cardioLoadRange: (input) => send("/users/cardio-load/date", "GET", void 0, queryRange(input, true)),
    cardioLoadDays: (days) => send("/users/cardio-load/period/days/" + integer(days, 1, 180)),
    cardioLoadMonths: (months) => send("/users/cardio-load/period/months/" + integer(months, 1, 6)),
    alertness: (input) => send("/users/sleepwise/alertness" + (input ? "/date" : ""), "GET", void 0, input ? queryRange(input, true) : void 0),
    circadianBedtime: (input) => send("/users/sleepwise/circadian-bedtime" + (input ? "/date" : ""), "GET", void 0, input ? queryRange(input, true) : void 0),
    bodyTemperature: (input) => biosensing("bodytemperature", input),
    skinTemperature: (input) => biosensing("skintemperature", input),
    skinContacts: (input) => biosensing("skincontacts", input),
    ecg: (input) => biosensing("ecg", input),
    spo2: (input) => biosensing("spo2", input),
    legacy: Object.freeze({
      create: (kind) => send(transaction(kind), "POST"),
      list: (kind, tx) => send(transaction(kind, tx)),
      /** Acknowledges consumption upstream. Call only after durable persistence; never used by the poller. */
      commit: (kind, tx) => send(transaction(kind, tx), "PUT"),
      read: (kind, tx, id) => send(resource(kind, tx, id)),
      activitySteps: (tx, id) => send(resource("activity", tx, id) + "/step-samples"),
      activityZones: (tx, id) => send(resource("activity", tx, id) + "/zone-samples"),
      heartRateZones: (tx, id) => send(resource("exercise", tx, id) + "/heart-rate-zones"),
      availableSamples: (tx, id) => send(resource("exercise", tx, id) + "/samples"),
      sample: (tx, id, type) => send(resource("exercise", tx, id) + "/samples/" + integer(type, 0, 65535)),
      export: (tx, id, format, includePauseTimes) => {
        if (!["fit", "tcx", "gpx"].includes(format) || includePauseTimes !== void 0 && (format !== "gpx" || typeof includePauseTimes !== "boolean")) throw new CloudError("invalid-input");
        return download(resource("exercise", tx, id) + "/" + format, includePauseTimes === void 0 ? void 0 : new URLSearchParams({ includePauseTimes: String(includePauseTimes) }));
      }
    })
  });
  return client;
}
function createPolarAccessLinkAdministration(options) {
  const headers = { authorization: basic(options.clientId, options.clientSecret), "content-type": "application/json" };
  const send = async (path, method = "GET", body) => (await options.request({ url: base + path, method, headers, ...body === void 0 ? {} : { body: JSON.stringify(body) }, numericMode: "lossless-integers", ...["/webhooks/activate", "/webhooks/deactivate"].includes(path) ? { allowEmptyResponse: true } : {} })).data;
  const config = (input, partial = false) => {
    const value = {};
    if (!partial || input.events !== void 0) {
      if (!input.events?.length || input.events.length > 7 || new Set(input.events).size !== input.events.length || input.events.some((e) => !polarWebhookEvents.includes(e))) throw new CloudError("invalid-input");
      value.events = [...input.events];
    }
    if (!partial || input.url !== void 0) {
      const u = new URL(text(input.url, 2048));
      if (u.protocol !== "https:" || u.username || u.password || u.hash) throw new CloudError("invalid-input");
      value.url = u.href;
    }
    if (!Object.keys(value).length) throw new CloudError("invalid-input");
    return value;
  };
  const client = Object.freeze({ notifications: () => send("/notifications"), webhook: () => send("/webhooks"), createWebhook: (input) => send("/webhooks", "POST", config(input)), updateWebhook: (id, input) => send("/webhooks/" + opaque(id), "PATCH", config(input, true)), activateWebhook: () => send("/webhooks/activate", "POST"), deactivateWebhook: () => send("/webhooks/deactivate", "POST"), deleteWebhook: (id) => send("/webhooks/" + opaque(id), "DELETE") });
  return client;
}
var polarAccessLinkMetrics = Object.freeze(["profile", "physical-info", "exercises", "activities", "activity-samples", "continuous-heart-rate", "sleep", "available-sleep", "nightly-recharge", "cardio-load", "alertness", "circadian-bedtime", "body-temperature", "skin-temperature", "skin-contacts", "ecg", "spo2"]);
var ranged = /* @__PURE__ */ new Set(["activities", "activity-samples", "continuous-heart-rate", "cardio-load", "body-temperature", "skin-temperature", "skin-contacts", "ecg", "spo2"]);
function rows(metric, value) {
  if (value === null) return [];
  if (Array.isArray(value)) return value.map(object);
  const root = object(value), key = { sleep: "nights", "nightly-recharge": "recharges", "available-sleep": "available" }[metric];
  if (key) {
    if (!Array.isArray(root[key])) throw new CloudError("protocol");
    return root[key].map(object);
  }
  if (metric === "continuous-heart-rate" && typeof root.date === "string") return [root];
  if (["profile", "physical-info"].includes(metric)) return [root];
  throw new CloudError("protocol");
}
function createPolarAccessLinkProvider(options) {
  const clientId = text(options.clientId, 256), secret = text(options.clientSecret, 4096), id = text(options.id ?? "polar-accesslink", 128), auth = basic(clientId, secret), start = date(options.historyStartDate);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(id)) throw new CloudError("invalid-input");
  const redirect = new URL(options.redirectUri);
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const windowDays = integer(options.windowDays ?? 28, 1, 28), overlap = integer(options.reconciliationDays ?? 7, 1, 365), spacing = integer(options.minimumSyncIntervalMs ?? 9e5, 1e3, 31536e6), users = integer(options.registeredUsers ?? 0, 0, 9e3);
  const signing = options.webhookSigningSecret === void 0 ? void 0 : text(options.webhookSigningSecret, 4096), age = integer(options.webhookMaxAgeMs ?? 8 * day, 6e4, 31 * day), register = options.registerMemberId;
  const metrics = Object.fromEntries([...polarAccessLinkMetrics, "events"].map((key) => [key, { scopes: [polarAccessLinkScope], minIntervalMs: spacing }]));
  const binding = async (access, user) => {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(JSON.stringify([id, clientId, user, access])))));
  };
  const request = async (ctx, input) => {
    const result = await ctx.request(input);
    const pair = (v) => v && /^\d{1,8}\s*,\s*\d{1,8}$/.test(v) ? v.split(",").map(Number) : void 0;
    const usage = pair(result.headers["ratelimit-usage"]), limits = pair(result.headers["ratelimit-limit"]), resets = pair(result.headers["ratelimit-reset"]);
    if (usage && limits && resets && resets.every((n) => n <= 31536e3)) {
      const exhausted = resets.filter((_, i) => usage[i] >= limits[i]);
      if (exhausted.length) await ctx.deferRequestsUntil(ctx.nowMs + Math.max(...exhausted) * 1e3);
    }
    return result;
  };
  const identity = async (ctx) => {
    const data = object(ctx.credential.providerData), user = decimal(data.userId);
    if (ctx.credential.kind !== "oauth2" || ctx.credential.scopes.length !== 1 || ctx.credential.scopes[0] !== polarAccessLinkScope || data.binding !== await binding(ctx.credential.accessToken, user) || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== user) throw new CloudError("forbidden");
    return user;
  };
  const dataClient = (ctx, user) => createPolarAccessLinkClient({ request: (input) => request(ctx, input), accessToken: ctx.credential.accessToken, userId: user });
  const record = async (ctx, metric, row) => {
    for (const key2 of ["polar_user", "polar-user", "polar-user-id"]) if (row[key2] !== void 0 && subject(row[key2]) !== ctx.target.providerUserId) throw new CloudError("forbidden");
    let key;
    if (["profile", "physical-info"].includes(metric)) key = text(ctx.target.providerUserId);
    else if (metric === "exercises") key = opaque(row.id);
    else if (["activities", "activity-samples", "continuous-heart-rate", "sleep", "available-sleep", "nightly-recharge", "cardio-load", "skin-temperature"].includes(metric)) key = date(metric === "activities" ? text(row.start_time).slice(0, 10) : metric === "skin-temperature" ? row.sleep_date : row.date);
    else {
      const stamp = ["body-temperature", "skin-contacts"].includes(metric) ? text(row.start_time) : ["ecg", "spo2"].includes(metric) ? row.test_time : text(row.period_start_time);
      if (stamp === void 0 || stamp === null || typeof stamp !== "string" && typeof stamp !== "number") throw new CloudError("protocol");
      key = await digest(JSON.stringify([metric, stamp, row.source_device_id ?? null, row.measurement_type ?? null, row.sensor_location ?? null, row.result_type ?? null]));
    }
    let observed = time(row.sleep_start_time) ?? time(row.period_start_time) ?? time(row.start_time);
    const utcBare = (v) => typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?$/.test(v) ? time(v + "Z") : time(v);
    const knownUtc = ["body-temperature", "skin-contacts"].includes(metric), revision = knownUtc ? utcBare(row.modified_time) : void 0;
    if (knownUtc) observed = utcBare(row.start_time);
    return { id: key, ...observed === void 0 ? {} : { observedTimeMs: observed }, ...revision === void 0 ? {} : { revision: new Date(revision).toISOString() }, data: row };
  };
  return {
    id,
    environment: "production",
    authKinds: ["oauth2"],
    origins: [origin, "https://polarremote.com"],
    metrics,
    maxConcurrency: 1,
    rate: options.rate ?? { app: [{ limit: 500 + users * 20, windowMs: 9e5 }, { limit: 5e3 + users * 100, windowMs: day }], resetAfterHeader: "ratelimit-reset", resetAfterHeaderFormat: "polar-pairs" },
    oauth: { authorizationUrl: "https://flow.polar.com/oauth2/authorization", clientId, redirectUri: redirect.href, scopes: [polarAccessLinkScope], pkce: options.oauthPkce ?? "S256" },
    async exchangeCode(ctx) {
      if (ctx.redirectUri !== redirect.href || ctx.requestedScopes.length !== 1 || ctx.requestedScopes[0] !== polarAccessLinkScope) throw new CloudError("forbidden");
      const row = object((await request(ctx, { url: "https://polarremote.com/v2/oauth2/token", method: "POST", headers: { authorization: auth, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code: text(ctx.code, 4096), redirect_uri: ctx.redirectUri, ...ctx.verifier ? { code_verifier: ctx.verifier } : {} }).toString(), numericMode: "lossless-integers" })).data);
      if (typeof row.token_type !== "string" || row.token_type.toLowerCase() !== "bearer" || row.scope !== void 0 && row.scope !== polarAccessLinkScope) throw new CloudError("protocol");
      const access = text(row.access_token, 16384), user = decimal(row.x_user_id), expires = row.expires_in === void 0 ? void 0 : ctx.nowMs + integer(row.expires_in, 1, 31536e4) * 1e3;
      if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== user) throw new CloudError("forbidden");
      return { kind: "oauth2", accessToken: access, scopes: [polarAccessLinkScope], ...expires === void 0 ? {} : { expiresAtMs: expires }, providerData: { userId: user, binding: await binding(access, user), ...row.expires_in === void 0 ? {} : { expires_in: row.expires_in } } };
    },
    async verify(ctx) {
      const user = await identity(ctx), client = dataClient(ctx, user), member = register ? text(await register(Object.freeze({ ...ctx.target })), 128) : void 0;
      let value;
      try {
        value = await client.user();
      } catch (error) {
        if (!(error instanceof CloudError) || error.upstreamStatus !== 404) throw error;
        value = null;
      }
      if (value === null) {
        if (member === void 0) throw new CloudError("forbidden");
        try {
          value = await client.register(member);
        } catch (error) {
          if (!(error instanceof CloudError) || error.upstreamStatus !== 409) throw error;
          value = await client.user();
        }
      }
      const row = object(value);
      if (decimal(row["polar-user-id"]) !== user || member !== void 0 && row["member-id"] !== member) throw new CloudError("forbidden");
      return { providerUserId: user, scopes: [polarAccessLinkScope] };
    },
    async fetchPage(ctx) {
      const user = await identity(ctx), client = dataClient(ctx, user), metric = ctx.metric;
      if (metric === "events") return { records: [], cursor: ctx.cursor, hasMore: false };
      if (!polarAccessLinkMetrics.includes(metric)) throw new CloudError("invalid-input");
      if (ctx.notification) {
        const n = ctx.notification;
        if (n.deleted) throw new CloudError("protocol");
        let value2;
        try {
          value2 = metric === "exercises" ? await client.exercise(opaque(n.objectId), { samples: true, zones: true, route: true }) : metric === "sleep" ? await client.sleepForDate(date(n.objectId)) : metric === "continuous-heart-rate" ? await client.continuousHeartRateForDate(date(n.objectId)) : metric === "activities" ? await client.activity(date(n.objectId), { steps: true, activity_zones: true, inactivity_stamps: true }) : metric === "activity-samples" ? await client.activitySamplesForDate(date(n.objectId)) : (() => {
            throw new CloudError("invalid-input");
          })();
        } catch (error) {
          if (error instanceof CloudError && error.upstreamStatus === 404) throw new CloudError("transient", void 0, 404);
          throw error;
        }
        if (value2 === null) throw new CloudError("transient");
        const result = await record(ctx, metric, object(value2));
        if (result.id !== n.objectId) throw new CloudError("protocol");
        return { records: [result], cursor: ctx.cursor, hasMore: false };
      }
      const today = new Date(ctx.nowMs).toISOString().slice(0, 10), tag = await digest(JSON.stringify([start, windowDays, overlap]));
      let cursor = null, input;
      if (ranged.has(metric)) {
        const floor = metric === "activities" || metric === "activity-samples" ? new Date(ctx.nowMs - 364 * day).toISOString().slice(0, 10) : start;
        if (ctx.cursor === null) cursor = { v: 1, tag, user, metric, from: start < floor ? floor : start, until: today, done: false };
        else {
          cursor = structuredClone(object(ctx.cursor));
          if (cursor.v !== 1 || cursor.tag !== tag || cursor.user !== user || cursor.metric !== metric || typeof cursor.done !== "boolean") throw new CloudError("protocol");
          date(cursor.from);
          date(cursor.until);
          if (cursor.until > today) throw new CloudError("protocol");
          if (cursor.done) cursor = { ...cursor, from: new Date(Math.max(Date.parse(start), Date.parse(cursor.until) - (overlap - 1) * day)).toISOString().slice(0, 10), until: today, done: false };
        }
        let from = date(cursor.from);
        if (from < floor) from = floor;
        const until = date(cursor.until);
        if (from > until) throw new CloudError("invalid-input");
        const to = new Date(Math.min(Date.parse(until), Date.parse(from) + (windowDays - 1) * day)).toISOString().slice(0, 10);
        input = { from, to };
        cursor = { ...cursor, from: to === until ? from : new Date(Date.parse(to) + day).toISOString().slice(0, 10), done: to === until };
      }
      let value;
      switch (metric) {
        case "profile":
          value = await client.user();
          break;
        case "physical-info":
          value = await client.physicalInfo();
          break;
        case "exercises":
          value = await client.exercises({ samples: true, zones: true, route: true });
          break;
        case "activities":
          value = await client.activities({ ...input, steps: true, activity_zones: true, inactivity_stamps: true });
          break;
        case "activity-samples":
          value = await client.activitySamples(input);
          break;
        case "continuous-heart-rate":
          value = await client.continuousHeartRate(input);
          break;
        case "cardio-load":
          value = await client.cardioLoadRange(input);
          break;
        case "sleep":
          value = await client.sleep();
          break;
        case "available-sleep":
          value = await client.availableSleep();
          break;
        case "nightly-recharge":
          value = await client.nightlyRecharge();
          break;
        case "alertness":
          value = await client.alertness();
          break;
        case "circadian-bedtime":
          value = await client.circadianBedtime();
          break;
        case "body-temperature":
          value = await client.bodyTemperature(input);
          break;
        case "skin-temperature":
          value = await client.skinTemperature(input);
          break;
        case "skin-contacts":
          value = await client.skinContacts(input);
          break;
        case "ecg":
          value = await client.ecg(input);
          break;
        case "spo2":
          value = await client.spo2(input);
          break;
        default:
          throw new CloudError("invalid-input");
      }
      const list = rows(metric, value);
      if (list.length > 1e3) throw new CloudError("capacity");
      const records = [];
      for (const row of list) records.push(await record(ctx, metric, row));
      return { records, cursor, hasMore: cursor?.done === false };
    },
    ...signing ? { async verifyWebhook(input) {
      const event = await verifyPolarAccessLinkWebhook({ ...input, signingSecret: signing, maxAgeMs: age });
      if (event.ping) throw new CloudError("invalid-input");
      const metrics2 = [], objects = [];
      const route = (metric, key) => objects.push({ metric, notification: { objectId: key, eventTimeMs: event.eventTimeMs, deleted: false } });
      if (event.event === "EXERCISE") route("exercises", opaque(event.data.entity_id));
      else if (event.event === "SLEEP") route("sleep", date(event.data.date));
      else if (event.event === "CONTINUOUS_HEART_RATE") route("continuous-heart-rate", date(event.data.date));
      else if (event.event === "ACTIVITY_SUMMARY") {
        route("activities", date(event.data.date));
        route("activity-samples", date(event.data.date));
      } else if (event.event === "PHYSICAL_INFORMATION") metrics2.push("physical-info");
      else {
        queryRange({ from: event.data.from, to: event.data.to }, true);
        metrics2.push(event.event === "SLEEP_WISE_ALERTNESS" ? "alertness" : "circadian-bedtime");
      }
      return { id: event.id, providerUserId: event.userId, metrics: metrics2, objects, records: [{ metric: "events", record: { id: event.id, observedTimeMs: event.eventTimeMs, data: event.data } }] };
    } } : {}
  };
}
async function verifyPolarAccessLinkWebhook(input) {
  const secret = text(input.signingSecret, 4096), age = integer(input.maxAgeMs ?? 8 * day, 6e4, 31 * day), now = integer(input.nowMs, 0, Number.MAX_SAFE_INTEGER);
  if (!(input.body instanceof Uint8Array) || input.body.length > 65536) throw new CloudError("forbidden");
  const body = new Uint8Array(input.body);
  if (!await verifyHmacSha256(encoder.encode(secret), body, input.headers["polar-webhook-signature"] ?? "")) throw new CloudError("forbidden");
  let event;
  try {
    event = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  const stamp = time(event.timestamp), kind = text(event.event, 64);
  if (stamp === void 0 || now - stamp > age || stamp > now + 3e5 || input.headers["polar-webhook-event"] !== kind) throw new CloudError("forbidden");
  if (kind === "PING") return { ping: true, event: kind, eventTimeMs: stamp, id: await digest(JSON.stringify(["PING", event.timestamp])), data: event };
  if (!polarWebhookEvents.includes(kind)) throw new CloudError("protocol");
  const user = decimal(event.user_id);
  return { ping: false, event: kind, eventTimeMs: stamp, userId: user, id: await digest(JSON.stringify([user, kind, event.entity_id ?? null, event.date ?? null, event.from ?? null, event.to ?? null, event.timestamp])), data: event };
}
export {
  createPolarAccessLinkAdministration,
  createPolarAccessLinkClient,
  createPolarAccessLinkProvider,
  polarAccessLinkMetrics,
  polarAccessLinkScope,
  polarWebhookEvents,
  verifyPolarAccessLinkWebhook
};
