import { type Decimal16, type DeviceDateTime } from './values.js';
export interface GlucoseReading {
    readonly kind: 'glucose';
    readonly flags: number;
    readonly receivedTimeMs: number;
    readonly sequenceNumber: number;
    readonly baseTime: DeviceDateTime;
    readonly timeOffsetMinutes?: number;
    /** Native SFLOAT base units from GLS1.0.1, never relabelled as clinical display units. */
    readonly concentration?: Decimal16;
    readonly unit: 'kg/L' | 'mol/L';
    readonly sampleType?: number;
    readonly sampleLocation?: number;
    readonly sensorStatus?: number;
    readonly contextFollows: boolean;
    /** Future trailing bytes are retained; unknown RFU flags/status/nibbles do not erase known fields. */
    readonly extensions: Uint8Array;
}
/** Glucose Service1.0.1 base units take precedence over inconsistent display-unit wording in GSS flag descriptions. */
export declare function decodeGlucose(data: DataView, receivedTimeMs?: number): GlucoseReading;
export interface GlucoseContextReading {
    readonly kind: 'glucose-context';
    readonly flags: number;
    readonly receivedTimeMs: number;
    readonly sequenceNumber: number;
    readonly extendedFlags?: number;
    readonly carbohydrate?: {
        readonly id: number;
        readonly quantity: Decimal16;
        readonly unit: 'kg';
    };
    readonly meal?: number;
    readonly tester?: number;
    readonly health?: number;
    readonly exercise?: {
        readonly seconds: number;
        readonly intensityPercent: number;
    };
    readonly medication?: {
        readonly id: number;
        readonly quantity: Decimal16;
        readonly unit: 'kg' | 'L';
    };
    readonly hba1cPercent?: Decimal16;
    readonly extensions: Uint8Array;
}
/** Context remains a separate sequence-linked record. No cross-user/device merge or implicit mmol/L/mg/dL conversion. */
export declare function decodeGlucoseContext(data: DataView, receivedTimeMs?: number): GlucoseContextReading;
export interface GlucoseFeatures {
    readonly kind: 'glucose';
    readonly supported: number;
}
export declare function decodeGlucoseFeatures(data: DataView): GlucoseFeatures;
/** Bluetooth E2E CRC: reflected0x1021/0x8408,seed0xffff,no final XOR,little-endian wire. GSS sample3e010203040506070809 =>0x2f01. */
export declare function bluetoothE2eCrc(data: DataView): number;
export interface CgmFeatures {
    readonly kind: 'cgm';
    readonly supported: number;
    readonly sampleType: number;
    readonly sampleLocation: number;
    readonly crcSupported: boolean;
    readonly crcRaw: number;
}
/** Feature has an always-present CRC slot; validate it only when E2E support is advertised. */
export declare function decodeCgmFeatures(data: DataView): CgmFeatures;
export interface CgmRecord {
    readonly size: number;
    readonly flags: number;
    readonly concentration: Decimal16;
    readonly unit: 'mg/dL';
    readonly timeOffsetMinutes: number;
    readonly status?: number;
    readonly calibrationTemperatureStatus?: number;
    readonly warningStatus?: number;
    readonly trend?: Decimal16;
    readonly trendUnit: 'mg/dL/min';
    readonly qualityPercent?: Decimal16;
    readonly crcRaw?: number;
    readonly extensions: Uint8Array;
}
export interface CgmReading {
    readonly kind: 'cgm';
    readonly receivedTimeMs: number;
    readonly records: readonly CgmRecord[];
}
/** Decode every size-delimited record atomically. Features must be read first; CRC policy is never guessed from remaining length. */
export declare function decodeCgm(data: DataView, features: CgmFeatures, receivedTimeMs?: number): CgmReading;
export interface CgmSessionStart {
    readonly deviceTime: DeviceDateTime;
    readonly timezoneQuarterHours: number | null;
    readonly timezoneRaw: number;
    readonly daylightOffsetRaw: number;
}
/** Device calendar and signed quarter-hour timezone; unknown-128 remains null. No inferred UTC clock or absent DST rule. */
export declare function decodeCgmSessionStart(data: DataView, features: CgmFeatures): CgmSessionStart;
export declare function decodeCgmStatus(data: DataView, features: CgmFeatures): {
    timeOffsetMinutes: number;
    status: number;
    calibrationTemperatureStatus: number;
    warningStatus: number;
};
export declare function decodeCgmRunTime(data: DataView, features: CgmFeatures): {
    minutes: number;
};
