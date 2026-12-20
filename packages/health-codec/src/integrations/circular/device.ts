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
  CircularOptions,
  CircularMetric,
  CircularTemperature,
  CircularProfile,
} from "./types.js";
type Routes<P extends HealthProvider, T> = {
  readonly sleep: "sleep";
  readonly heartRate: "heartRate";
  readonly steps: "steps";
  readonly oxygenSaturation: "bloodOxygen";
  readonly respiration: "respiratoryRate";
  readonly activity: "exercise";
  readonly hrv: P extends "healthkit" ? "hrvSdnn" : "hrvRmssd";
} & (T extends undefined ? {} : { readonly temperature: T });
type Definition<
  P extends HealthProvider,
  T extends CircularTemperature<P> | undefined,
> = HealthStoreDefinition<
  HealthStoreProviderClient<P>,
  CircularMetric<P, T>,
  Routes<P, T>,
  CircularProfile<P, T>
>;
/** Publisher-scoped HealthKit/Health Connect history. No direct business API/SDK or radio is opened.
 * HRV retains the store's SDNN/RMSSD identifier;ECG/PPG,proprietary scores and hormone/mood data are not inferred.
 * A temperature getter exists only after an explicit observed native temperatureRecord is selected.
 * Full authorized native history/change methods stay on .api. Permissions are opt-in;setup reads no records. */
export function circularDevice<
  const P extends HealthProvider,
  const T extends CircularTemperature<P> | undefined = undefined,
>(input: CircularOptions<P, T>): Definition<P, T> {
  const o = healthStoreOptions(input, ["temperatureRecord"]),
    temperature = o.temperatureRecord,
    allowed =
      o.provider === "healthkit"
        ? ["bodyTemperature", "basalBodyTemperature"]
        : ["bodyTemperature", "basalBodyTemperature", "skinTemperature"];
  if (temperature !== undefined && !allowed.includes(temperature as string))
    throw new TypeError(
      "Select an observed native temperature type for this provider",
    );
  const { temperatureRecord: _temperature, ...storeOptions } = o,
    client =
      o.provider === "health-connect"
        ? createHealthConnect(storeOptions)
        : createHealthKit(storeOptions),
    hrv = o.provider === "healthkit" ? "hrvSdnn" : "hrvRmssd",
    metrics = Object.freeze([
      "sleep",
      "heartRate",
      "steps",
      "bloodOxygen",
      "respiratoryRate",
      "exercise",
      hrv,
      ...(temperature === undefined ? [] : [temperature]),
    ]) as readonly CircularMetric<P, T>[];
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
    cloudLogin: false,
  }) as CircularProfile<P, T>;
  return healthStoreDevice(client as HealthStoreProviderClient<P>, {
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
      ...(temperature === undefined ? {} : { temperature }),
    } as Routes<P, T>,
  });
}
