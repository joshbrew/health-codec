import type { IntellivueDecimal } from "./types.js";
/** Interpret the native 8-bit exponent/24-bit mantissa without normalizing away precision or special states. */
export declare function decodeIntellivueFloat(rawWord: number): Readonly<IntellivueDecimal>;
/** All native quality bits preserved;protocolValid is not a clinical validity decision. */
export declare function decodeIntellivueMeasurementState(raw: number): Readonly<{
    raw: number;
    protocolValid: boolean;
    invalid: boolean;
    questionable: boolean;
    unavailable: boolean;
    calibrationOngoing: boolean;
    testData: boolean;
    demoData: boolean;
    validatedData: boolean;
    earlyIndication: boolean;
    measurementOngoing: boolean;
    inAlarm: boolean;
    alarmInhibited: boolean;
    unknownBits: number;
}>;
