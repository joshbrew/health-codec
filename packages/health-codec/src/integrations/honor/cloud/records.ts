import { CloudError } from '../../../cloud/helpers.js';
import type { CloudResponse } from '../../../cloud/types.js';
import type { HonorSampleType, HonorStatisticType } from './client.js';
import type { HonorExtensions, HonorInterval, HonorInteger, HonorHeartRate, HonorSteps, HonorResult, HonorSampleData, HonorStatisticData } from './models.js';
export interface HonorGlucose extends HonorInterval { readonly detail?: (HonorExtensions & {
  /** mmol/L; native value, not converted or clamped to the reference's stated range. */ readonly measureValue?: number | null;
  /** 0 all, 1 night, 2 fasting, 3 random, 4 after breakfast, 5 before lunch, 6 after lunch, 7 before dinner, 8 after dinner, 9 bedtime. */ readonly timeRange?: number | null;
  /** Native milliseconds. */ readonly measureTime?: HonorInteger | null;
}) | null }
export interface HonorBloodPressure extends HonorInterval { readonly detail?: (HonorExtensions & {
  /** Systolic/diastolic mmHg, pulse per minute. */ readonly highPressure?: number | null;
  readonly lowPressure?: number | null; readonly pulse?: number | null;
}) | null }
export interface HonorBloodOxygen extends HonorInterval { readonly detail?: (HonorExtensions & { /** Percent, not a fraction. */ readonly bloodOxygen?: number | null }) | null }
export interface HonorHeight extends HonorInterval { readonly detail?: (HonorExtensions & { /** Centimeters. No endTime is specified by the height page. */ readonly height?: number | null }) | null }
export interface HonorWeight extends HonorInterval { readonly detail?: (HonorExtensions & {
  /** Kilograms. No endTime is specified by the weight page. */ readonly weightKilo?: number | null;
  readonly bmiAverage?: number | null;
  /** Percent: 20.5 means 20.5%, not 0.205. */ readonly bodyFatRate?: number | null;
}) | null }
export interface HonorStress extends HonorInterval { readonly detail?: (HonorExtensions & {
  readonly score?: number | null;
  /** 1 relaxed, 2 normal, 3 moderate, 4 high; future codes preserved. */ readonly grade?: number | null;
  /** 0 manual, 1 automatic watch measurement. */ readonly measureType?: number | null;
}) | null }
export interface HonorMaxOxygen extends HonorInterval { readonly detail?: (HonorExtensions & { /** Public web table does not specify units; do not assume ml/kg/min. */ readonly maxVO2?: number | null }) | null }
export interface HonorTemperature extends HonorInterval { readonly detail?: (HonorExtensions & {
  readonly temperature?: number | null;
  /** 1 Celsius, 2 Fahrenheit. Source value/code stay unchanged. */ readonly temperatureType?: number | null;
  /** 0 all, 1 periodic, 2 app active, 3 earphone active, 4 manual entry, 5 third-party app entry. */ readonly measureType?: number | null;
  /** 0 body, 1 ear. */ readonly tempKind?: number | null;
}) | null }
export interface HonorStrengthStatistic extends HonorInterval {
  /** Durations in seconds. */ readonly walkDuration?: number | null; readonly runDuration?: number | null;
  readonly rideDuration?: number | null; readonly trainDuration?: number | null; readonly otherDuration?: number | null;
}
export interface HonorDistanceStatistic extends HonorInterval {
  /** Meters. */ readonly distanceRun?: number | null; readonly distanceWalk?: number | null;
  readonly distanceClimb?: number | null; readonly distanceOther?: number | null;
}
export interface HonorCaloriesStatistic extends HonorInterval {
  /** Kilocalories; calorieExcise is HONOR's spelling. */ readonly calorieRun?: number | null; readonly calorieWalk?: number | null;
  readonly calorieRide?: number | null; readonly calorieExcise?: number | null; readonly calorieOther?: number | null;
}
export interface HonorAltitudeStatistic extends HonorInterval { /** Decimeters, unlike distanceClimb in meters. */ readonly altitudeValue?: number | null }
export interface HonorRangeStatistic extends HonorInterval { readonly maxValue?: number | null; readonly minValue?: number | null; readonly averageValue?: number | null }
export interface HonorHeartRateStatistic extends HonorRangeStatistic { readonly maxRestingValue?: number | null; readonly minRestingValue?: number | null; readonly restingAveValue?: number | null }
export interface HonorSampleRows {
  readonly HEART_RATE: HonorHeartRate; readonly BLOOD_GLUCOSE: HonorGlucose; readonly BLOOD_PRESSURE: HonorBloodPressure;
  readonly BLOOD_OXYGEN: HonorBloodOxygen; readonly HEIGHT: HonorHeight; readonly WEIGHT: HonorWeight;
  readonly STRESS: HonorStress; readonly OXYGEN_MAX: HonorMaxOxygen; readonly TEMPERATURE: HonorTemperature;
}
export interface HonorStatisticRows {
  readonly STEPS: HonorSteps; readonly STRENGTH: HonorStrengthStatistic; readonly DISTANCE: HonorDistanceStatistic;
  readonly CALORIES: HonorCaloriesStatistic; readonly ALTITUDE: HonorAltitudeStatistic; readonly HEART_RATE: HonorHeartRateStatistic;
  /** Native stress scores and oxygen percentages, not normalized into a shared scale. */
  readonly STRESS: HonorRangeStatistic; readonly BLOOD_OXYGEN: HonorRangeStatistic;
}
const samples = {
  HEART_RATE: ['dynamicHeartRate', 'restingHeartRate'], BLOOD_GLUCOSE: ['measureValue', 'timeRange'], BLOOD_PRESSURE: ['highPressure', 'lowPressure', 'pulse'],
  BLOOD_OXYGEN: ['bloodOxygen'], HEIGHT: ['height'], WEIGHT: ['weightKilo', 'bmiAverage', 'bodyFatRate'], STRESS: ['score', 'grade', 'measureType'], OXYGEN_MAX: ['maxVO2'], TEMPERATURE: ['temperature', 'temperatureType', 'measureType', 'tempKind'],
} as const;
const statistics = {
  STEPS: ['steps'], STRENGTH: ['walkDuration', 'runDuration', 'rideDuration', 'trainDuration', 'otherDuration'], DISTANCE: ['distanceRun', 'distanceWalk', 'distanceClimb', 'distanceOther'],
  CALORIES: ['calorieRun', 'calorieWalk', 'calorieRide', 'calorieExcise', 'calorieOther'], ALTITUDE: ['altitudeValue'],
  HEART_RATE: ['maxValue', 'minValue', 'averageValue', 'maxRestingValue', 'minRestingValue', 'restingAveValue'], STRESS: ['maxValue', 'minValue', 'averageValue'], BLOOD_OXYGEN: ['maxValue', 'minValue', 'averageValue'],
} as const;
/** A native collection name observed in your approved response, not an inferred brand spelling or dotted path. */
export function honorCollectionField(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(value) || ['constructor', 'prototype', 'scopes', 'code', 'message', 'data'].includes(value)) throw new CloudError('invalid-input');return value;
}
export function honorCollectionLimit(value: unknown = 10000): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1 || (value as number) > 100000) throw new CloudError('invalid-input');return value as number;
}
const object = (v: unknown) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol');return v as Record<string, unknown>; };
const time = (v: unknown) => v === undefined || v === null || typeof v === 'number' && Number.isSafeInteger(v) || typeof v === 'string' && /^-?(0|[1-9]\d{0,127})$/.test(v);
function rows(response: unknown, field: string, keys: readonly string[], detail: boolean, glucose: boolean, maxRecords: number) {
  honorCollectionField(field);
  honorCollectionLimit(maxRecords);
  const body = object(object(response).data);if (body.code !== '200') throw new CloudError('protocol');const data = object(body.data);
  if (!Object.hasOwn(data, field)) throw new CloudError('protocol');const values = data[field];
  if (values === null) return null;
  if (!Array.isArray(values)) throw new CloudError('protocol');if (values.length > maxRecords) throw new CloudError('capacity');
  for (const value of values) {
    const row = object(value);if (!time(row.startTime) || !time(row.endTime)) throw new CloudError('protocol');
    const native = detail ? row.detail === null || row.detail === undefined ? undefined : object(row.detail) : row;
    if (native) { for (const key of keys) if (native[key] !== undefined && native[key] !== null && (typeof native[key] !== 'number' || !Number.isFinite(native[key]))) throw new CloudError('protocol');if (glucose && !time(native.measureTime)) throw new CloudError('protocol'); }
  }
  return values;
}
/** Typed projection of a host-observed collection. Uses the separately published web row contract; array/row identity, unknown extensions and null/missing fields survive. Missing collection is an error, not an empty history. */
export function honorSampleRecords<T extends HonorSampleType>(type: T, response: CloudResponse<HonorResult<HonorSampleData>>, field: string, maxRecords = 10000): readonly HonorSampleRows[T][] | null {
  if (!Object.hasOwn(samples, type)) throw new CloudError('invalid-input');return rows(response, field, samples[type], true, type === 'BLOOD_GLUCOSE', maxRecords) as readonly HonorSampleRows[T][] | null;
}
/** One selected statistic type/observed collection; native seconds/meters/kcal/decimeters and score scales stay distinct. */
export function honorStatisticRecords<T extends HonorStatisticType>(type: T, response: CloudResponse<HonorResult<HonorStatisticData>>, field: string, maxRecords = 10000): readonly HonorStatisticRows[T][] | null {
  if (!Object.hasOwn(statistics, type)) throw new CloudError('invalid-input');return rows(response, field, statistics[type], false, false, maxRecords) as readonly HonorStatisticRows[T][] | null;
}
