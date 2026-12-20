import type { PhilipsAsvReportProfile, PhilipsAsvFixedSettings, PhilipsAsvTaggedSettings, PhilipsAsvTaggedAlarms } from "./asv-report-types.js";
export declare function asvFixedSettings<P extends Exclude<PhilipsAsvReportProfile, "f5v3">>(profile: P, raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsAsvFixedSettings<P>;
/** Only active F5V3 source tags. F0V6 codes with different semantics never pass through its decoder. */
export declare const philipsAsvSettingCodes: Readonly<{
    readonly mode: 0;
    readonly opaqueOptions: 1;
    readonly pressure: 10;
    readonly backup: 20;
    readonly rampType: 43;
    readonly rampTime: 44;
    readonly rampPressure: 45;
    readonly flex: 46;
    readonly opaqueFlexLock: 47;
    readonly humidifier: 53;
    readonly maskResistanceLock: 54;
    readonly maskResistance: 56;
    readonly opaque39: 57;
    readonly tubing: 59;
    readonly optionalScreens: 60;
    readonly autoOn: 61;
}>;
export declare function asvTaggedSettings(raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsAsvTaggedSettings;
export declare function asvTaggedAlarms(raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsAsvTaggedAlarms;
