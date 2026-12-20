// src/integrations/trainingpeaks/cloud/trainingpeaks.ts
import { CloudError } from "./helpers.js";

// src/integrations/trainingpeaks/cloud/trainingpeaks-routes.ts
var route = (path, scope, role, shape, params = []) => Object.freeze({ path, scope, role, shape, params: Object.freeze(params) });
var trainingPeaksReads = Object.freeze({
  version: route("/v1/info/version", "", "both", "object"),
  athleteProfile: route("/v1/athlete/profile", "athlete:profile", "athlete", "object"),
  athleteZones: route("/v1/athlete/profile/zones", "athlete:profile", "athlete", "object"),
  athleteZonesByType: route("/v1/athlete/profile/zones/{zoneType}", "athlete:profile", "athlete", "object", ["zoneType"]),
  coachProfile: route("/v1/coach/profile", "coach:athletes", "coach", "object"),
  coachAthletes: route("/v1/coach/athletes", "coach:athletes", "coach", "array"),
  coachAthleteZones: route("/v1/coach/athletes/{athleteId}/zones", "coach:athletes", "coach", "object", ["athleteId"]),
  coachAthleteZonesByType: route("/v1/coach/athletes/{athleteId}/zones/{zoneType}", "coach:athletes", "coach", "object", ["athleteId", "zoneType"]),
  coachAssistants: route("/v1/coach/assistants", "coach:athletes", "coach", "array"),
  coachAssistant: route("/v1/coach/assistants/{assistantId}", "coach:athletes", "coach", "single", ["assistantId"]),
  coachAssistantAthletes: route("/v1/coach/assistants/{assistantId}/athletes", "coach:athletes", "coach", "array", ["assistantId"]),
  availability: route("/v1/athletes/{athleteId}/availability", "athlete-availability:read", "both", "single", ["athleteId", "startDate", "endDate", "pageSize", "page"]),
  nutrition: route("/v1/athletes/{athleteId}/nutrition", "nutrition:read", "both", "single", ["athleteId", "startDate", "endDate", "pageSize", "page"]),
  workouts: route("/v2/workouts/{startDate}/{endDate}", "workouts:read", "athlete", "array", ["startDate", "endDate", "includeDescription"]),
  athleteWorkouts: route("/v2/workouts/{athleteId}/{startDate}/{endDate}", "workouts:read", "coach", "array", ["athleteId", "startDate", "endDate", "includeDescription"]),
  changedWorkouts: route("/v2/workouts/changed", "workouts:read", "athlete", "changes", ["date", "pageSize", "page", "includeDescription", "workoutTypeFilter"]),
  athleteChangedWorkouts: route("/v2/workouts/{athleteId}/changed", "workouts:read", "coach", "changes", ["athleteId", "date", "pageSize", "page", "includeDescription", "workoutTypeFilter"]),
  workout: route("/v2/workouts/id/{workoutId}", "workouts:read", "athlete", "single", ["workoutId", "includeDescription"]),
  athleteWorkout: route("/v2/workouts/{athleteId}/id/{workoutId}", "workouts:read", "coach", "single", ["athleteId", "workoutId", "includeDescription"]),
  meanMaxes: route("/v2/workouts/id/{workoutId}/meanmaxes", "workouts:read", "athlete", "optional", ["workoutId"]),
  athleteMeanMaxes: route("/v2/workouts/{athleteId}/id/{workoutId}/meanmaxes", "workouts:read", "coach", "optional", ["athleteId", "workoutId"]),
  timeInZones: route("/v2/workouts/id/{workoutId}/timeinzones", "workouts:read", "athlete", "optional", ["workoutId"]),
  athleteTimeInZones: route("/v2/workouts/{athleteId}/id/{workoutId}/timeinzones", "workouts:read", "coach", "optional", ["athleteId", "workoutId"]),
  details: route("/v2/workouts/id/{workoutId}/details", "workouts:details", "athlete", "optional", ["workoutId"]),
  athleteDetails: route("/v2/workouts/{athleteId}/id/{workoutId}/details", "workouts:details", "coach", "optional", ["athleteId", "workoutId"]),
  strength: route("/v2/athletes/{athleteId}/strength-workouts", "workouts:read", "both", "array", ["athleteId", "startDate", "endDate", "pageSize", "page"]),
  planned: route("/v1/workouts/plan", "workouts:plan", "both", "single", ["athleteId", "startDate", "endDate", "pageSize", "page"]),
  wod: route("/v2/workouts/wod/{date}", "workouts:wod", "athlete", "array", ["date", "numberOfDays", "includeDescription", "workoutTypeFilter"]),
  structure: route("/v2/workouts/wod/file/{workoutId}/", "workouts:wod", "athlete", "object", ["workoutId", "format"]),
  metrics: route("/v2/metrics/{startDate}/{endDate}", "metrics:read", "athlete", "array", ["startDate", "endDate"]),
  athleteMetrics: route("/v2/metrics/{athleteId}/{startDate}/{endDate}", "metrics:read", "coach", "array", ["athleteId", "startDate", "endDate"]),
  events: route("/v2/events/{date}", "events:read", "athlete", "array", ["date"]),
  nextEvent: route("/v2/events/next", "events:read", "athlete", "optional"),
  routes: route("/v2/athletes/{athleteId}/routes", "routes:read", "both", "array", ["athleteId"]),
  subscriptions: route("/v1/webhook/subscriptions", "webhook:read-subscriptions", "both", "array", ["AthleteId"])
});

