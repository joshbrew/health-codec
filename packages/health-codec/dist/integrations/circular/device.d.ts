import { type HealthStoreDefinition, type HealthStoreProviderClient } from "../../api/health-store-profile.js";
import type { HealthProvider } from "../../local/health/types.js";
import type { CircularOptions, CircularMetric, CircularTemperature, CircularProfile } from "./types.js";
type Routes<P extends HealthProvider, T> = {
    readonly sleep: "sleep";
    readonly heartRate: "heartRate";
    readonly steps: "steps";
    readonly oxygenSaturation: "bloodOxygen";
    readonly respiration: "respiratoryRate";
    readonly activity: "exercise";
    readonly hrv: P extends "healthkit" ? "hrvSdnn" : "hrvRmssd";
} & (T extends undefined ? {} : {
    readonly temperature: T;
});
type Definition<P extends HealthProvider, T extends CircularTemperature<P> | undefined> = HealthStoreDefinition<HealthStoreProviderClient<P>, CircularMetric<P, T>, Routes<P, T>, CircularProfile<P, T>>;
/** Publisher-scoped HealthKit/Health Connect history. No direct business API/SDK or radio is opened.
 * HRV retains the store's SDNN/RMSSD identifier;ECG/PPG,proprietary scores and hormone/mood data are not inferred.
 * A temperature getter exists only after an explicit observed native temperatureRecord is selected.
 * Full authorized native history/change methods stay on .api. Permissions are opt-in;setup reads no records. */
export declare function circularDevice<const P extends HealthProvider, const T extends CircularTemperature<P> | undefined = undefined>(input: CircularOptions<P, T>): Definition<P, T>;
export {};
