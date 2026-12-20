import type { StandardBleOptions, StandardBleReading, StandardBleConnection, BloodPressureFeatures, WeightFeatures, BloodPressureReading, WeightReading, TemperatureReading } from '../../local/standard/index.js';
/** Explicit model selection is a host declaration,not hardware attestation. Regional/Plus/Classic variants are separate contracts. */
export type AndMedicalModel = 'ua-651ble' | 'ua-656ble' | 'uc-352ble' | 'ut-201ble-a';
export interface AndMedicalMeasurements {
    readonly 'ua-651ble': BloodPressureReading;
    readonly 'ua-656ble': BloodPressureReading;
    readonly 'uc-352ble': WeightReading;
    readonly 'ut-201ble-a': TemperatureReading;
}
/** Native SIG reading plus an owned copy of the exact characteristic payload. Source units/status/special numeric values stay intact. */
export type AndMedicalMeasurement<M extends AndMedicalModel> = AndMedicalMeasurements[M] & {
    readonly rawBytes: Uint8Array;
};
export type AndMedicalReading<M extends AndMedicalModel> = Omit<StandardBleReading, 'measurement'> & {
    readonly model: M;
    readonly measurement: AndMedicalMeasurement<M>;
};
export type AndMedicalFeature<M extends AndMedicalModel> = M extends 'ut-201ble-a' ? undefined : (M extends 'uc-352ble' ? WeightFeatures : BloodPressureFeatures) & {
    readonly rawBytes: Uint8Array;
};
export type AndMedicalSetup = Omit<StandardBleOptions, 'profiles' | 'signal' | 'onMeasurement' | 'onError' | 'onDisconnect'> & {
    /** Optional host-pinned platform ID. Checked before acquiring a supplied/selected device;never inferred from its advertised name. */ readonly expectedDeviceId?: string;
};
export type AndMedicalOptions<M extends AndMedicalModel> = AndMedicalSetup & Pick<StandardBleOptions, 'signal' | 'onError' | 'onDisconnect'> & {
    readonly onMeasurement: (reading: AndMedicalReading<M>) => void | Promise<void>;
};
export interface AndMedicalConnection<M extends AndMedicalModel> {
    readonly model: M;
    readonly source: StandardBleConnection['source'];
    readonly deviceName?: string;
    readonly closed: boolean;
    /** Selected BP/weight feature record,including exact bytes;thermometer route has no mandatory feature characteristic. */
    readonly feature: AndMedicalFeature<M>;
    /** Explicit bounded read in the selected profile's service. No automatic probing,time-setting or proprietary writes. */
    readAttribute(characteristicUuid: string): Promise<Uint8Array>;
    /** Stop subscriptions and disconnect the owned link. Native late operations remain fenced by the shared transport. */
    close(): Promise<void>;
}
