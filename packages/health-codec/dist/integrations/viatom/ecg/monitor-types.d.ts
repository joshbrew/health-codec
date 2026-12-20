import type { ViatomDeltaBlock } from "./delta.js";
export type ViatomMonitorFamily = "er3" | "lepod";
export type ViatomMonitorCalibration = "native-counts" | "documented-0.00244" | "sdk-0.00244140625";
export interface ViatomMonitorDecodeOptions<F extends ViatomMonitorFamily = ViatomMonitorFamily> {
    /** Defaultpreserve;reading status does not require choosing/allocating a waveform decoder. */
    readonly wave?: "preserve" | ({
        readonly codec: "delta8-mask16-v1";
        /** Default4096,max65536 complete frames. */
        readonly maxFrames?: number;
        /** Defaultnative-counts. Explicit voltage conversion applies only to known ECG lanes,not auxiliary/unknown-unit inputs. */
        readonly calibration?: ViatomMonitorCalibration;
    } & (F extends "lepod" ? {
        /** Exact high nibble from an independently reviewed firmware contract. No default is asserted. */ readonly expectedCompressionType: number;
    } : {
        readonly expectedCompressionType?: never;
    }));
}
export interface ViatomMonitorCalendar {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    readonly interpretation: "device-local-unvalidated";
}
export interface ViatomMonitorParameters {
    readonly heartRate: number;
    readonly pulseRate: number;
    readonly oxygenSaturation: number;
    readonly temperatureRaw: number;
    readonly temperatureCelsius: number;
    readonly perfusionIndexRaw: number;
    readonly perfusionIndexPercent: number;
    readonly respiratoryRate: number;
    readonly batteryState: number;
    readonly batteryPercent: number;
    readonly ecgLeadInserted: boolean;
    readonly oxygenStatus: number;
    readonly temperatureInserted: boolean;
    /** Family-specific native numeric state;never normalized to the other family's meanings. */
    readonly measurementStatus: number;
    readonly recordTimeSecondsRaw: number;
    readonly startCalendar: ViatomMonitorCalendar;
    readonly leadType: number;
    readonly leadOff: Readonly<Record<"RA" | "RL" | "LA" | "LL" | "V1" | "V2" | "V3" | "V4" | "V5" | "V6", boolean | null>>;
    readonly ecgRFlag: boolean | null;
    readonly oxygenRFlag: boolean | null;
    /** Unedited full parameter block,including every reserved/native flag. */
    readonly raw: Uint8Array;
}
export interface ViatomEr3Parameters extends ViatomMonitorParameters {
    readonly leadOff: ViatomMonitorParameters["leadOff"] & {
        readonly RA: null;
        readonly RL: null;
    };
    readonly ecgRFlag: null;
    readonly oxygenRFlag: null;
    readonly flags10: number;
    readonly flags11: number;
    readonly leadOffByte40: number;
    /** Exact15 bytes;no identifier trimming or guessed charset conversion. */
    readonly leadSerialBytes: Uint8Array;
}
export interface ViatomLepodParameters extends ViatomMonitorParameters {
    readonly leadOff: Readonly<Record<keyof ViatomMonitorParameters["leadOff"], boolean>>;
    readonly ecgRFlag: boolean;
    readonly oxygenRFlag: boolean;
    readonly leadOffBytes22To23: Uint8Array;
    readonly ecgFlags26: number;
    readonly oxygenFlags33: number;
}
export interface ViatomMonitorDecodedWave extends ViatomDeltaBlock {
    readonly channelLabels: readonly string[];
    readonly calibration: ViatomMonitorCalibration;
    /** Per native lane. Null for respiratory/unknown unit;no ECG gain is applied there. */
    readonly channelMillivoltsPerCount: readonly (number | null)[];
    /** Null under native-counts. Otherwise NaN for unavailable counts OR lanes lacking a voltage scale. */
    readonly millivolts: Float64Array | null;
}
export interface ViatomMonitorWave {
    readonly firstIndexRaw: number;
    /** Uninterpreted native u16 length word;not claimed to equal bytes or decoded sample frames. */
    readonly declaredLengthRaw: number;
    /** Four predictors for leadType1..7,eight for0;null for an unknown lead type. Not12 rendered/derived leads. */
    readonly predictorChannels: 4 | 8 | null;
    readonly samplingRateCode: number | null;
    readonly compressionType: number | null;
    /** Source guide's nominal rate,not a mapping of an unknown Lepod nibble or measured clock. */
    readonly documentedNominalRateHz: 250;
    readonly compressed: Uint8Array;
    readonly raw: Uint8Array;
    /** Null unless wave decoding was explicitly selected and its policy validated. */
    readonly decoded: ViatomMonitorDecodedWave | null;
}
export type ViatomMonitorLive<F extends ViatomMonitorFamily = ViatomMonitorFamily> = F extends ViatomMonitorFamily ? {
    readonly family: F;
    readonly profile: F extends "er3" ? "er3-48byte-parameters-v1" : "lepod-40byte-parameters-v1";
    readonly parameters: F extends "er3" ? ViatomEr3Parameters : ViatomLepodParameters;
    readonly wave: ViatomMonitorWave;
    readonly raw: Uint8Array;
} : never;
