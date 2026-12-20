import type { PhilipsVentilatorHumidifier3, PhilipsVentilatorFixedSettings, PhilipsVentilatorTaggedSettings, PhilipsVentilatorTaggedAlarms } from "./ventilator-report-types.js";
export declare function ventilatorHumidifier3(raw: Uint8Array): PhilipsVentilatorHumidifier3;
export declare function ventilatorFixedSettings<P extends "f3v0" | "f3v3">(profile: P, raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsVentilatorFixedSettings<P>;
/** Active F3V6 tag facts only;conflicting ASV/F0 tag meanings are not reused. */
export declare const philipsVentilatorSettingCodes: Readonly<{
    readonly mode: 0;
    readonly modifier: 1;
    readonly opaqueOptions: 2;
    readonly cpapPressure: 3;
    readonly epapPressure: 4;
    readonly ipapPressure: 7;
    readonly ipapMinimum: 8;
    readonly ipapMaximum: 9;
    readonly tidalVolume: 25;
    readonly backup: 30;
    readonly rampTime: 44;
    readonly rampPressure: 45;
    readonly flexLevel: 46;
    readonly flexLock: 47;
    readonly humidifier: 53;
    readonly maskResistanceLock: 54;
    readonly maskResistance: 56;
    readonly tubingLock: 57;
    readonly tubing: 59;
    readonly optionalScreens: 60;
}>;
export declare function ventilatorTaggedSettings(raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsVentilatorTaggedSettings;
export declare function ventilatorTaggedAlarms(raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsVentilatorTaggedAlarms;
