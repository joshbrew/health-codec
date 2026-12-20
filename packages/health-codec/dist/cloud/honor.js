// src/integrations/honor/cloud/client.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/honor/cloud/records.ts
import { CloudError } from "./helpers.js";
var samples = {
  HEART_RATE: ["dynamicHeartRate", "restingHeartRate"],
  BLOOD_GLUCOSE: ["measureValue", "timeRange"],
  BLOOD_PRESSURE: ["highPressure", "lowPressure", "pulse"],
  BLOOD_OXYGEN: ["bloodOxygen"],
  HEIGHT: ["height"],
  WEIGHT: ["weightKilo", "bmiAverage", "bodyFatRate"],
  STRESS: ["score", "grade", "measureType"],
  OXYGEN_MAX: ["maxVO2"],
  TEMPERATURE: ["temperature", "temperatureType", "measureType", "tempKind"]
};
var statistics = {
  STEPS: ["steps"],
  STRENGTH: ["walkDuration", "runDuration", "rideDuration", "trainDuration", "otherDuration"],
  DISTANCE: ["distanceRun", "distanceWalk", "distanceClimb", "distanceOther"],
  CALORIES: ["calorieRun", "calorieWalk", "calorieRide", "calorieExcise", "calorieOther"],
  ALTITUDE: ["altitudeValue"],
  HEART_RATE: ["maxValue", "minValue", "averageValue", "maxRestingValue", "minRestingValue", "restingAveValue"],
  STRESS: ["maxValue", "minValue", "averageValue"],
  BLOOD_OXYGEN: ["maxValue", "minValue", "averageValue"]
};
function honorCollectionField(value) {
  if (typeof value !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(value) || ["constructor", "prototype", "scopes", "code", "message", "data"].includes(value)) throw new CloudError("invalid-input");
  return value;
}
function honorCollectionLimit(value = 1e4) {
  if (!Number.isSafeInteger(value) || value < 1 || value > 1e5) throw new CloudError("invalid-input");
  return value;
}
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
var time = (v) => v === void 0 || v === null || typeof v === "number" && Number.isSafeInteger(v) || typeof v === "string" && /^-?(0|[1-9]\d{0,127})$/.test(v);
function rows(response, field, keys, detail, glucose, maxRecords) {
  honorCollectionField(field);
  honorCollectionLimit(maxRecords);
  const body = object(object(response).data);
  if (body.code !== "200") throw new CloudError("protocol");
  const data = object(body.data);
  if (!Object.hasOwn(data, field)) throw new CloudError("protocol");
  const values = data[field];
  if (values === null) return null;
  if (!Array.isArray(values)) throw new CloudError("protocol");
  if (values.length > maxRecords) throw new CloudError("capacity");
  for (const value of values) {
    const row = object(value);
    if (!time(row.startTime) || !time(row.endTime)) throw new CloudError("protocol");
    const native = detail ? row.detail === null || row.detail === void 0 ? void 0 : object(row.detail) : row;
    if (native) {
      for (const key of keys) if (native[key] !== void 0 && native[key] !== null && (typeof native[key] !== "number" || !Number.isFinite(native[key]))) throw new CloudError("protocol");
      if (glucose && !time(native.measureTime)) throw new CloudError("protocol");
    }
  }
  return values;
}
function honorSampleRecords(type, response, field, maxRecords = 1e4) {
  if (!Object.hasOwn(samples, type)) throw new CloudError("invalid-input");
  return rows(response, field, samples[type], true, type === "BLOOD_GLUCOSE", maxRecords);
}
function honorStatisticRecords(type, response, field, maxRecords = 1e4) {
  if (!Object.hasOwn(statistics, type)) throw new CloudError("invalid-input");
  return rows(response, field, statistics[type], false, false, maxRecords);
}

