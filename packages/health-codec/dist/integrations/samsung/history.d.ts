import { createHealthConnect } from "../../local/health/client.js";
import { type HealthStoreDefinition } from "../../api/health-store-profile.js";
import type { SamsungHealthOptions, SamsungHealthMetric, SamsungHealthProfile } from "./history-types.js";
declare const routes: {
    readonly sleep: "sleep";
    readonly heartRate: "heartRate";
    readonly steps: "steps";
    readonly oxygenSaturation: "bloodOxygen";
    readonly bloodPressure: "bloodPressure";
    readonly glucose: "bloodGlucose";
    readonly weight: "bodyMass";
    readonly nutrition: "nutrition";
    readonly bodyComposition: "bodyFat";
    readonly power: "power";
    readonly speed: "speed";
    readonly activity: readonly ["exercise", "totalEnergy", "distance", "basalMetabolicRate", "vo2Max"];
};
type Definition = HealthStoreDefinition<ReturnType<typeof createHealthConnect>, SamsungHealthMetric, typeof routes, SamsungHealthProfile>;
/** Samsung Health records actually shared to the selected phone-store publisher. Construction/setup read no records;
 * defaults sleep+heartRate,native prompt only when requested. No cloud key,ring pairing or proprietary SDK is invoked.
 * Activity defaults to native exercise sessions;select other declared record families explicitly. BMR stays watts,
 * exercise-associated totals stay native records,and no all-day total is reconstructed. Full Health Connect .api survives. */
export declare function samsungHealthDevice(input: SamsungHealthOptions): Definition;
export {};
