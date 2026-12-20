import type { CloudResponse } from '../../../cloud/types.js';
import type { HonorSampleType, HonorStatisticType } from './client.js';
import type { HonorExtensions, HonorInterval, HonorInteger, HonorHeartRate, HonorSteps, HonorResult, HonorSampleData, HonorStatisticData } from './models.js';
export interface HonorGlucose extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        /** mmol/L; native value, not converted or clamped to the reference's stated range. */ readonly measureValue?: number | null;
        /** 0 all, 1 night, 2 fasting, 3 random, 4 after breakfast, 5 before lunch, 6 after lunch, 7 before dinner, 8 after dinner, 9 bedtime. */ readonly timeRange?: number | null;
        /** Native milliseconds. */ readonly measureTime?: HonorInteger | null;
    }) | null;
}
export interface HonorBloodPressure extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        /** Systolic/diastolic mmHg, pulse per minute. */ readonly highPressure?: number | null;
        readonly lowPressure?: number | null;
        readonly pulse?: number | null;
    }) | null;
}
export interface HonorBloodOxygen extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly bloodOxygen?: number | null;
    }) | null;
}
export interface HonorHeight extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly height?: number | null;
    }) | null;
}
export interface HonorWeight extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        /** Kilograms. No endTime is specified by the weight page. */ readonly weightKilo?: number | null;
        readonly bmiAverage?: number | null;
        /** Percent: 20.5 means 20.5%, not 0.205. */ readonly bodyFatRate?: number | null;
    }) | null;
}
export interface HonorStress extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly score?: number | null;
        /** 1 relaxed, 2 normal, 3 moderate, 4 high; future codes preserved. */ readonly grade?: number | null;
        /** 0 manual, 1 automatic watch measurement. */ readonly measureType?: number | null;
    }) | null;
}
export interface HonorMaxOxygen extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly maxVO2?: number | null;
    }) | null;
}
export interface HonorTemperature extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly temperature?: number | null;
        /** 1 Celsius, 2 Fahrenheit. Source value/code stay unchanged. */ readonly temperatureType?: number | null;
        /** 0 all, 1 periodic, 2 app active, 3 earphone active, 4 manual entry, 5 third-party app entry. */ readonly measureType?: number | null;
        /** 0 body, 1 ear. */ readonly tempKind?: number | null;
    }) | null;
}
export interface HonorStrengthStatistic extends HonorInterval {
    /** Durations in seconds. */ readonly walkDuration?: number | null;
    readonly runDuration?: number | null;
    readonly rideDuration?: number | null;
    readonly trainDuration?: number | null;
    readonly otherDuration?: number | null;
}
export interface HonorDistanceStatistic extends HonorInterval {
    /** Meters. */ readonly distanceRun?: number | null;
    readonly distanceWalk?: number | null;
    readonly distanceClimb?: number | null;
    readonly distanceOther?: number | null;
}
export interface HonorCaloriesStatistic extends HonorInterval {
    /** Kilocalories; calorieExcise is HONOR's spelling. */ readonly calorieRun?: number | null;
    readonly calorieWalk?: number | null;
    readonly calorieRide?: number | null;
    readonly calorieExcise?: number | null;
    readonly calorieOther?: number | null;
}
export interface HonorAltitudeStatistic extends HonorInterval {
    readonly altitudeValue?: number | null;
}
export interface HonorRangeStatistic extends HonorInterval {
    readonly maxValue?: number | null;
    readonly minValue?: number | null;
    readonly averageValue?: number | null;
}
export interface HonorHeartRateStatistic extends HonorRangeStatistic {
    readonly maxRestingValue?: number | null;
    readonly minRestingValue?: number | null;
    readonly restingAveValue?: number | null;
}
export interface HonorSampleRows {
    readonly HEART_RATE: HonorHeartRate;
    readonly BLOOD_GLUCOSE: HonorGlucose;
    readonly BLOOD_PRESSURE: HonorBloodPressure;
    readonly BLOOD_OXYGEN: HonorBloodOxygen;
    readonly HEIGHT: HonorHeight;
    readonly WEIGHT: HonorWeight;
    readonly STRESS: HonorStress;
    readonly OXYGEN_MAX: HonorMaxOxygen;
    readonly TEMPERATURE: HonorTemperature;
}
export interface HonorStatisticRows {
    readonly STEPS: HonorSteps;
    readonly STRENGTH: HonorStrengthStatistic;
    readonly DISTANCE: HonorDistanceStatistic;
    readonly CALORIES: HonorCaloriesStatistic;
    readonly ALTITUDE: HonorAltitudeStatistic;
    readonly HEART_RATE: HonorHeartRateStatistic;
    /** Native stress scores and oxygen percentages, not normalized into a shared scale. */
    readonly STRESS: HonorRangeStatistic;
    readonly BLOOD_OXYGEN: HonorRangeStatistic;
}
/** A native collection name observed in your approved response, not an inferred brand spelling or dotted path. */
export declare function honorCollectionField(value: unknown): string;
export declare function honorCollectionLimit(value?: unknown): number;
/** Typed projection of a host-observed collection. Uses the separately published web row contract; array/row identity, unknown extensions and null/missing fields survive. Missing collection is an error, not an empty history. */
export declare function honorSampleRecords<T extends HonorSampleType>(type: T, response: CloudResponse<HonorResult<HonorSampleData>>, field: string, maxRecords?: number): readonly HonorSampleRows[T][] | null;
/** One selected statistic type/observed collection; native seconds/meters/kcal/decimeters and score scales stay distinct. */
export declare function honorStatisticRecords<T extends HonorStatisticType>(type: T, response: CloudResponse<HonorResult<HonorStatisticData>>, field: string, maxRecords?: number): readonly HonorStatisticRows[T][] | null;
