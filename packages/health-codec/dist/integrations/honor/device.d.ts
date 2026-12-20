import type { HealthOperationContext } from '../../api/types.js';
import type { HonorClient, HonorTimeRange, HonorSportQuery, HonorCollectionQuery } from './cloud/client.js';
/** Host-configured HONOR cloud handle. Native envelope/headers stay exact in raw; observed-collection getters expose the same typed row arrays in data. No credentials, polling or device model is inferred. */
export declare function honorDevice(client: HonorClient): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        sampleSets: (q: import("./cloud/client.js").HonorSampleQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>>;
        statistics: (q: import("./cloud/client.js").HonorStatisticQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>>;
        sampleRecords: <T extends import("./cloud/client.js").HonorSampleType>(type: T, q: HonorCollectionQuery) => Promise<{
            data: readonly import("./cloud/records.js").HonorSampleRows[T][] | null;
            raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
        }>;
        statisticRecords: <T extends import("./cloud/client.js").HonorStatisticType>(type: T, q: HonorCollectionQuery) => Promise<{
            data: readonly import("./cloud/records.js").HonorStatisticRows[T][] | null;
            raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>;
        }>;
        healthRecords: (q: import("./cloud/client.js").HonorHealthQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorHealthData>>>;
        sportRecords: (q: HonorSportQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSportData>>>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            sampleSets: (q: import("./cloud/client.js").HonorSampleQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>>;
            statistics: (q: import("./cloud/client.js").HonorStatisticQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>>;
            sampleRecords: <T extends import("./cloud/client.js").HonorSampleType>(type: T, q: HonorCollectionQuery) => Promise<{
                data: readonly import("./cloud/records.js").HonorSampleRows[T][] | null;
                raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
            }>;
            statisticRecords: <T extends import("./cloud/client.js").HonorStatisticType>(type: T, q: HonorCollectionQuery) => Promise<{
                data: readonly import("./cloud/records.js").HonorStatisticRows[T][] | null;
                raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>;
            }>;
            healthRecords: (q: import("./cloud/client.js").HonorHealthQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorHealthData>>>;
            sportRecords: (q: HonorSportQuery) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSportData>>>;
        }>;
    };
    /** Stored HR sample records with dynamic/resting fields, not waveform PPG or HRV. Seven days/request. */
    getHeartRate: (q: HonorTimeRange, context: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>, import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>, import("../../api/types.js").HealthStandardProjection>>;
    /** Daily sleep with native second-based segments and minute durations; separate app/user approval required. */
    getSleep: (q: HonorTimeRange, context: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorHealthData>>, import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorHealthData>>, import("../../api/types.js").HealthStandardProjection>>;
    /** Daily stepData totals; at most seven days, including current day according to HONOR's calendar. */
    getSteps: (q: HonorTimeRange, context: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>, import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorStatisticData>>, import("../../api/types.js").HealthStandardProjection>>;
    /** Published glucose row fields (mmol/L, timing code, measurement milliseconds), in an explicitly observed native collection. */
    getGlucose: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorGlucose[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Native systolic/diastolic mmHg and pulse; no clinical range clipping. Explicit observed collection key required. */
    getBloodPressure: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorBloodPressure[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Native oxygen percentage, not a fractional saturation. Explicit observed collection key required. */
    getOxygenSaturation: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorBloodOxygen[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Native kg, BMI and body-fat percentage. Explicit observed collection key required; no model availability inferred. */
    getWeight: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorWeight[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Same published weight record's bodyFatRate/bmiAverage; choose one weight call when you need all its fields. */
    getBodyComposition: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorWeight[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Value plus native Celsius/Fahrenheit, measurement and body/ear codes; no temperature conversion. Explicit observed collection key required. */
    getTemperature: (q: HonorCollectionQuery, context: HealthOperationContext) => Promise<{
        data: readonly import("./cloud/records.js").HonorTemperature[] | null;
        raw: import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSampleData>>;
    }>;
    /** Explicit workout kinds; preserves traces, samples, sections, native clocks and differing distance/speed units. */
    getActivity: (q: HonorSportQuery, context: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSportData>>, import("../../cloud/types.js").CloudResponse<import("./cloud/models.js").HonorResult<import("./cloud/models.js").HonorSportData>>, import("../../api/types.js").HealthStandardProjection>>;
}>;
