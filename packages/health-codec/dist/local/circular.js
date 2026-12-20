// src/integrations/circular/device.ts
import {
  createHealthConnect,
  createHealthKit
} from "./health/index.js";
import {
  healthStoreDevice,
  healthStoreOptions
} from "../api/health-store-profile.js";
function circularDevice(input) {
  const o = healthStoreOptions(input, ["temperatureRecord"]), temperature = o.temperatureRecord, allowed = o.provider === "healthkit" ? ["bodyTemperature", "basalBodyTemperature"] : ["bodyTemperature", "basalBodyTemperature", "skinTemperature"];
  if (temperature !== void 0 && !allowed.includes(temperature))
    throw new TypeError(
      "Select an observed native temperature type for this provider"
    );
  const { temperatureRecord: _temperature, ...storeOptions } = o, client = o.provider === "health-connect" ? createHealthConnect(storeOptions) : createHealthKit(storeOptions), hrv = o.provider === "healthkit" ? "hrvSdnn" : "hrvRmssd", metrics = Object.freeze([
    "sleep",
    "heartRate",
    "steps",
    "bloodOxygen",
    "respiratoryRate",
    "exercise",
    hrv,
    ...temperature === void 0 ? [] : [temperature]
  ]);
  const profile = Object.freeze({
    kind: "shared-health-store-contract",
    brand: "Circular",
    provider: o.provider,
    originAppIds: client.originAppIds,
    metrics,
    hrvRecord: hrv,
    temperatureRecord: temperature,
    temperatureMapping: "host-selected-observed-type",
    deviceIdentity: "publisher-only",
    rawPpg: false,
    rawEcg: false,
    cloudLogin: false
  });
  return healthStoreDevice(client, {
    id: `circular-${o.provider}`,
    metrics,
    defaults: ["sleep", "heartRate"],
    profile,
    routes: {
      sleep: "sleep",
      heartRate: "heartRate",
      steps: "steps",
      oxygenSaturation: "bloodOxygen",
      respiration: "respiratoryRate",
      activity: "exercise",
      hrv,
      ...temperature === void 0 ? {} : { temperature }
    }
  });
}
export {
  circularDevice
};
