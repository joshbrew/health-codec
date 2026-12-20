// src/integrations/withings/cloud/withings.ts
import { CloudError as CloudError2, verifyHmacSha256 } from "./helpers.js";

// src/integrations/withings/cloud/withings-raw.ts
import { CloudError, parseCloudJson } from "./helpers.js";
var obj = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CloudError("protocol");
  return value;
};
function numbers(value, count) {
  if (!Array.isArray(value) || value.length > 16384 || count !== void 0 && value.length !== count || value.some((sample) => typeof sample !== "number" || !Number.isFinite(sample))) throw new CloudError("protocol");
  return Float64Array.from(value);
}
function decodeWithingsRawPacket(packet, options = {}) {
  const raw = obj(packet), units = options.units ?? "native";
  if (raw.format_version !== 2 || ![1, 2].includes(raw.type) || !["native", "physical"].includes(units) || typeof raw.hash_deviceid !== "string" || typeof raw.sensor_name !== "string" || !Number.isSafeInteger(raw.firmware_version)) throw new CloudError("protocol");
  if (units === "physical" && raw.sensor_name !== (raw.type === 1 ? "ADXL362_RAW" : "MAX8614X_PPG_AGC")) throw new CloudError("protocol");
  let parsed = raw.data;
  if (typeof parsed === "string") {
    if (parsed.length > 1048576) throw new CloudError("capacity");
    try {
      parsed = parseCloudJson(parsed, "lossless-integers");
    } catch {
      throw new CloudError("protocol");
    }
  }
  const data = obj(parsed), timestamps = numbers(data.timestamp), count = timestamps.length;
  if (!count || timestamps.some((value) => value < 0 || value > 864e10) || !Array.isArray(data.id) || data.id.length !== count) throw new CloudError("protocol");
  const ids = data.id.map((value) => {
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return String(value);
    if (typeof value === "string" && /^[0-9]{1,128}$/.test(value)) return value;
    throw new CloudError("protocol");
  });
  const names = raw.type === 1 ? ["acc_x", "acc_y", "acc_z"] : ["ppg_green", "ppg_ir", "ppg_red"];
  const channels = /* @__PURE__ */ Object.create(null), auxiliary = /* @__PURE__ */ Object.create(null);
  for (const name of names) {
    const values = numbers(data[name], count);
    if (values.some((value) => !Number.isSafeInteger(value))) throw new CloudError("protocol");
    let unit = "count";
    if (units === "physical" && raw.type === 1) {
      for (let index = 0; index < count; index++) values[index] *= 2e-3;
      unit = "g";
    }
    if (units === "physical" && raw.type === 2) {
      const color = name.slice(4), gain = numbers(data[`agc_${color}_adc_range`], count);
      for (let index = 0; index < count; index++) {
        if (!Number.isInteger(gain[index]) || gain[index] < 0 || gain[index] > 31 || values[index] < 0 || values[index] >= 524288) throw new CloudError("protocol");
        values[index] *= 2 ** gain[index] * 78125e-10;
      }
      unit = "uA";
    }
    channels[name] = { values, unit };
  }
  for (const [name, value] of Object.entries(data)) if (!["id", "timestamp", ...names].includes(name)) auxiliary[name] = value;
  return { formatVersion: 2, deviceId: raw.hash_deviceid, sensorName: raw.sensor_name, firmwareVersion: raw.firmware_version, sensorType: raw.type, nominalSampleRateHz: 24.824, ids, timestampSeconds: timestamps, channels, auxiliary };
}

