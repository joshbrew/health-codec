// src/integrations/google-health/cloud/google-health.ts
import { CloudError } from "./helpers.js";

// src/integrations/google-health/cloud/google-health-types.ts
var googleHealthDataTypes = {
  "active-energy-burned": {
    "field": "activeEnergyBurned",
    "filter": "active_energy_burned",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "active-minutes": {
    "field": "activeMinutes",
    "filter": "active_minutes",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "active-zone-minutes": {
    "field": "activeZoneMinutes",
    "filter": "active_zone_minutes",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "activity-level": {
    "field": "activityLevel",
    "filter": "activity_level",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "altitude": {
    "field": "altitude",
    "filter": "altitude",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "blood-glucose": {
    "field": "bloodGlucose",
    "filter": "blood_glucose",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "body-fat": {
    "field": "bodyFat",
    "filter": "body_fat",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "calories-in-heart-rate-zone": {
    "field": "caloriesInHeartRateZone",
    "filter": "calories_in_heart_rate_zone",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "core-body-temperature": {
    "field": "coreBodyTemperature",
    "filter": "core_body_temperature",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "daily-heart-rate-variability": {
    "field": "dailyHeartRateVariability",
    "filter": "daily_heart_rate_variability",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-heart-rate-zones": {
    "field": "dailyHeartRateZones",
    "filter": "daily_heart_rate_zones",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-oxygen-saturation": {
    "field": "dailyOxygenSaturation",
    "filter": "daily_oxygen_saturation",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-respiratory-rate": {
    "field": "dailyRespiratoryRate",
    "filter": "daily_respiratory_rate",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-resting-heart-rate": {
    "field": "dailyRestingHeartRate",
    "filter": "daily_resting_heart_rate",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-sleep-temperature-derivations": {
    "field": "dailySleepTemperatureDerivations",
    "filter": "daily_sleep_temperature_derivations",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-vo2-max": {
    "field": "dailyVo2Max",
    "filter": "daily_vo2_max",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "distance": {
    "field": "distance",
    "filter": "distance",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "electrocardiogram": {
    "field": "electrocardiogram",
    "filter": "electrocardiogram",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.ecg.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "exercise": {
    "field": "exercise",
    "filter": "exercise",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "floors": {
    "field": "floors",
    "filter": "floors",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "food": {
    "field": "food",
    "filter": "food",
    "kind": "Food",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get"
    ],
    "webhook": false
  },
  "food-measurement-unit": {
    "field": "foodMeasurementUnit",
    "filter": "food_measurement_unit",
    "kind": "Food",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get"
    ],
    "webhook": false
  },
  "heart-rate": {
    "field": "heartRate",
    "filter": "heart_rate",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "heart-rate-variability": {
    "field": "heartRateVariability",
    "filter": "heart_rate_variability",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "height": {
    "field": "height",
    "filter": "height",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "hydration-log": {
    "field": "hydrationLog",
    "filter": "hydration_log",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "irregular-rhythm-notification": {
    "field": "irregularRhythmNotification",
    "filter": "irregular_rhythm_notification",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.irn.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "menstrual-period": {
    "field": "menstrualPeriod",
    "filter": "menstrual_period",
    "kind": "Interval",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "moods": {
    "field": "moods",
    "filter": "moods",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "nutrition-log": {
    "field": "nutritionLog",
    "filter": "nutrition_log",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "ovulation-test": {
    "field": "ovulationTest",
    "filter": "ovulation_test",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "oxygen-saturation": {
    "field": "oxygenSaturation",
    "filter": "oxygen_saturation",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "respiratory-rate-sleep-summary": {
    "field": "respiratoryRateSleepSummary",
    "filter": "respiratory_rate_sleep_summary",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "run-vo2-max": {
    "field": "runVo2Max",
    "filter": "run_vo2_max",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "sedentary-period": {
    "field": "sedentaryPeriod",
    "filter": "sedentary_period",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "skin-temperature-sensors": {
    "field": "skinTemperatureSensors",
    "filter": "skin_temperature_sensors",
    "kind": "Sample",
    "version": "v4beta",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "sleep": {
    "field": "sleep",
    "filter": "sleep",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.sleep.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "steps": {
    "field": "steps",
    "filter": "steps",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "swim-lengths-data": {
    "field": "swimLengthsData",
    "filter": "swim_lengths_data",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "symptoms": {
    "field": "symptoms",
    "filter": "symptoms",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "time-in-heart-rate-zone": {
    "field": "timeInHeartRateZone",
    "filter": "time_in_heart_rate_zone",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "total-calories": {
    "field": "totalCalories",
    "filter": "total_calories",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "vo2-max": {
    "field": "vo2Max",
    "filter": "vo2_max",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "weight": {
    "field": "weight",
    "filter": "weight",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  }
};
for (const info of Object.values(googleHealthDataTypes)) {
  Object.freeze(info.operations);
  Object.freeze(info);
}
Object.freeze(googleHealthDataTypes);

// src/integrations/google-health/cloud/google-health.ts
var origin = "https://health.googleapis.com";
var tokenOrigin = "https://oauth2.googleapis.com";
var prefix = "https://www.googleapis.com/auth/googlehealth.";
var day = 864e5;
var encoder = new TextEncoder();
var obj = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 4096) {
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
  const s = text(v, 63);
  if (!/^[A-Za-z0-9-]+$/.test(s) || s === "me") throw new CloudError("protocol");
  return s;
}
var hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
function calendar(v) {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new CloudError("invalid-input");
  return s;
}
function timestamp(v) {
  const s = text(v, 64), m = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.\d{1,9})?(Z|[+-]\d\d:\d\d)$/.exec(s);
  if (!m || !Number.isFinite(Date.parse(s)) || (/* @__PURE__ */ new Date(m[1] + "Z")).toISOString().slice(0, 19) !== m[1]) throw new CloudError("invalid-input");
  return s;
}
function civil(v) {
  const s = text(v, 32);
  if (s.length === 10) return calendar(s);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(s) || new Date(timestamp(s + "Z")).toISOString().slice(0, 19) !== s) throw new CloudError("invalid-input");
  return s;
}
var googleHealthReadScopes = Object.freeze(["activity_and_fitness", "ecg", "health_metrics_and_measurements", "irn", "location", "nutrition", "profile", "settings", "sleep"].map((v) => prefix + v + ".readonly"));
function scopes(v) {
  const a = typeof v === "string" ? v.trim().split(/\s+/) : v;
  if (!Array.isArray(a) || !a.length || a.length > 20 || a.some((s) => !googleHealthReadScopes.includes(s)) || new Set(a).size !== a.length) throw new CloudError("forbidden");
  return [...a].sort();
}
function typeInfo(type, operation, beta = false) {
  if (!Object.hasOwn(googleHealthDataTypes, type)) throw new CloudError("invalid-input");
  const info = googleHealthDataTypes[type];
  if (!info.scope || !info.operations.includes(operation) || info.version === "v4beta" && !beta) throw new CloudError("forbidden");
  return info;
}
var googleHealthRedactedKeys = Object.freeze(["access_token", "refresh_token", "id_token", "client_secret", "authorization", "password", "endpointauthorization"]);
function clean(v, depth = 0) {
  if (depth > 32) throw new CloudError("capacity");
  if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1));
  if (v && typeof v === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, x] of Object.entries(v)) if (!googleHealthRedactedKeys.includes(k.toLowerCase())) out[k] = clean(x, depth + 1);
    return out;
  }
  return v;
}
function family(v) {
  if (!["all-sources", "google-wearables", "google-sources", "self-sources"].includes(v)) throw new CloudError("invalid-input");
  return "users/me/dataSourceFamilies/" + v;
}
function filter(type, range) {
  const info = googleHealthDataTypes[type];
  if (info.kind === "Food") throw new CloudError("invalid-input");
  if (!range || !["physical", "civil"].includes(range.clock)) throw new CloudError("invalid-input");
  const clock = range.clock, start = info.kind === "Daily" ? calendar(range.start) : clock === "physical" ? timestamp(range.start) : civil(range.start), end = range.end === void 0 ? void 0 : info.kind === "Daily" ? calendar(range.end) : clock === "physical" ? timestamp(range.end) : civil(range.end);
  if (info.kind === "Daily" && clock !== "civil" || type === "electrocardiogram" && (clock !== "physical" || end !== void 0) || info.kind === "Session" && !["sleep", "electrocardiogram"].includes(type) && clock !== "civil") throw new CloudError("invalid-input");
  if (end !== void 0 && (clock === "physical" ? Date.parse(start) >= Date.parse(end) : start >= end)) throw new CloudError("invalid-input");
  const path = info.filter + "." + (info.kind === "Daily" ? "date" : info.kind === "Sample" ? "sample_time." + (clock === "physical" ? "physical_time" : "civil_time") : "interval." + (type === "sleep" ? clock === "physical" ? "end_time" : "civil_end_time" : clock === "physical" ? "start_time" : "civil_start_time"));
  return path + ' >= "' + start + '"' + (end === void 0 ? "" : " AND " + path + ' < "' + end + '"');
}
function resourceName(v, type, subject) {
  const name = text(v, 512), m = /^users\/([A-Za-z0-9-]+)\/dataTypes\/([a-z0-9-]+)\/dataPoints\/([A-Za-z0-9-]{1,128})$/.exec(name);
  if (!m || m[2] !== type || m[1] !== "me" && (subject === void 0 || m[1] !== subject)) throw new CloudError("forbidden");
  return name;
}
function createGoogleHealthDataClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const granted = scopes(options.scopes), subject = options.providerUserId === void 0 ? void 0 : id(options.providerUserId), headers = { authorization: "Bearer " + secret(options.accessToken), accept: "application/json" };
  const demand = (s) => {
    if (!granted.includes(s)) throw new CloudError("forbidden");
  };
  const check = (raw, type, rolled = false, maxRows) => {
    const envelope = obj(raw);
    const rows = envelope.dataPoints ?? envelope.rollupDataPoints;
    if (rows !== void 0) {
      if (!Array.isArray(rows) || maxRows !== void 0 && rows.length > maxRows) throw new CloudError("protocol");
      for (const row of rows) {
        const r = obj(row);
        if (type && !rolled) {
          if (r.name !== void 0) resourceName(r.name, type, subject);
          if (r.dataPointName !== void 0) resourceName(r.dataPointName, type, subject);
          if (r[googleHealthDataTypes[type].field] === void 0) throw new CloudError("protocol");
        }
      }
    }
    if (envelope.nextPageToken !== void 0 && envelope.nextPageToken !== "") text(envelope.nextPageToken, 8192);
    return envelope;
  };
  const send = async (path, body) => clean((await options.request({ url: origin + "/" + path, headers: { ...headers, ...body ? { "content-type": "application/json" } : {} }, ...body ? { method: "POST", body: JSON.stringify(body) } : {}, numericMode: "lossless-integers" })).data);
  async function points(type, operation, input = {}) {
    const info = typeInfo(type, operation, options.includeBeta);
    demand(info.scope);
    const q = new URLSearchParams({ pageSize: String(integer(input.pageSize ?? Math.min(100, ["exercise", "sleep"].includes(type) ? 25 : 100), 1, ["exercise", "sleep"].includes(type) ? 25 : 1e4)) });
    for (const k of Object.keys(input)) if (!["range", "pageSize", "pageToken", "sourceFamily"].includes(k)) throw new CloudError("invalid-input");
    if (input.range) q.set("filter", filter(type, input.range));
    if (input.pageToken !== void 0) q.set("pageToken", text(input.pageToken, 8192));
    if (input.sourceFamily !== void 0) {
      if (operation === "list" && ["sleep", "food", "food-measurement-unit"].includes(type)) throw new CloudError("invalid-input");
      q.set("dataSourceFamily", family(input.sourceFamily));
    }
    const raw = check(await send(info.version + "/users/me/dataTypes/" + type + "/dataPoints" + (operation === "reconcile" ? ":reconcile" : "") + "?" + q), type);
    const rows = raw.dataPoints ?? [];
    if (!Array.isArray(rows) || rows.length > Number(q.get("pageSize"))) throw new CloudError("protocol");
    if (raw.nextPageToken !== void 0 && raw.nextPageToken !== "") text(raw.nextPageToken, 8192);
    return raw;
  }
  const self = async (kind, scope) => {
    demand(prefix + scope + ".readonly");
    const raw = obj(await send("v4/users/me/" + kind));
    if (raw.name !== void 0 && raw.name !== "users/me/" + kind && raw.name !== "users/" + subject + "/" + kind) throw new CloudError("forbidden");
    return raw;
  };
  const client = Object.freeze({
    async identity() {
      const raw = obj(await send("v4/users/me/identity")), user = id(raw.healthUserId);
      if (subject !== void 0 && subject !== user) throw new CloudError("forbidden");
      return raw;
    },
    profile: () => self("profile", "profile"),
    settings: () => self("settings", "settings"),
    irnProfile: () => self("irnProfile", "irn"),
    list: (type, input = {}) => points(type, "list", input),
    reconcile: (type, input = {}) => points(type, "reconcile", input),
    async get(type, name) {
      const info = typeInfo(type, "get", options.includeBeta);
      demand(info.scope);
      const resource = resourceName(name, type, subject), raw = obj(await send(info.version + "/" + resource.split("/").map(encodeURIComponent).join("/")));
      if (raw.name !== void 0 && resourceName(raw.name, type, subject).split("/").slice(2).join("/") !== resource.split("/").slice(2).join("/")) throw new CloudError("protocol");
      if (raw[info.field] === void 0) throw new CloudError("protocol");
      return raw;
    },
    async rollUp(type, input) {
      const info = typeInfo(type, "rollup", options.includeBeta);
      demand(info.scope);
      if (input.range?.clock !== "physical" || input.range.end === void 0) throw new CloudError("invalid-input");
      const start = timestamp(input.range.start), end = timestamp(input.range.end), duration = text(input.windowSize ?? "86400s", 32);
      if (!/^[1-9][0-9]{0,7}(?:\.\d{1,9})?s$/.test(duration) || Number(duration.slice(0, -1)) > 90 * 86400) throw new CloudError("invalid-input");
      const maxDays = ["calories-in-heart-rate-zone", "heart-rate", "active-minutes", "total-calories"].includes(type) ? 14 : 90;
      if (Date.parse(end) <= Date.parse(start) || Date.parse(end) - Date.parse(start) > maxDays * day) throw new CloudError("invalid-input");
      const body = { range: { startTime: start, endTime: end }, windowSize: duration, pageSize: integer(input.pageSize ?? 100, 1, 1e4) };
      if (input.pageToken !== void 0) body.pageToken = text(input.pageToken, 8192);
      if (input.sourceFamily !== void 0) body.dataSourceFamily = family(input.sourceFamily);
      return check(await send(info.version + "/users/me/dataTypes/" + type + "/dataPoints:rollUp", body), type, true, body.pageSize);
    },
    async dailyRollUp(type, input) {
      const info = typeInfo(type, "dailyRollup", options.includeBeta);
      demand(info.scope);
      if (input.range?.clock !== "civil" || !input.range.end) throw new CloudError("invalid-input");
      const start = calendar(input.range.start), end = calendar(input.range.end), maxDays = ["calories-in-heart-rate-zone", "heart-rate", "active-minutes", "total-calories"].includes(type) ? 14 : 90;
      if (start >= end || Date.parse(end) - Date.parse(start) > maxDays * day) throw new CloudError("invalid-input");
      const date = (s) => ({ date: { year: Number(s.slice(0, 4)), month: Number(s.slice(5, 7)), day: Number(s.slice(8, 10)) }, time: { hours: 0, minutes: 0, seconds: 0 } }), body = { range: { start: date(start), end: date(end) }, windowSizeDays: integer(input.windowSizeDays ?? 1, 1, maxDays), pageSize: integer(input.pageSize ?? 100, 1, 1e4) };
      if (input.pageToken !== void 0) body.pageToken = text(input.pageToken, 8192);
      if (input.sourceFamily !== void 0) body.dataSourceFamily = family(input.sourceFamily);
      return check(await send(info.version + "/users/me/dataTypes/" + type + "/dataPoints:dailyRollUp", body), type, true, body.pageSize);
    },
    devices: Object.freeze({ async list(input = {}) {
      demand(prefix + "settings.readonly");
      const q = new URLSearchParams({ pageSize: String(integer(input.pageSize ?? 50, 1, 100)) });
      if (input.pageToken) q.set("pageToken", text(input.pageToken, 8192));
      const raw = obj(await send("v4/users/me/pairedDevices?" + q));
      if (raw.pairedDevices !== void 0 && (!Array.isArray(raw.pairedDevices) || raw.pairedDevices.length > Number(q.get("pageSize")))) throw new CloudError("protocol");
      if (raw.nextPageToken !== void 0 && raw.nextPageToken !== "") text(raw.nextPageToken, 8192);
      for (const row of raw.pairedDevices ?? []) {
        const name = text(obj(row).name, 256);
        if (!new RegExp("^users/(?:me|" + (subject ?? "me") + ")/pairedDevices/[A-Za-z0-9-]+$").test(name)) throw new CloudError("forbidden");
      }
      return raw;
    }, async get(deviceId) {
      demand(prefix + "settings.readonly");
      const key = id(deviceId), raw = obj(await send("v4/users/me/pairedDevices/" + key));
      if (raw.name !== void 0 && !["users/me/pairedDevices/" + key, "users/" + subject + "/pairedDevices/" + key].includes(raw.name)) throw new CloudError("forbidden");
      return raw;
    } })
  });
  return client;
}
function createGoogleHealthFileClient(options) {
  const api = createGoogleHealthDataClient(options), max = integer(options.maxResponseBytes ?? 8 * 1024 * 1024, 1, 32 * 1024 * 1024);
  if (typeof options.requestBytes !== "function") throw new CloudError("invalid-input");
  return Object.freeze({ async exerciseTcx(name, partialData = false) {
    if (!options.scopes.includes(prefix + "location.readonly") || typeof partialData !== "boolean") throw new CloudError("forbidden");
    await api.get("exercise", name);
    const checked = resourceName(name, "exercise", options.providerUserId);
    const raw = await options.requestBytes({ url: origin + "/v4/" + checked + ":exportExerciseTcx?alt=media&partialData=" + partialData, headers: { authorization: "Bearer " + secret(options.accessToken), accept: "application/octet-stream" }, maxResponseBytes: max });
    if (!(raw.bytes instanceof Uint8Array) || raw.bytes.length > max) throw new CloudError("capacity");
    return { bytes: Uint8Array.from(raw.bytes), contentType: text(raw.contentType, 256) };
  } });
}
async function revokeGoogleHealthAccess(options) {
  await options.request({ url: tokenOrigin + "/revoke", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: secret(options.token) }).toString(), allowEmptyResponse: true });
}
function createGoogleHealthProvider(options) {
  const providerId = text(options.id ?? "google-health", 128), clientId = secret(options.clientId), clientSecret = secret(options.clientSecret), requested = scopes(options.scopes);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId) || !requested.some((s) => !s.endsWith(".nutrition.readonly") && !s.endsWith(".location.readonly"))) throw new CloudError("invalid-input");
  let redirect;
  try {
    redirect = new URL(options.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname))) throw new CloudError("invalid-input");
  const redirectUri = redirect.href;
  const startOption = options.historyStart === void 0 ? void 0 : calendar(options.historyStart), size = integer(options.pageSize ?? 1e3, 1, 1e3), overlap = integer(options.overlapDays ?? 14, 1, 365), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e5), interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 31536e6), fullEvery = integer(options.fullReconciliationMs ?? 7 * day, interval, 31536e6);
  const chosen = options.dataTypes ? [...options.dataTypes] : Object.entries(googleHealthDataTypes).filter(([t, i]) => i.scope && requested.includes(i.scope) && (i.version === "v4" || options.includeBeta) && (!["food", "food-measurement-unit"].includes(t) || options.includeFoodCatalogs)).map(([t]) => t);
  if (new Set(chosen).size !== chosen.length || chosen.length > 44) throw new CloudError("invalid-input");
  for (const t of chosen) {
    const i = googleHealthDataTypes[t];
    if (!i || !i.scope || !requested.includes(i.scope) || i.version === "v4beta" && !options.includeBeta || !i.operations.length) throw new CloudError("forbidden");
  }
  const key = crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const tag = hash(JSON.stringify([providerId, clientId, redirectUri, requested, chosen, !!options.includeBeta, startOption ?? null, size, overlap, maxPages, interval, fullEvery]));
  const signing = (c, meta) => encoder.encode(JSON.stringify([providerId, clientId, redirectUri, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  async function seal(c, meta) {
    return { ...c, providerData: { meta, binding: hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, signing(c, meta)))) } };
  }
  async function validate(c) {
    const granted = scopes(c.scopes);
    if (c.kind !== "oauth2" || !c.refreshToken || !c.expiresAtMs || granted.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
    const p = obj(c.providerData), meta = obj(p.meta), binding = text(p.binding, 64);
    if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (x) => parseInt(x, 16)), signing(c, meta))) throw new CloudError("forbidden");
    if (meta.refreshExpiresAtMs !== null) integer(meta.refreshExpiresAtMs);
    return meta;
  }
  const api = (ctx) => createGoogleHealthDataClient({ request: ctx.request, accessToken: ctx.credential.accessToken, scopes: ctx.credential.scopes, providerUserId: ctx.target.providerUserId, includeBeta: options.includeBeta });
  const metrics = { identity: { scopes: [], anyScopes: requested, minIntervalMs: interval } };
  for (const [name, scope] of [["profile", "profile"], ["settings", "settings"], ["devices", "settings"], ["irn-profile", "irn"]]) if (requested.includes(prefix + scope + ".readonly")) metrics[name] = { scopes: [prefix + scope + ".readonly"], minIntervalMs: interval };
  for (const t of chosen) metrics[t] = { scopes: [googleHealthDataTypes[t].scope], minIntervalMs: interval };
  async function tokenResponse(ctx, body, previous, allowed = requested) {
    let raw;
    try {
      raw = obj((await ctx.request({ url: tokenOrigin + "/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body).toString() })).data);
    } catch (e) {
      if (e instanceof CloudError && e.upstreamStatus === 400) throw new CloudError("reauthorization-required");
      throw e;
    }
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const returned = raw.scope === void 0 ? previous?.scopes : typeof raw.scope === "string" ? raw.scope.trim().split(/\s+/) : void 0;
    if (!returned) throw new CloudError("protocol");
    const grant = scopes(returned.filter((s) => allowed.includes(s)));
    const expires = ctx.nowMs + integer(raw.expires_in, 1, 86400) * 1e3, refresh = raw.refresh_token === void 0 ? previous?.refreshToken : secret(raw.refresh_token);
    if (!refresh) throw new CloudError("reauthorization-required");
    const old = previous ? obj(obj(previous.providerData).meta) : void 0, refreshExpires = raw.refresh_token_expires_in === void 0 ? old?.refreshExpiresAtMs ?? null : ctx.nowMs + integer(raw.refresh_token_expires_in, 1, 31536e4) * 1e3;
    return seal({ kind: "oauth2", accessToken: secret(raw.access_token), refreshToken: refresh, expiresAtMs: expires, scopes: grant }, { refreshExpiresAtMs: refreshExpires });
  }
  const record = async (id2, data) => ({ id: id2, revision: await hash(JSON.stringify(data)), data });
  return {
    id: providerId,
    environment: "production",
    origins: [origin, tokenOrigin],
    authKinds: ["oauth2"],
    metrics,
    maxConcurrency: 1,
    rate: options.rate ?? { app: [{ limit: 120, windowMs: 6e4 }], account: [{ limit: 150, windowMs: 6e4 }] },
    oauth: { authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth", clientId, redirectUri, scopes: requested, pkce: "S256", authorizationParameters: { access_type: "offline", include_granted_scopes: "false", ...options.promptConsent ? { prompt: "consent" } : {} } },
    async exchangeCode(ctx) {
      if (ctx.redirectUri !== redirectUri || !ctx.verifier || !/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier)) throw new CloudError("forbidden");
      const allowed = scopes(ctx.requestedScopes);
      if (allowed.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
      return tokenResponse(ctx, { grant_type: "authorization_code", code: secret(ctx.code), code_verifier: ctx.verifier, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri }, void 0, allowed);
    },
    async refresh(ctx) {
      const meta = await validate(ctx.credential);
      if (meta.refreshExpiresAtMs !== null && integer(meta.refreshExpiresAtMs) <= ctx.nowMs) throw new CloudError("reauthorization-required");
      return tokenResponse(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken), client_id: clientId, client_secret: clientSecret }, ctx.credential, ctx.credential.scopes);
    },
    async verify(ctx) {
      await validate(ctx.credential);
      const raw = await api(ctx).identity();
      return { providerUserId: id(raw.healthUserId), scopes: scopes(ctx.credential.scopes) };
    },
    async fetchPage(ctx) {
      await validate(ctx.credential);
      const subject = id(ctx.target.providerUserId), client = api(ctx);
      if (!Object.hasOwn(metrics, ctx.metric)) throw new CloudError("invalid-input");
      const metric = ctx.metric;
      if (["identity", "profile", "settings", "irn-profile"].includes(metric)) {
        const data = await (metric === "identity" ? client.identity() : metric === "profile" ? client.profile() : metric === "settings" ? client.settings() : client.irnProfile());
        return { records: [await record(subject, data)], cursor: null, hasMore: false };
      }
      const isDevices = metric === "devices", type = metric, info = isDevices ? void 0 : googleHealthDataTypes[type];
      const today = new Date(ctx.nowMs).toISOString().slice(0, 10), tomorrow = new Date(Date.parse(today) + day).toISOString().slice(0, 10), historyStart = startOption ?? new Date(Date.parse(today) - 7 * day).toISOString().slice(0, 10);
      const fresh = (lastFull = 0) => {
        const full = lastFull === 0 || ctx.nowMs - lastFull >= fullEvery, start = full ? historyStart : [historyStart, new Date(Date.parse(today) - overlap * day).toISOString().slice(0, 10)].sort().at(-1);
        return { v: 1, tag: "", subject, metric, cycle: "", start, end: isDevices || type === "electrocardiogram" ? tomorrow : new Date(Date.parse(start) + day).toISOString().slice(0, 10), until: tomorrow, page: 0, pages: 0, pageToken: null, tokenHashes: [], done: false, lastFull, full };
      };
      let c;
      if (ctx.cursor === null) c = fresh();
      else {
        const v = obj(ctx.cursor);
        if (v.v !== 1 || v.tag !== await tag || v.subject !== subject || v.metric !== metric || typeof v.done !== "boolean" || typeof v.full !== "boolean" || !Array.isArray(v.tokenHashes) || v.tokenHashes.length > 64) throw new CloudError("protocol");
        for (const s of ["start", "end", "until"]) calendar(v[s]);
        integer(v.page);
        integer(v.pages, 0, maxPages);
        integer(v.lastFull);
        if (v.pageToken !== null) text(v.pageToken, 8192);
        for (const h of v.tokenHashes) if (typeof h !== "string" || !/^[a-f0-9]{64}$/.test(h)) throw new CloudError("protocol");
        c = structuredClone(v);
        if (c.done) c = fresh(c.lastFull);
      }
      if (c.start > c.end || c.end > c.until || c.start > today || c.pages >= maxPages) throw new CloudError("capacity");
      c.tag = await tag;
      if (!c.cycle) c.cycle = await hash(JSON.stringify([c.tag, subject, metric, ctx.nowMs, c.start, c.until]));
      else if (!/^[a-f0-9]{64}$/.test(c.cycle)) throw new CloudError("protocol");
      let raw, view, range;
      if (isDevices) {
        raw = await client.devices.list({ pageSize: Math.min(size, 100), ...c.pageToken ? { pageToken: c.pageToken } : {} });
        view = "devices";
      } else {
        const ops = info.operations;
        view = ops.includes("list") ? "list" : ops.includes("reconcile") ? "reconcile" : "rollUp";
        const clock = info.kind === "Daily" || info.kind === "Session" && !["sleep", "electrocardiogram"].includes(type) ? "civil" : "physical";
        range = info.kind === "Food" ? void 0 : { clock, start: clock === "civil" ? c.start : c.start + "T00:00:00Z", ...type === "electrocardiogram" ? {} : { end: clock === "civil" ? c.end : c.end + "T00:00:00Z" } };
        const input = { ...range ? { range } : {}, pageSize: Math.min(size, ["exercise", "sleep"].includes(type) ? 25 : size), ...c.pageToken ? { pageToken: c.pageToken } : {} };
        raw = await (view === "list" ? client.list(type, input) : view === "reconcile" ? client.reconcile(type, input) : client.rollUp(type, { ...input, range, windowSize: "86400s" }));
      }
      const tokenValue = raw.nextPageToken === void 0 || raw.nextPageToken === "" ? null : text(raw.nextPageToken, 8192);
      if (tokenValue) {
        const fingerprint = await hash(tokenValue);
        if (c.tokenHashes.includes(fingerprint)) throw new CloudError("capacity");
        if (c.tokenHashes.length >= 64) c.tokenHashes.shift();
        c.tokenHashes.push(fingerprint);
      }
      const windowId = await hash(JSON.stringify([c.tag, subject, metric, isDevices || info?.kind === "Food" ? "catalog" : [c.start, c.end], view])), records = [await record(windowId + ":" + c.page, { kind: "window-page", windowId, cycle: c.cycle, page: c.page, view, apiVersion: info?.version ?? "v4", dataType: metric, range: range ?? null, raw })];
      c.page++;
      c.pages++;
      c.pageToken = tokenValue;
      if (!tokenValue) {
        records.push(await record(windowId + ":manifest", { kind: "window-manifest", windowId, cycle: c.cycle, pageCount: c.page, dataType: metric, view, range: range ?? null }));
        c.page = 0;
        c.tokenHashes = [];
        if (isDevices || info?.kind === "Food" || type === "electrocardiogram" || c.end >= c.until) {
          c.done = true;
          if (c.full) c.lastFull = ctx.nowMs;
        } else {
          c.start = c.end;
          c.end = new Date(Date.parse(c.start) + day).toISOString().slice(0, 10);
        }
      }
      if (encoder.encode(JSON.stringify(c)).length > 14e3) throw new CloudError("capacity");
      return { records, cursor: c, hasMore: !c.done };
    }
  };
}
function assembleGoogleHealthWindows(records) {
  const manifests = /* @__PURE__ */ new Map(), pages = /* @__PURE__ */ new Map();
  for (const record of records) {
    if (record.deleted || !record.data || typeof record.data !== "object" || Array.isArray(record.data)) continue;
    const data = obj(record.data);
    if (data.kind === "window-manifest") manifests.set(text(data.windowId, 64), data);
    if (data.kind === "window-page") {
      const key = text(data.windowId, 64);
      let list = pages.get(key);
      if (!list) {
        list = /* @__PURE__ */ new Map();
        pages.set(key, list);
      }
      list.set(integer(data.page), data);
    }
  }
  return [...manifests.values()].map((m) => {
    const count = integer(m.pageCount, 1, 1e4), parts = pages.get(m.windowId), selected = [];
    for (let i = 0; i < count; i++) {
      const p = parts?.get(i);
      if (!p || p.cycle !== m.cycle) return { windowId: m.windowId, status: "updating", dataType: m.dataType, range: m.range, points: [] };
      selected.push(p);
    }
    const points = selected.flatMap((p) => {
      const raw = obj(p.raw), values = raw.dataPoints ?? raw.rollupDataPoints ?? raw.pairedDevices ?? [];
      if (!Array.isArray(values)) throw new CloudError("protocol");
      return values;
    });
    return { windowId: m.windowId, status: "complete", dataType: m.dataType, range: m.range, view: m.view, points };
  });
}
export {
  assembleGoogleHealthWindows,
  createGoogleHealthDataClient,
  createGoogleHealthFileClient,
  createGoogleHealthProvider,
  googleHealthDataTypes,
  googleHealthReadScopes,
  googleHealthRedactedKeys,
  revokeGoogleHealthAccess
};
