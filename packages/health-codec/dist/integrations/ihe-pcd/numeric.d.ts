import { type PcdTimestamp, type PcdRational, type PcdWaveformClock, type PcdReport, type PcdWaveform } from "./types.js";
export declare function pcdRational(numerator: bigint, denominator?: bigint): PcdRational;
export declare const decimalRational: (s: string) => PcdRational;
/** HL7 DTM partial precision stays partial. -0000 means UTC known/local offset unknown per DEV TF10 C.4;no JS Date rounding of fractional seconds. Leap-second lexemes are explicitly unsupported. */
export declare function pcdTimestamp(raw: string): PcdTimestamp;
/** Explicit raw count conversion. Safe Float64 rejects rounding;bigint preserves counts wider than64 bits. Technical sentinels stay counts unless maskTechnical is explicitly requested. */
export declare function pcdWaveformSamples(wave: PcdWaveform, options?: {
    readonly format?: "float64";
    readonly maskTechnical?: boolean;
}): Float64Array;
export declare function pcdWaveformSamples(wave: PcdWaveform, options: {
    readonly format: "bigint";
    readonly maskTechnical?: false;
}): readonly bigint[];
/** Resolve only audited UCUM time/rate forms or explicitly known MDC per-second code. Scaled amplitude UCUM and device clock epochs remain native metadata. */
export declare function pcdWaveformClock(report: PcdReport, wave: PcdWaveform): PcdWaveformClock;
