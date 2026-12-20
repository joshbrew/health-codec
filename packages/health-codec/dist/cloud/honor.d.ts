/** Isolated, host-only HONOR REST reads and common device handle. No provider/backends are imported implicitly. */
export * from '../integrations/honor/cloud/client.js';
export { honorDevice } from '../integrations/honor/device.js';
export { honorSampleRecords, honorStatisticRecords } from '../integrations/honor/cloud/records.js';
export type { HonorSampleRows, HonorStatisticRows, HonorGlucose, HonorBloodPressure, HonorBloodOxygen, HonorHeight, HonorWeight, HonorStress, HonorMaxOxygen, HonorTemperature, HonorStrengthStatistic, HonorDistanceStatistic, HonorCaloriesStatistic, HonorAltitudeStatistic, HonorRangeStatistic, HonorHeartRateStatistic } from '../integrations/honor/cloud/records.js';