// src/integrations/honor/cloud/client.ts
var honorHealthOrigins = Object.freeze({ production: "https://health-api.cloud.hihonor.com", sandbox: "https://healthsvc-test-drru.platform.hihonorcloud.com" });
var scope = (name) => `https://www.hihonor.com/healthkit/${name}.read`;
var honorSampleScopes = Object.freeze({ HEART_RATE: scope("heartrate"), BLOOD_GLUCOSE: scope("bloodglucose"), BLOOD_PRESSURE: scope("bloodpressure"), BLOOD_OXYGEN: scope("oxygensaturation"), WEIGHT: scope("weight"), HEIGHT: scope("height"), STRESS: scope("stress"), OXYGEN_MAX: scope("pulmonary"), TEMPERATURE: scope("bodytemperature") });
var honorStatisticScopes = Object.freeze({ STEPS: scope("step"), CALORIES: scope("calories"), STRENGTH: scope("strength"), DISTANCE: scope("distance"), ALTITUDE: scope("distance"), HEART_RATE: scope("heartrate"), STRESS: scope("stress"), BLOOD_OXYGEN: scope("oxygensaturation") });
var honorHealthScopes = Object.freeze({ SLEEP: scope("sleep"), MENSTRUAL_CYCLE: scope("reproductive") });
var honorSportTypes = Object.freeze(["RECORD_RUNNING_OUTDOOR", "RECORD_RUNNING_INDOOR", "RECORD_WALKING_OUTDOOR", "RECORD_RIDING", "RECORD_JUMP_ROPE"]);
var object2 = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError2("protocol");
  return v;
};
var text = (v, max) => {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError2("invalid-input");
  return v;
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError2("invalid-input");
  return v;
};
var aborted = (...signals) => {
  if (signals.some((s) => s?.aborted)) throw new CloudError2("closed");
};
var fields = (q) => {
  if (!q || typeof q !== "object" || Array.isArray(q) || Object.keys(q).some((k) => !["fromMs", "toMs", "dataTypes", "signal"].includes(k))) throw new CloudError2("invalid-input");
};
function createHonorClient(getContext, options) {
  if (typeof getContext !== "function") throw new CloudError2("invalid-input");
  const appId = text(options.appId, 256), secretId = text(options.secretId, 4096), environment = options.environment ?? "production";
  if (environment !== "production" && environment !== "sandbox") throw new CloudError2("invalid-input");
  const maxEntries = integer(options.maxEntries ?? 1e5, 1, 1e6);
  let key;
  const signature = async (openId) => {
    key ??= globalThis.crypto.subtle.importKey("raw", new TextEncoder().encode(secretId), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const bytes = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", await key, new TextEncoder().encode(openId)));
    return btoa(String.fromCharCode(...bytes));
  };
  const read = async (path, q, allowed, days, single = false) => {
    fields(q);
    const startTime = integer(q.fromMs, 0, Number.MAX_SAFE_INTEGER), endTime = integer(q.toMs, startTime + 1, Math.min(Number.MAX_SAFE_INTEGER, startTime + days * 864e5));
    if (q.signal !== void 0 && !(q.signal instanceof AbortSignal)) throw new CloudError2("invalid-input");
    if (!Array.isArray(q.dataTypes) || !q.dataTypes.length || q.dataTypes.length > (single ? 1 : Object.keys(allowed).length) || new Set(q.dataTypes).size !== q.dataTypes.length || q.dataTypes.some((t) => typeof t !== "string" || !Object.hasOwn(allowed, t))) throw new CloudError2("invalid-input");
    const dataTypes = [...q.dataTypes], signal = q.signal;
    aborted(signal);
    let context;
    try {
      context = await getContext({ signal });
    } catch {
      aborted(signal);
      throw new CloudError2("unauthorized");
    }
    aborted(signal, context.signal);
    if (context.target.providerId !== "honor" || context.target.environment !== environment) throw new CloudError2("forbidden");
    const openId = text(context.target.providerUserId, 2048), accessToken = text(context.credential.accessToken, 16384);
    if (context.credential.kind !== "oauth2") throw new CloudError2("unauthorized");
    integer(context.nowMs, 1, Number.MAX_SAFE_INTEGER);
    if (endTime >= context.nowMs) throw new CloudError2("invalid-input");
    if (context.credential.expiresAtMs !== void 0 && integer(context.credential.expiresAtMs, 0, Number.MAX_SAFE_INTEGER) <= context.nowMs) throw new CloudError2("reauthorization-required");
    if (dataTypes.some((t) => !context.credential.scopes.includes(allowed[t]))) throw new CloudError2("forbidden");
    let secretData;
    try {
      secretData = await signature(openId);
    } catch {
      throw new CloudError2("provider-error");
    }
    aborted(signal, context.signal);
    let response;
    try {
      response = await context.request({ url: `${honorHealthOrigins[environment]}/health/data/bridge/open/${path}`, method: "POST", headers: { "content-type": "application/json" }, numericMode: "lossless-integers", body: JSON.stringify({ startTime, endTime, dataTypes, openId, appId, accessToken, secretData }) });
    } catch (e) {
      aborted(signal, context.signal);
      if (e instanceof CloudError2) throw e;
      throw new CloudError2("provider-error");
    }
    aborted(signal, context.signal);
    const result = object2(response.data), code = result.code;
    if (typeof code !== "string") throw new CloudError2("protocol");
    if (code !== "200") throw new CloudError2(code === "10012" ? "reauthorization-required" : ["10022", "10023"].includes(code) ? "forbidden" : ["999", "10100"].includes(code) ? "transient" : "provider-error");
    const data = object2(result.data);
    if (result.message !== void 0 && typeof result.message !== "string") throw new CloudError2("protocol");
    if (data.scopes !== void 0 && (!Array.isArray(data.scopes) || data.scopes.some((v) => typeof v !== "string"))) throw new CloudError2("protocol");
    validateData(data, maxEntries);
    return response;
  };
  const sports = Object.fromEntries(honorSportTypes.map((t) => [t, scope("activityrecord")]));
  const sampleSets = (q) => read("sampleSets", q, honorSampleScopes, 7, true);
  const statisticSets = (q) => read("sportStat", q, honorStatisticScopes, 7);
  return Object.freeze({
    /** Exactly one of nine sample selectors; max seven days/request, documented history 180 days. Endpoint example names only heartRateData; use sampleRecords with an observed collection key for other separately documented row contracts. */
    sampleSets,
    /** Daily totals; max seven-day range. Endpoint example names only stepData; statisticRecords applies the other published row contracts to an observed collection key. */
    statistics: statisticSets,
    /** Select one published sample row contract and an exact observed collection. Returns typed rows plus the same raw native response; no guessed collection name, conversion or clone. */
    sampleRecords: async (type, q) => {
      const { field, maxRecords, ...range } = q;
      honorCollectionField(field);
      honorCollectionLimit(maxRecords);
      if (!Object.hasOwn(honorSampleScopes, type)) throw new CloudError2("invalid-input");
      const raw = await sampleSets({ ...range, dataTypes: [type] });
      return { data: honorSampleRecords(type, raw, field, maxRecords), raw };
    },
    /** One statistic row contract, using an observed collection key; original envelope is retained in raw. */
    statisticRecords: async (type, q) => {
      const { field, maxRecords, ...range } = q;
      honorCollectionField(field);
      honorCollectionLimit(maxRecords);
      if (!Object.hasOwn(honorStatisticScopes, type)) throw new CloudError2("invalid-input");
      const raw = await statisticSets({ ...range, dataTypes: [type] });
      return { data: honorStatisticRecords(type, raw, field, maxRecords), raw };
    },
    /** Sleep/cycle daily records; max 30 days. First-authorization history is documented as today only. Scope table and REST page disagree about web eligibility: approval remains required. */
    healthRecords: (q) => read("healthRecord", q, honorHealthScopes, 30),
    /** Five documented workout selectors; seven days/request, 90-day history. Returned workout seconds and detail units remain native. Extra authorized HR/location/etc fields depend on their grants. */
    sportRecords: (q) => read("sportRecord", q, sports, 7)
  });
}
var interval = ["startTime", "endTime"];
var segment = { numbers: ["d", "t"], times: ["s", "e"] };
var numberFields = (names) => ({ numbers: names.split(" ") });
var shape = { children: {
  heartRateData: [{ times: interval, children: { detail: [numberFields("dynamicHeartRate restingHeartRate"), false] } }, true],
  stepData: [{ times: interval, numbers: ["steps"] }, true],
  menstrualCycleData: [{ times: interval, numbers: ["status", "subStatus", "volume", "level"] }, true],
  sleepData: [{ times: [...interval, "sleepTimestamp", "wakeupTimestamp"], numbers: ["deepSleep", "lightSleep", "remSleep", "wideAwake", "sporadicNaps", "awakeTimes", "sleepType", "sleepQuality", "respiratoryQuality", "deepSleepContinue"], strings: ["extraInfo"], children: { nightSegment: [segment, true], napSegment: [segment, true] } }, true],
  sportRecord: [{ times: interval, strings: ["dataType"], children: {
    recPreview: [{ times: interval, numbers: ["consumeKcal", "distance", "sportTime", "speed", "step", "avgHeartRate"] }, false],
    recDetail: [{ children: {
      summaryEntity: [numberFields("totalTime activityTime totalDropHeight totalRiseHeight highestAltitude lowestAltitude avgPower sportsLoad avgCadence maxCadence tripped longestStreak"), false],
      tracePointEntityList: [{ times: ["timestamp"], numbers: ["accuracy", "altitude", "barometerAltitude", "directionAngle", "flag", "longitude", "latitude", "speed"] }, true],
      workoutPaceEntityList: [{ strings: ["paceId", "recordId"], numbers: ["paceIndex"], children: { paceDataList: [numberFields("distance distanceTail pace pointCount unit"), true] } }, true],
      detailDataList: [{ times: interval, strings: ["recordId", "heartRateSource"], numbers: ["index", "interval"], children: { detailDataList: [numberFields("elevation heartRate jumpSpeed speed stepFrequency swimEfficiency trashFrequency fatBurnRate sugarBurnRate instantCadence instantPower instantStrokeRate instantaneousPace"), true] } }, true],
      sectionDataEntityList: [{ strings: ["actionId", "actionName"], numbers: ["index", "heartRate", "avgSpeed", "maxSpeed", "pace", "cadence", "stepLength", "distance", "resultType", "resultValue", "groundContactTime", "groundImpactAcceleration", "time", "targetValue", "totalRise", "totalDescend"] }, true],
      externEntity: [{ numbers: ["mapType", "fatigueLevel"], strings: ["countryCode"] }, false]
    } }, false]
  } }, true]
} };
function validateData(data, maxEntries) {
  const pending = [{ value: data, shape, depth: 0 }];
  let entries = 0;
  while (pending.length) {
    const current = pending.pop();
    if (++entries > maxEntries || current.depth > 64) throw new CloudError2("capacity");
    const v = current.value;
    if (v === null || typeof v !== "object") continue;
    if (Array.isArray(v)) {
      if (v.length > maxEntries - entries - pending.length) throw new CloudError2("capacity");
      for (const child of v) pending.push({ value: child, shape: current.shape, depth: current.depth + 1 });
      continue;
    }
    const row = object2(v), s = current.shape;
    for (const k of s?.numbers ?? []) if (row[k] !== void 0 && row[k] !== null && (typeof row[k] !== "number" || !Number.isFinite(row[k]))) throw new CloudError2("protocol");
    for (const k of s?.times ?? []) if (row[k] !== void 0 && row[k] !== null && !(typeof row[k] === "number" && Number.isSafeInteger(row[k]) || typeof row[k] === "string" && /^-?(0|[1-9]\d{0,127})$/.test(row[k]))) throw new CloudError2("protocol");
    for (const k of s?.strings ?? []) if (row[k] !== void 0 && row[k] !== null && typeof row[k] !== "string") throw new CloudError2("protocol");
    const keys = Object.keys(row);
    if (keys.length > maxEntries - entries - pending.length) throw new CloudError2("capacity");
    for (const k of keys) {
      const child = row[k];
      const childShape = s?.children?.[k];
      if (childShape && child !== void 0 && child !== null) {
        if (childShape[1] ? !Array.isArray(child) || child.some((v2) => !v2 || typeof v2 !== "object" || Array.isArray(v2)) : !child || typeof child !== "object" || Array.isArray(child)) throw new CloudError2("protocol");
      }
      pending.push({ value: child, shape: childShape?.[0], depth: current.depth + 1 });
    }
  }
}

// src/integrations/honor/device.ts
import { defineHealthDevice, healthReading as healthReading2 } from "../api/index.js";

// src/api/configured.ts
import { healthReady, healthReading } from "../api/index.js";
var configured = (id, client) => ({
  id,
  transport: "cloud",
  api: client,
  setup: () => healthReady(client)
});

// src/integrations/honor/device.ts
function honorDevice(client) {
  const range = (q, context) => ({ ...q, signal: context.signal });
  return defineHealthDevice({
    ...configured("honor", client),
    /** Stored HR sample records with dynamic/resting fields, not waveform PPG or HRV. Seven days/request. */
    getHeartRate: async (q, context) => healthReading2(await client.sampleSets({ ...range(q, context), dataTypes: ["HEART_RATE"] })),
    /** Daily sleep with native second-based segments and minute durations; separate app/user approval required. */
    getSleep: async (q, context) => healthReading2(await client.healthRecords({ ...range(q, context), dataTypes: ["SLEEP"] })),
    /** Daily stepData totals; at most seven days, including current day according to HONOR's calendar. */
    getSteps: async (q, context) => healthReading2(await client.statistics({ ...range(q, context), dataTypes: ["STEPS"] })),
    /** Published glucose row fields (mmol/L, timing code, measurement milliseconds), in an explicitly observed native collection. */
    getGlucose: (q, context) => client.sampleRecords("BLOOD_GLUCOSE", { ...q, signal: context.signal }),
    /** Native systolic/diastolic mmHg and pulse; no clinical range clipping. Explicit observed collection key required. */
    getBloodPressure: (q, context) => client.sampleRecords("BLOOD_PRESSURE", { ...q, signal: context.signal }),
    /** Native oxygen percentage, not a fractional saturation. Explicit observed collection key required. */
    getOxygenSaturation: (q, context) => client.sampleRecords("BLOOD_OXYGEN", { ...q, signal: context.signal }),
    /** Native kg, BMI and body-fat percentage. Explicit observed collection key required; no model availability inferred. */
    getWeight: (q, context) => client.sampleRecords("WEIGHT", { ...q, signal: context.signal }),
    /** Same published weight record's bodyFatRate/bmiAverage; choose one weight call when you need all its fields. */
    getBodyComposition: (q, context) => client.sampleRecords("WEIGHT", { ...q, signal: context.signal }),
    /** Value plus native Celsius/Fahrenheit, measurement and body/ear codes; no temperature conversion. Explicit observed collection key required. */
    getTemperature: (q, context) => client.sampleRecords("TEMPERATURE", { ...q, signal: context.signal }),
    /** Explicit workout kinds; preserves traces, samples, sections, native clocks and differing distance/speed units. */
    getActivity: async (q, context) => healthReading2(await client.sportRecords({ ...range(q, context), dataTypes: q.dataTypes }))
  });
}
export {
  createHonorClient,
  honorDevice,
  honorHealthOrigins,
  honorHealthScopes,
  honorSampleRecords,
  honorSampleScopes,
  honorSportTypes,
  honorStatisticRecords,
  honorStatisticScopes
};
