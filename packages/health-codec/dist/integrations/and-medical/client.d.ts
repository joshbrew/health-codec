import type { AndMedicalModel, AndMedicalOptions, AndMedicalConnection } from './types.js';
export type * from './types.js';
/** Inert catalog of the explicitly documented SIG profile subset. These declarations do not identify firmware or authorize a device. */
export declare function getAndMedicalModel<const M extends AndMedicalModel>(model: M): Readonly<{
    'ua-651ble': Readonly<{
        model: "ua-651ble";
        metric: "bloodPressure";
        profile: Readonly<{
            id: string;
            service: string;
            characteristic: string;
            delivery: "indicate";
            decode: typeof import("../../local/standard/medical.js").decodeBloodPressure;
            feature: Readonly<{
                characteristic: string;
                decode: typeof import("../../local/standard/medical.js").decodeBloodPressureFeatures;
            }>;
        }>;
    }>;
    'ua-656ble': Readonly<{
        model: "ua-656ble";
        metric: "bloodPressure";
        profile: Readonly<{
            id: string;
            service: string;
            characteristic: string;
            delivery: "indicate";
            decode: typeof import("../../local/standard/medical.js").decodeBloodPressure;
            feature: Readonly<{
                characteristic: string;
                decode: typeof import("../../local/standard/medical.js").decodeBloodPressureFeatures;
            }>;
        }>;
    }>;
    'uc-352ble': Readonly<{
        model: "uc-352ble";
        metric: "weight";
        profile: Readonly<{
            id: string;
            service: string;
            characteristic: string;
            delivery: "indicate";
            decode: typeof import("../../local/standard/medical.js").decodeWeight;
            feature: Readonly<{
                characteristic: string;
                decode: typeof import("../../local/standard/medical.js").decodeWeightFeatures;
            }>;
        }>;
    }>;
    'ut-201ble-a': Readonly<{
        model: "ut-201ble-a";
        metric: "temperature";
        profile: Readonly<{
            id: string;
            service: string;
            characteristic: string;
            delivery: "indicate";
            decode: typeof import("../../local/standard/thermometer.js").decodeTemperature;
        }>;
    }>;
}>[M];
/** Independent selected-model measurement acquisition over browser BLE or an explicitly initialized Capacitor/host facade.
 * Reads mandatory BP/weight feature values,then subscribes to final measurement indications only. No history query,time write or measurement-start command.
 * Delivery retains owned raw bytes and native SIG numbers/units/device-local time;all deadlines,ownership and backpressure use the shared standard BLE session.
 */
export declare function connectAndMedical<const M extends AndMedicalModel>(model: M, options: AndMedicalOptions<M>): Promise<AndMedicalConnection<M>>;
