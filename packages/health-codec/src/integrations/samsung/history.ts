import { createHealthConnect } from "../../local/health/client.js";
import {
  healthStoreDevice,
  healthStoreFields,
  type HealthStoreDefinition,
} from "../../api/health-store-profile.js";
import type {
  SamsungHealthOptions,
  SamsungHealthMetric,
  SamsungHealthProfile,
} from "./history-types.js";
const metrics = Object.freeze([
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
  "height",
] as const);
const routes = {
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
    "vo2Max",
  ],
} as const;
type Definition = HealthStoreDefinition<
  ReturnType<typeof createHealthConnect>,
  SamsungHealthMetric,
  typeof routes,
  SamsungHealthProfile
>;
/** Samsung Health records actually shared to the selected phone-store publisher. Construction/setup read no records;
 * defaults sleep+heartRate,native prompt only when requested. No cloud key,ring pairing or proprietary SDK is invoked.
 * Activity defaults to native exercise sessions;select other declared record families explicitly. BMR stays watts,
 * exercise-associated totals stay native records,and no all-day total is reconstructed. Full Health Connect .api survives. */
export function samsungHealthDevice(input: SamsungHealthOptions): Definition {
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
    "maxPointsPerResponse",
  ]);
  if (!Array.isArray(o.originAppIds) || !o.originAppIds.length)
    throw new TypeError("Select observed Samsung Health publisher IDs");
  const client = createHealthConnect(o as unknown as SamsungHealthOptions);
  const profile: SamsungHealthProfile = Object.freeze({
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
      "vo2Max",
    ] as const),
  });
  return healthStoreDevice(client, {
    id: "samsung-health-connect",
    metrics,
    defaults: ["sleep", "heartRate"],
    profile,
    routes,
  });
}
