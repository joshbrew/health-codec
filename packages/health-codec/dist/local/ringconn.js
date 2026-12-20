// src/integrations/ringconn/device.ts
import {
  createHealthConnect,
  createHealthKit
} from "./health/index.js";
import {
  healthStoreDevice,
  healthStoreOptions
} from "../api/health-store-profile.js";
var shared = [
  "sleep",
  "heartRate",
  "restingHeartRate",
  "steps",
  "bodyMass",
  "bloodOxygen",
  "activeEnergy",
  "height",
  "respiratoryRate"
];
function ringConnDevice(input) {
  const o = healthStoreOptions(input), client = o.provider === "health-connect" ? createHealthConnect(o) : createHealthKit(o), metrics = Object.freeze([
    ...shared,
    ...o.provider === "health-connect" ? ["skinTemperature"] : []
  ]);
  const profile = Object.freeze({
    kind: "shared-health-store-contract",
    brand: "RingConn",
    provider: o.provider,
    originAppIds: client.originAppIds,
    metrics,
    deviceIdentity: "publisher-only",
    rawPpg: false,
    cloudLogin: false
  });
  return healthStoreDevice(client, {
    id: `ringconn-${o.provider}`,
    metrics,
    defaults: ["sleep", "heartRate"],
    profile,
    routes: {
      sleep: "sleep",
      heartRate: ["heartRate", "restingHeartRate"],
      steps: "steps",
      weight: "bodyMass",
      oxygenSaturation: "bloodOxygen",
      respiration: "respiratoryRate",
      activity: "activeEnergy",
      ...o.provider === "health-connect" ? { temperature: "skinTemperature" } : {}
    }
  });
}
export {
  ringConnDevice
};
