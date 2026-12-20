/** Exact wire representation accompanies JSON-safe interpreted values. */
export interface Decimal16 {
    readonly raw: number;
    readonly value: number | null;
    readonly status: 'valid' | 'nan' | 'not-at-resolution' | 'positive-infinity' | 'negative-infinity' | 'reserved';
}
export interface Quantity {
    readonly raw: number;
    readonly value: number | null;
    readonly unit: string;
    readonly status: 'valid' | 'unavailable';
}
export interface DeviceDateTime {
    /** Device wall-clock components. Zero year/month/day means unknown; no timezone is supplied. */
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hours: number;
    readonly minutes: number;
    readonly seconds: number;
    readonly clock: 'device-local-unspecified';
}
export interface StandardMeasurement {
    readonly kind: string;
    readonly flags: number;
    /** Host Unix-ms receipt time, never substituted for device acquisition time. */
    readonly receivedTimeMs: number;
}
export declare function decodeSfloat16(raw: number): Decimal16;
/** A GATT attribute cannot exceed 512 octets. No input buffer is retained. */
export declare class Reader {
    readonly data: DataView;
    offset: number;
    constructor(data: DataView);
    take(bytes: number): number;
    u8(): number;
    u16(): number;
    i16(): number;
    u24(): number;
    u32(): number;
    sf(): Decimal16;
    end(): void;
    date(): DeviceDateTime;
}
export declare function receipt(value: number): number;
export declare function flagsKnown(flags: number, mask: number): void;
export declare function quantity(raw: number, scale: number, unit: string, unavailable?: number): Quantity;
