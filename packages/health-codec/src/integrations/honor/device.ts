import { defineHealthDevice, healthReading } from '../../api/index.js';
import { configured } from '../../api/configured.js';
import type { HealthOperationContext } from '../../api/types.js';
import type { HonorClient, HonorTimeRange, HonorSportQuery, HonorCollectionQuery } from './cloud/client.js';
/** Host-configured HONOR cloud handle. Native envelope/headers stay exact in raw; observed-collection getters expose the same typed row arrays in data. No credentials, polling or device model is inferred. */
export function honorDevice(client: HonorClient) {
  const range = (q: HonorTimeRange, context: HealthOperationContext) => ({ ...q, signal: context.signal });
  return defineHealthDevice({
    ...configured('honor', client),
    /** Stored HR sample records with dynamic/resting fields, not waveform PPG or HRV. Seven days/request. */
    getHeartRate: async (q: HonorTimeRange, context: HealthOperationContext) => healthReading(await client.sampleSets({ ...range(q, context), dataTypes: ['HEART_RATE'] })),
    /** Daily sleep with native second-based segments and minute durations; separate app/user approval required. */
    getSleep: async (q: HonorTimeRange, context: HealthOperationContext) => healthReading(await client.healthRecords({ ...range(q, context), dataTypes: ['SLEEP'] })),
    /** Daily stepData totals; at most seven days, including current day according to HONOR's calendar. */
    getSteps: async (q: HonorTimeRange, context: HealthOperationContext) => healthReading(await client.statistics({ ...range(q, context), dataTypes: ['STEPS'] })),
    /** Published glucose row fields (mmol/L, timing code, measurement milliseconds), in an explicitly observed native collection. */
    getGlucose: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('BLOOD_GLUCOSE', { ...q, signal: context.signal }),
    /** Native systolic/diastolic mmHg and pulse; no clinical range clipping. Explicit observed collection key required. */
    getBloodPressure: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('BLOOD_PRESSURE', { ...q, signal: context.signal }),
    /** Native oxygen percentage, not a fractional saturation. Explicit observed collection key required. */
    getOxygenSaturation: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('BLOOD_OXYGEN', { ...q, signal: context.signal }),
    /** Native kg, BMI and body-fat percentage. Explicit observed collection key required; no model availability inferred. */
    getWeight: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('WEIGHT', { ...q, signal: context.signal }),
    /** Same published weight record's bodyFatRate/bmiAverage; choose one weight call when you need all its fields. */
    getBodyComposition: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('WEIGHT', { ...q, signal: context.signal }),
    /** Value plus native Celsius/Fahrenheit, measurement and body/ear codes; no temperature conversion. Explicit observed collection key required. */
    getTemperature: (q: HonorCollectionQuery, context: HealthOperationContext) => client.sampleRecords('TEMPERATURE', { ...q, signal: context.signal }),
    /** Explicit workout kinds; preserves traces, samples, sections, native clocks and differing distance/speed units. */
    getActivity: async (q: HonorSportQuery, context: HealthOperationContext) => healthReading(await client.sportRecords({ ...range(q, context), dataTypes: q.dataTypes })),
  });
}
