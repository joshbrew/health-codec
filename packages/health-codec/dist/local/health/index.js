// src/local/health/catalog.ts
var catalog = {
  heartRate: { unit: "bpm", healthkit: "HKQuantityTypeIdentifierHeartRate", healthConnect: "HeartRateRecord" },
  restingHeartRate: { unit: "bpm", healthkit: "HKQuantityTypeIdentifierRestingHeartRate", healthConnect: "RestingHeartRateRecord" },
  steps: { unit: "count", healthkit: "HKQuantityTypeIdentifierStepCount", healthConnect: "StepsRecord" },
  activeEnergy: { unit: "kcal", healthkit: "HKQuantityTypeIdentifierActiveEnergyBurned", healthConnect: "ActiveCaloriesBurnedRecord" },
  bodyMass: { unit: "kg", healthkit: "HKQuantityTypeIdentifierBodyMass", healthConnect: "WeightRecord" },
  sleep: { unit: "stage", healthkit: "HKCategoryTypeIdentifierSleepAnalysis", healthConnect: "SleepSessionRecord" },
  bloodOxygen: { unit: "%", healthkit: "HKQuantityTypeIdentifierOxygenSaturation", healthConnect: "OxygenSaturationRecord" },
  respiratoryRate: { unit: "breaths/min", healthkit: "HKQuantityTypeIdentifierRespiratoryRate", healthConnect: "RespiratoryRateRecord" },
  hrvSdnn: { unit: "ms", healthkit: "HKQuantityTypeIdentifierHeartRateVariabilitySDNN", healthConnect: null },
  hrvRmssd: { unit: "ms", healthkit: null, healthConnect: "HeartRateVariabilityRmssdRecord" },
  totalEnergy: { unit: "kcal", healthkit: null, healthConnect: "TotalCaloriesBurnedRecord" },
  basalEnergy: { unit: "kcal", healthkit: "HKQuantityTypeIdentifierBasalEnergyBurned", healthConnect: null },
  basalMetabolicRate: { unit: "W", healthkit: null, healthConnect: "BasalMetabolicRateRecord" },
  height: { unit: "m", healthkit: "HKQuantityTypeIdentifierHeight", healthConnect: "HeightRecord" },
  bodyFat: { unit: "%", healthkit: "HKQuantityTypeIdentifierBodyFatPercentage", healthConnect: "BodyFatRecord" },
  leanBodyMass: { unit: "kg", healthkit: "HKQuantityTypeIdentifierLeanBodyMass", healthConnect: "LeanBodyMassRecord" },
  boneMass: { unit: "kg", healthkit: null, healthConnect: "BoneMassRecord" },
  bodyWaterMass: { unit: "kg", healthkit: null, healthConnect: "BodyWaterMassRecord" },
  bodyTemperature: { unit: "degC", healthkit: "HKQuantityTypeIdentifierBodyTemperature", healthConnect: "BodyTemperatureRecord" },
  basalBodyTemperature: { unit: "degC", healthkit: "HKQuantityTypeIdentifierBasalBodyTemperature", healthConnect: "BasalBodyTemperatureRecord" },
  skinTemperature: { unit: "degC", healthkit: null, healthConnect: "SkinTemperatureRecord" },
  bloodGlucose: { unit: "mg/dL", healthkit: "HKQuantityTypeIdentifierBloodGlucose", healthConnect: "BloodGlucoseRecord" },
  hydration: { unit: "L", healthkit: "HKQuantityTypeIdentifierDietaryWater", healthConnect: "HydrationRecord" },
  distance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceWalkingRunning", healthConnect: "DistanceRecord" },
  cyclingDistance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceCycling", healthConnect: null },
  swimmingDistance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceSwimming", healthConnect: null },
  elevationGained: { unit: "m", healthkit: null, healthConnect: "ElevationGainedRecord" },
  floorsClimbed: { unit: "count", healthkit: "HKQuantityTypeIdentifierFlightsClimbed", healthConnect: "FloorsClimbedRecord" },
  vo2Max: { unit: "mL/kg/min", healthkit: "HKQuantityTypeIdentifierVO2Max", healthConnect: "Vo2MaxRecord" },
  power: { unit: "W", healthkit: "HKQuantityTypeIdentifierCyclingPower", healthConnect: "PowerRecord" },
  speed: { unit: "m/s", healthkit: "HKQuantityTypeIdentifierWalkingSpeed", healthConnect: "SpeedRecord" },
  stepsCadence: { unit: "1/min", healthkit: null, healthConnect: "StepsCadenceRecord" },
  cyclingCadence: { unit: "1/min", healthkit: null, healthConnect: "CyclingPedalingCadenceRecord" },
  wheelchairPushes: { unit: "count", healthkit: "HKQuantityTypeIdentifierPushCount", healthConnect: "WheelchairPushesRecord" },
  nutrition: { unit: "nutrients", healthkit: "HKCorrelationTypeIdentifierFood", healthConnect: "NutritionRecord" },
  bloodPressure: { unit: "mmHg", healthkit: "HKCorrelationTypeIdentifierBloodPressure", healthConnect: "BloodPressureRecord" },
  exercise: { unit: "session", healthkit: "HKWorkoutTypeIdentifier", healthConnect: "ExerciseSessionRecord" }
};
for (const definition of Object.values(catalog)) Object.freeze(definition);
var dietaryIdentifiers = { energy: "DietaryEnergyConsumed", biotin: "DietaryBiotin", caffeine: "DietaryCaffeine", calcium: "DietaryCalcium", chloride: "DietaryChloride", cholesterol: "DietaryCholesterol", chromium: "DietaryChromium", copper: "DietaryCopper", dietaryFiber: "DietaryFiber", folate: "DietaryFolate", iodine: "DietaryIodine", iron: "DietaryIron", magnesium: "DietaryMagnesium", manganese: "DietaryManganese", molybdenum: "DietaryMolybdenum", monounsaturatedFat: "DietaryFatMonounsaturated", niacin: "DietaryNiacin", pantothenicAcid: "DietaryPantothenicAcid", phosphorus: "DietaryPhosphorus", polyunsaturatedFat: "DietaryFatPolyunsaturated", potassium: "DietaryPotassium", protein: "DietaryProtein", riboflavin: "DietaryRiboflavin", saturatedFat: "DietaryFatSaturated", selenium: "DietarySelenium", sodium: "DietarySodium", sugar: "DietarySugar", thiamin: "DietaryThiamin", totalCarbohydrate: "DietaryCarbohydrates", totalFat: "DietaryFatTotal", vitaminA: "DietaryVitaminA", vitaminB12: "DietaryVitaminB12", vitaminB6: "DietaryVitaminB6", vitaminC: "DietaryVitaminC", vitaminD: "DietaryVitaminD", vitaminE: "DietaryVitaminE", vitaminK: "DietaryVitaminK", zinc: "DietaryZinc" };
var nutritionUnits = Object.freeze(Object.fromEntries("energy energyFromFat biotin caffeine calcium chloride cholesterol chromium copper dietaryFiber folate folicAcid iodine iron magnesium manganese molybdenum monounsaturatedFat niacin pantothenicAcid phosphorus polyunsaturatedFat potassium protein riboflavin saturatedFat selenium sodium sugar thiamin totalCarbohydrate totalFat transFat unsaturatedFat vitaminA vitaminB12 vitaminB6 vitaminC vitaminD vitaminE vitaminK zinc".split(" ").map((key) => [key, key === "energy" || key === "energyFromFat" ? "kcal" : "g"])));
var dietaryCatalog = Object.fromEntries(Object.keys(nutritionUnits).map((key) => [key === "dietaryFiber" ? key : `dietary${key[0].toUpperCase()}${key.slice(1)}`, Object.freeze({ unit: nutritionUnits[key], healthkit: dietaryIdentifiers[key] ? `HKQuantityTypeIdentifier${dietaryIdentifiers[key]}` : null, healthConnect: null })]));
var healthMetrics = Object.freeze({ ...catalog, ...dietaryCatalog });
function supportedHealthMetrics(provider) {
  return Object.keys(healthMetrics).filter((key) => Boolean(healthMetrics[key][provider === "healthkit" ? "healthkit" : "healthConnect"]));
}
function checkMetric(metric, provider) {
  if (!Object.hasOwn(healthMetrics, metric) || !supportedHealthMetrics(provider).includes(metric)) throw new TypeError(`Unsupported ${provider} metric: ${metric}`);
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// ../dynamic-signal-filter/dist/processing/filters.js
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}

