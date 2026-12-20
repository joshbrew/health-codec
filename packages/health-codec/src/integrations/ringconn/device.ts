import {
  createHealthConnect,
  createHealthKit,
} from "../../local/health/client.js";
import {
  healthStoreDevice,
  healthStoreOptions,
  type HealthStoreDefinition,
  type HealthStoreProviderClient,
} from "../../api/health-store-profile.js";
import type { HealthProvider } from "../../local/health/types.js";
import type {
  RingConnOptions,
  RingConnMetric,
  RingConnProfile,
} from "./types.js";
const shared = [
  "sleep",
  "heartRate",
  "restingHeartRate",
  "steps",
  "bodyMass",
  "bloodOxygen",
  "activeEnergy",
  "height",
  "respiratoryRate",
] as const;
type SharedRoutes = {
  readonly sleep: "sleep";
  readonly heartRate: readonly ["heartRate", "restingHeartRate"];
  readonly steps: "steps";
  readonly weight: "bodyMass";
  readonly oxygenSaturation: "bloodOxygen";
  readonly respiration: "respiratoryRate";
  readonly activity: "activeEnergy";
};
type Routes<P extends HealthProvider> = SharedRoutes &
  (P extends "health-connect"
    ? { readonly temperature: "skinTemperature" }
    : {});
type Definition<P extends HealthProvider> = HealthStoreDefinition<
  HealthStoreProviderClient<P>,
  RingConnMetric<P>,
  Routes<P>,
  RingConnProfile<P>
>;
/** Selected publisher-scoped phone history. Defaults sleep+heartRate;native prompts are explicit.
 * Concrete native methods stay on .api. Android adds feature-gated skin deltas,not core temperature.
 * No direct ring BLE,cloud login,raw PPG or proprietary scores are inferred by this definition. */
export function ringConnDevice<const P extends HealthProvider>(
  input: RingConnOptions<P>,
): Definition<P> {
  const o = healthStoreOptions(input),
    client =
      o.provider === "health-connect"
        ? createHealthConnect(o)
        : createHealthKit(o),
    metrics = Object.freeze([
      ...shared,
      ...(o.provider === "health-connect"
        ? (["skinTemperature"] as const)
        : []),
    ]);
  const profile = Object.freeze({
    kind: "shared-health-store-contract",
    brand: "RingConn",
    provider: o.provider,
    originAppIds: client.originAppIds,
    metrics,
    deviceIdentity: "publisher-only",
    rawPpg: false,
    cloudLogin: false,
  });
  return healthStoreDevice(client as HealthStoreProviderClient<P>, {
    id: `ringconn-${o.provider}`,
    metrics: metrics as readonly RingConnMetric<P>[],
    defaults: ["sleep", "heartRate"],
    profile: profile as RingConnProfile<P>,
    routes: {
      sleep: "sleep",
      heartRate: ["heartRate", "restingHeartRate"],
      steps: "steps",
      weight: "bodyMass",
      oxygenSaturation: "bloodOxygen",
      respiration: "respiratoryRate",
      activity: "activeEnergy",
      ...(o.provider === "health-connect"
        ? { temperature: "skinTemperature" as const }
        : {}),
    } as Routes<P>,
  });
}
