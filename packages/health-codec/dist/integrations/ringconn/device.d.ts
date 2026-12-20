import { type HealthStoreDefinition, type HealthStoreProviderClient } from "../../api/health-store-profile.js";
import type { HealthProvider } from "../../local/health/types.js";
import type { RingConnOptions, RingConnMetric, RingConnProfile } from "./types.js";
type SharedRoutes = {
    readonly sleep: "sleep";
    readonly heartRate: readonly ["heartRate", "restingHeartRate"];
    readonly steps: "steps";
    readonly weight: "bodyMass";
    readonly oxygenSaturation: "bloodOxygen";
    readonly respiration: "respiratoryRate";
    readonly activity: "activeEnergy";
};
type Routes<P extends HealthProvider> = SharedRoutes & (P extends "health-connect" ? {
    readonly temperature: "skinTemperature";
} : {});
type Definition<P extends HealthProvider> = HealthStoreDefinition<HealthStoreProviderClient<P>, RingConnMetric<P>, Routes<P>, RingConnProfile<P>>;
/** Selected publisher-scoped phone history. Defaults sleep+heartRate;native prompts are explicit.
 * Concrete native methods stay on .api. Android adds feature-gated skin deltas,not core temperature.
 * No direct ring BLE,cloud login,raw PPG or proprietary scores are inferred by this definition. */
export declare function ringConnDevice<const P extends HealthProvider>(input: RingConnOptions<P>): Definition<P>;
export {};
