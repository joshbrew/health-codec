import type { HealthMetric, HealthProvider } from './types.js';
/** Native nutrient fields serialized in grams or kilocalories; omission is distinct from a real zero. */
export declare const nutritionUnits: Readonly<Record<import('./types.js').NutritionNutrient, 'g' | 'kcal'>>;
export declare const healthMetrics: Readonly<{
    heartRate: {
        readonly unit: 'bpm';
        readonly healthkit: 'HKQuantityTypeIdentifierHeartRate';
        readonly healthConnect: 'HeartRateRecord';
    };
    restingHeartRate: {
        readonly unit: 'bpm';
        readonly healthkit: 'HKQuantityTypeIdentifierRestingHeartRate';
        readonly healthConnect: 'RestingHeartRateRecord';
    };
    steps: {
        readonly unit: 'count';
        readonly healthkit: 'HKQuantityTypeIdentifierStepCount';
        readonly healthConnect: 'StepsRecord';
    };
    activeEnergy: {
        readonly unit: 'kcal';
        readonly healthkit: 'HKQuantityTypeIdentifierActiveEnergyBurned';
        readonly healthConnect: 'ActiveCaloriesBurnedRecord';
    };
    bodyMass: {
        readonly unit: 'kg';
        readonly healthkit: 'HKQuantityTypeIdentifierBodyMass';
        readonly healthConnect: 'WeightRecord';
    };
    sleep: {
        readonly unit: 'stage';
        readonly healthkit: 'HKCategoryTypeIdentifierSleepAnalysis';
        readonly healthConnect: 'SleepSessionRecord';
    };
    bloodOxygen: {
        readonly unit: '%';
        readonly healthkit: 'HKQuantityTypeIdentifierOxygenSaturation';
        readonly healthConnect: 'OxygenSaturationRecord';
    };
    respiratoryRate: {
        readonly unit: 'breaths/min';
        readonly healthkit: 'HKQuantityTypeIdentifierRespiratoryRate';
        readonly healthConnect: 'RespiratoryRateRecord';
    };
    hrvSdnn: {
        readonly unit: 'ms';
        readonly healthkit: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN';
        readonly healthConnect: null;
    };
    hrvRmssd: {
        readonly unit: 'ms';
        readonly healthkit: null;
        readonly healthConnect: 'HeartRateVariabilityRmssdRecord';
    };
    totalEnergy: {
        readonly unit: 'kcal';
        readonly healthkit: null;
        readonly healthConnect: 'TotalCaloriesBurnedRecord';
    };
    basalEnergy: {
        readonly unit: 'kcal';
        readonly healthkit: 'HKQuantityTypeIdentifierBasalEnergyBurned';
        readonly healthConnect: null;
    };
    basalMetabolicRate: {
        readonly unit: 'W';
        readonly healthkit: null;
        readonly healthConnect: 'BasalMetabolicRateRecord';
    };
    height: {
        readonly unit: 'm';
        readonly healthkit: 'HKQuantityTypeIdentifierHeight';
        readonly healthConnect: 'HeightRecord';
    };
    bodyFat: {
        readonly unit: '%';
        readonly healthkit: 'HKQuantityTypeIdentifierBodyFatPercentage';
        readonly healthConnect: 'BodyFatRecord';
    };
    leanBodyMass: {
        readonly unit: 'kg';
        readonly healthkit: 'HKQuantityTypeIdentifierLeanBodyMass';
        readonly healthConnect: 'LeanBodyMassRecord';
    };
    boneMass: {
        readonly unit: 'kg';
        readonly healthkit: null;
        readonly healthConnect: 'BoneMassRecord';
    };
    bodyWaterMass: {
        readonly unit: 'kg';
        readonly healthkit: null;
        readonly healthConnect: 'BodyWaterMassRecord';
    };
    bodyTemperature: {
        readonly unit: 'degC';
        readonly healthkit: 'HKQuantityTypeIdentifierBodyTemperature';
        readonly healthConnect: 'BodyTemperatureRecord';
    };
    basalBodyTemperature: {
        readonly unit: 'degC';
        readonly healthkit: 'HKQuantityTypeIdentifierBasalBodyTemperature';
        readonly healthConnect: 'BasalBodyTemperatureRecord';
    };
    skinTemperature: {
        readonly unit: 'degC';
        readonly healthkit: null;
        readonly healthConnect: 'SkinTemperatureRecord';
    };
    bloodGlucose: {
        readonly unit: 'mg/dL';
        readonly healthkit: 'HKQuantityTypeIdentifierBloodGlucose';
        readonly healthConnect: 'BloodGlucoseRecord';
    };
    hydration: {
        readonly unit: 'L';
        readonly healthkit: 'HKQuantityTypeIdentifierDietaryWater';
        readonly healthConnect: 'HydrationRecord';
    };
    distance: {
        readonly unit: 'm';
        readonly healthkit: 'HKQuantityTypeIdentifierDistanceWalkingRunning';
        readonly healthConnect: 'DistanceRecord';
    };
    cyclingDistance: {
        readonly unit: 'm';
        readonly healthkit: 'HKQuantityTypeIdentifierDistanceCycling';
        readonly healthConnect: null;
    };
    swimmingDistance: {
        readonly unit: 'm';
        readonly healthkit: 'HKQuantityTypeIdentifierDistanceSwimming';
        readonly healthConnect: null;
    };
    elevationGained: {
        readonly unit: 'm';
        readonly healthkit: null;
        readonly healthConnect: 'ElevationGainedRecord';
    };
    floorsClimbed: {
        readonly unit: 'count';
        readonly healthkit: 'HKQuantityTypeIdentifierFlightsClimbed';
        readonly healthConnect: 'FloorsClimbedRecord';
    };
    vo2Max: {
        readonly unit: 'mL/kg/min';
        readonly healthkit: 'HKQuantityTypeIdentifierVO2Max';
        readonly healthConnect: 'Vo2MaxRecord';
    };
    power: {
        readonly unit: 'W';
        readonly healthkit: 'HKQuantityTypeIdentifierCyclingPower';
        readonly healthConnect: 'PowerRecord';
    };
    speed: {
        readonly unit: 'm/s';
        readonly healthkit: 'HKQuantityTypeIdentifierWalkingSpeed';
        readonly healthConnect: 'SpeedRecord';
    };
    stepsCadence: {
        readonly unit: '1/min';
        readonly healthkit: null;
        readonly healthConnect: 'StepsCadenceRecord';
    };
    cyclingCadence: {
        readonly unit: '1/min';
        readonly healthkit: null;
        readonly healthConnect: 'CyclingPedalingCadenceRecord';
    };
    wheelchairPushes: {
        readonly unit: 'count';
        readonly healthkit: 'HKQuantityTypeIdentifierPushCount';
        readonly healthConnect: 'WheelchairPushesRecord';
    };
    nutrition: {
        readonly unit: 'nutrients';
        readonly healthkit: 'HKCorrelationTypeIdentifierFood';
        readonly healthConnect: 'NutritionRecord';
    };
    bloodPressure: {
        readonly unit: 'mmHg';
        readonly healthkit: 'HKCorrelationTypeIdentifierBloodPressure';
        readonly healthConnect: 'BloodPressureRecord';
    };
    exercise: {
        readonly unit: 'session';
        readonly healthkit: 'HKWorkoutTypeIdentifier';
        readonly healthConnect: 'ExerciseSessionRecord';
    };
    dietaryBiotin: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryCaffeine: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryCalcium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryChloride: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryCholesterol: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryChromium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryCopper: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryEnergy: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryEnergyFromFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryFiber: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryFolate: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryFolicAcid: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryIodine: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryIron: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryMagnesium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryManganese: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryMolybdenum: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryMonounsaturatedFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryNiacin: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryPantothenicAcid: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryPhosphorus: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryPolyunsaturatedFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryPotassium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryProtein: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryRiboflavin: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietarySaturatedFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietarySelenium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietarySodium: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietarySugar: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryThiamin: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryTotalCarbohydrate: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryTotalFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryTransFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryUnsaturatedFat: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminA: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminB12: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminB6: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminC: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminD: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminE: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryVitaminK: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
    dietaryZinc: Readonly<{
        unit: 'g' | 'kcal';
        healthkit: string | null;
        healthConnect: null;
    }>;
}>;
export declare function supportedHealthMetrics(provider: HealthProvider): HealthMetric[];
export declare function checkMetric(metric: HealthMetric, provider: HealthProvider): void;
