// src/integrations/oppo/device.ts
import { createHealthConnect, createHealthKit } from "./health/index.js";
import { healthStoreDevice, healthStoreFields, healthStoreOptions } from "../api/health-store-profile.js";
function oppoHealthDevice(input) {
  const o = healthStoreOptions(input, ["records"]);
  const allowed = { sleep: ["sleep"], heartRate: ["heartRate", "restingHeartRate"], steps: ["steps"], oxygenSaturation: ["bloodOxygen"], activity: ["exercise", "activeEnergy", "distance", ...o.provider === "health-connect" ? ["totalEnergy"] : []], weight: ["bodyMass"], bodyComposition: ["bodyFat", "leanBodyMass"], respiration: ["respiratoryRate"], hrv: [o.provider === "healthkit" ? "hrvSdnn" : "hrvRmssd"], temperature: ["bodyTemperature", "basalBodyTemperature", ...o.provider === "health-connect" ? ["skinTemperature"] : []] };
  const records = healthStoreFields(o.records, Object.keys(allowed));
  if (!Object.keys(records).length) throw new TypeError("Select observed OHealth/HeyTap native record types");
  for (const [key, value] of Object.entries(records)) if (typeof value !== "string" || !allowed[key].includes(value)) throw new TypeError("Invalid observed OPPO native record mapping");
  const { records: _records, ...storeOptions } = o, client = o.provider === "healthkit" ? createHealthKit(storeOptions) : createHealthConnect(storeOptions);
  const metrics = Object.freeze([...new Set(Object.values(records))]), selected = Object.freeze(records);
  const profile = Object.freeze({ kind: "shared-health-store-contract", brand: "OPPO / OHealth / HeyTap Health", provider: o.provider, originAppIds: client.originAppIds, records: selected, metrics, mapping: "host-observed-native-types", deviceIdentity: "publisher-only", rawSignals: false, cloudLogin: false });
  return healthStoreDevice(client, { id: `oppo-${o.provider}`, metrics, defaults: metrics, routes: selected, profile });
}
export {
  oppoHealthDevice
};
