import type { HealthClientOptions, HealthMetric, HealthProvider } from '../../local/health/types.js';
/** Explicit store types observed from the selected publisher. This is not a vendor sync guarantee.
 * SDNN/RMSSD and skin deltas retain their native meanings; no automatic physiological conversion.
 */
export interface XiaomiHealthRecords<P extends HealthProvider> {
    readonly sleep?: 'sleep';
    readonly heartRate?: 'heartRate' | 'restingHeartRate';
    readonly steps?: 'steps';
    readonly oxygenSaturation?: 'bloodOxygen';
    readonly activity?: 'exercise' | 'activeEnergy' | 'distance' | (P extends 'health-connect' ? 'totalEnergy' : never);
    readonly weight?: 'bodyMass';
    readonly bodyComposition?: 'bodyFat' | 'leanBodyMass';
    readonly respiration?: 'respiratoryRate';
    readonly hrv?: P extends 'healthkit' ? 'hrvSdnn' : 'hrvRmssd';
    readonly temperature?: 'bodyTemperature' | 'basalBodyTemperature' | (P extends 'health-connect' ? 'skinTemperature' : never);
}
export type XiaomiHealthMetric<R> = Extract<R[keyof R], HealthMetric>;
export type XiaomiHealthOptions<P extends HealthProvider, R extends XiaomiHealthRecords<P>> = Omit<HealthClientOptions, 'originAppIds'> & {
    readonly provider: P;
    /** Exact observed native publisher IDs. Mi Fitness/Zepp Life/model/region identifiers are never guessed. */
    readonly originAppIds: readonly string[];
    /** Only configured keys generate common getters. At least one observed native type is required. */
    readonly records: R & Record<Exclude<keyof R, keyof XiaomiHealthRecords<P>>, never> & (keyof R extends never ? never : unknown);
};
export interface XiaomiHealthSetup<R> {
    /** Defaults to the explicitly configured native types. No health data is read during setup. */
    readonly metrics?: readonly XiaomiHealthMetric<R>[];
    readonly requestPermissions?: boolean;
}
export interface XiaomiHealthProfile<P extends HealthProvider, R> {
    readonly kind: 'shared-health-store-contract';
    readonly brand: 'Xiaomi / Redmi';
    readonly provider: P;
    readonly originAppIds: readonly string[];
    readonly records: Readonly<R>;
    readonly metrics: readonly XiaomiHealthMetric<R>[];
    readonly mapping: 'host-observed-native-types';
    readonly deviceIdentity: 'publisher-only';
    readonly rawSignals: false;
    readonly cloudLogin: false;
}
