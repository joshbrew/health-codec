// src/integrations/oneplus/device.ts
import { createHealthConnect } from "./health/index.js";
import { healthStoreDevice, healthStoreFields, healthStoreOptions } from "../api/health-store-profile.js";
function oneplusHealthDevice(input) {
  const o = healthStoreOptions(input, ["records"]);
  if (o.provider !== "health-connect") throw new TypeError("OnePlus OHealth profile requires observed Android Health Connect records");
  const allowed = {
    sleep: ["sleep"],
    heartRate: ["heartRate", "restingHeartRate"],
    steps: ["steps"],
    oxygenSaturation: ["bloodOxygen"],
    activity: ["exercise", "activeEnergy", "totalEnergy", "distance"],
    weight: ["bodyMass"],
    bodyComposition: ["bodyFat", "leanBodyMass"],
    respiration: ["respiratoryRate"],
    hrv: ["hrvRmssd"],
    temperature: ["bodyTemperature", "basalBodyTemperature", "skinTemperature"]
  };
  const records = healthStoreFields(o.records, Object.keys(allowed));
  if (!Object.keys(records).length) throw new TypeError("Select observed OHealth publisher record types");
  for (const [key, value] of Object.entries(records)) if (typeof value !== "string" || !allowed[key].includes(value)) throw new TypeError("Invalid observed OHealth native record mapping");
  const { records: _records, ...storeOptions } = o, client = createHealthConnect(storeOptions);
  const metrics = Object.freeze([...new Set(Object.values(records))]), selected = Object.freeze(records);
  const profile = Object.freeze({ kind: "shared-health-store-contract", brand: "OnePlus / OHealth", provider: "health-connect", originAppIds: client.originAppIds, records: selected, metrics, mapping: "host-observed-native-types", deviceIdentity: "publisher-only", rawSignals: false, cloudLogin: false });
  return healthStoreDevice(client, { id: "oneplus-health-connect", metrics, defaults: metrics, routes: selected, profile });
}
export {
  oneplusHealthDevice
};
