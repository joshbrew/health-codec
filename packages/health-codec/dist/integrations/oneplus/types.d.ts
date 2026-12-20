import type { HealthClientOptions, HealthMetric } from '../../local/health/types.js';
/** Select only types actually observed from OHealth in Health Connect. This is not a vendor/model sync matrix. */
export interface OnePlusHealthRecords {
    readonly sleep?: 'sleep';
    readonly heartRate?: 'heartRate' | 'restingHeartRate';
    readonly steps?: 'steps';
    readonly oxygenSaturation?: 'bloodOxygen';
    readonly activity?: 'exercise' | 'activeEnergy' | 'totalEnergy' | 'distance';
    readonly weight?: 'bodyMass';
    readonly bodyComposition?: 'bodyFat' | 'leanBodyMass';
    readonly respiration?: 'respiratoryRate';
    /** Native RMSSD, not an inferred stress score, RR stream or Apple SDNN. */
    readonly hrv?: 'hrvRmssd';
    /** Skin temperature deltas and scalar body/basal temperatures remain distinct native shapes. */
    readonly temperature?: 'bodyTemperature' | 'basalBodyTemperature' | 'skinTemperature';
}
export type OnePlusHealthMetric<R> = Extract<R[keyof R], HealthMetric>;
export type OnePlusHealthOptions<R extends OnePlusHealthRecords> = Omit<HealthClientOptions, 'originAppIds'> & {
    readonly provider: 'health-connect';
    /** Exact observed native publisher IDs; no guessed OHealth package ID, wildcard or physical watch identity. */
    readonly originAppIds: readonly string[];
    /** Only configured keys generate common getters. At least one observed native record type is required. */
    readonly records: R & Record<Exclude<keyof R, keyof OnePlusHealthRecords>, never> & (keyof R extends never ? never : unknown);
};
export interface OnePlusHealthProfile<R> {
    readonly kind: 'shared-health-store-contract';
    readonly brand: 'OnePlus / OHealth';
    readonly provider: 'health-connect';
    readonly originAppIds: readonly string[];
    readonly records: Readonly<R>;
    readonly metrics: readonly OnePlusHealthMetric<R>[];
    readonly mapping: 'host-observed-native-types';
    readonly deviceIdentity: 'publisher-only';
    readonly rawSignals: false;
    readonly cloudLogin: false;
}