// src/integrations/trainingpeaks/cloud/trainingpeaks.ts
var day = 864e5;
var encoder = new TextEncoder();
var minimum = Date.UTC(2e3, 0, 1);
var obj = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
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
function id(v) {
  const s = typeof v === "number" ? String(integer(v, 1)) : text(v, 19);
  if (!/^[1-9][0-9]{0,18}$/.test(s) || BigInt(s) > 9223372036854775807n) throw new CloudError("invalid-input");
  return s;
}
function date(v) {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new CloudError("invalid-input");
  return s;
}
var isoDate = (ms) => new Date(ms).toISOString().slice(0, 10);
function localDate(now, zone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    throw new CloudError("invalid-input");
  }
  return date(["year", "month", "day"].map((k) => parts.find((p) => p.type === k).value).join("-"));
}
function utc(v) {
  const s = text(v, 40);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,7})?Z$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 19) !== s.slice(0, 19) || Date.parse(s) < minimum) throw new CloudError("invalid-input");
  return s;
}
function environment(v) {
  if (v !== "sandbox" && v !== "production") throw new CloudError("invalid-input");
  return v;
}
var trainingPeaksReadScopes = Object.freeze(["athlete:profile", "coach:athletes", "athlete-availability:read", "metrics:read", "nutrition:read", "workouts:read", "workouts:details", "workouts:wod", "workouts:plan", "events:read", "routes:read", "webhook:read-subscriptions"]);
function scopes(v, extra = false) {
  const list = typeof v === "string" ? v.trim().split(/\s+/) : v;
  if (!Array.isArray(list) || !list.length || list.length > 16 || new Set(list).size !== list.length || list.some((s) => !trainingPeaksReadScopes.includes(s) && !(extra && ["file:write", "webhook:write-subscriptions"].includes(s)))) throw new CloudError("forbidden");
  return [...list];
}
var trainingPeaksRedactedKeys = Object.freeze(["access_token", "refresh_token", "client_secret", "authorization", "password", "token", "webhookurl"]);
function clean(v, depth = 0) {
  if (depth > 32) throw new CloudError("capacity");
  if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1));
  if (v && typeof v === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, x] of Object.entries(v)) if (!trainingPeaksRedactedKeys.includes(k.toLowerCase())) out[k] = clean(x, depth + 1);
    return out;
  }
  if (typeof v === "string" && /^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      let change = !!(u.username || u.password);
      u.username = "";
      u.password = "";
      for (const k of [...u.searchParams.keys()]) if (trainingPeaksRedactedKeys.includes(k.toLowerCase())) {
        u.searchParams.delete(k);
        change = true;
      }
      return change ? u.href : v;
    } catch {
    }
  }
  return v;
}
var hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
var endpoints = (env) => ({ api: env === "production" ? "https://api.trainingpeaks.com" : "https://api.sandbox.trainingpeaks.com", oauth: env === "production" ? "https://oauth.trainingpeaks.com" : "https://oauth.sandbox.trainingpeaks.com" });
function createTrainingPeaksDataClient(options) {
  const env = environment(options.environment), root = endpoints(env).api, subject = id(options.authenticatedUserId), athlete = id(options.athleteId), grant = scopes(options.grantedScopes), headers = Object.freeze({ authorization: "Bearer " + secret(options.accessToken), accept: "application/json", "user-agent": "health-codec/0.1.0" }), role = options.accountType;
  if (typeof options.request !== "function" || !["athlete", "coach"].includes(role) || role === "athlete" && subject !== athlete || role === "coach" && typeof options.authorizeAthlete !== "function" || !grant.includes(role === "athlete" ? "athlete:profile" : "coach:athletes") || grant.includes(role === "athlete" ? "coach:athletes" : "athlete:profile")) throw new CloudError("forbidden");
  const now = integer(options.nowMs ?? Date.now(), minimum, Date.UTC(9998, 0, 1));
  let proof;
  const get = async (path, optional = false) => clean((await options.request({ url: root + path, headers, numericMode: "lossless-integers", allowEmptyResponse: optional })).data);
  async function prove() {
    if (!proof) proof = (async () => {
      if (role === "athlete") {
        const p2 = obj(await get("/v1/athlete/profile"));
        if (id(p2.Id) !== subject) throw new CloudError("forbidden");
        return p2;
      }
      await options.authorizeAthlete(athlete);
      const p = obj(await get("/v1/coach/profile"));
      if (id(p.CoachId) !== subject) throw new CloudError("forbidden");
      const roster = await get("/v1/coach/athletes");
      if (!Array.isArray(roster) || roster.length > 1e4) throw new CloudError("protocol");
      const matches = roster.filter((x) => id(obj(x).Id) === athlete);
      if (matches.length !== 1) throw new CloudError("forbidden");
      return obj(matches[0]);
    })();
    return proof;
  }
  async function readRaw(operation, input) {
    if (!Object.hasOwn(trainingPeaksReads, operation)) throw new CloudError("invalid-input");
    const r = trainingPeaksReads[operation], p = obj(input);
    if (Object.keys(p).some((k) => !r.params.includes(k))) throw new CloudError("invalid-input");
    if (r.role !== "both" && r.role !== role || r.scope && !grant.includes(r.scope)) throw new CloudError("forbidden");
    let path = r.path;
    const q = new URLSearchParams();
    for (const name of r.params) {
      let v = p[name];
      if (v === void 0 && name === "page") v = 0;
      if (v === void 0 && name === "pageSize") v = 50;
      const optional = ["page", "pageSize", "includeDescription", "numberOfDays", "workoutTypeFilter"].includes(name);
      if (v === void 0) {
        if (optional) continue;
        throw new CloudError("invalid-input");
      }
      let value;
      if (["athleteId", "AthleteId", "workoutId", "assistantId"].includes(name)) {
        value = id(v);
        if (["athleteId", "AthleteId"].includes(name) && value !== athlete) throw new CloudError("forbidden");
      } else if (name === "zoneType") {
        value = text(v);
        if (!["heartrate", "speed", "power"].includes(value)) throw new CloudError("invalid-input");
      } else if (name === "startDate" || name === "endDate" || name === "date" && operation !== "changedWorkouts" && operation !== "athleteChangedWorkouts") value = date(v);
      else if (name === "date") value = utc(v);
      else if (name === "page" || name === "pageSize" || name === "numberOfDays") value = String(integer(v, name === "page" ? 0 : name === "numberOfDays" ? 2 : 1, name === "page" ? 1e5 : name === "numberOfDays" ? 7 : operation === "strength" ? 50 : 100));
      else if (name === "includeDescription") {
        if (typeof v !== "boolean") throw new CloudError("invalid-input");
        value = String(v);
      } else if (name === "format") {
        if (v !== "json") throw new CloudError("invalid-input");
        value = "json";
      } else {
        value = text(v, 64);
        const types = ["swim", "bike", "run", "x-train", "mtb", "strength", "xc-ski", "rowing", "walk", "other", ...operation === "wod" ? [] : ["brick", "race", "day off", "custom"]];
        if (!types.includes(value.toLowerCase())) throw new CloudError("invalid-input");
      }
      if (path.includes("{" + name + "}")) path = path.replace("{" + name + "}", encodeURIComponent(value));
      else q.set(name, value);
    }
    const profile = operation === "version" ? void 0 : await prove();
    if (operation === "athleteProfile") return profile;
    if (profile?.IsPremium === false && ["details", "athleteDetails", "meanMaxes", "athleteMeanMaxes", "timeInZones", "athleteTimeInZones", "nutrition", "availability", "planned"].includes(operation)) throw new CloudError("forbidden");
    if (p.startDate !== void 0 || operation === "wod") {
      const zone = options.calendarTimeZone ?? (typeof profile?.TimeZone === "string" ? profile.TimeZone : void 0);
      if (!zone) throw new CloudError("invalid-input");
      const today = Date.parse(localDate(now, zone));
      if (p.startDate !== void 0) {
        const from = Date.parse(date(p.startDate)), to = Date.parse(date(p.endDate));
        if (to < from || to > today + 365 * day || to - from > (operation === "availability" ? 365 : 45) * day || operation === "nutrition" && from < today - 366 * 10 * day || operation === "planned" && from < today - 7 * day) throw new CloudError("invalid-input");
      }
      if (operation === "wod" && date(p.date) !== isoDate(today)) throw new CloudError("invalid-input");
    }
    const raw = await get(path + (q.size ? "?" + q : ""), r.shape === "optional");
    if (raw === null && r.shape === "optional") return null;
    if (r.shape === "array" && !Array.isArray(raw) || ["object", "changes"].includes(r.shape) && (Array.isArray(raw) || raw === null || typeof raw !== "object") || r.shape === "single" && (raw === null || typeof raw !== "object")) throw new CloudError("protocol");
    const list = Array.isArray(raw) ? raw : [raw];
    for (const item of list) {
      const row = obj(item);
      for (const field of ["AthleteId", "OwnerPersonId", "CalendarId", "PersonId"]) if (row[field] !== void 0 && id(row[field]) !== athlete) throw new CloudError("forbidden");
      if (p.workoutId !== void 0 && operation !== "structure") {
        const actual = row.WorkoutId ?? row.Id;
        if (actual === void 0 || id(actual) !== id(p.workoutId)) throw new CloudError("protocol");
      }
    }
    if (["workout", "athleteWorkout"].includes(operation) && list.length !== 1) throw new CloudError("protocol");
    if (operation === "coachProfile" && id(obj(raw).CoachId) !== subject) throw new CloudError("forbidden");
    if (operation === "coachAssistant") {
      if (list.length !== 1 || id(obj(list[0]).Id) !== id(p.assistantId)) throw new CloudError("protocol");
    }
    if (r.shape === "changes") {
      const row = obj(raw);
      if (!Array.isArray(row.Modified) || !Array.isArray(row.Deleted) || row.Modified.length + row.Deleted.length > 2 * Number(p.pageSize ?? 100)) throw new CloudError("protocol");
      for (const m of row.Modified) {
        const v = obj(m);
        id(v.Id);
        if (v.AthleteId !== void 0 && id(v.AthleteId) !== athlete) throw new CloudError("forbidden");
      }
      for (const d of row.Deleted) id(d);
    }
    if (p.pageSize !== void 0 && Array.isArray(raw) && raw.length > Number(p.pageSize)) throw new CloudError("protocol");
    return raw;
  }
  const read = readRaw;
  const bind = { athleteId: athlete };
  return Object.freeze({
    read,
    identity: prove,
    profile: () => prove(),
    zones: (zoneType) => role === "athlete" ? zoneType ? read("athleteZonesByType", { zoneType }) : read("athleteZones", {}) : zoneType ? read("coachAthleteZonesByType", { ...bind, zoneType }) : read("coachAthleteZones", bind),
    workouts: Object.freeze({ list: (p) => role === "athlete" ? read("workouts", p) : read("athleteWorkouts", { ...p, ...bind }), changed: (p) => role === "athlete" ? read("changedWorkouts", p) : read("athleteChangedWorkouts", { ...p, ...bind }), get: (workoutId) => role === "athlete" ? read("workout", { workoutId, includeDescription: true }) : read("athleteWorkout", { ...bind, workoutId, includeDescription: true }), details: (workoutId) => role === "athlete" ? read("details", { workoutId }) : read("athleteDetails", { ...bind, workoutId }), meanMaxes: (workoutId) => role === "athlete" ? read("meanMaxes", { workoutId }) : read("athleteMeanMaxes", { ...bind, workoutId }), timeInZones: (workoutId) => role === "athlete" ? read("timeInZones", { workoutId }) : read("athleteTimeInZones", { ...bind, workoutId }) }),
    metrics: (p) => role === "athlete" ? read("metrics", p) : read("athleteMetrics", { ...p, ...bind }),
    nutrition: (p) => read("nutrition", { ...p, ...bind }),
    availability: (p) => read("availability", { ...p, ...bind }),
    strength: (p) => read("strength", { ...p, ...bind }),
    planned: (p) => read("planned", { ...p, ...bind }),
    routes: () => read("routes", bind),
    subscriptions: () => read("subscriptions", { AthleteId: athlete }),
    wod: (p) => read("wod", p),
    structure: (workoutId) => read("structure", { workoutId, format: "json" }),
    events: (date2) => read("events", { date: date2 }),
    nextEvent: () => read("nextEvent", {})
  });
}
function createTrainingPeaksFileClient(options) {
  const api = createTrainingPeaksDataClient(options), max = integer(options.maxResponseBytes ?? 8 * 1024 * 1024, 1, 32 * 1024 * 1024);
  if (options.accountType !== "athlete" || !options.grantedScopes.includes("workouts:wod") || typeof options.requestBytes !== "function") throw new CloudError("forbidden");
  return Object.freeze({ async structuredWorkout(workoutId, format, localDate2) {
    const key = id(workoutId);
    if (!["fit", "erg", "mrc", "zwo"].includes(format)) throw new CloudError("invalid-input");
    const rows = await api.wod({ date: localDate2, numberOfDays: 7 }), matches = rows.filter((x) => id(obj(x).Id) === key);
    if (matches.length !== 1 || !Array.isArray(obj(matches[0]).WorkoutFileFormats) || !obj(matches[0]).WorkoutFileFormats.includes(format)) throw new CloudError("forbidden");
    const raw = await options.requestBytes({ url: endpoints(options.environment).api + "/v2/workouts/wod/file/" + key + "/?format=" + format, headers: { authorization: "Bearer " + secret(options.accessToken), accept: "application/octet-stream", "user-agent": "health-codec/0.1.0" }, maxResponseBytes: max });
    if (!(raw.bytes instanceof Uint8Array) || raw.bytes.length > max) throw new CloudError("capacity");
    return { format, bytes: Uint8Array.from(raw.bytes), contentType: text(raw.contentType, 256) };
  } });
}
var branchScope = { profile: "", zones: "", workouts: "workouts:read", "workout-details": "workouts:details", "mean-maxes": "workouts:read", "time-in-zones": "workouts:read", metrics: "metrics:read", nutrition: "nutrition:read", availability: "athlete-availability:read", strength: "workouts:read", planned: "workouts:plan", wod: "workouts:wod", events: "events:read", routes: "routes:read" };
function createTrainingPeaksProvider(options) {
  const env = environment(options.environment ?? "sandbox"), root = endpoints(env), role = options.accountType ?? "athlete", pinned = options.athleteId === void 0 ? void 0 : id(options.athleteId), clientId = secret(options.clientId), clientSecret = secret(options.clientSecret), providerId = text(options.id ?? "trainingpeaks", 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId) || !["athlete", "coach"].includes(role) || role === "coach" && (!pinned || typeof options.authorizeAthlete !== "function")) throw new CloudError("invalid-input");
  let redirect;
  try {
    redirect = new URL(options.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const redirectUri = redirect.href;
  const branches = [...options.metrics ?? ["profile", "workouts", "metrics"]];
  if (!branches.length || new Set(branches).size !== branches.length || branches.some((x) => !Object.hasOwn(branchScope, x) || role === "coach" && ["events", "wod"].includes(x))) throw new CloudError("invalid-input");
  const identityScope = role === "athlete" ? "athlete:profile" : "coach:athletes", requested = [.../* @__PURE__ */ new Set([identityScope, ...branches.map((x) => branchScope[x]).filter(Boolean), ...branches.includes("workout-details") ? ["workouts:read"] : []])], size = integer(options.pageSize ?? 50, 1, 100), interval = integer(options.minimumSyncIntervalMs ?? 6 * 36e5, 6e4, 365 * day), fullEvery = integer(options.fullReconciliationMs ?? 30 * day, interval, 365 * day), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e5), floor = options.historyStartDate === void 0 ? void 0 : Date.parse(date(options.historyStartDate));
  if (floor !== void 0 && floor < minimum) throw new CloudError("invalid-input");
  if (options.calendarTimeZone !== void 0) localDate(Date.now(), text(options.calendarTimeZone, 128));
  const config = [providerId, env, role, pinned ?? null, clientId, redirectUri, requested, branches, size, interval, fullEvery, maxPages, floor ?? null, options.calendarTimeZone ?? null], tag = hash(JSON.stringify(config)), key = crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const message = (c, meta) => encoder.encode(JSON.stringify([config, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  const seal = async (c, meta) => ({ ...c, providerData: { meta, binding: hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta)))) } });
  async function validate(c) {
    if (c.kind !== "oauth2" || !c.refreshToken || !c.expiresAtMs || c.scopes.some((s) => !requested.includes(s)) || !c.scopes.includes(identityScope)) throw new CloudError("forbidden");
    const p = obj(c.providerData), meta = obj(p.meta), binding = text(p.binding, 64);
    if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (h) => parseInt(h, 16)), message(c, meta))) throw new CloudError("forbidden");
    id(meta.user);
    id(meta.athlete);
    return meta;
  }
  const api = (ctx, meta) => createTrainingPeaksDataClient({ request: ctx.request, accessToken: ctx.credential.accessToken, grantedScopes: ctx.credential.scopes, environment: env, accountType: role, authenticatedUserId: id(meta.user), athleteId: id(meta.athlete), authorizeAthlete: options.authorizeAthlete, nowMs: ctx.nowMs, calendarTimeZone: options.calendarTimeZone });
  async function token(ctx, body, previous) {
    let raw;
    try {
      raw = obj((await ctx.request({ url: root.oauth + "/oauth/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", "user-agent": "health-codec/0.1.0" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }).toString() })).data);
    } catch (e) {
      if (e instanceof CloudError && e.upstreamStatus === 400) throw new CloudError("reauthorization-required");
      throw e;
    }
    const grant = scopes(raw.scope ?? previous?.scopes);
    if (grant.some((s) => !requested.includes(s)) || !grant.includes(identityScope) || typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("forbidden");
    const credential = { kind: "oauth2", accessToken: secret(raw.access_token), refreshToken: raw.refresh_token === void 0 ? previous?.refreshToken : secret(raw.refresh_token), expiresAtMs: ctx.nowMs + integer(raw.expires_in, 1, 31536e3) * 1e3, scopes: grant };
    if (!credential.refreshToken) throw new CloudError("reauthorization-required");
    if (previous) return seal(credential, obj(obj(previous.providerData).meta));
    const profile = obj((await ctx.request({ url: root.api + (role === "athlete" ? "/v1/athlete/profile" : "/v1/coach/profile"), headers: { authorization: "Bearer " + credential.accessToken, "user-agent": "health-codec/0.1.0" }, numericMode: "lossless-integers" })).data), user = id(role === "athlete" ? profile.Id : profile.CoachId);
    return seal(credential, { user, athlete: role === "coach" ? pinned : user });
  }
  const metrics = {};
  for (const m of branches) metrics[m] = { scopes: [.../* @__PURE__ */ new Set([identityScope, ...branchScope[m] ? [branchScope[m]] : [], ...m === "workout-details" ? ["workouts:read"] : []])], minIntervalMs: interval, ...["workouts", "workout-details", "mean-maxes", "time-in-zones"].includes(m) ? { objectReconciliation: true } : {} };
  const record = async (id2, data) => ({ id: id2, revision: await hash(JSON.stringify(data)), data });
  async function exact(client, metric, key2) {
    let summary;
    try {
      summary = await client.workouts.get(key2);
    } catch (e) {
      if (e instanceof CloudError && e.upstreamStatus === 404) return { id: key2, deleted: true };
      throw e;
    }
    if (metric === "workouts") return record(key2, summary);
    const raw = await (metric === "workout-details" ? client.workouts.details(key2) : metric === "mean-maxes" ? client.workouts.meanMaxes(key2) : client.workouts.timeInZones(key2));
    return record(key2, { workoutId: key2, availability: raw === null ? "no-content" : "available", raw });
  }
  return {
    id: providerId,
    environment: env,
    origins: [root.api, root.oauth],
    authKinds: ["oauth2"],
    metrics,
    maxConcurrency: 1,
    // Local conservative policy, not an advertised upstream hard quota.
    rate: options.rate ?? { app: [{ limit: 30, windowMs: 6e4 }], minRequestSpacingMs: 500 },
    oauth: { authorizationUrl: root.oauth + "/OAuth/Authorize", clientId, redirectUri, scopes: requested, pkce: { unsupportedReason: "Public confidential partner OAuth reference does not document PKCE support; no server S256 enforcement is claimed." } },
    async exchangeCode(ctx) {
      if (ctx.redirectUri !== redirectUri || ctx.verifier !== void 0 || ctx.requestedScopes.some((s) => !requested.includes(s)) || !ctx.requestedScopes.includes(identityScope)) throw new CloudError("forbidden");
      const credential = await token(ctx, { grant_type: "authorization_code", code: text(ctx.code, 8192), redirect_uri: redirectUri });
      if (credential.scopes.some((s) => !ctx.requestedScopes.includes(s))) throw new CloudError("forbidden");
      return credential;
    },
    async refresh(ctx) {
      await validate(ctx.credential);
      return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken) }, ctx.credential);
    },
    async verify(ctx) {
      const meta = await validate(ctx.credential), athlete = id(meta.athlete);
      if (pinned && pinned !== athlete || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== athlete || ctx.target.environment !== env) throw new CloudError("forbidden");
      await api(ctx, meta).identity();
      return { providerUserId: athlete, scopes: ctx.credential.scopes };
    },
    async fetchPage(ctx) {
      const meta = await validate(ctx.credential), user = id(meta.athlete), metric = ctx.metric;
      if (ctx.target.environment !== env || ctx.target.providerUserId !== user || !Object.hasOwn(metrics, metric) || metrics[metric].scopes.some((s) => !ctx.credential.scopes.includes(s))) throw new CloudError("forbidden");
      const client = api(ctx, meta), profile = await client.identity();
      const objects = ["workouts", "workout-details", "mean-maxes", "time-in-zones"].includes(metric), calendar = !objects && !["profile", "zones", "routes"].includes(metric), zone = options.calendarTimeZone ?? (typeof profile.TimeZone === "string" ? profile.TimeZone : void 0);
      if (calendar && !zone) throw new CloudError("invalid-input");
      const today = Date.parse(calendar ? localDate(ctx.nowMs, zone) : isoDate(ctx.nowMs)), weekRoot = (ms) => Math.floor((ms - 4 * day) / (7 * day)) * (7 * day) + 4 * day;
      if (ctx.notification) {
        if (!objects) throw new CloudError("forbidden");
        return { records: [await exact(client, metric, id(ctx.notification.objectId))], cursor: ctx.cursor, hasMore: false };
      }
      let c;
      if (ctx.cursor === null) c = { v: 1, tag: await tag, account: ctx.target.id, user, metric, done: true, full: true, lastFull: 0, anchor: 0, since: 0, page: 0, pages: 0, pending: [], more: false, fingerprint: null, start: 0, end: 0, part: 0, cycle: "", floor: floor ?? today - 7 * day };
      else {
        c = JSON.parse(JSON.stringify(ctx.cursor));
        if (c.v !== 1 || c.tag !== await tag || c.account !== ctx.target.id || c.user !== user || c.metric !== metric || encoder.encode(JSON.stringify(c)).length > 16e3 || !Array.isArray(c.pending) || c.pending.length > 200 || c.pending.some((x) => id(x) !== x) || typeof c.done !== "boolean" || typeof c.more !== "boolean" || typeof c.full !== "boolean" || c.fingerprint !== null && !/^[a-f0-9]{64}$/.test(c.fingerprint) || typeof c.cycle !== "string" || c.cycle.length > 64) throw new CloudError("protocol");
        for (const n of [c.lastFull, c.anchor, c.since, c.page, c.pages, c.start, c.end, c.part, c.floor]) integer(n);
      }
      if (c.done) {
        const old = c.anchor;
        c.full = !old || ctx.nowMs - c.lastFull >= fullEvery;
        c.anchor = integer(ctx.nowMs, minimum);
        c.since = c.full ? floor ?? minimum : Math.max(minimum, old - 5 * 6e4);
        c.start = metric === "wod" || metric === "planned" ? today : Math.max(c.floor, weekRoot(c.full ? c.floor : today - 3 * day));
        if (metric === "nutrition" && c.start < today - 366 * 10 * day) throw new CloudError("invalid-input");
        c.end = metric === "planned" || metric === "wod" ? today + 6 * day : today;
        c.page = 0;
        c.pages = 0;
        c.pending = [];
        c.more = true;
        c.done = false;
        c.part = 0;
        c.fingerprint = null;
        c.cycle = await hash(JSON.stringify([c.tag, user, metric, c.anchor]));
      }
      const finish = () => {
        c.done = true;
        if (c.full) c.lastFull = ctx.nowMs;
      };
      const page = (records2 = []) => ({ records: records2, cursor: c, hasMore: !c.done });
      if (c.pages >= maxPages) throw new CloudError("capacity");
      if (objects) {
        if (c.pending.length) {
          const key2 = c.pending[0], row = await exact(client, metric, key2);
          c.pending.shift();
          c.pages++;
          return page([row]);
        }
        if (!c.more) {
          finish();
          return page();
        }
        const raw2 = obj(await client.workouts.changed({ date: new Date(c.since).toISOString(), pageSize: size, page: c.page, includeDescription: true })), modified = raw2.Modified, deleted = raw2.Deleted, ids = [.../* @__PURE__ */ new Set([...modified.map((x) => id(obj(x).Id)), ...deleted.map(id)])], fingerprint2 = await hash(JSON.stringify([modified.map((x) => id(obj(x).Id)), deleted.map(id)]));
        if (ids.length && fingerprint2 === c.fingerprint) throw new CloudError("protocol");
        c.fingerprint = fingerprint2;
        c.pending = ids;
        c.more = modified.length >= size || deleted.length >= size || modified.length + deleted.length >= size;
        c.page++;
        c.pages++;
        return page();
      }
      if (["profile", "zones", "routes", "wod"].includes(metric)) {
        const raw2 = metric === "profile" ? await client.profile() : metric === "zones" ? await client.zones() : metric === "routes" ? await client.routes() : await client.wod({ date: isoDate(c.start), numberOfDays: 7, includeDescription: true });
        if (encoder.encode(JSON.stringify(raw2)).length > 512 * 1024) throw new CloudError("capacity");
        finish();
        return page([await record(metric, { kind: "snapshot", cycle: c.cycle, raw: raw2 })]);
      }
      const from = c.start, to = metric === "planned" ? c.end : Math.min(c.end, metric === "events" ? from : weekRoot(from) + 6 * day), range = { startDate: isoDate(from), endDate: isoDate(to) }, paged = { ...range, pageSize: metric === "strength" ? Math.min(size, 50) : size, page: c.page };
      let raw;
      if (metric === "metrics") raw = await client.metrics(range);
      else if (metric === "nutrition") raw = await client.nutrition(paged);
      else if (metric === "availability") raw = await client.availability(paged);
      else if (metric === "strength") raw = await client.strength(paged);
      else if (metric === "planned") raw = await client.planned(paged);
      else raw = await client.events(range.startDate);
      if (encoder.encode(JSON.stringify(raw)).length > 512 * 1024) throw new CloudError("capacity");
      const paginated = ["nutrition", "availability", "strength", "planned"].includes(metric), rows = Array.isArray(raw) ? raw : [raw], fingerprint = await hash(JSON.stringify(raw));
      if (paginated && rows.length && c.fingerprint === fingerprint) throw new CloudError("protocol");
      c.fingerprint = fingerprint;
      c.pages++;
      const windowId = await hash(JSON.stringify([c.tag, user, metric, metric === "planned" ? "current" : from])), records = [await record(windowId + ":" + c.part, { kind: "window-part", windowId, cycle: c.cycle, part: c.part, metric, startDate: range.startDate, endDate: range.endDate, raw })];
      c.part++;
      const more = paginated && (!Array.isArray(raw) || rows.length >= paged.pageSize);
      if (more) c.page++;
      else {
        records.push(await record(windowId + ":manifest", { kind: "window-manifest", windowId, cycle: c.cycle, parts: c.part, metric, startDate: range.startDate, endDate: range.endDate, boundaries: "inclusive calendar dates; upstream snapshot consistency unspecified" }));
        c.start = to + day;
        c.page = 0;
        c.part = 0;
        c.fingerprint = null;
        if (c.start > c.end) finish();
      }
      return page(records);
    }
  };
}
function assembleTrainingPeaksWindows(records) {
  const parts = /* @__PURE__ */ new Map(), manifests = [];
  for (const r of records) {
    if (r.deleted || !r.data || typeof r.data !== "object" || Array.isArray(r.data)) continue;
    const d = obj(r.data);
    if (d.kind === "window-manifest") manifests.push(d);
    if (d.kind === "window-part") {
      const key = text(d.windowId, 64);
      let m = parts.get(key);
      if (!m) {
        m = /* @__PURE__ */ new Map();
        parts.set(key, m);
      }
      m.set(integer(d.part), d);
    }
  }
  return manifests.map((m) => {
    const active = [];
    for (let i = 0; i < integer(m.parts, 1, 1e5); i++) {
      const p = parts.get(text(m.windowId, 64))?.get(i);
      if (!p || p.cycle !== m.cycle) return { windowId: m.windowId, status: "updating", parts: [] };
      active.push(p);
    }
    return { windowId: m.windowId, status: "complete", metric: m.metric, startDate: m.startDate, endDate: m.endDate, parts: active };
  });
}
async function deauthorizeTrainingPeaksAccess(options) {
  await options.request({ url: endpoints(environment(options.environment)).oauth + "/oauth/deauthorize", method: "POST", headers: { authorization: "Bearer " + secret(options.accessToken), "user-agent": "health-codec/0.1.0" }, allowEmptyResponse: true });
}
export {
  assembleTrainingPeaksWindows,
  createTrainingPeaksDataClient,
  createTrainingPeaksFileClient,
  createTrainingPeaksProvider,
  deauthorizeTrainingPeaksAccess,
  trainingPeaksReadScopes,
  trainingPeaksReads,
  trainingPeaksRedactedKeys
};
