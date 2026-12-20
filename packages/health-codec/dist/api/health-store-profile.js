// src/api/health-store-profile.ts
import { healthReading as healthReading2 } from "./index.js";

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/native-health.ts
import { defineHealthDevice, healthReady as healthReady2, healthAction } from "./index.js";

// src/api/configured.ts
import { healthReady, healthReading } from "./index.js";
var reading = async (result) => healthReading(await result);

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
      return healthReady2({ availability, permissions, metrics, originAppIds: client.originAppIds });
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

// src/api/health-store-profile.ts
import { checkMetric } from "../local/health/index.js";
function healthStoreDevice(client, options) {
  if (!client.originAppIds.length)
    throw new TypeError("A source profile requires selected publisher IDs");
  const { setup, disconnect } = nativeHealthDevice(client), metrics = Object.freeze([...new Set(options.metrics)]), defaults = Object.freeze([...options.defaults]);
  if (!metrics.length || !defaults.length || defaults.some((m) => !metrics.includes(m)))
    throw new TypeError("Invalid profile metric scope");
  for (const metric of metrics) checkMetric(metric, client.provider);
  const getters = {};
  for (const [key, value] of Object.entries(options.routes)) {
    if (key === "profile" || !Object.hasOwn(healthGetters, key))
      throw new TypeError("Invalid native-store route");
    const records = Object.freeze(
      typeof value === "string" ? [value] : [...value]
    );
    if (!records.length || records.some((m) => !metrics.includes(m)))
      throw new TypeError("Route outside profile scope");
    getters[healthGetters[key]] = (query, context) => {
      const { record = records[0], ...q } = query;
      if (!records.includes(record))
        throw new TypeError("Invalid native-store record selection");
      return readNativeHealthPage(client, record, q, context);
    };
  }
  return Object.freeze({
    id: options.id,
    transport: "native",
    api: client,
    ...getters,
    async setup(input, context) {
      const o = healthStoreFields(input, ["metrics", "requestPermissions"]), selected = o.metrics ?? defaults;
      if (!Array.isArray(selected) || !selected.length || selected.length > metrics.length || selected.some((m) => !metrics.includes(m)) || o.requestPermissions !== void 0 && typeof o.requestPermissions !== "boolean")
        throw new TypeError("Invalid source-profile setup");
      return setup(
        {
          metrics: [...new Set(selected)],
          ...o.requestPermissions === void 0 ? {} : { requestPermissions: o.requestPermissions }
        },
        context
      );
    },
    getProfile: () => healthReading2(options.profile),
    disconnect
  });
}
function healthStoreFields(input, keys) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new TypeError("Invalid source-profile configuration");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new TypeError("Invalid source-profile field");
    out[key] = d.value;
  }
  return out;
}
function healthStoreOptions(input, extra = []) {
  const o = healthStoreFields(input, [
    "provider",
    "originAppIds",
    "targetUserId",
    "connectionId",
    "deviceId",
    "bridge",
    "maxConcurrent",
    "timeoutMs",
    "permissionTimeoutMs",
    "maxRecordsPerResponse",
    "maxPointsPerResponse",
    ...extra
  ]);
  if (!["health-connect", "healthkit"].includes(o.provider) || !Array.isArray(o.originAppIds) || !o.originAppIds.length)
    throw new TypeError(
      "Explicit provider and observed publisher IDs are required"
    );
  return o;
}
export {
  healthStoreDevice,
  healthStoreFields,
  healthStoreOptions
};
