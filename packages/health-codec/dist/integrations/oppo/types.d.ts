import type { HealthClientOptions, HealthMetric, HealthProvider } from '../../local/health/types.js';
/** Native record kinds actually observed from the selected OHealth/HeyTap publisher, not an all-model sync guarantee.
 * The iOS listing specifically describes steps written to Apple Health and calories read from it; other writes must be observed independently.
 */
export interface OppoHealthRecords<P extends HealthProvider> {
    readonly sleep?: 'sleep';
    readonly heartRate?: 'heartRate' | 'restingHeartRate';
    readonly steps?: 'steps';
    readonly oxygenSaturation?: 'bloodOxygen';
    readonly activity?: 'exercise' | 'activeEnergy' | 'distance' | (P extends 'health-connect' ? 'totalEnergy' : never);
    readonly weight?: 'bodyMass';
    readonly bodyComposition?: 'bodyFat' | 'leanBodyMass';
    readonly respiration?: 'respiratoryRate';
    /** Stored SDNN/RMSSD is provider-specific; not raw RR or a converted stress score. */
    readonly hrv?: P extends 'healthkit' ? 'hrvSdnn' : 'hrvRmssd';
    /** Skin delta series is Android-specific; no scalar/core-temperature inference. */
    readonly temperature?: 'bodyTemperature' | 'basalBodyTemperature' | (P extends 'health-connect' ? 'skinTemperature' : never);
}
export type OppoHealthMetric<R> = Extract<R[keyof R], HealthMetric>;
export type OppoHealthOptions<P extends HealthProvider, R extends OppoHealthRecords<P>> = Omit<HealthClientOptions, 'originAppIds'> & {
    readonly provider: P;
    /** Exact observed native source-app identifiers, not a guessed store bundle/package ID or physical watch identity. */
    readonly originAppIds: readonly string[];
    /** Only configured keys generate common getters. Select at least one actual publisher/type mapping. */
    readonly records: R & Record<Exclude<keyof R, keyof OppoHealthRecords<P>>, never> & (keyof R extends never ? never : unknown);
};
export interface OppoHealthProfile<P extends HealthProvider, R> {
    readonly kind: 'shared-health-store-contract';
    readonly brand: 'OPPO / OHealth / HeyTap Health';
    readonly provider: P;
    readonly originAppIds: readonly string[];
    readonly records: Readonly<R>;
    readonly metrics: readonly OppoHealthMetric<R>[];
    readonly mapping: 'host-observed-native-types';
    readonly deviceIdentity: 'publisher-only';
    readonly rawSignals: false;
    readonly cloudLogin: false;
}
