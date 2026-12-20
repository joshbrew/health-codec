import type { PhilipsHumidifierV3, PhilipsTaggedReportSettings } from "./report-types.js";
/** F0V6 native tag facts. Read-only decoding;these are reported configuration,never setters or measured therapy. */
export declare const philipsReportSettingCodes: Readonly<{
    readonly mode: 0;
    readonly opaqueOptions: 1;
    readonly cpapPressure: 10;
    readonly cpapCheckPressure: 12;
    readonly autoCpapPressure: 13;
    readonly bilevelPressure: 14;
    readonly autoBilevelPressure: 15;
    readonly autoTrial: 16;
    readonly ezStart: 42;
    readonly rampType: 43;
    readonly rampTime: 44;
    readonly rampPressure: 45;
    readonly flexMode: 46;
    readonly flexLock: 47;
    readonly flexLevel: 48;
    readonly humidifier: 53;
    readonly maskResistanceLock: 54;
    readonly maskResistance: 56;
    readonly tubingLock: 57;
    readonly tubing: 59;
    readonly optionalScreens: 60;
    readonly autoOn: 62;
    readonly autoOff: 63;
    readonly alternateTubing: 64;
    readonly autoCpapEzStart: 66;
    readonly opaque43: 67;
    readonly opaque44: 68;
    readonly humidifierTargetTime: 69;
    readonly newerTubing: 70;
    readonly opaque48: 72;
    readonly patientControlsAccess: 74;
    readonly patientDataAccess: 75;
}>;
/** Shared by settings/mask-on/humidifier-change records. Preserve independent levels,unknown modes and reserved bits. */
export declare function reportHumidifier(raw: Uint8Array): PhilipsHumidifierV3;
/** Internal nested TLV reader. Global per-chunk budget,strict tails,no duplicate collapse or reference heuristics/defaults. */
export declare function reportSettings(raw: Uint8Array, budget: {
    remaining: number;
}): PhilipsTaggedReportSettings;
