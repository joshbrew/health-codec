import { type StandardMeasurement, type DeviceDateTime, type Decimal16 } from './values.js';
export interface Decimal32 {
    readonly raw: number;
    readonly value: number | null;
    readonly status: Decimal16['status'];
}
/** IEEE11073 medfloat32 (signed24-bit mantissa and signed8-bit base10 exponent), not IEEE754 float32. */
export declare function decodeMedFloat32(raw: number): Decimal32;
export interface TemperatureReading extends StandardMeasurement {
    readonly kind: 'temperature';
    readonly temperature: Decimal32;
    readonly unit: 'degC' | 'degF';
    readonly deviceTime?: DeviceDateTime;
    readonly temperatureType?: number;
}
/** Final or intermediate Health Thermometer measurement. Device calendar/type and unavailable/special values remain distinct from zero. */
export declare function decodeTemperature(data: DataView, receivedTimeMs?: number): TemperatureReading;
