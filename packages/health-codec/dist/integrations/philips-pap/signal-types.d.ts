import type { SourceIdentity } from "../../core/index.js";
import type { PhilipsPrs1Selector, PhilipsPrs1DeviceOptions, PhilipsPrs1Reading, PhilipsPrs1Metadata, PhilipsPrs1IntervalSignal } from "./types.js";
import type { philipsSignalProfiles } from "./signals.js";
export type PhilipsSignalKind = "waveform" | "oximetry";
export type PhilipsSignalProfile = keyof typeof philipsSignalProfiles;
export type PhilipsSignalPins<K extends PhilipsSignalKind, P extends PhilipsSignalProfile, S extends PhilipsPrs1Selector = {}> = S & {
    readonly headerType: 1;
    readonly extension: K extends "waveform" ? 5 : 6;
    readonly family: (typeof philipsSignalProfiles)[P]["family"];
    readonly familyVersion: (typeof philipsSignalProfiles)[P]["familyVersion"];
};
export interface PhilipsSignalLimits {
    /** Total digital samples per chunk,default/hard65535. Checked before any sample allocations. */
    readonly maxSamples?: number;
    /** Derived arrays only,default1MiB,hard8MiB. Original chunk bytes and JS metadata/wire overhead are separate. */
    readonly maxDecodedBytes?: number;
}
export interface PhilipsSignalDeviceOptions<Input = undefined, S extends PhilipsPrs1Selector = {}> extends PhilipsPrs1DeviceOptions<Input, S>, PhilipsSignalLimits {
}
export interface PhilipsSignalCoverage {
    readonly payloadBytes: number;
    readonly bytesPerInterval: number;
    readonly declaredIntervals: number;
    readonly expectedPayloadBytes: number;
    readonly completeIntervals: number;
    readonly partialIntervalBytes: number;
    readonly whollyAbsentIntervals: number;
    readonly state: "complete" | "short";
    /** Declaration only;no last-sample end time or repaired/stretched recording duration. */
    readonly nominalDurationSeconds: number;
    readonly decodedArrayBytes: number;
}
export interface PhilipsSignalSeries<R extends "flow" | "maskPressure" | "pulse" | "oxygenSaturation", D extends Int8Array | Uint8Array, U extends string> {
    readonly role: R;
    readonly channelIndex: number;
    readonly descriptor: PhilipsPrs1IntervalSignal;
    readonly digital: D;
    /** Calibrated values;oximetry 254/255 become NaN at the same index,not dropped or clamped. */
    readonly values: Float64Array;
    readonly unit: U;
    readonly gain: number;
    readonly offset: 0;
    /** Oximetry only:1=value<254,0=missing marker. Not physiological/clinical validity. */
    readonly present: R extends "pulse" | "oxygenSaturation" ? Uint8Array : null;
    /** SpO2 only:1 when a present native value exceeds100%;retained,not repaired. */
    readonly outsideExpectedRange: R extends "oxygenSaturation" ? Uint8Array : null;
    readonly timing: {
        readonly basis: "header-interval-declaration";
        /** Original unsigned native timestamp word;no UNIX/UTC/timezone authentication. */
        readonly originRawSeconds: number;
        readonly intervalSeconds: number;
        readonly samplesPerInterval: number;
        readonly nominalSampleRateHz: number;
        readonly nominalSecondsPerSample: number;
        readonly observedSamples: number;
        readonly declaredSamples: number;
        readonly verifiedElapsedSeconds: null;
    };
    /** Native payload geometry. A short final interval can give channels different observed lengths. */
    readonly layout: {
        readonly bytesPerInterval: number;
        readonly offsetInInterval: number;
        readonly bytesPerChannelInterval: number;
    };
}
export type PhilipsFlowSeries = PhilipsSignalSeries<"flow", Int8Array, "L/min">;
export type PhilipsPressureSeries = PhilipsSignalSeries<"maskPressure", Uint8Array, "cmH2O">;
export type PhilipsPulseSeries = PhilipsSignalSeries<"pulse", Uint8Array, "bpm">;
export type PhilipsOxygenSeries = PhilipsSignalSeries<"oxygenSaturation", Uint8Array, "%">;
export type PhilipsSignalBatch<K extends PhilipsSignalKind = PhilipsSignalKind, P extends PhilipsSignalProfile = PhilipsSignalProfile> = {
    readonly kind: "philips-prs1-signals";
    /** Explicit source-format profile,not a model/serial or verified firmware label. */
    readonly profile: P;
    readonly coverage: PhilipsSignalCoverage;
} & (K extends "waveform" ? {
    readonly format: "waveform";
    readonly channels: {
        readonly flow: PhilipsFlowSeries;
        readonly maskPressure: PhilipsPressureSeries | null;
    };
} : {
    readonly format: "oximetry";
    readonly channels: {
        readonly pulse: PhilipsPulseSeries;
        readonly oxygenSaturation: PhilipsOxygenSeries;
    };
});
export interface PhilipsSignalReading<K extends PhilipsSignalKind = PhilipsSignalKind, P extends PhilipsSignalProfile = PhilipsSignalProfile, S extends PhilipsPrs1Selector = {}> extends PhilipsPrs1Reading<PhilipsSignalPins<K, P, S>> {
    readonly source: Readonly<SourceIdentity>;
    readonly signals: PhilipsSignalBatch<K, P> | null;
}
export interface PhilipsSignalConnection<K extends PhilipsSignalKind = PhilipsSignalKind, P extends PhilipsSignalProfile = PhilipsSignalProfile, S extends PhilipsPrs1Selector = {}> {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): PhilipsPrs1Metadata<PhilipsSignalPins<K, P, S>>;
    read(): Promise<PhilipsSignalReading<K, P, S>>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
