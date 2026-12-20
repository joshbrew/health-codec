// src/integrations/garmin/cloud/garmin-personal.ts
import { CloudError, parseCloudJson } from "./helpers.js";
var origin = "https://personal.connectapi.garmin.com";
var day = 864e5;
var encoder = new TextEncoder();
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
var text = (v, max = 512) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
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
var shift = (s, n) => new Date(Date.parse(s + "T00:00:00Z") + n * day).toISOString().slice(0, 10);
var digest = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
var garminPersonalReadScope = "garmin.personal.read";
var routes = {
  activity: "/activity-service/activity/{activityId}",
  "activity-workouts": "/activity-service/activity/{activityId}/workouts",
  activities: "/activitylist-service/activities/search/activities",
  "heart-rate-zones": "/biometric-service/heartRateZones/v2",
  "activity-file": "/download-service/files/activity/{activityId}",
  "fitness-age": "/fitnessage-service/fitnessage/v2/{calendarDate}",
  "weight-goals": "/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}",
  hrv: "/hrv-service/hrv/{calendarDate}",
  "hrv-summaries": "/hrv-service/hrv/daily/{fromDate}/{toDate}",
  nutrition: "/nutrition-service/food/logs/{date}",
  "menstrual-summary": "/periodichealth-service/menstrualcycle/summary/{calendarDate}",
  "menstrual-day": "/periodichealth-service/menstrualcycle/dayview/{calendarDate}",
  sleep: "/sleep-service/sleep/dailySleep",
  "sleep-summaries": "/sleep-service/sleep/dailySleepSummariesByDate",
  settings: "/userprofile-service/userprofile/settings",
  hydration: "/usersummary-service/stats/hydration/daily/{startDate}/{endDate}",
  steps: "/usersummary-service/stats/steps/daily/{startDate}/{endDate}",
  stress: "/usersummary-service/stats/stress/daily/{startDate}/{endDate}",
  "daily-summary": "/usersummary-service/usersummary/daily",
  "daily-summaries": "/usersummary-service/v2/dailysummaries",
  "weight-entries": "/weight-service/weight/all/{startDate}/{endDate}",
  "weight-summaries": "/weight-service/weight/range/{startDate}/{endDate}",
  "body-battery": "/wellness-service/wellness/bodyBattery/reports/daily",
  spo2: "/wellness-service/wellness/daily/spo2acclimation/{calendarDate}",
  "heart-rate": "/wellness-service/wellness/dailyHeartRate",
  "wellness-activities": "/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}"
};
var garminPersonalRoutes = Object.freeze(routes);
var queryRules = {
  activities: { start: "integer", limit: "integer", favorite: "integer", sortOrder: "string", excludeChildren: "boolean", sortBy: "string", search: "string", activityType: "string", activitySubType: "string", eventType: "string", minDistance: "integer", maxDistance: "integer", minDuration: "integer", maxDuration: "integer", minElevation: "integer", maxElevation: "integer", startDate: "date", endDate: "date", upperLatitude: "number", rightLongitude: "number", lowerLatitude: "number", leftLongitude: "number", lowerMaxDepth: "integer", upperMaxDepth: "integer", decoDive: "boolean", minElapsedDuration: "integer", maxElapsedDuration: "integer", minBottomTime: "integer", maxBottomTime: "integer", minAvgPower: "integer", excludedActivitySubType: "strings", requiredField: "strings" },
  "heart-rate-zones": { generateDefaults: "boolean" },
  "fitness-age": { fullHistoryScan: "boolean" },
  nutrition: { includeGoals: "boolean", includeNutrition: "boolean", includeMedia: "boolean", mealId: "integer" },
  "menstrual-day": { todayDate: "date", reducedResponse: "boolean", skipbm: "boolean", includeAnalysis: "boolean" },
  sleep: { date: "date" },
  "sleep-summaries": { startDate: "date", endDate: "date" },
  "daily-summary": { calendarDate: "date" },
  "daily-summaries": { startDate: "date", endDate: "date" },
  "weight-summaries": { includeAll: "boolean" },
  "body-battery": { startDate: "date", endDate: "date", chunks: "integer" },
  "heart-rate": { date: "date" }
};
var rangeCaps = { steps: 28, stress: 28, "sleep-summaries": 31, hydration: 31, "body-battery": 31, "daily-summaries": 365 };
function urlFor(operation, path = {}, query = {}) {
  if (!Object.hasOwn(routes, operation)) throw new CloudError("invalid-input");
  const expected = [...routes[operation].matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
  if (Object.keys(path).some((k) => !expected.includes(k))) throw new CloudError("invalid-input");
  const expanded = routes[operation].replace(/\{([^}]+)\}/g, (_, name) => name === "activityId" ? decimal(path[name]) : date(path[name]));
  const params = new URLSearchParams(), rules = queryRules[operation] ?? {};
  for (const [key, value] of Object.entries(query)) {
    if (value === void 0) continue;
    const rule = rules[key];
    if (!rule) throw new CloudError("invalid-input");
    const values = rule === "strings" ? value : [value];
    if (!Array.isArray(values) || !values.length || values.length > 64) throw new CloudError("invalid-input");
    for (const v of values) {
      if (rule === "boolean" && typeof v !== "boolean" || rule === "number" && (typeof v !== "number" || !Number.isFinite(v))) throw new CloudError("invalid-input");
      if (rule === "integer") integer(v, ["start", "limit", "chunks"].includes(key) ? 0 : -2147483648, 2147483647);
      if (rule === "date") date(v);
      if (rule === "string" || rule === "strings") {
        if (typeof v !== "string" || !v.length || v.length > 1024 || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
      }
      params.append(key, String(v));
    }
  }
  const from = path.startDate ?? path.fromDate ?? query.startDate, to = path.endDate ?? path.toDate ?? path.untilDate ?? query.endDate;
  if ((from !== void 0 || to !== void 0) && operation !== "activities" || from !== void 0 && to !== void 0) {
    const a = date(from), b = date(to);
    if (a > b || (Date.parse(b) - Date.parse(a)) / day >= (rangeCaps[operation] ?? 366)) throw new CloudError("invalid-input");
  }
  return origin + expanded + (params.size ? "?" + params : "");
}
function createGarminPersonalClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const headers = Object.freeze({ authorization: "Bearer " + text(options.accessToken, 32768) }), maxBytes = integer(options.maxExportBytes ?? 8388608, 1, 33554432);
  return Object.freeze({
    read(operation, path = {}, query = {}) {
      if (operation === "activity-file") throw new CloudError("invalid-input");
      return options.request({ url: urlFor(operation, path, query), headers, numericMode: "lossless-integers" }).then((r) => r.data);
    },
    async downloadActivity(activityId) {
      if (!options.requestBytes) throw new CloudError("invalid-input");
      const result = await options.requestBytes({ url: urlFor("activity-file", { activityId }), headers: { ...headers, accept: "application/octet-stream" }, maxResponseBytes: maxBytes });
      if (!(result.bytes instanceof Uint8Array) || result.bytes.length > maxBytes) throw new CloudError("capacity");
      return { bytes: new Uint8Array(result.bytes), contentType: text(result.contentType, 256) };
    }
  });
}
async function exchangeGarminPersonalKey(options) {
  const key = text(options.apiKey, 32768), now = integer(options.nowMs, 0, 864e13);
  const response = await options.request({ url: origin + "/personalapitoken-service/personal-api/personal-api-key/token", method: "POST", headers: { authorization: "ApiKey " + key, accept: "*/*" }, responseFormat: "text" });
  let token;
  try {
    token = text(typeof response.data === "string" ? response.data.trim() : void 0, 32768);
  } catch {
    throw new CloudError("protocol");
  }
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) throw new CloudError("protocol");
  let payload;
  try {
    const s = parts[1].replace(/-/g, "+").replace(/_/g, "/"), raw = Uint8Array.from(atob(s + "=".repeat((4 - s.length % 4) % 4)), (c) => c.charCodeAt(0));
    payload = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(raw)));
  } catch {
    throw new CloudError("protocol");
  }
  const exp = payload.exp;
  if (typeof exp !== "number" || !Number.isSafeInteger(exp) || !Number.isSafeInteger(exp * 1e3) || exp * 1e3 <= now + 6e4) throw new CloudError("protocol");
  return Object.freeze({ accessToken: token, expiresAtMs: Math.min(exp * 1e3, now + day) });
}
var daily = ["fitness-age", "hrv", "nutrition", "menstrual-summary", "menstrual-day", "sleep", "daily-summary", "spo2", "heart-rate"];
var ranged = ["weight-goals", "hrv-summaries", "sleep-summaries", "hydration", "steps", "stress", "daily-summaries", "weight-entries", "weight-summaries", "body-battery", "wellness-activities"];
var garminPersonalMetrics = Object.freeze(["settings", "heart-rate-zones", "activities", ...daily, ...ranged]);
function calendar(now, zone) {
  try {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const get = (key) => p.find((v) => v.type === key).value;
    return date(`${get("year")}-${get("month")}-${get("day")}`);
  } catch {
    throw new CloudError("protocol");
  }
}
function createGarminPersonalProvider(options) {
  const start = date(options.historyStartDate), id = text(options.id ?? "garmin-personal", 128), window = integer(options.windowDays ?? 7, 1, 28), reconcile = integer(options.reconcileDays ?? 7, 1, 365);
  const interval = integer(options.pollIntervalMs ?? 9e5, 6e4, day * 365), pageSize = integer(options.activityPageSize ?? 99, 1, 99), pageLimit = integer(options.maxActivityPagesPerWindow ?? 100, 1, 1e4), cacheLimit = integer(options.maxTokenCacheEntries ?? 32, 1, 1024);
  if (options.calendarTimeZone) calendar(0, options.calendarTimeZone);
  const cache = /* @__PURE__ */ new Map();
  const metrics = Object.fromEntries(garminPersonalMetrics.map((m) => [m, { scopes: [garminPersonalReadScope], minIntervalMs: interval }]));
  async function session(ctx) {
    if (ctx.credential.kind !== "api-key" || !ctx.credential.scopes.includes(garminPersonalReadScope)) throw new CloudError("forbidden");
    const key = text(ctx.credential.accessToken, 32768), tag = await digest(JSON.stringify([ctx.target.id, key]));
    let s = cache.get(tag);
    if (!s || s.expires <= ctx.nowMs + 6e4) {
      const next = await exchangeGarminPersonalKey({ apiKey: key, request: ctx.request, nowMs: ctx.nowMs });
      s = { token: next.accessToken, expires: next.expiresAtMs };
      cache.delete(tag);
      if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value);
      cache.set(tag, s);
    }
    return s;
  }
  async function read(ctx, s, op, path = {}, query = {}) {
    try {
      return await createGarminPersonalClient({ request: ctx.request, accessToken: s.token }).read(op, path, query);
    } catch (error) {
      if (error instanceof CloudError && error.code === "unauthorized") {
        s.expires = 0;
      }
      throw error;
    }
  }
  async function verify(ctx) {
    const s = await session(ctx);
    const settings = object(await read(ctx, s, "settings")), zone = options.calendarTimeZone ?? (typeof settings.timeZone === "string" ? settings.timeZone : void 0);
    if (!zone) throw new CloudError("protocol");
    const today = calendar(ctx.nowMs, zone);
    const summary = object(await read(ctx, s, "daily-summary", {}, { calendarDate: today })), subject = decimal(summary.userProfileId);
    if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== subject) throw new CloudError("forbidden");
    s.subject = subject;
    s.zone = zone;
    return { providerUserId: subject, scopes: [garminPersonalReadScope] };
  }
  async function fetchPage(ctx) {
    if (!Object.hasOwn(metrics, ctx.metric) || ctx.notification) throw new CloudError("invalid-input");
    let s = await session(ctx);
    if (!s.subject) await verify(ctx);
    if (s.subject !== ctx.target.providerUserId) throw new CloudError("forbidden");
    const metric = ctx.metric, today = calendar(ctx.nowMs, s.zone), tag = await digest(JSON.stringify([id, start, window, reconcile, s.zone, pageSize, metric]));
    if (metric === "settings" || metric === "heart-rate-zones") return { records: [{ id: "current", data: await read(ctx, s, metric) }], cursor: null, hasMore: false };
    let c;
    if (ctx.cursor === null) c = { v: 1, tag, subject: s.subject, start, until: today, offset: 0, done: false };
    else {
      c = structuredClone(object(ctx.cursor));
      if (c.v !== 1 || c.tag !== tag || c.subject !== s.subject || typeof c.done !== "boolean") throw new CloudError("protocol");
      date(c.start);
      date(c.until);
      integer(c.offset, 0, pageSize * pageLimit);
      if (c.start > c.until || c.until > today || c.start < start || c.lastPage !== void 0 && (typeof c.lastPage !== "string" || !/^[a-f0-9]{64}$/.test(c.lastPage))) throw new CloudError("protocol");
      if (c.done) c = { v: 1, tag, subject: s.subject, start: [start, shift(c.until, 1 - reconcile)].sort().at(-1), until: today, offset: 0, done: false };
    }
    if (start > today) throw new CloudError("invalid-input");
    const single = daily.includes(metric), end = [today, c.until, shift(c.start, (single ? 1 : window) - 1)].sort()[0];
    let path = {}, query = {};
    if (metric === "activities") query = { start: c.offset, limit: pageSize, startDate: c.start, endDate: end, sortOrder: "asc", excludeChildren: false };
    else if (single) {
      if (["sleep", "heart-rate"].includes(metric)) query = { date: c.start };
      else if (metric === "daily-summary") query = { calendarDate: c.start };
      else path = { [metric === "nutrition" ? "date" : "calendarDate"]: c.start };
      if (metric === "nutrition") query = { includeGoals: true, includeNutrition: true, includeMedia: true };
      if (metric === "menstrual-day") query = { reducedResponse: false, includeAnalysis: true };
    } else if (["sleep-summaries", "daily-summaries", "body-battery"].includes(metric)) query = { startDate: c.start, endDate: end };
    else if (["hrv-summaries", "wellness-activities"].includes(metric)) path = { fromDate: c.start, [metric === "hrv-summaries" ? "toDate" : "untilDate"]: end };
    else path = { startDate: c.start, endDate: end };
    if (metric === "weight-summaries") query = { includeAll: true };
    const data = await read(ctx, s, metric, path, query);
    const checkSubject = (value) => {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const name of ["userProfileId", "userProfilePk", "userProfilePK"]) if (Object.hasOwn(value, name) && value[name] !== null && decimal(value[name]) !== s.subject) throw new CloudError("forbidden");
      }
    };
    if (Array.isArray(data)) for (const row of data) checkSubject(row);
    else {
      checkSubject(data);
      if (data && typeof data === "object" && Array.isArray(data.data)) for (const row of data.data) checkSubject(row);
    }
    const recordId = metric === "activities" ? void 0 : single ? c.start : `${c.start}/${end}`;
    let records;
    if (metric === "activities") {
      if (!Array.isArray(data) || data.length > pageSize) throw new CloudError("protocol");
      records = data.map((v) => {
        const row = object(v);
        return { id: decimal(row.activityId), data: row };
      });
      const fingerprint = await digest(JSON.stringify(records.map((r) => r.id)));
      if (data.length && fingerprint === c.lastPage) throw new CloudError("protocol");
      if (data.length === pageSize) {
        if (c.offset / pageSize + 1 >= pageLimit) throw new CloudError("capacity");
        c = { ...c, offset: c.offset + pageSize, lastPage: fingerprint };
        return { records, cursor: c, hasMore: true };
      }
    } else records = [{ id: recordId, data: { startDate: c.start, endDate: end, response: data } }];
    c = { ...c, start: end === c.until ? c.start : shift(end, 1), offset: 0, done: end === c.until };
    delete c.lastPage;
    return { records, cursor: c, hasMore: !c.done };
  }
  return { id, environment: "production", origins: [origin], authKinds: ["api-key"], metrics, rate: options.rate ?? { app: [{ limit: 60, windowMs: 6e4 }, { limit: 2e3, windowMs: day }] }, maxConcurrency: 1, verify, fetchPage };
}
export {
  createGarminPersonalClient,
  createGarminPersonalProvider,
  exchangeGarminPersonalKey,
  garminPersonalMetrics,
  garminPersonalReadScope,
  garminPersonalRoutes
};