// src/local/health/origins.ts
function canonicalHealthOriginIds(input) {
  if (input === void 0) return Object.freeze([]);
  if (!Array.isArray(input) || input.length < 1 || input.length > 32 || input.some((id) => typeof id !== "string" || !id.length || id.length > 1024 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id))) throw new TypeError("Invalid health origin app IDs");
  return Object.freeze([...new Set(input)].sort());
}
function sameHealthOriginIds(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length && actual.every((id, i) => id === expected[i]);
}
function observeHealthOrigins(page, options = {}) {
  const max = options.maxOrigins ?? 128;
  if (!Number.isSafeInteger(max) || max < 1 || max > 1e4 || !page || !Array.isArray(page.changes) || page.changes.length > 1e4 || typeof page.hasMore !== "boolean") throw new TypeError("Invalid origin observation bounds");
  const groups = /* @__PURE__ */ new Map();
  let deleted = 0;
  for (const change of page.changes) {
    if (change.type === "delete") {
      deleted++;
      continue;
    }
    if (change.type !== "upsert" || !change.record || typeof change.record.origin?.appId !== "string" || !change.record.origin.appId || !Number.isFinite(change.record.startTimeMs) || !Number.isFinite(change.record.endTimeMs)) throw new TypeError("Invalid observed health record");
    const r = change.record, origin = { appId: r.origin.appId };
    for (const k of ["sourceVersion", "manufacturer", "model", "recordingMethod"]) if (r.origin[k] !== void 0) origin[k] = r.origin[k];
    const key = JSON.stringify([origin.appId, origin.sourceVersion ?? null, origin.manufacturer ?? null, origin.model ?? null, origin.recordingMethod ?? null]), existing = groups.get(key);
    if (existing) {
      existing.upsertCount++;
      existing.firstRecordStartTimeMs = Math.min(existing.firstRecordStartTimeMs, r.startTimeMs);
      existing.lastRecordEndTimeMs = Math.max(existing.lastRecordEndTimeMs, r.endTimeMs);
    } else {
      if (groups.size >= max) throw new RangeError("Observed health origin budget exceeded");
      groups.set(key, { origin: Object.freeze(origin), upsertCount: 1, firstRecordStartTimeMs: r.startTimeMs, lastRecordEndTimeMs: r.endTimeMs });
    }
  }
  return Object.freeze({ scope: "page-upserts-only", provider: page.provider, metric: page.metric, originAppIds: Object.freeze([...page.originAppIds]), hasMore: page.hasMore, unattributedDeletionCount: deleted, origins: Object.freeze([...groups.values()].map((g) => Object.freeze(g))) });
}

