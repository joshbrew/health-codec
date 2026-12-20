import type { NativePrs1Interval } from "./records.js";
import type { PhilipsAsvStatistic } from "./asv-event-types.js";
import type { PhilipsVentilatorPressure } from "./ventilator-report-types.js";
export type PhilipsVentilatorIntervalProfile = "f3v0" | "f3v3";
export type PhilipsVentilatorEventProfile = PhilipsVentilatorIntervalProfile | "f3v6";
/** Native interval aggregates. Counts/alarms have no observed individual onset or duration. */
export interface PhilipsVentilatorIntervalStatistics<P extends PhilipsVentilatorIntervalProfile = PhilipsVentilatorIntervalProfile> {
    readonly kind: "ventilator-interval-statistics";
    readonly ipapAverage: PhilipsVentilatorPressure<P>;
    readonly epapAverage: PhilipsVentilatorPressure<P>;
    readonly derivedPressureSupport: null;
    readonly totalLeak: PhilipsAsvStatistic<"L/min">;
    readonly tidalVolume: PhilipsAsvStatistic<"mL", 10>;
    /** Source calls this FlowRate/PeakFlow but explicitly questions whether it is a point or an index/hour. */
    readonly peakFlowCandidate: {
        readonly digital: number;
        readonly unit: null;
        readonly interpretation: "unresolved";
    };
    readonly patientTriggeredBreaths: PhilipsAsvStatistic<"%">;
    readonly patientTriggeredBreathsOutsideExpectedRange: boolean;
    readonly respiratoryRate: PhilipsAsvStatistic<"breaths/min">;
    readonly unknownByte9: number;
    readonly minuteVentilation: PhilipsAsvStatistic<"L/min">;
    readonly alarms: {
        readonly digital: number;
        readonly apnea: P extends "f3v0" ? boolean : null;
        readonly disconnect: P extends "f3v0" ? boolean : null;
        readonly lowMinuteVentilation: P extends "f3v0" ? boolean : null;
        readonly lowPressure: boolean;
        readonly unknownBits: number;
    };
    readonly counts: {
        readonly hypopnea: number;
        readonly clearAirwayApnea: number;
        readonly obstructiveApnea: number;
        /** F3V0 clear-airway/obstructive labels are marked tentative in the reference;never expanded into timed flags. */
        readonly interpretation: P extends "f3v0" ? "partly-tentative-reference" : "reference-reported";
    };
    readonly reservedByte12: P extends "f3v0" ? number : null;
    readonly unintentionalLeak: P extends "f3v0" ? null : PhilipsAsvStatistic<"L/min">;
}
export interface PhilipsVentilatorIntervalRecord<P extends PhilipsVentilatorIntervalProfile = PhilipsVentilatorIntervalProfile> extends NativePrs1Interval {
    readonly length: 16;
    readonly extension: Uint8Array;
    readonly value: PhilipsVentilatorIntervalStatistics<P>;
    readonly interval: {
        readonly index: number;
        readonly nominalStartSeconds: number;
        readonly nominalEndSeconds: number;
        readonly nominalDurationSeconds: 120;
        readonly finalInChunk: boolean;
        readonly verifiedStartSeconds: null;
        readonly verifiedEndSeconds: null;
        readonly verifiedDurationSeconds: null;
    };
    readonly timing: {
        readonly deltaSeconds: null;
        readonly knownDeltaSumSeconds: null;
        readonly reportRelativeSeconds: null;
        readonly onsetSeconds: null;
        readonly durationSeconds: null;
        readonly onsetBasis: "unresolved";
    };
}
export interface PhilipsVentilatorIntervalTimeline {
    readonly clockId: string;
    readonly clock: "native-chunk-nominal-intervals";
    readonly originRawSeconds: number;
    readonly knownDeltaSumSeconds: null;
    readonly nominalIntervalSeconds: 120;
    readonly declaredIntervals: number;
    readonly observedIntervals: number;
    readonly nominalDurationSeconds: number;
    readonly relativeOffsetsComplete: false;
    readonly timingBarrierIndices: readonly [];
    readonly verifiedSessionDurationSeconds: null;
}
export interface PhilipsVentilatorTimedStatistics {
    readonly kind: "ventilator-statistics";
    readonly unknownByte0: number;
    readonly epapAverage: PhilipsVentilatorPressure<"f3v6">;
    readonly ipapAverage: PhilipsVentilatorPressure<"f3v6">;
    readonly derivedPressureSupport: null;
    readonly totalLeak: PhilipsAsvStatistic<"L/min">;
    readonly respiratoryRate: PhilipsAsvStatistic<"breaths/min">;
    readonly patientTriggeredBreaths: PhilipsAsvStatistic<"%">;
    readonly patientTriggeredBreathsOutsideExpectedRange: boolean;
    readonly minuteVentilation: PhilipsAsvStatistic<"L/min">;
    readonly tidalVolume: PhilipsAsvStatistic<"mL", 10>;
    readonly flowCandidateDigital: number;
    readonly tmvCandidateDigital: number;
    readonly snoreCount: number;
    readonly unintentionalLeak: PhilipsAsvStatistic<"L/min">;
    readonly interval: {
        readonly basis: "reference-nominal";
        readonly nominalSeconds: 120;
        readonly verifiedStartSeconds: null;
        readonly verifiedDurationSeconds: null;
    };
}
export type PhilipsVentilatorTimedEventValue = PhilipsVentilatorTimedStatistics | {
    readonly kind: "timed-breath";
    readonly durationDigital: number;
    readonly durationGain: 0.1;
    readonly durationSeconds: number;
    readonly durationMilliseconds: number;
} | {
    readonly kind: "pressure-pulse";
    readonly digital: number;
    readonly durationSeconds: null;
} | {
    readonly kind: "flag";
    readonly name: "obstructive-apnea" | "clear-airway-apnea" | "hypopnea" | "rera";
    readonly lagSeconds: number;
    readonly uninterpretedByte: number | null;
} | {
    readonly kind: "periodic-breathing" | "large-leak";
    readonly durationWord: number;
    readonly durationMultiplier: 2;
    readonly durationSeconds: number;
    readonly lagSeconds: number;
} | {
    readonly kind: "alarm";
    readonly name: "apnea" | "low-minute-ventilation";
    readonly durationSeconds: null;
} | {
    readonly kind: "opaque";
    readonly rawDeltaCandidate: number | null;
};
