import { Reader, receipt, flagsKnown, quantity, decodeSfloat16 as decodeWord, type Decimal16, type DeviceDateTime, type Quantity, type StandardMeasurement } from './values.js';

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
function pressure(data: DataView, receivedTimeMs: number, intermediate: boolean): BloodPressureReading | CuffPressureReading {
  const r = new Reader(data), flags = r.u8(); flagsKnown(flags, 31); receipt(receivedTimeMs);
  const first = r.sf(), second = r.u16(), third = r.u16();
  const common = {
    flags, receivedTimeMs, unit: flags & 1 ? 'kPa' as const : 'mmHg' as const,
    ...(flags & 2 ? { deviceTime: r.date() } : {}),
    ...(flags & 4 ? { pulseRateBpm: r.sf() } : {}),
    ...(flags & 8 ? { deviceUserId: r.u8() } : {}),
    ...(flags & 16 ? { measurementStatus: r.u16() } : {})
  };
  r.end();
  return intermediate
    ? { ...common, kind: 'cuff-pressure', cuffPressure: first, unusedCompoundWords: [second, third] }
    : { ...common, kind: 'blood-pressure', systolic: first, diastolic: decodeWord(second), meanArterial: decodeWord(third) };
}
export function decodeBloodPressure(data: DataView, receivedTimeMs = Date.now()): BloodPressureReading { return pressure(data, receivedTimeMs, false) as BloodPressureReading; }
export function decodeCuffPressure(data: DataView, receivedTimeMs = Date.now()): CuffPressureReading { return pressure(data, receivedTimeMs, true) as CuffPressureReading; }

export interface WeightReading extends StandardMeasurement {
  readonly kind: 'weight';
  readonly weight: Quantity;
  readonly deviceTime?: DeviceDateTime;
  readonly deviceUserId?: number;
  readonly bmi?: Quantity;
  readonly height?: Quantity;
}
export function decodeWeight(data: DataView, receivedTimeMs = Date.now()): WeightReading {
  const r = new Reader(data), flags = r.u8(); flagsKnown(flags, 15); receipt(receivedTimeMs);
  const imperial = Boolean(flags & 1), raw = r.u16();
  if (raw === 65535 && flags & 8) throw new RangeError('Unsuccessful weight must not contain BMI/height');
  const result: WeightReading = {
    kind: 'weight', flags, receivedTimeMs, weight: quantity(raw, imperial ? .01 : .005, imperial ? 'lb' : 'kg', 65535),
    ...(flags & 2 ? { deviceTime: r.date() } : {}),
    ...(flags & 4 ? { deviceUserId: r.u8() } : {}),
    ...(flags & 8 ? { bmi: quantity(r.u16(), .1, 'kg/m2'), height: quantity(r.u16(), imperial ? .1 : .001, imperial ? 'in' : 'm') } : {})
  };
  r.end(); return result;
}
export interface OximetryPair { readonly spo2Percent: Decimal16; readonly pulseRateBpm: Decimal16 }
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
const pair = (r: Reader): OximetryPair => ({ spo2Percent: r.sf(), pulseRateBpm: r.sf() });
export function decodeOximetrySpot(data: DataView, receivedTimeMs = Date.now()): OximetrySpotReading {
  const r = new Reader(data), flags = r.u8(); flagsKnown(flags, 31); receipt(receivedTimeMs);
  const result: OximetrySpotReading = {
    kind: 'oximetry-spot', flags, receivedTimeMs, normal: pair(r), deviceClockNotSet: Boolean(flags & 16),
    ...(flags & 1 ? { deviceTime: r.date() } : {}),
    ...(flags & 2 ? { measurementStatus: r.u16() } : {}),
    ...(flags & 4 ? { deviceSensorStatus: r.u24() } : {}),
    ...(flags & 8 ? { pulseAmplitudeIndexPercent: r.sf() } : {})
  };
  r.end(); return result;
}
export function decodeOximetryContinuous(data: DataView, receivedTimeMs = Date.now()): OximetryContinuousReading {
  const r = new Reader(data), flags = r.u8(); flagsKnown(flags, 31); receipt(receivedTimeMs);
  const result: OximetryContinuousReading = {
    kind: 'oximetry-continuous', flags, receivedTimeMs, normal: pair(r),
    ...(flags & 1 ? { fast: pair(r) } : {}), ...(flags & 2 ? { slow: pair(r) } : {}),
    ...(flags & 4 ? { measurementStatus: r.u16() } : {}),
    ...(flags & 8 ? { deviceSensorStatus: r.u24() } : {}),
    ...(flags & 16 ? { pulseAmplitudeIndexPercent: r.sf() } : {})
  };
  r.end(); return result;
}

export interface BloodPressureFeatures { readonly kind: 'blood-pressure'; readonly supported: number }
export function decodeBloodPressureFeatures(data: DataView): BloodPressureFeatures { const r = new Reader(data), supported = r.u16(); r.end(); return { kind: 'blood-pressure', supported }; }
export interface WeightFeatures { readonly kind: 'weight'; readonly supported: number; readonly weightResolutionCode: number; readonly heightResolutionCode: number }
export function decodeWeightFeatures(data: DataView): WeightFeatures {
  const r = new Reader(data), supported = r.u32(); r.end();
  return { kind: 'weight', supported, weightResolutionCode: supported >>> 3 & 15, heightResolutionCode: supported >>> 7 & 7 };
}
export interface OximetryFeatures { readonly kind: 'oximetry'; readonly supported: number; readonly measurementStatusSupport?: number; readonly deviceSensorStatusSupport?: number }
export function decodeOximetryFeatures(data: DataView): OximetryFeatures {
  const r = new Reader(data), supported = r.u16();
  const result: OximetryFeatures = { kind: 'oximetry', supported, ...(supported & 1 ? { measurementStatusSupport: r.u16() } : {}), ...(supported & 2 ? { deviceSensorStatusSupport: r.u24() } : {}) };
  r.end(); return result;
}
