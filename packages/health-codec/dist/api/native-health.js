import { defineHealthDevice, healthReady, healthAction } from "./index.js";
import { reading } from "./configured.js";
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
  nativeHealthDevice,
  readNativeHealthPage
};
