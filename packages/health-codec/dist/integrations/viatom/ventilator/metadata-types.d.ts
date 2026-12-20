import type { ViatomSdkText, ViatomSdkInfo38 } from "../sdk-info.js";
/** Source-family metadata text; raw bytes remain authoritative. */
export interface ViatomVentilatorText extends ViatomSdkText {
}
/** Shared audited SDK38 INFO layout. */
export interface ViatomVentilatorInfo extends ViatomSdkInfo38 {
}
export interface ViatomVentilatorVersionInfo {
    readonly kind: "version-info";
    readonly raw: Uint8Array;
    readonly hardwareVersion: ViatomVentilatorText;
    readonly softwareVersion: string;
    readonly bootloaderVersion: string;
    readonly bluetoothVersion: string;
    readonly algorithmVersion: string;
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorSystemSetting {
    readonly kind: "system-setting";
    readonly raw: Uint8Array;
    readonly pressureUnitRaw: number;
    /** Unknown units stay null;this is a settings snapshot,not an automatic relabeling of telemetry. */ readonly pressureUnit: "cmH2O" | "hPa" | null;
    /** Documented 0 English, 1 Chinese; unknown values preserved. */
    readonly languageRaw: number;
    /** Source percentage, advertised 5..100; no clamping/validity inference. */
    readonly brightnessRaw: number;
    /** Seconds; documented 0 always on, 30/60/90/120. */
    readonly autoOffSecondsRaw: number;
    /** Raw replacement reminders: documented 0 off, 1..12; no calendar interval invented. */
    readonly replacements: {
        readonly filter: number;
        readonly mask: number;
        readonly tube: number;
        readonly tank: number;
    };
    /** Source percentage, advertised 0..100 in steps of 5. */
    readonly volumeRaw: number;
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorMeasureSetting {
    readonly kind: "measure-setting";
    readonly raw: Uint8Array;
    /** Documented 0 off, 1..5, 255 auto; retained as an unsigned byte. */
    readonly humidificationRaw: number;
    /** EPR plus the additional IPR byte omitted by the README. */
    readonly pressureReduce: {
        readonly eprRaw: number;
        readonly iprRaw: number;
    };
    /** Bit0 start, bit1 end; other bits retained separately. */
    readonly autoSwitchRaw: number;
    readonly autoStart: boolean;
    readonly autoEnd: boolean;
    readonly unknownAutoSwitchBitsRaw: number;
    readonly preHeatRaw: number;
    /** Source true only for exactly 1. */
    readonly preHeat: boolean;
    readonly rampPressureRaw: number;
    readonly rampPressure: number;
    readonly sdkRampPressure: number;
    /** Source minutes, documented 255 auto; auto sentinel is not converted into a duration. */
    readonly rampTimeMinutesRaw: number;
    readonly tubeTypeRaw: number;
    readonly maskTypeRaw: number;
    /** Additional source mask pressure byte; exact /10 and SDK-f32 views, unit from explicit system snapshot. */
    readonly maskPressureRaw: number;
    readonly maskPressure: number;
    readonly sdkMaskPressure: number;
    readonly pressureUnit: "device-setting-required";
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorVentilationValues {
    /** Pressure fields are source byte/10, with device-selected unit; advertised ranges do not clamp data. */
    readonly cpapPressure: number;
    readonly apapPressureMax: number;
    readonly apapPressureMin: number;
    readonly pressureInhale: number;
    readonly pressureExhale: number;
    /** Seconds, source byte/10. */
    readonly inhaleDuration: number;
    /** Source breaths/minute. */
    readonly respiratoryRate: number;
    /** Complete unsigned LE16 milliseconds, not byte-sized or scaled. */
    readonly pressureRaiseDurationMs: number;
    readonly inhaleSensitive: number;
    readonly exhaleSensitive: number;
    /** Seconds, byte/10; parsed on wire but omitted by this SDK's ordinary VentilationSetting DTO. */ readonly inhaleDurationMax: number;
    readonly inhaleDurationMin: number;
}
export interface ViatomVentilatorVentilationSetting {
    readonly kind: "ventilation-setting";
    readonly raw: Uint8Array;
    readonly ventilationModeRaw: number;
    /** Complete14-byte native prefix,not the source handler's insufficient10-byte admission guard. */ readonly prefixRaw: Uint8Array;
    readonly values: ViatomVentilatorVentilationValues;
    /** Separate source float32 projections for scaled fields; raw prefix remains authoritative. */
    readonly sdkValues: ViatomVentilatorVentilationValues;
    readonly pressureUnit: "device-setting-required";
    readonly extensions: Uint8Array;
}
export interface ViatomVentilatorWarningSetting {
    readonly kind: "warning-setting";
    readonly raw: Uint8Array;
    readonly leakSecondsRaw: number;
    /** Unscaled source L/min threshold. */
    readonly minuteVentilationLowRaw: number;
    /** Complete unsigned LE16 mL threshold. */
    readonly tidalVolumeLowRaw: number;
    readonly respiratoryRateHighRaw: number;
    readonly respiratoryRateLowRaw: number;
    readonly oxygenSaturationLowRaw: number;
    readonly heartRateHighRaw: number;
    readonly heartRateLowRaw: number;
    readonly apneaSecondsRaw: number;
    readonly extensions: Uint8Array;
}
export type ViatomVentilatorMetadataData = ViatomVentilatorInfo | ViatomVentilatorVersionInfo | ViatomVentilatorSystemSetting | ViatomVentilatorMeasureSetting | ViatomVentilatorVentilationSetting | ViatomVentilatorWarningSetting;
export interface ViatomVentilatorQueryData {
    readonly "rt-param": import("./types.js").ViatomVentilatorParameters;
    readonly "rt-state": import("./types.js").ViatomVentilatorState;
    readonly info: ViatomVentilatorInfo;
    readonly "version-info": ViatomVentilatorVersionInfo;
    readonly "system-setting": ViatomVentilatorSystemSetting;
    readonly "measure-setting": ViatomVentilatorMeasureSetting;
    readonly "ventilation-setting": ViatomVentilatorVentilationSetting;
    readonly "warning-setting": ViatomVentilatorWarningSetting;
}