// src/integrations/withings/cloud/withings.ts
var withingsFields = Object.freeze({
  activity: Object.freeze(["steps", "distance", "elevation", "soft", "moderate", "intense", "active", "calories", "totalcalories", "hr_average", "hr_min", "hr_max", "hr_zone_0", "hr_zone_1", "hr_zone_2", "hr_zone_3"]),
  workouts: Object.freeze(["calories", "intensity", "manual_intensity", "manual_distance", "manual_calories", "hr_average", "hr_min", "hr_max", "hr_zone_0", "hr_zone_1", "hr_zone_2", "hr_zone_3", "pause_duration", "algo_pause_duration", "spo2_average", "core_body_temperature_avg", "core_body_temperature_min", "core_body_temperature_max", "core_body_temperature_status", "steps", "distance", "elevation", "pool_laps", "strokes", "pool_length"]),
  sleep: Object.freeze(["hr", "rr", "snoring", "sdnn_1", "rmssd", "hrv_quality", "mvt_score", "chest_movement_rate", "withings_index", "breathing_sounds"]),
  sleepSummary: Object.freeze(["total_timeinbed", "total_sleep_time", "asleepduration", "lightsleepduration", "remsleepduration", "deepsleepduration", "sleep_efficiency", "sleep_latency", "wakeup_latency", "wakeupduration", "wakeupcount", "waso", "nb_rem_episodes", "breathing_disturbances_intensity", "apnea_hypopnea_index", "withings_index", "durationtosleep", "durationtowakeup", "out_of_bed_count", "hr_average", "hr_min", "hr_max", "rr_average", "rr_min", "rr_max", "breathing_quality_assessment", "snoring", "snoringepisodecount", "sleep_score", "night_events", "mvt_score_avg", "mvt_active_duration", "rmssd_start_avg", "rmssd_end_avg", "chest_movement_rate_wellness_average", "chest_movement_rate_wellness_min", "chest_movement_rate_wellness_max", "breathing_sounds", "breathing_sounds_episode_count", "chest_movement_rate_average", "chest_movement_rate_min", "chest_movement_rate_max", "core_body_temperature_min", "core_body_temperature_max", "core_body_temperature_avg", "core_body_temperature_status"])
});
var api = "https://wbsapi.withings.net";
var encoder = new TextEncoder();
var object = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CloudError2("protocol");
  return value;
};
var string = (value, max = 512) => {
  if (typeof value !== "string" || !value.length || value.length > max || value.includes("\0")) throw new CloudError2("invalid-input");
  return value;
};
var int = (value, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new CloudError2("protocol");
  return value;
};
var upstreamId = (value) => {
  if (typeof value === "string" && /^[0-9]+$/.test(value) && value.length <= 128) return value;
  if (typeof value === "number") return String(int(value));
  throw new CloudError2("protocol");
};
var seconds = (value) => int(value, 0, 864e10);
var rows = (value) => {
  if (!Array.isArray(value) || value.length > 1e4) throw new CloudError2("protocol");
  return value.map(object);
};
var sha = async (value) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
var hex = (value) => Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");
var frame = (parts) => JSON.stringify(parts);
var ymd = (epoch) => new Date(epoch * 1e3).toISOString().slice(0, 10);
function more(body, oldOffset) {
  if (body.more !== void 0 && ![true, false, 0, 1].includes(body.more)) throw new CloudError2("protocol");
  if (!body.more) return null;
  const next = int(body.offset);
  if (next <= oldOffset) throw new CloudError2("protocol");
  return next;
}
function optionalTime(row) {
  for (const field of ["timestamp", "startdate", "date"]) if (typeof row[field] === "number") return seconds(row[field]) * 1e3;
}
async function record(key, data, row) {
  const observedTimeMs = row ? optionalTime(row) : void 0;
  const identity = frame(key);
  return { id: identity.length <= 512 ? identity : await sha(identity), ...row?.modified === void 0 ? {} : { revision: String(row.modified) }, ...observedTimeMs === void 0 ? {} : { observedTimeMs }, data };
}
var categories = Object.freeze({
  1: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements"] },
  2: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements"] },
  4: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements"] },
  58: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements"] },
  61: { scope: "user.metrics", log: "events-metrics", metrics: ["stethoscope-recordings", "stethoscope-signals"] },
  62: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements", "intraday-activity"] },
  63: { scope: "user.metrics", log: "events-metrics", metrics: ["measurements"] },
  54: { scope: "user.metrics", log: "events-metrics", metrics: ["heart-recordings", "ecg-signals"] },
  55: { scope: "user.metrics", log: "events-metrics", metrics: [] },
  16: { scope: "user.activity", log: "events-activity", metrics: ["daily-activity", "intraday-activity", "workouts"] },
  44: { scope: "user.activity", log: "events-activity", metrics: ["sleep-summary", "sleep-series"] },
  46: { scope: "user.info", log: "events-account", metrics: ["devices", "goals", "profile"] },
  50: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  51: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  52: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  98: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  99: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  100: { scope: "user.sleepevents", log: "events-sleep", metrics: [] },
  60: { scope: "user.data", log: "events-survey", metrics: ["survey-answers"] }
});
var withingsNotificationCategories = Object.freeze(Object.fromEntries(Object.entries(categories).map(([key, value]) => [key, Object.freeze({ ...value, metrics: Object.freeze([...value.metrics]) })])));
function createWithingsProvider(options) {
  const clientId = string(options.clientId), clientSecret = string(options.clientSecret, 16384), providerId = string(options.id ?? "withings", 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)) throw new CloudError2("invalid-input");
  const redirect = new URL(options.redirectUri);
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError2("invalid-input");
  const historyStart = Math.floor(int(options.historyStartMs, 0, 864e13) / 1e3);
  const reconcile = int(options.reconciliationDays ?? 7, 1, 365) * 86400, overlap = int(options.incrementalOverlapSeconds ?? 300, 1, 86400);
  const requested = Object.freeze([...new Set(options.scopes ?? ["user.info", "user.metrics", "user.activity"])]);
  if (!requested.length || requested.length > 16 || requested.some((scope) => !["user.info", "user.metrics", "user.activity", "user.sleepevents", "user.data"].includes(scope))) throw new CloudError2("invalid-input");
  const tokenAuth = options.tokenAuth ?? "client-secret";
  if (!["client-secret", "signature"].includes(tokenAuth)) throw new CloudError2("invalid-input");
  const partner = structuredClone(options.partner ?? {}), ecg = structuredClone(options.ecg ?? {});
  const fieldSets = Object.fromEntries(Object.entries(withingsFields).map(([name, values]) => {
    const selected = [...options.fields?.[name] ?? values];
    if (selected.length > 128 || selected.some((field) => !/^[a-z][a-z0-9_]{0,63}$/.test(field)) || new Set(selected).size !== selected.length) throw new CloudError2("invalid-input");
    return [name, selected.join(",")];
  }));
  const rawByUser = partner.rawDevicesByUser ?? {};
  if (Object.keys(rawByUser).length > 1e3) throw new CloudError2("invalid-input");
  for (const [subject, devices] of Object.entries(rawByUser)) {
    upstreamId(subject);
    if (!Array.isArray(devices) || devices.length > 32 || !devices.length || new Set(devices).size !== devices.length) throw new CloudError2("invalid-input");
    devices.forEach((device) => string(device, 128));
  }
  const rawSeconds = int(partner.rawWindowSeconds ?? 60, 1, 3600), models = [...partner.featureModels ?? []], surveys = [...partner.surveyIds ?? []];
  if (models.length > 64 || surveys.length > 64 || new Set(models).size !== models.length || new Set(surveys).size !== surveys.length) throw new CloudError2("invalid-input");
  models.forEach((model) => int(model, 1, 65535));
  surveys.forEach(upstreamId);
  const language = string(partner.surveyLanguage ?? "en", 16);
  const notify = options.notifications ? structuredClone(options.notifications) : void 0;
  let callback;
  if (notify) {
    if (!/^[\x21-\x7e]{32,256}$/.test(notify.secret) || notify.secret === clientSecret || !Array.isArray(notify.categories) || !notify.categories.length || notify.categories.length > 32 || new Set(notify.categories).size !== notify.categories.length || notify.categories.some((category) => !categories[category])) throw new CloudError2("invalid-input");
    const url = new URL(notify.callbackUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search) throw new CloudError2("invalid-input");
    url.searchParams.set("token", notify.secret);
    callback = url.href;
  }
  const metrics = {};
  for (const name of ["measurements", "measurement-objectives", "heart-recordings", "ecg-signals", "stethoscope-recordings", "stethoscope-signals"]) metrics[name] = { scopes: ["user.metrics"], minIntervalMs: 6e4 };
  for (const name of ["daily-activity", "intraday-activity", "workouts", "sleep-series", "sleep-summary"]) metrics[name] = { scopes: ["user.activity"], minIntervalMs: 6e4 };
  metrics.devices = { scopes: ["user.info"], minIntervalMs: 6e4 };
  metrics.goals = { scopes: [], anyScopes: ["user.info", "user.metrics"], minIntervalMs: 6e4 };
  metrics.subscriptions = { scopes: [], anyScopes: ["user.info", "user.metrics", "user.activity", "user.sleepevents"], minIntervalMs: 6e4 };
  if (partner.profile) metrics.profile = { scopes: ["user.info"], minIntervalMs: 36e5 };
  if (partner.answers) {
    metrics["survey-answers"] = { scopes: ["user.data"], minIntervalMs: 6e4 };
    metrics["survey-catalog"] = { scopes: ["user.data"], minIntervalMs: 36e5 };
  }
  if (surveys.length) metrics["survey-definitions"] = { scopes: ["user.data"], minIntervalMs: 36e5 };
  if (models.length) metrics["device-features"] = { scopes: ["user.info"], minIntervalMs: 36e5 };
  if (Object.keys(rawByUser).length) for (const name of ["raw-ppg", "raw-accelerometer"]) metrics[name] = { scopes: ["user.info", "user.metrics"], minIntervalMs: 6e4 };
  if (notify) {
    const subscriptionScopes = [...new Set(notify.categories.map((category) => categories[category].scope))];
    metrics["subscriptions-create"] = { scopes: subscriptionScopes, minIntervalMs: 6e4 };
    metrics["subscriptions-remove"] = { scopes: subscriptionScopes, minIntervalMs: 6e4 };
    metrics["subscriptions-detail"] = { scopes: subscriptionScopes, minIntervalMs: 6e4 };
    for (const category of notify.categories) metrics[categories[category].log] = { scopes: [categories[category].scope], minIntervalMs: 6e4 };
    for (const category of notify.categories) if (categories[category].scope === "user.data" && !partner.answers) throw new CloudError2("invalid-input");
  }
  for (const value of [options.demo, partner.profile, partner.answers, ecg.withFiltered, ecg.withIntervals]) if (value !== void 0 && typeof value !== "boolean") throw new CloudError2("invalid-input");
  if (notify?.categories.some((category) => !requested.includes(categories[category].scope)) || partner.answers && !requested.includes("user.data") || surveys.length && !requested.includes("user.data") || (partner.profile || models.length || Object.keys(rawByUser).length) && !requested.includes("user.info") || Object.keys(rawByUser).length && !requested.includes("user.metrics")) throw new CloudError2("invalid-input");
  const config = frame([providerId, clientId, historyStart, reconcile, overlap, fieldSets, partner, ecg, notify?.categories ?? null, notify?.callbackUrl ?? null]);
  let keyPromise, tagPromise;
  const key = () => keyPromise ??= crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sign = async (message) => hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(message))));
  const tag = () => tagPromise ??= sha(config);
  const bindingMessage = (credential, subject, csrf) => frame(["health-codec.withings.grant.v1", providerId, clientId, subject, credential.accessToken, credential.refreshToken ?? null, credential.expiresAtMs ?? null, credential.scopes, csrf]);
  async function verify(credential) {
    const data = object(credential.providerData), subject = upstreamId(data.userid);
    if (!await verifyHmacSha256(encoder.encode(clientSecret), encoder.encode(bindingMessage(credential, subject, data.csrf_token ?? null)), string(data.binding))) throw new CloudError2("reauthorization-required");
    return subject;
  }
  async function request(context, path, params, bearer = true) {
    if (context.signal.aborted) throw new CloudError2("closed");
    const response = await context.request({ url: api + path, method: "POST", body: new URLSearchParams(Object.entries(params).map(([key2, value]) => [key2, String(value)])).toString(), headers: { "content-type": "application/x-www-form-urlencoded", ...bearer ? { authorization: `Bearer ${context.credential.accessToken}` } : {} }, numericMode: "lossless-integers" });
    const envelope = object(response.data), status = int(envelope.status);
    if (status === 601) {
      const until = context.nowMs + 6e4;
      await context.deferRequestsUntil(until);
      throw new CloudError2("rate-limited", until, status);
    }
    if ([100, 101, 102, 200, 401].includes(status)) throw new CloudError2("unauthorized", void 0, status);
    if ([214, 277, 2553, 2555].includes(status)) throw new CloudError2("forbidden", void 0, status);
    if (status === 522) throw new CloudError2("transient", void 0, status);
    if (status !== 0) throw new CloudError2("provider-error", void 0, status);
    return object(envelope.body);
  }
  async function signed(context, path, action, params) {
    const timestamp = Math.floor(context.nowMs / 1e3), nonceBody = await request(context, "/v2/signature", { action: "getnonce", client_id: clientId, timestamp, signature: await sign(frameSignature("getnonce", clientId, String(timestamp))) }, false);
    const nonce = string(nonceBody.nonce, 4096);
    return request(context, path, { ...params, action, client_id: clientId, nonce, signature: await sign(frameSignature(action, clientId, nonce)) }, false);
  }
  async function token(context, params, fallbackScopes) {
    const body = tokenAuth === "signature" ? await signed(context, "/v2/oauth2", "requesttoken", params) : await request(context, "/v2/oauth2", { ...params, action: "requesttoken", client_id: clientId, client_secret: clientSecret }, false);
    const subject = upstreamId(body.userid), granted = body.scope === void 0 ? fallbackScopes ? [...fallbackScopes] : void 0 : string(body.scope, 4096).split(",").map((scope) => scope.trim());
    if (!granted || granted.some((scope) => !requested.includes(scope)) || new Set(granted).size !== granted.length) throw new CloudError2("protocol");
    const result = { kind: "oauth2", accessToken: string(body.access_token, 16384), refreshToken: string(body.refresh_token, 16384), expiresAtMs: context.nowMs + int(body.expires_in, 1, 31536e3) * 1e3, scopes: granted };
    if (body.token_type !== void 0 && String(body.token_type).toLowerCase() !== "bearer") throw new CloudError2("protocol");
    if (context.target.providerUserId !== void 0 && subject !== context.target.providerUserId) throw new CloudError2("reauthorization-required");
    const csrf = body.csrf_token === void 0 ? null : string(body.csrf_token, 4096);
    return { ...result, providerData: { userid: subject, csrf_token: csrf, binding: await sign(bindingMessage(result, subject, csrf)) } };
  }
  async function cursor(context, metric, input) {
    const subject = await verify(context.credential), configTag = await tag(), now = Math.floor(context.nowMs / 1e3);
    if (subject !== context.target.providerUserId || now < historyStart) throw new CloudError2("forbidden");
    if (input === null) return { v: 1, tag: configTag, subject, metric, position: historyStart, until: now, end: 0, offset: 0, since: 0, delta: false, pending: [], resume: 0, nextOffset: null, devices: [], device: 0 };
    const raw = object(structuredClone(input)), value = raw;
    if (value.v !== 1 || value.tag !== configTag || value.subject !== subject || value.metric !== metric || typeof value.delta !== "boolean") throw new CloudError2("protocol");
    for (const field of ["position", "until", "end", "offset", "since", "resume", "device"]) int(value[field]);
    if (value.position < historyStart || value.until > now + 86400 || value.position > now || value.device > 32 || value.resume > 1e4) throw new CloudError2("protocol");
    if (!Array.isArray(value.pending) || value.pending.length > 64 || !Array.isArray(value.devices) || value.devices.length > 32) throw new CloudError2("protocol");
    value.pending.forEach((item) => {
      upstreamId(item.id);
      if (item.time !== null) seconds(item.time);
    });
    value.devices.forEach((device) => string(device, 128));
    if (value.nextOffset !== null) int(value.nextOffset);
    if (!value.until) {
      value.until = now;
      value.offset = 0;
      value.end = 0;
      value.devices = [];
      value.device = 0;
    }
    return value;
  }
  const output = (state, records, hasMore) => ({ records, cursor: state, hasMore });
  function finish(state, end, deltaCapable, windowSeconds = 604800) {
    state.offset = 0;
    state.end = 0;
    if (!state.delta && end < state.until) {
      state.position = end;
      return true;
    }
    if (deltaCapable) {
      state.delta = true;
      state.since = Math.max(0, state.until - overlap);
    }
    state.position = historyStart + Math.max(0, Math.floor((state.until - reconcile - historyStart) / windowSeconds)) * windowSeconds;
    state.until = 0;
    return false;
  }
  async function fetchPage(context) {
    const metric = context.metric, state = await cursor(context, metric, context.cursor);
    if (!metrics[metric] || metrics[metric].scopes.some((scope) => !context.credential.scopes.includes(scope)) || metrics[metric].anyScopes?.length && !metrics[metric].anyScopes.some((scope) => context.credential.scopes.includes(scope))) throw new CloudError2("forbidden");
    const snapshot = async (path2, action, signedParams) => {
      const body2 = signedParams ? await signed(context, path2, action, signedParams) : await request(context, path2, { action });
      return output(state, [await record(["snapshot", metric], body2)], false);
    };
    if (metric.startsWith("events-")) throw new CloudError2("invalid-input");
    if (metric === "devices") return snapshot("/v2/user", "getdevice");
    if (metric === "goals") return snapshot("/v2/user", "getgoals");
    if (metric === "profile") return snapshot("/v2/user", "get", { userid: state.subject });
    if (metric === "survey-catalog") {
      const body2 = await signed(context, "/v2/survey", "list", { offset: state.offset });
      const records2 = await Promise.all(rows(body2.surveys).map((row) => record([metric, upstreamId(row.id)], row)));
      const next2 = more(body2, state.offset);
      state.offset = next2 ?? 0;
      return output(state, records2, next2 !== null);
    }
    if (metric === "subscriptions") {
      const body2 = await request(context, "/notify", { action: "list" });
      const profiles = rows(body2.profiles).map((profile) => {
        const url = new URL(string(profile.callbackurl, 4096));
        return { ...profile, callbackurl: url.origin + url.pathname, callback_query_redacted: true };
      });
      return output(state, [await record(["snapshot", metric], { ...body2, profiles })], false);
    }
    if (metric === "subscriptions-create" || metric === "subscriptions-remove") {
      const index = int(state.offset, 0, notify.categories.length - 1), appli = notify.categories[index];
      await request(context, "/notify", { action: metric === "subscriptions-create" ? "subscribe" : "revoke", callbackurl: callback, appli });
      state.offset = index + 1 < notify.categories.length ? index + 1 : 0;
      return output(state, [await record([metric, appli], { appli, state: metric === "subscriptions-create" ? "subscribed" : "removed", callbackurl: notify.callbackUrl })], state.offset !== 0);
    }
    if (metric === "subscriptions-detail") {
      const index = int(state.offset, 0, notify.categories.length - 1), appli = notify.categories[index];
      const body2 = await request(context, "/notify", { action: "get", callbackurl: callback, appli });
      const url = new URL(string(body2.callbackurl, 4096));
      state.offset = index + 1 < notify.categories.length ? index + 1 : 0;
      return output(state, [await record([metric, appli], { ...body2, callbackurl: url.origin + url.pathname, callback_query_redacted: true })], state.offset !== 0);
    }
    if (metric === "device-features" || metric === "survey-definitions") {
      const list = metric === "device-features" ? models : surveys, index = int(state.offset, 0, list.length - 1), item = list[index];
      const body2 = metric === "device-features" ? await signed(context, "/v2/device", "getfeatures", { userid: state.subject, model: item }) : await signed(context, "/v2/survey", "get", { surveyid: item, lang: language });
      state.offset = index + 1 < list.length ? index + 1 : 0;
      return output(state, [await record([metric, item], body2)], state.offset !== 0);
    }
    const raw = metric.startsWith("raw-"), signals = metric === "ecg-signals" || metric === "stethoscope-signals";
    const deltaCapable = ["measurements", "measurement-objectives", "daily-activity", "workouts", "sleep-summary"].includes(metric);
    const windowSeconds = raw ? rawSeconds : ["intraday-activity", "sleep-series"].includes(metric) ? 86400 : 7 * 86400;
    const end = state.end || Math.min(state.until, state.position + windowSeconds);
    state.end = end;
    const range = state.delta && deltaCapable ? { lastupdate: state.since } : ["daily-activity", "workouts", "sleep-summary"].includes(metric) ? { startdateymd: ymd(state.position), enddateymd: ymd(end) } : { startdate: state.position, enddate: end };
    if (state.offset) range.offset = state.offset;
    const path = metric === "measurements" || metric === "measurement-objectives" ? "/measure" : ["daily-activity", "intraday-activity", "workouts"].includes(metric) ? "/v2/measure" : ["sleep-summary", "sleep-series"].includes(metric) ? "/v2/sleep" : metric === "heart-recordings" || metric === "ecg-signals" ? "/v2/heart" : metric.startsWith("stethoscope-") ? "/v2/stetho" : raw ? "/v2/rawdata" : "/v2/answers";
    if (raw) {
      const configured = rawByUser[state.subject];
      if (!configured?.length) throw new CloudError2("forbidden");
      if (!state.devices.length) {
        const devices = rows((await request(context, "/v2/user", { action: "getdevice" })).devices);
        const linked = new Set(devices.map((device2) => String(device2.hash_deviceid ?? device2.deviceid)));
        if (configured.some((device2) => !linked.has(device2))) throw new CloudError2("forbidden");
        state.devices = [...configured];
      }
      const device = state.devices[state.device];
      if (!device) throw new CloudError2("protocol");
      const body2 = await request(context, path, { action: "get", ...range, hash_deviceid: device, rawdata_type: metric === "raw-ppg" ? 2 : 1 });
      const next2 = more(body2, state.offset), records2 = [await record([metric, device, state.position, state.offset], { response: body2, requestWindow: { startdate: state.position, enddate: end, hash_deviceid: device } })];
      if (next2 !== null) {
        state.offset = next2;
        return output(state, records2, true);
      }
      state.offset = 0;
      state.device++;
      if (state.device < state.devices.length) return output(state, records2, true);
      state.device = 0;
      return output(state, records2, finish(state, end, false, windowSeconds));
    }
    if (signals) {
      if (!state.pending.length) {
        const listing = await request(context, path, { action: "list", ...range }), list = rows(listing.series), selected = list.slice(state.resume, state.resume + 64);
        const pending2 = selected.flatMap((row) => {
          const value = metric === "ecg-signals" ? row.ecg && object(row.ecg).signalid : row.signalid;
          return value === void 0 ? [] : [{ id: upstreamId(value), time: optionalTime(row) === void 0 ? null : optionalTime(row) / 1e3 }];
        });
        state.resume += selected.length;
        state.nextOffset = state.resume < list.length ? state.offset : more(listing, state.offset);
        state.pending = pending2;
        if (!pending2.length && state.resume < list.length) return output(state, [], true);
        if (!pending2.length) {
          state.resume = 0;
          if (state.nextOffset !== null) {
            state.offset = state.nextOffset;
            return output(state, [], true);
          }
          return output(state, [], finish(state, end, false));
        }
        if (state.resume >= list.length) state.resume = 0;
      }
      const pending = state.pending.shift();
      const body2 = await request(context, path, { action: "get", signalid: pending.id, ...metric === "ecg-signals" ? { with_filtered: ecg.withFiltered ? 1 : 0, with_intervals: ecg.withIntervals ? 1 : 0 } : {} });
      const data = { ...body2, signalid: pending.id };
      const result = { id: pending.id, ...pending.time === null ? {} : { observedTimeMs: pending.time * 1e3 }, data };
      if (state.pending.length) return output(state, [result], true);
      if (state.nextOffset !== null) {
        state.offset = state.nextOffset;
        return output(state, [result], true);
      }
      return output(state, [result], finish(state, end, false));
    }
    const actions = { measurements: "getmeas", "measurement-objectives": "getmeas", "daily-activity": "getactivity", "intraday-activity": "getintradayactivity", workouts: "getworkouts", "sleep-summary": "getsummary", "sleep-series": "get", "heart-recordings": "list", "stethoscope-recordings": "list", "survey-answers": "get" };
    const fieldName = metric === "daily-activity" ? "activity" : metric === "workouts" ? "workouts" : metric === "sleep-series" ? "sleep" : metric === "sleep-summary" ? "sleepSummary" : null;
    const params = { action: actions[metric], ...range, ...fieldName ? { data_fields: fieldSets[fieldName] } : {}, ...metric === "measurements" ? { category: 1 } : metric === "measurement-objectives" ? { category: 2 } : {} };
    const body = metric === "survey-answers" ? await signed(context, path, "get", { userid: state.subject, ...range }) : await request(context, path, params);
    const next = more(body, state.offset);
    let records;
    if (["intraday-activity", "sleep-series", "survey-answers"].includes(metric)) {
      records = [await record([metric, state.position], { response: body, requestWindow: { startdate: state.position, enddate: end } })];
    } else {
      const list = rows(body[metric.startsWith("measurement") ? "measuregrps" : metric === "daily-activity" ? "activities" : "series"]);
      const { measuregrps: _m, activities: _a, series: _s, ...meta } = body;
      records = await Promise.all(list.map(async (row) => {
        let identity;
        if (metric.startsWith("measurement")) identity = [upstreamId(row.grpid)];
        else if (metric === "heart-recordings") identity = [row.ecg ? upstreamId(object(row.ecg).signalid) : null, row.stetho ? upstreamId(object(row.stetho).signalid) : null, row.deviceid ?? null, row.timestamp ?? null];
        else if (metric === "stethoscope-recordings") identity = [upstreamId(row.signalid)];
        else if (row.id !== void 0) identity = [upstreamId(row.id)];
        else identity = [row.date ?? null, row.startdate ?? null, row.deviceid ?? row.hash_deviceid ?? null, row.category ?? null, row.brand ?? null, row.is_tracker ?? null];
        return record([metric, ...identity], { record: row, meta }, row);
      }));
    }
    if (next !== null) {
      state.offset = next;
      return output(state, records, true);
    }
    return output(state, records, finish(state, end, deltaCapable, windowSeconds));
  }
  async function verifyWebhook(input) {
    const supplied = input.headers["x-health-codec-withings-token"];
    if (!notify || typeof supplied !== "string" || supplied.length > 256 || !await verifyHmacSha256(encoder.encode(notify.secret), encoder.encode(supplied), await hmacHex(notify.secret, notify.secret))) throw new CloudError2("forbidden");
    if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(input.headers["content-type"] ?? "")) throw new CloudError2("protocol");
    let decoded;
    try {
      decoded = new TextDecoder("utf-8", { fatal: true }).decode(input.body);
    } catch {
      throw new CloudError2("protocol");
    }
    if (/%(?![0-9a-f]{2})/i.test(decoded)) throw new CloudError2("protocol");
    try {
      for (const part of decoded.split("&")) for (const value of part.split("=")) decodeURIComponent(value.replace(/\+/g, " "));
    } catch {
      throw new CloudError2("protocol");
    }
    const params = new URLSearchParams(decoded), entries = [...params];
    if (!entries.length || entries.length > 32 || new Set(entries.map(([key2]) => key2)).size !== entries.length || entries.some(([key2, value]) => key2.length > 128 || value.length > 4096 || /token|secret|authorization/i.test(key2))) throw new CloudError2("protocol");
    const payload = Object.fromEntries(entries), subject = upstreamId(payload.userid), appli = int(Number(payload.appli)), category = categories[appli];
    if (!category || !notify.categories.includes(appli)) throw new CloudError2("forbidden");
    const eventId = await sha(frame(entries.sort(([a], [b]) => a.localeCompare(b))));
    return { id: eventId, providerUserId: subject, metrics: category.metrics.filter((metric) => metrics[metric]), records: [{ metric: category.log, record: { id: eventId, data: payload } }] };
  }
  return Object.freeze({
    id: providerId,
    environment: "production",
    origins: [api],
    authKinds: ["oauth2"],
    metrics,
    rate: options.rate ?? { app: [{ limit: 100, windowMs: 6e4 }], minRequestSpacingMs: 600 },
    maxConcurrency: 2,
    oauth: { authorizationUrl: "https://account.withings.com/oauth2_user/authorize2", clientId, redirectUri: redirect.href, scopes: requested, scopeSeparator: ",", ...options.demo ? { authorizationParameters: { mode: "demo" } } : {}, pkce: { unsupportedReason: "Withings documents confidential authorization-code/client-secret or nonce-HMAC exchange; its published authorization/token schemas do not specify PKCE." } },
    async verify(context) {
      return { providerUserId: await verify(context.credential), scopes: context.credential.scopes };
    },
    async exchangeCode(context) {
      return token(context, { grant_type: "authorization_code", code: context.code, redirect_uri: context.redirectUri });
    },
    async refresh(context) {
      await verify(context.credential);
      return token(context, { grant_type: "refresh_token", refresh_token: string(context.credential.refreshToken, 16384) }, context.credential.scopes);
    },
    fetchPage,
    ...notify ? { verifyWebhook } : {}
  });
}
var frameSignature = (action, clientId, nonce) => [action, clientId, nonce].join(",");
async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message))));
}
export {
  createWithingsProvider,
  decodeWithingsRawPacket,
  withingsFields,
  withingsNotificationCategories
};
