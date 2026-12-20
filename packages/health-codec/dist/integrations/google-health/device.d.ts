import type { createGoogleHealthDataClient, GoogleHealthQuery } from './cloud/google-health.js';
/** Google Health data points. list/reconcile/rollup and all native type-specific models remain available on specific. */
export declare function googleHealthDevice(client: ReturnType<typeof createGoogleHealthDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        identity(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        profile: () => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        settings: () => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        irnProfile: () => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        list: <M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<M>> & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        reconcile: <M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthReconciledPoint<M>> & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        get<M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, name: string): Promise<import("./cloud/expected-google-health.js").GoogleHealthWireDataPoint & import("./cloud/expected-google-health-beta.js").GoogleHealthBetaWireDataPoint & { readonly [K in {
            readonly "active-energy-burned": {
                readonly field: "activeEnergyBurned";
                readonly filter: "active_energy_burned";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: false;
            };
            readonly "active-minutes": {
                readonly field: "activeMinutes";
                readonly filter: "active_minutes";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "active-zone-minutes": {
                readonly field: "activeZoneMinutes";
                readonly filter: "active_zone_minutes";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "activity-level": {
                readonly field: "activityLevel";
                readonly filter: "activity_level";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly altitude: {
                readonly field: "altitude";
                readonly filter: "altitude";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "blood-glucose": {
                readonly field: "bloodGlucose";
                readonly filter: "blood_glucose";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "body-fat": {
                readonly field: "bodyFat";
                readonly filter: "body_fat";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "calories-in-heart-rate-zone": {
                readonly field: "caloriesInHeartRateZone";
                readonly filter: "calories_in_heart_rate_zone";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "core-body-temperature": {
                readonly field: "coreBodyTemperature";
                readonly filter: "core_body_temperature";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: false;
            };
            readonly "daily-heart-rate-variability": {
                readonly field: "dailyHeartRateVariability";
                readonly filter: "daily_heart_rate_variability";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-heart-rate-zones": {
                readonly field: "dailyHeartRateZones";
                readonly filter: "daily_heart_rate_zones";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-oxygen-saturation": {
                readonly field: "dailyOxygenSaturation";
                readonly filter: "daily_oxygen_saturation";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-respiratory-rate": {
                readonly field: "dailyRespiratoryRate";
                readonly filter: "daily_respiratory_rate";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-resting-heart-rate": {
                readonly field: "dailyRestingHeartRate";
                readonly filter: "daily_resting_heart_rate";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-sleep-temperature-derivations": {
                readonly field: "dailySleepTemperatureDerivations";
                readonly filter: "daily_sleep_temperature_derivations";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "daily-vo2-max": {
                readonly field: "dailyVo2Max";
                readonly filter: "daily_vo2_max";
                readonly kind: "Daily";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: false;
            };
            readonly distance: {
                readonly field: "distance";
                readonly filter: "distance";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly electrocardiogram: {
                readonly field: "electrocardiogram";
                readonly filter: "electrocardiogram";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.ecg.readonly";
                readonly operations: readonly ["list"];
                readonly webhook: false;
            };
            readonly exercise: {
                readonly field: "exercise";
                readonly filter: "exercise";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "get", "reconcile"];
                readonly webhook: true;
            };
            readonly floors: {
                readonly field: "floors";
                readonly filter: "floors";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly food: {
                readonly field: "food";
                readonly filter: "food";
                readonly kind: "Food";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                readonly operations: readonly ["list", "get"];
                readonly webhook: false;
            };
            readonly "food-measurement-unit": {
                readonly field: "foodMeasurementUnit";
                readonly filter: "food_measurement_unit";
                readonly kind: "Food";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                readonly operations: readonly ["list", "get"];
                readonly webhook: false;
            };
            readonly "heart-rate": {
                readonly field: "heartRate";
                readonly filter: "heart_rate";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "heart-rate-variability": {
                readonly field: "heartRateVariability";
                readonly filter: "heart_rate_variability";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly height: {
                readonly field: "height";
                readonly filter: "height";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "get", "reconcile"];
                readonly webhook: true;
            };
            readonly "hydration-log": {
                readonly field: "hydrationLog";
                readonly filter: "hydration_log";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "irregular-rhythm-notification": {
                readonly field: "irregularRhythmNotification";
                readonly filter: "irregular_rhythm_notification";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.irn.readonly";
                readonly operations: readonly ["list"];
                readonly webhook: false;
            };
            readonly "menstrual-period": {
                readonly field: "menstrualPeriod";
                readonly filter: "menstrual_period";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: null;
                readonly operations: readonly [];
                readonly webhook: false;
            };
            readonly moods: {
                readonly field: "moods";
                readonly filter: "moods";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: null;
                readonly operations: readonly [];
                readonly webhook: false;
            };
            readonly "nutrition-log": {
                readonly field: "nutritionLog";
                readonly filter: "nutrition_log";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "ovulation-test": {
                readonly field: "ovulationTest";
                readonly filter: "ovulation_test";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: null;
                readonly operations: readonly [];
                readonly webhook: false;
            };
            readonly "oxygen-saturation": {
                readonly field: "oxygenSaturation";
                readonly filter: "oxygen_saturation";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: false;
            };
            readonly "respiratory-rate-sleep-summary": {
                readonly field: "respiratoryRateSleepSummary";
                readonly filter: "respiratory_rate_sleep_summary";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: true;
            };
            readonly "run-vo2-max": {
                readonly field: "runVo2Max";
                readonly filter: "run_vo2_max";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "sedentary-period": {
                readonly field: "sedentaryPeriod";
                readonly filter: "sedentary_period";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "skin-temperature-sensors": {
                readonly field: "skinTemperatureSensors";
                readonly filter: "skin_temperature_sensors";
                readonly kind: "Sample";
                readonly version: "v4beta";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list"];
                readonly webhook: false;
            };
            readonly sleep: {
                readonly field: "sleep";
                readonly filter: "sleep";
                readonly kind: "Session";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.sleep.readonly";
                readonly operations: readonly ["list", "get", "reconcile"];
                readonly webhook: true;
            };
            readonly steps: {
                readonly field: "steps";
                readonly filter: "steps";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "swim-lengths-data": {
                readonly field: "swimLengthsData";
                readonly filter: "swim_lengths_data";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: false;
            };
            readonly symptoms: {
                readonly field: "symptoms";
                readonly filter: "symptoms";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: null;
                readonly operations: readonly [];
                readonly webhook: false;
            };
            readonly "time-in-heart-rate-zone": {
                readonly field: "timeInHeartRateZone";
                readonly filter: "time_in_heart_rate_zone";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
            readonly "total-calories": {
                readonly field: "totalCalories";
                readonly filter: "total_calories";
                readonly kind: "Interval";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["rollup", "dailyRollup"];
                readonly webhook: false;
            };
            readonly "vo2-max": {
                readonly field: "vo2Max";
                readonly filter: "vo2_max";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                readonly operations: readonly ["list", "reconcile"];
                readonly webhook: false;
            };
            readonly weight: {
                readonly field: "weight";
                readonly filter: "weight";
                readonly kind: "Sample";
                readonly version: "v4";
                readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                readonly webhook: true;
            };
        }[M]["field"]]: NonNullable<(import("./cloud/expected-google-health.js").GoogleHealthWireDataPoint & import("./cloud/expected-google-health-beta.js").GoogleHealthBetaWireDataPoint)[K]>; } & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        rollUp(type: import("./cloud/google-health-types.js").GoogleHealthDataType, input: GoogleHealthQuery & {
            readonly range: import("./cloud/google-health.js").GoogleHealthRange;
            readonly windowSize?: string;
        }): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        dailyRollUp(type: import("./cloud/google-health-types.js").GoogleHealthDataType, input: GoogleHealthQuery & {
            readonly range: import("./cloud/google-health.js").GoogleHealthRange;
            readonly windowSizeDays?: number;
        }): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        devices: Readonly<{
            list(input?: {
                readonly pageSize?: number;
                readonly pageToken?: string;
            }): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            get(deviceId: string): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>;
    }>, {
        identity: import("./cloud/expected-google-health.js").GoogleHealthWireIdentity;
        profile: import("./cloud/expected-google-health.js").GoogleHealthWireProfile;
        settings: import("./cloud/expected-google-health.js").GoogleHealthWireSettings;
        irnProfile: import("./cloud/expected-google-health.js").GoogleHealthWireIrnProfile;
        rollUp: import("./cloud/expected-google-health.js").GoogleHealthWireRollUpDataPointsResponse;
        dailyRollUp: import("./cloud/expected-google-health.js").GoogleHealthWireDailyRollUpDataPointsResponse;
        devices: {
            list: import("./cloud/expected-google-health.js").GoogleHealthWireListPairedDevicesResponse;
            get: import("./cloud/expected-google-health.js").GoogleHealthWirePairedDevice;
        };
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            identity(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            profile: () => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            settings: () => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            irnProfile: () => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            list: <M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<M>> & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            reconcile: <M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, input?: GoogleHealthQuery) => Promise<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthReconciledPoint<M>> & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            get<M extends import("./cloud/google-health-types.js").GoogleHealthDataType>(type: M, name: string): Promise<import("./cloud/expected-google-health.js").GoogleHealthWireDataPoint & import("./cloud/expected-google-health-beta.js").GoogleHealthBetaWireDataPoint & { readonly [K in {
                readonly "active-energy-burned": {
                    readonly field: "activeEnergyBurned";
                    readonly filter: "active_energy_burned";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: false;
                };
                readonly "active-minutes": {
                    readonly field: "activeMinutes";
                    readonly filter: "active_minutes";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "active-zone-minutes": {
                    readonly field: "activeZoneMinutes";
                    readonly filter: "active_zone_minutes";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "activity-level": {
                    readonly field: "activityLevel";
                    readonly filter: "activity_level";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly altitude: {
                    readonly field: "altitude";
                    readonly filter: "altitude";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "blood-glucose": {
                    readonly field: "bloodGlucose";
                    readonly filter: "blood_glucose";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "body-fat": {
                    readonly field: "bodyFat";
                    readonly filter: "body_fat";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "calories-in-heart-rate-zone": {
                    readonly field: "caloriesInHeartRateZone";
                    readonly filter: "calories_in_heart_rate_zone";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "core-body-temperature": {
                    readonly field: "coreBodyTemperature";
                    readonly filter: "core_body_temperature";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: false;
                };
                readonly "daily-heart-rate-variability": {
                    readonly field: "dailyHeartRateVariability";
                    readonly filter: "daily_heart_rate_variability";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-heart-rate-zones": {
                    readonly field: "dailyHeartRateZones";
                    readonly filter: "daily_heart_rate_zones";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-oxygen-saturation": {
                    readonly field: "dailyOxygenSaturation";
                    readonly filter: "daily_oxygen_saturation";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-respiratory-rate": {
                    readonly field: "dailyRespiratoryRate";
                    readonly filter: "daily_respiratory_rate";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-resting-heart-rate": {
                    readonly field: "dailyRestingHeartRate";
                    readonly filter: "daily_resting_heart_rate";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-sleep-temperature-derivations": {
                    readonly field: "dailySleepTemperatureDerivations";
                    readonly filter: "daily_sleep_temperature_derivations";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "daily-vo2-max": {
                    readonly field: "dailyVo2Max";
                    readonly filter: "daily_vo2_max";
                    readonly kind: "Daily";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: false;
                };
                readonly distance: {
                    readonly field: "distance";
                    readonly filter: "distance";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly electrocardiogram: {
                    readonly field: "electrocardiogram";
                    readonly filter: "electrocardiogram";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.ecg.readonly";
                    readonly operations: readonly ["list"];
                    readonly webhook: false;
                };
                readonly exercise: {
                    readonly field: "exercise";
                    readonly filter: "exercise";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "get", "reconcile"];
                    readonly webhook: true;
                };
                readonly floors: {
                    readonly field: "floors";
                    readonly filter: "floors";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly food: {
                    readonly field: "food";
                    readonly filter: "food";
                    readonly kind: "Food";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                    readonly operations: readonly ["list", "get"];
                    readonly webhook: false;
                };
                readonly "food-measurement-unit": {
                    readonly field: "foodMeasurementUnit";
                    readonly filter: "food_measurement_unit";
                    readonly kind: "Food";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                    readonly operations: readonly ["list", "get"];
                    readonly webhook: false;
                };
                readonly "heart-rate": {
                    readonly field: "heartRate";
                    readonly filter: "heart_rate";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "heart-rate-variability": {
                    readonly field: "heartRateVariability";
                    readonly filter: "heart_rate_variability";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly height: {
                    readonly field: "height";
                    readonly filter: "height";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "get", "reconcile"];
                    readonly webhook: true;
                };
                readonly "hydration-log": {
                    readonly field: "hydrationLog";
                    readonly filter: "hydration_log";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "irregular-rhythm-notification": {
                    readonly field: "irregularRhythmNotification";
                    readonly filter: "irregular_rhythm_notification";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.irn.readonly";
                    readonly operations: readonly ["list"];
                    readonly webhook: false;
                };
                readonly "menstrual-period": {
                    readonly field: "menstrualPeriod";
                    readonly filter: "menstrual_period";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: null;
                    readonly operations: readonly [];
                    readonly webhook: false;
                };
                readonly moods: {
                    readonly field: "moods";
                    readonly filter: "moods";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: null;
                    readonly operations: readonly [];
                    readonly webhook: false;
                };
                readonly "nutrition-log": {
                    readonly field: "nutritionLog";
                    readonly filter: "nutrition_log";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.nutrition.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "ovulation-test": {
                    readonly field: "ovulationTest";
                    readonly filter: "ovulation_test";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: null;
                    readonly operations: readonly [];
                    readonly webhook: false;
                };
                readonly "oxygen-saturation": {
                    readonly field: "oxygenSaturation";
                    readonly filter: "oxygen_saturation";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: false;
                };
                readonly "respiratory-rate-sleep-summary": {
                    readonly field: "respiratoryRateSleepSummary";
                    readonly filter: "respiratory_rate_sleep_summary";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: true;
                };
                readonly "run-vo2-max": {
                    readonly field: "runVo2Max";
                    readonly filter: "run_vo2_max";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "sedentary-period": {
                    readonly field: "sedentaryPeriod";
                    readonly filter: "sedentary_period";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "skin-temperature-sensors": {
                    readonly field: "skinTemperatureSensors";
                    readonly filter: "skin_temperature_sensors";
                    readonly kind: "Sample";
                    readonly version: "v4beta";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list"];
                    readonly webhook: false;
                };
                readonly sleep: {
                    readonly field: "sleep";
                    readonly filter: "sleep";
                    readonly kind: "Session";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.sleep.readonly";
                    readonly operations: readonly ["list", "get", "reconcile"];
                    readonly webhook: true;
                };
                readonly steps: {
                    readonly field: "steps";
                    readonly filter: "steps";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "swim-lengths-data": {
                    readonly field: "swimLengthsData";
                    readonly filter: "swim_lengths_data";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: false;
                };
                readonly symptoms: {
                    readonly field: "symptoms";
                    readonly filter: "symptoms";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: null;
                    readonly operations: readonly [];
                    readonly webhook: false;
                };
                readonly "time-in-heart-rate-zone": {
                    readonly field: "timeInHeartRateZone";
                    readonly filter: "time_in_heart_rate_zone";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
                readonly "total-calories": {
                    readonly field: "totalCalories";
                    readonly filter: "total_calories";
                    readonly kind: "Interval";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["rollup", "dailyRollup"];
                    readonly webhook: false;
                };
                readonly "vo2-max": {
                    readonly field: "vo2Max";
                    readonly filter: "vo2_max";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
                    readonly operations: readonly ["list", "reconcile"];
                    readonly webhook: false;
                };
                readonly weight: {
                    readonly field: "weight";
                    readonly filter: "weight";
                    readonly kind: "Sample";
                    readonly version: "v4";
                    readonly scope: "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly";
                    readonly operations: readonly ["list", "get", "reconcile", "rollup", "dailyRollup"];
                    readonly webhook: true;
                };
            }[M]["field"]]: NonNullable<(import("./cloud/expected-google-health.js").GoogleHealthWireDataPoint & import("./cloud/expected-google-health-beta.js").GoogleHealthBetaWireDataPoint)[K]>; } & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            rollUp(type: import("./cloud/google-health-types.js").GoogleHealthDataType, input: GoogleHealthQuery & {
                readonly range: import("./cloud/google-health.js").GoogleHealthRange;
                readonly windowSize?: string;
            }): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            dailyRollUp(type: import("./cloud/google-health-types.js").GoogleHealthDataType, input: GoogleHealthQuery & {
                readonly range: import("./cloud/google-health.js").GoogleHealthRange;
                readonly windowSizeDays?: number;
            }): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            devices: Readonly<{
                list(input?: {
                    readonly pageSize?: number;
                    readonly pageToken?: string;
                }): Promise<{
                    [key: string]: import("../../cloud/types.js").Json;
                }>;
                get(deviceId: string): Promise<{
                    [key: string]: import("../../cloud/types.js").Json;
                }>;
            }>;
        }>, {
            identity: import("./cloud/expected-google-health.js").GoogleHealthWireIdentity;
            profile: import("./cloud/expected-google-health.js").GoogleHealthWireProfile;
            settings: import("./cloud/expected-google-health.js").GoogleHealthWireSettings;
            irnProfile: import("./cloud/expected-google-health.js").GoogleHealthWireIrnProfile;
            rollUp: import("./cloud/expected-google-health.js").GoogleHealthWireRollUpDataPointsResponse;
            dailyRollUp: import("./cloud/expected-google-health.js").GoogleHealthWireDailyRollUpDataPointsResponse;
            devices: {
                list: import("./cloud/expected-google-health.js").GoogleHealthWireListPairedDevicesResponse;
                get: import("./cloud/expected-google-health.js").GoogleHealthWirePairedDevice;
            };
        }>;
    };
    getSleep: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"sleep">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"sleep">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"heart-rate">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"heart-rate">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"heart-rate-variability">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"heart-rate-variability">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getSteps: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"steps">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"steps">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"exercise">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"exercise">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getGlucose: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"blood-glucose">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"blood-glucose">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getWeight: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"weight">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"weight">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getNutrition: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"nutrition-log">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"nutrition-log">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHydration: (query?: GoogleHealthQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"hydration-log">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/google-health.js").GoogleHealthPointPage<import("./cloud/google-health.js").GoogleHealthPoint<"hydration-log">> & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-google-health.js").GoogleHealthWireProfile & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-google-health.js").GoogleHealthWireProfile & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-google-health.js").GoogleHealthWireListPairedDevicesResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-google-health.js").GoogleHealthWireListPairedDevicesResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
