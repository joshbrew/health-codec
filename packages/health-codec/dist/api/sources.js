// src/api/index.ts
function defineHealthDevice(definition) {
  return Object.freeze({ ...definition });
}
function healthReady(session) {
  return { status: "ready", session };
}
function healthAction(action) {
  return { status: "action-required", action };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/configured.ts
var configured = (id, client) => ({
  id,
  transport: "cloud",
  api: client,
  setup: () => healthReady(client)
});
var reading = async (result) => healthReading(await result);

// src/integrations/oura/device.ts
function ouraDevice(client) {
  return defineHealthDevice({
    ...configured("oura", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getHeartRate: (query = {}) => reading(client.list("heart-rate", query)),
    getActivity: (query = {}) => reading(client.list("daily-activity", query)),
    getOxygenSaturation: (query = {}) => reading(client.list("daily-spo2", query)),
    getProfile: () => reading(client.personalInfo()),
    getDevices: (query = {}) => reading(client.list("ring-configuration", query))
  });
}

// src/integrations/omron/device.ts
function omronUsDevice(client) {
  return defineHealthDevice({
    ...configured("omron-us", client),
    /** Read one BP page,including native AFib flags/zero values and full raw envelope. Native pagination is on .api.pages(). */
    async getBloodPressure(q = {}) {
      const p = await client.measurements({ ...q, type: "bloodpressure" });
      return healthReading(p.records, p.raw);
    },
    /** Read daily aggregates with optional hourly buckets. Reconcile replacement uploads by native ID;source time/units remain unchanged. */
    async getActivity(q = {}) {
      const p = await client.measurements({ ...q, type: "activity" });
      return healthReading(p.records, p.raw);
    },
    /** Read native weight/body-composition values,including provider negative sentinels,with the original envelope on raw. */
    async getWeight(q = {}) {
      const p = await client.measurements({ ...q, type: "weight" });
      return healthReading(p.records, p.raw);
    }
  });
}

// src/integrations/ihealth/device.ts
function iHealthDevice(client) {
  return defineHealthDevice({
    ...configured("ihealth", client),
    /** Next selected BP page;HP/LP/HR,arrhythmia/source/time metadata stay native. BPUnit remains on raw. */
    async getBloodPressure(q = {}) {
      const p = await client.measurements("bloodPressure", q);
      return healthReading(p.records, p.raw);
    },
    /** Native weight and composition fields,including vendor's MuscaleValue spelling;units on raw. */
    async getWeight(q = {}) {
      const p = await client.measurements("weight", q);
      return healthReading(p.records, p.raw);
    },
    async getGlucose(q = {}) {
      const p = await client.measurements("glucose", q);
      return healthReading(p.records, p.raw);
    },
    async getOxygenSaturation(q = {}) {
      const p = await client.measurements("oxygenSaturation", q);
      return healthReading(p.records, p.raw);
    },
    async getActivity(q = {}) {
      const p = await client.measurements("activity", q);
      return healthReading(p.records, p.raw);
    },
    /** Source sleep summary;Awaken/FallSleep/HoursSlept fields are not relabeled as inferred stages. */
    async getSleep(q = {}) {
      const p = await client.measurements("sleep", q);
      return healthReading(p.records, p.raw);
    },
    async getNutrition(q = {}) {
      const p = await client.measurements("food", q);
      return healthReading(p.records, p.raw);
    },
    async getTemperature(q = {}) {
      const p = await client.measurements("temperature", q);
      return healthReading(p.records, p.raw);
    },
    async getHeartRate(q = {}) {
      const p = await client.measurements("heartRate", q);
      return healthReading(p.records, p.raw);
    },
    async getProfile(q = {}) {
      const p = await client.profile(q);
      return healthReading(p, p);
    }
  });
}

// src/integrations/whoop/device.ts
function whoopDevice(client) {
  return defineHealthDevice({
    ...configured("whoop", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getActivity: (query = {}) => reading(client.list("workouts", query)),
    getHeartRate: (query = {}) => reading(client.list("recoveries", query)),
    getHrv: (query = {}) => reading(client.list("recoveries", query)),
    getProfile: () => reading(client.profile()),
    getWeight: () => reading(client.bodyMeasurements())
  });
}

// src/integrations/polar/device.ts
function polarAccessLinkDevice(client) {
  return defineHealthDevice({
    ...configured("polar-accesslink", client),
    getSleep: () => reading(client.sleep()),
    getHeartRate: (range) => reading(client.continuousHeartRate(range)),
    getActivity: (query = {}) => reading(client.exercises(query)),
    getSteps: (range = {}) => reading(client.activitySamples(range)),
    getEcg: (range) => reading(client.ecg(range)),
    getTemperature: (range) => reading(client.bodyTemperature(range)),
    getOxygenSaturation: (range) => reading(client.spo2(range)),
    getProfile: () => reading(client.user())
  });
}

// src/integrations/garmin/device.ts
function garminPersonalDevice(client) {
  return defineHealthDevice({
    ...configured("garmin-personal", client),
    getSleep: (query) => reading(client.read("sleep", {}, query)),
    getHeartRate: (query) => reading(client.read("heart-rate", {}, query)),
    getHrv: (query) => reading(client.read("hrv", query)),
    getActivity: (query = {}) => reading(client.read("activities", {}, query)),
    getProfile: () => reading(client.read("settings")),
    getNutrition: (query) => reading(client.read("nutrition", query))
  });
}

// src/integrations/google-health/device.ts
function googleHealthDevice(client) {
  return defineHealthDevice({
    ...configured("google-health", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getHeartRate: (query = {}) => reading(client.list("heart-rate", query)),
    getHrv: (query = {}) => reading(client.list("heart-rate-variability", query)),
    getSteps: (query = {}) => reading(client.list("steps", query)),
    getActivity: (query = {}) => reading(client.list("exercise", query)),
    getGlucose: (query = {}) => reading(client.list("blood-glucose", query)),
    getWeight: (query = {}) => reading(client.list("weight", query)),
    getNutrition: (query = {}) => reading(client.list("nutrition-log", query)),
    getHydration: (query = {}) => reading(client.list("hydration-log", query)),
    getProfile: () => reading(client.profile()),
    getDevices: () => reading(client.devices.list())
  });
}

// src/integrations/dexcom/device.ts
function dexcomDevice(client) {
  return defineHealthDevice({
    ...configured("dexcom", client),
    getGlucose: (window) => reading(client.egvs(window)),
    getEvents: (window) => reading(client.events(window)),
    getDevices: () => reading(client.devices())
  });
}

// src/integrations/myfitnesspal/device.ts
function myFitnessPalDevice(client) {
  return defineHealthDevice({
    ...configured("myfitnesspal", client),
    getNutrition: (query) => reading(client.diary(query)),
    getWeight: (query) => reading(client.measurements(query)),
    getHydration: (query) => reading(client.water(query)),
    getProfile: () => reading(client.user())
  });
}

// src/integrations/biostrap/device.ts
function biostrapDevice(client) {
  return defineHealthDevice({
    ...configured("biostrap", client),
    getSleep: (query) => reading(client.sleep.sessions(query.date)),
    getHeartRate: (query) => reading(client.biometrics(query.lastTimestamp, query.limit)),
    getHrv: (query) => reading(client.biometrics(query.lastTimestamp, query.limit)),
    getActivity: (query) => reading(client.activities(query.lastTimestamp, query.limit)),
    getDevices: () => reading(client.devices())
  });
}

// src/integrations/intervals/device.ts
function intervalsDevice(client) {
  return defineHealthDevice({
    ...configured("intervals", client),
    getSleep: (query = {}) => reading(client.wellness.list(query)),
    getHeartRate: (query = {}) => reading(client.wellness.list(query)),
    getHrv: (query = {}) => reading(client.wellness.list(query)),
    getActivity: (query) => reading(client.activities.list(query)),
    getProfile: () => reading(client.athlete.get())
  });
}

// src/integrations/suunto/device.ts
function suuntoDevice(client) {
  return defineHealthDevice({
    ...configured("suunto", client),
    getSleep: (query) => reading(client.samples.sleep(query.fromMs, query.toMs)),
    getHeartRate: (query) => reading(client.samples.activity(query.fromMs, query.toMs)),
    getActivity: (query = {}) => reading(client.workouts.list(query))
  });
}

// src/integrations/strava/device.ts
function stravaDevice(client) {
  return defineHealthDevice({
    ...configured("strava", client),
    getActivity: (query = {}) => reading(client.activities(query)),
    getProfile: () => reading(client.athlete())
  });
}

// src/integrations/concept2/device.ts
function concept2Device(client) {
  return defineHealthDevice({
    ...configured("concept2", client),
    getActivity: (query = {}) => reading(client.results(query)),
    getProfile: () => reading(client.user())
  });
}

// src/integrations/wahoo/device.ts
function wahooDevice(client) {
  return defineHealthDevice({
    ...configured("wahoo", client),
    getActivity: (query = {}) => reading(client.workouts(query)),
    getProfile: () => reading(client.user())
  });
}

// src/integrations/trainingpeaks/device.ts
function trainingPeaksDevice(client) {
  return defineHealthDevice({
    ...configured("trainingpeaks", client),
    getActivity: (query) => reading(client.workouts.list(query)),
    getProfile: () => reading(client.profile()),
    getNutrition: (query) => reading(client.nutrition(query))
  });
}

// src/integrations/nightscout/device.ts
function nightscoutDevice(client) {
  return defineHealthDevice({
    ...configured("nightscout", client),
    getGlucose: (query = {}) => reading(client.search("entries", query)),
    getEvents: (query = {}) => reading(client.search("treatments", query)),
    getProfile: (query = {}) => reading(client.search("profile", query)),
    getDevices: (query = {}) => reading(client.search("devicestatus", query))
  });
}

// src/integrations/ridewithgps/device.ts
function rideWithGpsDevice(client) {
  return defineHealthDevice({
    ...configured("ridewithgps", client),
    getActivity: (query = {}) => reading(client.trips.list(query)),
    getEvents: (query = {}) => reading(client.events.list(query)),
    getProfile: () => reading(client.user())
  });
}

// src/cloud/helpers.ts
var errorCodes = /* @__PURE__ */ new Set(["invalid-input", "forbidden", "unauthorized", "reauthorization-required", "rate-limited", "transient", "provider-error", "protocol", "deadline", "closed", "stale", "capacity", "store"]);
var CloudError = class extends Error {
  code;
  retryAtMs;
  upstreamStatus;
  constructor(code, retryAtMs, upstreamStatus) {
    const safe = errorCodes.has(code) ? code : "provider-error";
    super(`Cloud operation failed: ${safe}`);
    this.name = "CloudError";
    this.code = safe;
    if (Number.isSafeInteger(retryAtMs) && retryAtMs >= 0) this.retryAtMs = retryAtMs;
    if (Number.isSafeInteger(upstreamStatus) && upstreamStatus >= 0 && upstreamStatus <= 1e6) this.upstreamStatus = upstreamStatus;
  }
};

// src/integrations/ultrahuman/cloud/client.ts
var ultrahumanOAuthScopes = Object.freeze(["profile", "ring_data", "cgm_data"]);
var ultrahumanHomeMetrics = Object.freeze([
  "hcho",
  "co",
  "co2",
  "pm1",
  "pm10",
  "pm25",
  "voc",
  "temp",
  "humidity",
  "noise",
  "mic",
  "uva",
  "uvb",
  "uvc",
  "red",
  "green",
  "blue",
  "ir",
  "aqi"
]);
function selectUltrahumanMetrics(raw, types) {
  if (!Array.isArray(types) || !types.length || new Set(types).size !== types.length)
    throw new CloudError("invalid-input");
  const selected = new Set(types), days = /* @__PURE__ */ Object.create(null);
  for (const [date, rows] of Object.entries(raw.data.metrics))
    days[date] = rows.filter((r) => selected.has(r.type));
  return { types: Object.freeze([...types]), days };
}

// src/integrations/ultrahuman/device.ts
function ultrahumanDevice(client) {
  const read = async (input, types) => {
    const raw = await client.daily(input);
    return healthReading(selectUltrahumanMetrics(raw, types), raw);
  };
  return defineHealthDevice({
    ...configured("ultrahuman", client),
    getSleep: (input) => read(input, [
      "sleep",
      "sleep_score",
      "total_sleep",
      "sleep_efficiency",
      "time_in_bed",
      "rem_sleep",
      "deep_sleep",
      "light_sleep",
      "restorative_sleep",
      "full_sleep_cycles",
      "tosses_and_turns"
    ]),
    getHeartRate: (input) => read(input, ["hr", "night_rhr", "sleep_rhr"]),
    getHrv: (input) => read(input, ["hrv", "avg_sleep_hrv"]),
    getSteps: (input) => read(input, ["steps"]),
    getActivity: (input) => read(input, ["motion", "active_minutes", "movement_index", "vo2_max"]),
    getTemperature: (input) => read(input, ["temp", "temperature_deviation", "average_body_temperature"]),
    getGlucose: (input) => read(input, [
      "glucose",
      "average_glucose",
      "glucose_variability",
      "metabolic_score",
      "hba1c",
      "time_in_target"
    ]),
    getOxygenSaturation: (input) => read(input, ["spo2"]),
    /** Native PPG recording/session list, not a live waveform. Download and incremental parsing are explicit native tools. */
    getPpg: async (input = {}) => healthReading(await client.ppgRecordings(input))
  });
}

// src/integrations/coros/device.ts
function corosDevice(client) {
  return defineHealthDevice({
    id: "coros",
    transport: "cloud",
    api: client,
    setup: () => healthReady(client),
    disconnect: () => client.close(),
    getSleep: async (input = {}, ctx) => healthReading(await client.tools.querySleepOverview(input, { signal: ctx.signal })),
    getHrv: async (input = {}, ctx) => healthReading(
      await client.tools.querySleepHrv(
        { startDate: "", endDate: "", days: 7, ...input },
        { signal: ctx.signal }
      )
    ),
    getHeartRate: async (input = {}, ctx) => {
      const { kind = "average", ...query } = input;
      if (kind !== "average" && kind !== "resting") throw new TypeError("Unsupported heart-rate mode");
      if (kind === "resting" && (query.startDate !== void 0 || query.endDate !== void 0))
        throw new TypeError("Resting HR accepts only a recent-days query");
      return healthReading(
        await (kind === "resting" ? client.tools.queryRestingHeartRate({ days: query.days }, { signal: ctx.signal }) : client.tools.queryAvgHeartRate(query, { signal: ctx.signal }))
      );
    },
    getActivity: async (input = {}, ctx) => healthReading(
      await client.tools.querySportRecords(
        {
          startDate: "",
          endDate: "",
          sportTypeCodes: [65535],
          minDistanceKm: 0,
          maxDistanceKm: 0,
          minDurationMinutes: 0,
          maxDurationMinutes: 0,
          maxAveragePace: "",
          locationKeyword: "",
          limit: 20,
          ...input
        },
        { signal: ctx.signal }
      )
    ),
    getProfile: async (_input, ctx) => healthReading(await client.tools.queryUserInfo({}, { signal: ctx.signal })),
    getDevices: async (_input, ctx) => healthReading(await client.tools.queryDevices({}, { signal: ctx.signal }))
  });
}

// src/integrations/huawei/cloud/client.ts
function hwInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
}
var epoch2000 = 946684800000000000n;
var epoch2100 = 4102444800000000000n;
function nano(v) {
  if (typeof v !== "string" && typeof v !== "bigint")
    throw new CloudError("invalid-input");
  const s = String(v);
  if (!/^\d{19}$/.test(s) || BigInt(s) < epoch2000 || BigInt(s) >= epoch2100)
    throw new CloudError("invalid-input");
  return s;
}
function huaweiNanoseconds(ms) {
  return nano(BigInt(hwInteger(ms)) * 1000000n);
}

// src/integrations/huawei/device.ts
function huaweiDevice(client) {
  const sample = (type, q) => reading(
    client.samples.details({
      ...q,
      polymerizeWith: [{ dataTypeName: type }]
    })
  );
  return defineHealthDevice({
    ...configured("huawei", client),
    getSleep: (q) => reading(
      client.healthRecords.list({
        startTime: huaweiNanoseconds(q.fromMs),
        endTime: huaweiNanoseconds(q.toMs),
        dataType: "com.huawei.health.record.sleep",
        subDataType: ["com.huawei.continuous.sleep.fragment"]
      })
    ),
    getHeartRate: (q) => sample("com.huawei.instantaneous.heart_rate", q),
    getHrv: (q) => sample("com.huawei.heart_rate_variability", q),
    getSteps: (q) => sample("com.huawei.continuous.steps.delta", q),
    getGlucose: (q) => sample("com.huawei.instantaneous.blood_glucose", q),
    getWeight: (q) => sample("com.huawei.instantaneous.body_weight", q),
    getBloodPressure: (q) => sample("com.huawei.instantaneous.blood_pressure", q),
    getOxygenSaturation: (q) => sample("com.huawei.instantaneous.spo2", q),
    getTemperature: (q) => sample("com.huawei.instantaneous.body.temperature", q),
    /** Stored ECG report and its linked detail dataset, subject to heart-health approval; no live waveform is implied. */
    getEcg: (q) => reading(
      client.healthRecords.list({
        startTime: huaweiNanoseconds(q.fromMs),
        endTime: huaweiNanoseconds(q.toMs),
        dataType: "com.huawei.continuous.ecg_record",
        subDataType: ["com.huawei.continuous.ecg_detail"]
      })
    ),
    getRespiration: (q) => sample("com.huawei.instantaneous.breathe_rate", q),
    getActivity: (q) => reading(client.activities.list(q)),
    getProfile: () => reading(client.profile.basic()),
    getDevices: () => reading(client.collectors.list())
  });
}

// src/api/native-health.ts
function readNativeHealthPage(client, metric, query, context) {
  const session = context.session;
  if (!session?.availability?.metrics.includes(metric) || !session.metrics.includes(metric)) return Promise.resolve({ status: "unsupported", source: context.source, operation: `history:${metric}` });
  return reading(client.historyPage({ ...query, metric, signal: context.signal }));
}
function nativeHealthDevice(client) {
  const page = (metric, query, context) => {
    return readNativeHealthPage(client, metric, query, context);
  };
  return defineHealthDevice({
    id: client.provider,
    transport: "native",
    api: client,
    async setup(input, context) {
      const metrics = Object.freeze([...input.metrics]);
      const availability = await client.availability({ signal: context.signal });
      if (availability.availability !== "available")
        return healthAction({ kind: "bridge", description: availability.availability });
      if (client.originAppIds?.length && availability.originFiltering?.version !== 1)
        return healthAction({ kind: "bridge", description: "Update the native health bridge for source-app selection" });
      if (metrics.some((metric) => !availability.metrics.includes(metric)))
        return healthAction({ kind: "bridge", description: "Requested record types are unavailable on this health store; update the platform or select available metrics" });
      const permissions = await (input.requestPermissions ? client.requestReadAccess(metrics, { signal: context.signal }) : client.readAccess(metrics, { signal: context.signal }));
      return healthReady({ availability, permissions, metrics, originAppIds: client.originAppIds });
    },
    getSleep: (query, context) => page("sleep", query, context),
    /** Select actual series/quantity heart rate or resting-heart-rate records; no average or resting value is synthesized. */
    getHeartRate: (query, context) => {
      const { record = "heartRate", ...request } = query;
      if (!["heartRate", "restingHeartRate"].includes(record)) throw new TypeError("Invalid heart-rate record selection");
      return page(record, request, context);
    },
    /** HealthKit SDNN or Health Connect RMSSD, explicitly retained in each native record's metric/nativeType. These statistics are not converted. */
    getHrv: (query, context) => page(client.provider === "healthkit" ? "hrvSdnn" : "hrvRmssd", query, context),
    getSteps: (query, context) => page("steps", query, context),
    getWeight: (query, context) => page("bodyMass", query, context),
    getOxygenSaturation: (query, context) => page("bloodOxygen", query, context),
    getRespiration: (query, context) => page("respiratoryRate", query, context),
    getGlucose: (query, context) => page("bloodGlucose", query, context),
    getHydration: (query, context) => page("hydration", query, context),
    getNutrition: (query, context) => {
      const { record = "nutrition", ...request } = query;
      return page(record, request, context);
    },
    getBloodPressure: (query, context) => page("bloodPressure", query, context),
    getTemperature: (query, context) => {
      const { record = "bodyTemperature", ...request } = query;
      if (!["bodyTemperature", "basalBodyTemperature", "skinTemperature"].includes(record)) throw new TypeError("Invalid temperature record selection");
      return page(record, request, context);
    },
    getBodyComposition: (query, context) => {
      const { record = "bodyFat", ...request } = query;
      return page(record, request, context);
    },
    getActivity: (query, context) => {
      const { record = "exercise", ...request } = query;
      if (!["exercise", "distance", "cyclingDistance", "swimmingDistance", "totalEnergy", "basalEnergy", "activeEnergy", "basalMetabolicRate", "elevationGained", "floorsClimbed", "wheelchairPushes"].includes(record)) throw new TypeError("Invalid activity record selection");
      return page(record, request, context);
    },
    getPower: (query, context) => page("power", query, context),
    getSpeed: (query, context) => page("speed", query, context),
    getCadence: (query, context) => {
      const { record = "stepsCadence", ...request } = query;
      return page(record, request, context);
    },
    disconnect: () => client.close()
  });
}
export {
  biostrapDevice,
  concept2Device,
  corosDevice,
  dexcomDevice,
  garminPersonalDevice,
  googleHealthDevice,
  huaweiDevice,
  iHealthDevice,
  intervalsDevice,
  myFitnessPalDevice,
  nativeHealthDevice,
  nightscoutDevice,
  omronUsDevice,
  ouraDevice,
  polarAccessLinkDevice,
  rideWithGpsDevice,
  stravaDevice,
  suuntoDevice,
  trainingPeaksDevice,
  ultrahumanDevice,
  wahooDevice,
  whoopDevice
};