// src/local/health/client.ts
var NativeHealthBusyError = class extends Error {
  constructor() {
    super("Native health request capacity reached; await outstanding work");
    this.name = "NativeHealthBusyError";
  }
};
var HealthCursorResetRequired = class extends Error {
  constructor(provider, metric) {
    super(`${provider} cursor requires an explicit history reconciliation`);
    this.provider = provider;
    this.metric = metric;
    this.name = "HealthCursorResetRequired";
  }
  provider;
  metric;
};
var text = (value, name, max = 1024) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(`Invalid ${name}`);
  return value;
};
var time = (value) => {
  finite(value, "timestamp");
  if (Math.abs(value) > 864e13) throw new RangeError("Timestamp outside JavaScript Date range");
  return value;
};
var requestSequence = 0;
function createClient(provider, options) {
  const originAppIds = canonicalHealthOriginIds(options.originAppIds), originSet = new Set(originAppIds);
  const source = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: options.deviceId, transport: provider });
  const bridge = options.bridge, maxConcurrent = integer(options.maxConcurrent ?? 2, 1, 8, "maxConcurrent");
  const timeoutMs = integer(options.timeoutMs ?? 3e4, 1, 3e5, "timeoutMs"), permissionTimeoutMs = integer(options.permissionTimeoutMs ?? 12e4, 1, 3e5, "permissionTimeoutMs");
  const maxRecords = integer(options.maxRecordsPerResponse ?? 1e3, 1, 1e4, "maxRecordsPerResponse"), maxPoints = integer(options.maxPointsPerResponse ?? 5e4, 1, 1e6, "maxPointsPerResponse");
  const active = /* @__PURE__ */ new Map();
  let closed = false, originCapabilityConfirmed = false;
  const assertProvider = (result) => {
    if (result?.provider !== provider) throw new Error("Native health provider mismatch");
  };
  const abortError = () => new DOMException("Native health request cancelled", "AbortError");
  async function call(method, payload, signal, deadline = timeoutMs) {
    if (closed) throw new Error("Health store is closed");
    if (signal?.aborted) throw abortError();
    if (active.size >= maxConcurrent) throw new NativeHealthBusyError();
    const requestId = globalThis.crypto?.randomUUID?.() ?? `health-${Date.now()}-${++requestSequence}-${Math.random().toString(36).slice(2)}`;
    const request = { provider, requestId };
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", aborted);
      };
      const cancel = (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
        void Promise.resolve().then(() => bridge.cancel(request)).then(() => active.delete(requestId), () => {
        });
      };
      const aborted = () => cancel(abortError());
      const timer = setTimeout(() => cancel(new Error("Native health request timed out")), deadline);
      active.set(requestId, aborted);
      signal?.addEventListener("abort", aborted, { once: true });
      if (signal?.aborted) {
        aborted();
        return;
      }
      const finish = (error, value) => {
        active.delete(requestId);
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error);
        else resolve(value);
      };
      try {
        Promise.resolve(bridge[method]({ ...payload, ...request })).then((value) => finish(void 0, value), (error) => finish(error));
      } catch (error) {
        finish(error);
      }
    });
  }
  const metrics = (requested) => {
    integer(requested.length, 1, 128, "metric count");
    const result = [...new Set(requested)];
    result.forEach((m) => checkMetric(m, provider));
    return result;
  };
  const hasOriginCapability = (f) => !!f && f.version === 1 && f.appIds === true && f.history === true && f.changes === true;
  async function ensureOriginFiltering(signal) {
    if (!originAppIds.length || originCapabilityConfirmed) return;
    const result = await call("availability", {}, signal);
    assertProvider(result);
    if (result.availability !== "available" || !hasOriginCapability(result.originFiltering)) throw new Error("Native bridge cannot confirm source-app filtering; update the bridge before reading");
    originCapabilityConfirmed = true;
  }
  function validatePermissions(result, requested) {
    assertProvider(result);
    const access = {};
    for (const metric of requested) {
      const status = result.readAccess?.[metric];
      if (provider === "healthkit" ? status !== "unknown" : status !== "granted" && status !== "not-granted") throw new Error("Native bridge returned invalid read authorization semantics");
      access[metric] = status;
    }
    return { provider, readAccess: access, ...result.promptCompleted === void 0 ? {} : { promptCompleted: result.promptCompleted === true } };
  }
  function scopedCursor(cursor, metric, kind, from, to) {
    if (cursor.version !== 2 || !sameHealthOriginIds(cursor.originAppIds, originAppIds) || cursor.provider !== provider || cursor.targetUserId !== source.targetUserId || cursor.deviceId !== source.deviceId || cursor.metric !== metric || cursor.kind !== kind || cursor.fromTimeMs !== from || kind === "history" && cursor.toTimeMs !== to) throw new Error("Cursor scope does not match participant, device, provider, metric, origin selection or query; explicitly reconcile old cursors");
    return text(cursor.token, "cursor token", 131072);
  }
  function normalizeRecord(record, metric, budget) {
    if (!record || record.metric !== metric) throw new Error("Native record metric mismatch");
    const startTimeMs = time(record.startTimeMs), endTimeMs = time(record.endTimeMs);
    if (endTimeMs < startTimeMs) throw new RangeError("Record end precedes start");
    const origin = { appId: text(record.origin?.appId, "source app") };
    if (originAppIds.length && !originSet.has(origin.appId)) throw new Error("Native health origin predicate was not enforced");
    for (const key of ["sourceVersion", "manufacturer", "model"]) if (record.origin[key] !== void 0) origin[key] = text(record.origin[key], key);
    if (record.origin.recordingMethod !== void 0) origin.recordingMethod = integer(record.origin.recordingMethod, 0, Number.MAX_SAFE_INTEGER, "recordingMethod");
    if (record.origin.deviceType !== void 0) origin.deviceType = integer(record.origin.deviceType, 0, 2147483647, "deviceType");
    const offsets = { ...record.startZoneOffsetSeconds === void 0 ? {} : { startZoneOffsetSeconds: integer(record.startZoneOffsetSeconds, -64800, 64800, "startZoneOffsetSeconds") }, ...record.endZoneOffsetSeconds === void 0 ? {} : { endZoneOffsetSeconds: integer(record.endZoneOffsetSeconds, -64800, 64800, "endZoneOffsetSeconds") }, ...record.timeZone === void 0 ? {} : { timeZone: text(record.timeZone, "timeZone") } };
    const base = { id: text(record.id, "record id"), metric, startTimeMs, endTimeMs, origin: Object.freeze(origin), nativeType: text(record.nativeType, "nativeType"), ...record.modifiedTimeMs === void 0 ? {} : { modifiedTimeMs: time(record.modifiedTimeMs) }, ...offsets, provider, source };
    const countPoints = (count) => {
      budget.points += integer(count, 0, maxPoints, "native points");
      if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
    };
    const nativeEnum = (n) => integer(n, -2147483648, 2147483647, "native enum");
    const optionalText = (value) => {
      if (typeof value !== "string" || value.length > 8192) throw new TypeError("Invalid native note");
      return value;
    };
    if (record.kind === "blood-pressure") {
      if (metric !== "bloodPressure" || record.unit !== "mmHg") throw new Error("Native pressure metric/unit mismatch");
      countPoints(2);
      if (record.componentIds !== void 0 && (!Array.isArray(record.componentIds) || record.componentIds.length > 8)) throw new RangeError("Pressure component budget");
      const componentIds = record.componentIds?.map((id) => text(id, "component id"));
      return { ...base, metric: "bloodPressure", kind: "blood-pressure", unit: "mmHg", systolic: finite(record.systolic, "systolic"), diastolic: finite(record.diastolic, "diastolic"), ...record.bodyPosition === void 0 ? {} : { bodyPosition: nativeEnum(record.bodyPosition) }, ...record.measurementLocation === void 0 ? {} : { measurementLocation: nativeEnum(record.measurementLocation) }, ...componentIds ? { componentIds } : {} };
    }
    if (record.kind === "nutrition") {
      if (metric !== "nutrition" || !Array.isArray(record.nutrients)) throw new Error("Native nutrition metric mismatch");
      countPoints(record.nutrients.length);
      const nutrients = record.nutrients.map((n) => {
        if (!n || !Object.hasOwn(nutritionUnits, n.name) || n.unit !== nutritionUnits[n.name]) throw new Error("Native nutrient/unit mismatch");
        return { name: n.name, value: finite(n.value, "nutrient"), unit: n.unit, ...n.id === void 0 ? {} : { id: text(n.id, "nutrient id") }, ...n.nativeType === void 0 ? {} : { nativeType: text(n.nativeType, "nutrient type") } };
      });
      if (record.unsupportedNativeTypes !== void 0 && (!Array.isArray(record.unsupportedNativeTypes) || record.unsupportedNativeTypes.length > 128)) throw new RangeError("Native nutrient type budget");
      const unsupportedNativeTypes = record.unsupportedNativeTypes?.map((t) => text(t, "unsupported nutrient type"));
      return { ...base, metric: "nutrition", kind: "nutrition", nutrients, ...record.name === void 0 ? {} : { name: optionalText(record.name) }, ...record.mealType === void 0 ? {} : { mealType: nativeEnum(record.mealType) }, ...unsupportedNativeTypes ? { unsupportedNativeTypes } : {} };
    }
    if (record.kind === "exercise") {
      if (metric !== "exercise" || !Array.isArray(record.laps) || !Array.isArray(record.segments) || !["available", "consent-required", "absent", "not-requested"].includes(record.routeState)) throw new Error("Invalid native exercise record");
      if (record.route !== void 0 && !Array.isArray(record.route) || record.events !== void 0 && !Array.isArray(record.events)) throw new Error("Invalid native exercise arrays");
      countPoints(record.laps.length + record.segments.length + (record.route?.length ?? 0) + (record.events?.length ?? 0));
      const interval = (v) => {
        const start = time(v.startTimeMs), end = time(v.endTimeMs);
        if (start < startTimeMs || end > endTimeMs || end < start) throw new RangeError("Invalid exercise interval");
        return { startTimeMs: start, endTimeMs: end };
      };
      const laps = record.laps.map((l) => ({ ...interval(l), ...l.lengthMeters === void 0 ? {} : { lengthMeters: finite(l.lengthMeters, "lap length") } }));
      const segments = record.segments.map((s) => ({ ...interval(s), segmentType: nativeEnum(s.segmentType), repetitions: integer(s.repetitions, 0, Number.MAX_SAFE_INTEGER, "repetitions") }));
      const route = record.route?.map((p) => {
        time(p.timeMs);
        finite(p.latitude, "latitude");
        finite(p.longitude, "longitude");
        if (p.timeMs < startTimeMs || p.timeMs > endTimeMs || Math.abs(p.latitude) > 90 || Math.abs(p.longitude) > 180) throw new RangeError("Invalid native route point");
        return { timeMs: p.timeMs, latitude: p.latitude, longitude: p.longitude, ...p.altitudeMeters === void 0 ? {} : { altitudeMeters: finite(p.altitudeMeters, "altitude") }, ...p.horizontalAccuracyMeters === void 0 ? {} : { horizontalAccuracyMeters: finite(p.horizontalAccuracyMeters, "accuracy") }, ...p.verticalAccuracyMeters === void 0 ? {} : { verticalAccuracyMeters: finite(p.verticalAccuracyMeters, "accuracy") } };
      });
      if (route && record.routeState !== "available") throw new Error("Native route state mismatch");
      return { ...base, metric: "exercise", kind: "exercise", activityType: nativeEnum(record.activityType), laps, segments, routeState: record.routeState, ...route ? { route } : {}, ...record.title === void 0 ? {} : { title: optionalText(record.title) }, ...record.notes === void 0 ? {} : { notes: optionalText(record.notes) }, ...record.durationSeconds === void 0 ? {} : { durationSeconds: finite(record.durationSeconds, "duration") }, ...record.totalDistanceMeters === void 0 ? {} : { totalDistanceMeters: finite(record.totalDistanceMeters, "distance") }, ...record.totalEnergyKcal === void 0 ? {} : { totalEnergyKcal: finite(record.totalEnergyKcal, "energy") }, ...record.events ? { events: record.events.map((e) => ({ ...interval(e), type: nativeEnum(e.type) })) } : {} };
    }
    if (record.kind === "skin-temperature") {
      if (metric !== "skinTemperature" || record.unit !== "degC" || !Array.isArray(record.deltas)) throw new Error("Invalid skin temperature record");
      countPoints(record.deltas.length);
      const timestampsMs2 = new Float64Array(record.deltas.length), deltasCelsius = new Float64Array(record.deltas.length);
      for (let i = 0; i < record.deltas.length; i++) {
        const sample = record.deltas[i], at = time(sample.timeMs);
        if (at < startTimeMs || at > endTimeMs || i > 0 && at < timestampsMs2[i - 1]) throw new RangeError("Invalid skin temperature sample timestamps");
        timestampsMs2[i] = at;
        deltasCelsius[i] = finite(sample.deltaCelsius, "skin temperature delta");
      }
      return { ...base, metric: "skinTemperature", kind: "skin-temperature", unit: "degC", measurementLocation: nativeEnum(record.measurementLocation), timestampsMs: timestampsMs2, deltasCelsius, ...record.baselineCelsius === void 0 ? {} : { baselineCelsius: finite(record.baselineCelsius, "skin temperature baseline") } };
    }
    if (record.kind === "sleep") {
      if (metric !== "sleep" || !Array.isArray(record.stages)) throw new Error("Invalid sleep record");
      budget.points += record.stages.length;
      if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
      const stages = record.stages.map((s) => {
        time(s.startTimeMs);
        time(s.endTimeMs);
        if (s.startTimeMs < startTimeMs || s.endTimeMs > endTimeMs || s.endTimeMs < s.startTimeMs || !["unknown", "awake", "in-bed", "asleep", "light", "deep", "rem"].includes(s.stage)) throw new RangeError("Invalid sleep segment");
        return { startTimeMs: s.startTimeMs, endTimeMs: s.endTimeMs, stage: s.stage, nativeStage: integer(s.nativeStage, 0, 1e4, "nativeStage") };
      });
      return { ...base, kind: "sleep", stages };
    }
    if (["sleep", "nutrition", "bloodPressure", "exercise", "skinTemperature"].includes(metric) || record.unit !== healthMetrics[metric].unit) throw new Error("Native health unit mismatch");
    if (record.kind === "quantity") {
      const context = {};
      if (record.context) {
        for (const key of ["measurementLocation", "specimenSource", "mealType", "relationToMeal", "measurementMethod"]) if (record.context[key] !== void 0) context[key] = nativeEnum(record.context[key]);
      }
      return { ...base, kind: "quantity", unit: record.unit, value: finite(record.value, "record value"), ...record.context ? { context } : {} };
    }
    if (record.kind !== "series" || !["heartRate", "power", "speed", "stepsCadence", "cyclingCadence"].includes(metric) || !Array.isArray(record.timestampsMs) || !Array.isArray(record.values) || record.timestampsMs.length !== record.values.length) throw new TypeError("Invalid native health series");
    integer(record.values.length, 1, maxPoints, "series length");
    budget.points += record.values.length;
    if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
    const timestampsMs = new Float64Array(record.values.length), values = new Float64Array(record.values.length);
    for (let i = 0; i < values.length; i++) {
      const t = time(record.timestampsMs[i]);
      if (t < startTimeMs || t > endTimeMs || i && t < timestampsMs[i - 1]) throw new RangeError("Invalid native health sample timestamps");
      timestampsMs[i] = t;
      values[i] = finite(record.values[i], "sample value");
    }
    return { ...base, kind: "series", unit: record.unit, timestampsMs, values };
  }
  function normalizePage(page, metric, cursor) {
    assertProvider(page);
    assertOriginScope(page);
    if (page.resetRequired) throw new HealthCursorResetRequired(provider, metric);
    if (typeof page.hasMore !== "boolean" || !Array.isArray(page.changes)) throw new TypeError("Invalid native health page");
    integer(page.changes.length, 0, maxRecords, "native health change count");
    const budget = { points: 0 };
    const changes = page.changes.map((change) => {
      if (change.type === "upsert") return { type: "upsert", record: normalizeRecord(change.record, metric, budget) };
      if (change.type === "delete") return { type: "delete", id: text(change.id, "deleted record id"), provider, metric, source };
      throw new TypeError("Unknown health change type");
    });
    const nextCursor = page.nextToken === void 0 ? void 0 : cursor(text(page.nextToken, "native cursor token", 131072));
    if (page.hasMore && !nextCursor) throw new Error("Native page has more data without a cursor");
    return { provider, metric, source, originAppIds, changes, nextCursor, hasMore: page.hasMore };
  }
  function assertOriginScope(result) {
    if ((originAppIds.length || result.originAppIds !== void 0) && !sameHealthOriginIds(result.originAppIds, originAppIds)) throw new Error("Native bridge did not confirm the requested origin predicate");
  }
  const cursorBase = (metric) => ({ version: 2, provider, targetUserId: source.targetUserId, deviceId: source.deviceId, metric, originAppIds });
  const pageRequest = (metric, size = Math.min(100, maxRecords)) => {
    checkMetric(metric, provider);
    return { metric, pageSize: integer(size, 1, Math.min(500, maxRecords), "pageSize"), maxRecords, maxPoints, originAppIds };
  };
  async function historyPage(input) {
    const metric = input.metric, fromTimeMs = time(input.fromTimeMs), toTimeMs = time(input.toTimeMs);
    if (fromTimeMs >= toTimeMs) throw new RangeError("History window must have fromTimeMs < toTimeMs");
    const token = input.cursor ? scopedCursor(input.cursor, metric, "history", fromTimeMs, toTimeMs) : void 0;
    const request = pageRequest(metric, input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call("readHistory", { ...request, fromTimeMs, toTimeMs, token }, input.signal);
    return normalizePage(result, metric, (token2) => ({ ...cursorBase(metric), kind: "history", fromTimeMs, toTimeMs, token: token2 }));
  }
  async function changesPage(input) {
    const metric = input.metric;
    const fromTimeMs = input.fromTimeMs ?? input.cursor?.fromTimeMs;
    if (provider === "healthkit") {
      if (fromTimeMs === void 0) throw new TypeError("HealthKit changes require an explicit fromTimeMs or matching cursor");
      time(fromTimeMs);
    } else {
      if (fromTimeMs !== void 0 || !input.cursor) throw new TypeError("Health Connect changes require beginChanges() and a cursor, without a time predicate");
      if (input.pageSize !== void 0) throw new TypeError("Health Connect 1.1 manages changes page size; use maxRecordsPerResponse as a response budget");
    }
    const token = input.cursor ? scopedCursor(input.cursor, metric, "changes", fromTimeMs) : void 0;
    const request = pageRequest(metric, input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call("readChanges", { ...request, token, fromTimeMs }, input.signal);
    const page = normalizePage(result, metric, (token2) => ({ ...cursorBase(metric), kind: "changes", ...fromTimeMs === void 0 ? {} : { fromTimeMs }, token: token2 }));
    if (!page.nextCursor) throw new Error("Native changes response omitted its resumable cursor");
    return page;
  }
  return Object.freeze({
    provider,
    source,
    originAppIds,
    get closed() {
      return closed;
    },
    get inFlight() {
      return active.size;
    },
    close() {
      if (closed) return;
      closed = true;
      for (const abort of [...active.values()]) abort();
    },
    async availability({ signal } = {}) {
      const result = await call("availability", {}, signal);
      assertProvider(result);
      if (!["available", "unsupported", "install-or-update-required"].includes(result.availability) || !["ios", "android", "web"].includes(result.platform) || !Array.isArray(result.metrics)) throw new TypeError("Invalid native availability result");
      const f = result.originFiltering;
      if (f !== void 0 && (!f || f.version !== 1 || f.appIds !== true || f.history !== true || f.changes !== true)) throw new TypeError("Invalid native origin-filter capability");
      originCapabilityConfirmed = result.availability === "available" && hasOriginCapability(f);
      return { provider, availability: result.availability, platform: result.platform, metrics: result.metrics.map((metric) => {
        checkMetric(metric, provider);
        return metric;
      }), originAppIds, originFilterAvailability: result.availability !== "available" ? "unsupported" : f ? "supported" : "unconfirmed", ...f ? { originFiltering: Object.freeze({ ...f }) } : {} };
    },
    async readAccess(requested, { signal } = {}) {
      const selected = metrics(requested);
      return validatePermissions(await call("readAccess", { metrics: selected }, signal), selected);
    },
    async requestReadAccess(requested, { signal } = {}) {
      const selected = metrics(requested);
      return validatePermissions(await call("requestReadAccess", { metrics: selected }, signal, permissionTimeoutMs), selected);
    },
    historyPage,
    changesPage,
    async *history(input) {
      const snapshot = { ...input, cursor: input.cursor ? { ...input.cursor, originAppIds: Array.isArray(input.cursor.originAppIds) ? [...input.cursor.originAppIds] : [] } : void 0 };
      const maxPages = integer(snapshot.maxPages ?? 1e3, 1, 1e5, "maxPages");
      for (let n = 0; n < maxPages; n++) {
        const page = await historyPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error("Native history cursor did not advance");
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : void 0;
        yield page;
        if (!hasMore) return;
        snapshot.cursor = next;
      }
      throw new RangeError("History page budget exhausted; resume using the last committed cursor");
    },
    async *changes(input) {
      const snapshot = { ...input, cursor: input.cursor ? { ...input.cursor, originAppIds: Array.isArray(input.cursor.originAppIds) ? [...input.cursor.originAppIds] : [] } : void 0 };
      const maxPages = integer(snapshot.maxPages ?? 1e3, 1, 1e5, "maxPages");
      for (let n = 0; n < maxPages; n++) {
        const page = await changesPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error("Native changes cursor did not advance");
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : void 0;
        yield page;
        if (!hasMore) return;
        snapshot.cursor = next;
      }
      throw new RangeError("Changes page budget exhausted; resume using the last committed cursor");
    },
    async beginChanges(metric, { signal } = {}) {
      checkMetric(metric, provider);
      if (provider !== "health-connect") throw new Error("HealthKit uses changes({fromTimeMs}) with an optional anchor");
      await ensureOriginFiltering(signal);
      const result = await call("beginChanges", { metric, originAppIds }, signal);
      assertProvider(result);
      assertOriginScope(result);
      return { ...cursorBase(metric), kind: "changes", token: text(result.token, "changes token", 131072) };
    }
  });
}
function createHealthKit(options) {
  const client = createClient("healthkit", options);
  const descriptors = Object.getOwnPropertyDescriptors(client);
  delete descriptors.beginChanges;
  return Object.freeze(Object.defineProperties({}, descriptors));
}
function createHealthConnect(options) {
  return createClient("health-connect", options);
}
function healthRecordKey(record) {
  return JSON.stringify([record.source.targetUserId, record.source.deviceId, record.provider, record.metric, record.id]);
}
export {
  HealthCursorResetRequired,
  NativeHealthBusyError,
  checkMetric,
  createHealthConnect,
  createHealthKit,
  healthMetrics,
  healthRecordKey,
  nutritionUnits,
  observeHealthOrigins,
  supportedHealthMetrics
};
