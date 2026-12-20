// src/integrations/samsung/history.ts
import { createHealthConnect } from "./health/index.js";
import {
  healthStoreDevice,
  healthStoreFields
} from "../api/health-store-profile.js";
var metrics = Object.freeze([
  "steps",
  "bloodGlucose",
  "bloodOxygen",
  "bloodPressure",
  "exercise",
  "totalEnergy",
  "distance",
  "heartRate",
  "power",
  "speed",
  "vo2Max",
  "nutrition",
  "sleep",
  "bodyMass",
  "bodyFat",
  "basalMetabolicRate",
  "height"
]);
var routes = {
  sleep: "sleep",
  heartRate: "heartRate",
  steps: "steps",
  oxygenSaturation: "bloodOxygen",
  bloodPressure: "bloodPressure",
  glucose: "bloodGlucose",
  weight: "bodyMass",
  nutrition: "nutrition",
  bodyComposition: "bodyFat",
  power: "power",
  speed: "speed",
  activity: [
    "exercise",
    "totalEnergy",
    "distance",
    "basalMetabolicRate",
    "vo2Max"
  ]
};
function samsungHealthDevice(input) {
  const o = healthStoreFields(input, [
    "originAppIds",
    "targetUserId",
    "connectionId",
    "deviceId",
    "bridge",
    "maxConcurrent",
    "timeoutMs",
    "permissionTimeoutMs",
    "maxRecordsPerResponse",
    "maxPointsPerResponse"
  ]);
  if (!Array.isArray(o.originAppIds) || !o.originAppIds.length)
    throw new TypeError("Select observed Samsung Health publisher IDs");
  const client = createHealthConnect(o);
  const profile = Object.freeze({
    kind: "shared-health-store-contract",
    brand: "Samsung Health",
    provider: "health-connect",
    originAppIds: client.originAppIds,
    metrics,
    deviceIdentity: "publisher-only",
    rawSignals: false,
    directSamsungDataSdk: false,
    exerciseAssociatedRecords: Object.freeze([
      "totalEnergy",
      "distance",
      "power",
      "speed",
      "vo2Max"
    ])
  });
  return healthStoreDevice(client, {
    id: "samsung-health-connect",
    metrics,
    defaults: ["sleep", "heartRate"],
    profile,
    routes
  });
}
export {
  samsungHealthDevice
};
