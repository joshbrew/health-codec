import type { HealthClientOptions } from "../../local/health/types.js";
/** Exact native publisher IDs observed in the authorized phone store;not a guessed device serial. */
export type SamsungHealthOptions = Omit<HealthClientOptions, "originAppIds"> & {
    readonly originAppIds: readonly string[];
};
/** Documented Samsung Health-to-Health Connect mapping subset,not the direct Data SDK catalog. */
export type SamsungHealthMetric = "steps" | "bloodGlucose" | "bloodOxygen" | "bloodPressure" | "exercise" | "totalEnergy" | "distance" | "heartRate" | "power" | "speed" | "vo2Max" | "nutrition" | "sleep" | "bodyMass" | "bodyFat" | "basalMetabolicRate" | "height";
export interface SamsungHealthSetup {
    /** Defaults sleep+heartRate. Explicitly select other record types to use their getters. */
    readonly metrics?: readonly SamsungHealthMetric[];
    readonly requestPermissions?: boolean;
}
export interface SamsungHealthProfile {
    readonly kind: "shared-health-store-contract";
    readonly brand: "Samsung Health";
    readonly provider: "health-connect";
    readonly originAppIds: readonly string[];
    readonly metrics: readonly SamsungHealthMetric[];
    /** Publisher can contain imported records and multiple wearables;it does not authenticate a watch/ring model. */
    readonly deviceIdentity: "publisher-only";
    readonly rawSignals: false;
    readonly directSamsungDataSdk: false;
    /** These shared-store types are associated with Samsung's exercise tracker,not all-day activity totals. */
    readonly exerciseAssociatedRecords: readonly [
        "totalEnergy",
        "distance",
        "power",
        "speed",
        "vo2Max"
    ];
}
