import { decodeBloodPressure, decodeCuffPressure, decodeWeight, decodeOximetrySpot, decodeOximetryContinuous, decodeBloodPressureFeatures, decodeWeightFeatures, decodeOximetryFeatures } from './medical.js';
import { type FitnessMachineKind, type FitnessWireLayout } from './fitness.js';
import type { BloodPressureReading, CuffPressureReading, WeightReading, OximetrySpotReading, OximetryContinuousReading, BloodPressureFeatures, WeightFeatures, OximetryFeatures } from './medical.js';
import type { FitnessMachineReading, FitnessMachineFeatures } from './fitness.js';
import { decodeCyclingPower, decodeCyclingSpeedCadence, decodeRunningSpeedCadence, decodeCyclingPowerFeatures, decodeCyclingSpeedCadenceFeatures, decodeRunningSpeedCadenceFeatures } from './sports.js';
import type { CyclingPowerReading, CyclingSpeedCadenceReading, RunningSpeedCadenceReading, SportsFeatures } from './sports.js';
import type { BodyCompositionReading, BodyCompositionFeatures, BodyCompositionLayout } from './composition.js';
import { decodeTemperature } from './thermometer.js';
import type { TemperatureReading } from './thermometer.js';
import { decodeGlucose, decodeGlucoseContext, decodeGlucoseFeatures, decodeCgmFeatures } from './glucose.js';
import type { GlucoseReading, GlucoseContextReading, GlucoseFeatures, CgmReading, CgmFeatures } from './glucose.js';
export type StandardBleValue = BloodPressureReading | CuffPressureReading | WeightReading | OximetrySpotReading | OximetryContinuousReading | FitnessMachineReading | CyclingPowerReading | CyclingSpeedCadenceReading | RunningSpeedCadenceReading | BodyCompositionReading | TemperatureReading | GlucoseReading | GlucoseContextReading | CgmReading;
export type StandardBleFeatures = BloodPressureFeatures | WeightFeatures | OximetryFeatures | FitnessMachineFeatures | SportsFeatures | BodyCompositionFeatures | GlucoseFeatures | CgmFeatures;
export interface StandardBleProfile<T extends StandardBleValue = StandardBleValue> {
    readonly id: string;
    readonly service: string;
    readonly characteristic: string;
    readonly delivery: 'notify' | 'indicate';
    readonly decode: (data: DataView, receivedTimeMs?: number, features?: StandardBleFeatures) => T;
    readonly feature?: {
        readonly characteristic: string;
        readonly decode: (data: DataView) => StandardBleFeatures;
    };
    /** Only the read-only Report Records/Report Count subset is exposed through the shared connection. */
    readonly recordAccess?: string;
}
export declare const standardBleProfiles: Readonly<{
    bloodPressure: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "indicate";
        decode: typeof decodeBloodPressure;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeBloodPressureFeatures;
        }>;
    }>;
    cuffPressure: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeCuffPressure;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeBloodPressureFeatures;
        }>;
    }>;
    weight: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "indicate";
        decode: typeof decodeWeight;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeWeightFeatures;
        }>;
    }>;
    oximetrySpot: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "indicate";
        decode: typeof decodeOximetrySpot;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeOximetryFeatures;
        }>;
    }>;
    oximetryContinuous: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeOximetryContinuous;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeOximetryFeatures;
        }>;
    }>;
}>;
/** Additional mainstay profiles, separate from the original lab's fixed profile set. No fitness-machine control is implied. */
export declare const standardSensorProfiles: Readonly<{
    cyclingPower: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeCyclingPower;
        feature: {
            characteristic: string;
            decode: typeof decodeCyclingPowerFeatures;
        };
    }>;
    cyclingSpeedCadence: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeCyclingSpeedCadence;
        feature: {
            characteristic: string;
            decode: typeof decodeCyclingSpeedCadenceFeatures;
        };
    }>;
    runningSpeedCadence: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeRunningSpeedCadence;
        feature: {
            characteristic: string;
            decode: typeof decodeRunningSpeedCadenceFeatures;
        };
    }>;
    temperature: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "indicate";
        decode: typeof decodeTemperature;
    }>;
    intermediateTemperature: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeTemperature;
    }>;
    glucose: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeGlucose;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeGlucoseFeatures;
        }>;
        recordAccess: string;
    }>;
    glucoseContext: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: typeof decodeGlucoseContext;
        feature: Readonly<{
            characteristic: string;
            decode: typeof decodeGlucoseFeatures;
        }>;
        recordAccess: string;
    }>;
    cgm: Readonly<{
        id: string;
        service: string;
        characteristic: string;
        delivery: "notify";
        decode: (data: DataView, time?: number, features?: StandardBleFeatures) => CgmReading;
        feature: {
            characteristic: string;
            decode: typeof decodeCgmFeatures;
        };
        recordAccess: string;
    }>;
}>;
/** Impedance scale is explicit because the dated GSS numeric/text table conflicts. Omit to preserve raw with null interpreted impedance. */
export declare function createBodyCompositionProfile(layout?: BodyCompositionLayout): StandardBleProfile<BodyCompositionReading>;
export declare function createFitnessMachineProfile(machine: FitnessMachineKind, layout: FitnessWireLayout): StandardBleProfile<FitnessMachineReading>;
