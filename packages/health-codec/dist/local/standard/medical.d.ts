import { type Decimal16, type DeviceDateTime, type Quantity, type StandardMeasurement } from './values.js';
export interface BloodPressureReading extends StandardMeasurement {
    readonly kind: 'blood-pressure';
    readonly unit: 'mmHg' | 'kPa';
    readonly systolic: Decimal16;
    readonly diastolic: Decimal16;
    readonly meanArterial: Decimal16;
    readonly deviceTime?: DeviceDateTime;
    readonly pulseRateBpm?: Decimal16;
    /** Device-local user slot, including 255 (unknown). Never inferred to be a participant ID. */
    readonly deviceUserId?: number;
    readonly measurementStatus?: number;
}
export interface CuffPressureReading extends Omit<BloodPressureReading, 'kind' | 'systolic' | 'diastolic' | 'meanArterial'> {
    readonly kind: 'cuff-pressure';
    readonly cuffPressure: Decimal16;
    /** These wire slots are unused for cuff progress; retained without interpreting as BP. */
    readonly unusedCompoundWords: readonly [number, number];
}
export declare function decodeBloodPressure(data: DataView, receivedTimeMs?: number): BloodPressureReading;
export declare function decodeCuffPressure(data: DataView, receivedTimeMs?: number): CuffPressureReading;
export interface WeightReading extends StandardMeasurement {
    readonly kind: 'weight';
    readonly weight: Quantity;
    readonly deviceTime?: DeviceDateTime;
    readonly deviceUserId?: number;
    readonly bmi?: Quantity;
    readonly height?: Quantity;
}
export declare function decodeWeight(data: DataView, receivedTimeMs?: number): WeightReading;
export interface OximetryPair {
    readonly spo2Percent: Decimal16;
    readonly pulseRateBpm: Decimal16;
}
interface OximetryCommon extends StandardMeasurement {
    readonly normal: OximetryPair;
    readonly measurementStatus?: number;
    readonly deviceSensorStatus?: number;
    readonly pulseAmplitudeIndexPercent?: Decimal16;
}
export interface OximetrySpotReading extends OximetryCommon {
    readonly kind: 'oximetry-spot';
    readonly deviceTime?: DeviceDateTime;
    readonly deviceClockNotSet: boolean;
}
export interface OximetryContinuousReading extends OximetryCommon {
    readonly kind: 'oximetry-continuous';
    readonly fast?: OximetryPair;
    readonly slow?: OximetryPair;
}
export declare function decodeOximetrySpot(data: DataView, receivedTimeMs?: number): OximetrySpotReading;
export declare function decodeOximetryContinuous(data: DataView, receivedTimeMs?: number): OximetryContinuousReading;
export interface BloodPressureFeatures {
    readonly kind: 'blood-pressure';
    readonly supported: number;
}
export declare function decodeBloodPressureFeatures(data: DataView): BloodPressureFeatures;
export interface WeightFeatures {
    readonly kind: 'weight';
    readonly supported: number;
    readonly weightResolutionCode: number;
    readonly heightResolutionCode: number;
}
export declare function decodeWeightFeatures(data: DataView): WeightFeatures;
export interface OximetryFeatures {
    readonly kind: 'oximetry';
    readonly supported: number;
    readonly measurementStatusSupport?: number;
    readonly deviceSensorStatusSupport?: number;
}
export declare function decodeOximetryFeatures(data: DataView): OximetryFeatures;
export {};
