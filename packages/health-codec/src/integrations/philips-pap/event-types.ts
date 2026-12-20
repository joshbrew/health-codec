import type {
  PhilipsVentilatorIntervalProfile,
  PhilipsVentilatorIntervalStatistics,
  PhilipsVentilatorIntervalRecord,
  PhilipsVentilatorIntervalTimeline,
  PhilipsVentilatorTimedEventValue,
} from "./ventilator-event-types.js";
import type { PhilipsAsvEventValue } from "./asv-event-types.js";
import type { HealthEvent } from "../../api/types.js";
import type { NativePrs1Record } from "./records.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Reading,
  PhilipsPrs1Metadata,
} from "./types.js";
import type { PhilipsReportPressure } from "./report-types.js";
import type { philipsEventProfiles } from "./event-profiles.js";

export type PhilipsF0EventProfile = "f0v2" | "f0v4" | "f0v6";
export type PhilipsAsvEventProfile = "f5v0" | "f5v1" | "f5v2" | "f5v3";
export type PhilipsEventProfile = keyof typeof philipsEventProfiles;
export type PhilipsEventPins<
  P extends PhilipsEventProfile,
  S extends PhilipsPrs1Selector = {},
> = S & {
  readonly fileVersion: (typeof philipsEventProfiles)[P]["fileVersion"];
  readonly headerType: (typeof philipsEventProfiles)[P]["headerType"];
  readonly family: (typeof philipsEventProfiles)[P]["family"];
  readonly familyVersion: (typeof philipsEventProfiles)[P]["familyVersion"];
  readonly extension: 2;
};
export interface PhilipsEventDeviceOptions<
  Input = undefined,
  S extends PhilipsPrs1Selector = {},
> extends PhilipsPrs1DeviceOptions<Input, S> {
  /** Default16384,hard65535 records and at most one canonical event/record. Native chunk byte limits also apply. */
  readonly maxRecords?: number;
}
export type PhilipsF0EventValue =
  | {
      readonly kind: "pressure-adjustment" | "auto-pressure-setting";
      readonly pressure: PhilipsReportPressure;
    }
  | {
      readonly kind: "bilevel-pressure-adjustment";
      readonly epap: PhilipsReportPressure;
      readonly ipap: PhilipsReportPressure;
      readonly pressureSupport: PhilipsReportPressure;
    }
  | {
      readonly kind: "pressure-pulse";
      readonly digital: number;
      readonly durationSeconds: null;
    }
  | {
      readonly kind: "flag";
      readonly name:
        | "rera"
        | "obstructive-apnea"
        | "clear-airway-apnea"
        | "hypopnea"
        | "flow-limitation"
        | "vibratory-snore";
      readonly lagSeconds: number;
      readonly uninterpretedByte: number | null;
    }
  | {
      readonly kind: "periodic-breathing" | "large-leak";
      readonly durationWord: number;
      readonly durationMultiplier: 1 | 2;
      readonly durationSeconds: number;
      readonly lagSeconds: number;
    }
  | {
      readonly kind: "variable-breathing-candidate";
      readonly durationWord: number;
      readonly referenceMultiplier: 1 | 2;
      readonly candidateDurationSeconds: number;
      readonly lagSeconds: number;
    }
  | {
      readonly kind: "statistics";
      readonly totalLeakDigital: number;
      readonly totalLeakUnit: "L/min";
      readonly snoreCount: number;
      readonly pressure: PhilipsReportPressure | null;
      readonly pressureMeaning: "unresolved";
      readonly priorBilevelObserved: boolean;
    }
  | {
      readonly kind: "snores-at-pressure";
      readonly pressureChannelCode: number;
      readonly pressureChannel: "cpap" | "epap" | "ipap" | null;
      readonly pressure: PhilipsReportPressure;
      readonly snoreCount: number;
    }
  | { readonly kind: "legacy-humidifier"; readonly digital: number }
  | {
      readonly kind: "clock-adjustment-candidate";
      readonly word: number;
      readonly candidateSignedSeconds: number;
    }
  | { readonly kind: "opaque"; readonly rawDeltaCandidate: number | null };
export type PhilipsEventValue<
  P extends PhilipsEventProfile = PhilipsEventProfile,
> = P extends PhilipsVentilatorIntervalProfile
  ? PhilipsVentilatorIntervalStatistics<P>
  : P extends "f3v6"
    ? PhilipsVentilatorTimedEventValue
    : P extends PhilipsAsvEventProfile
      ? PhilipsAsvEventValue<P>
      : PhilipsF0EventValue;
export type PhilipsTimestampedEventProfile = Exclude<
  PhilipsEventProfile,
  PhilipsVentilatorIntervalProfile
>;
export type PhilipsEventRecord<
  P extends PhilipsEventProfile = PhilipsEventProfile,
> =
  | ([Extract<P, PhilipsVentilatorIntervalProfile>] extends [never]
      ? never
      : PhilipsVentilatorIntervalRecord<
          Extract<P, PhilipsVentilatorIntervalProfile>
        >)
  | ([Exclude<P, PhilipsVentilatorIntervalProfile>] extends [never]
      ? never
      : PhilipsTimestampedEventRecord<
          Exclude<P, PhilipsVentilatorIntervalProfile>
        >);
export interface PhilipsTimestampedEventRecord<
  P extends PhilipsTimestampedEventProfile = PhilipsTimestampedEventProfile,
> extends NativePrs1Record {
  readonly headerPairIndex: P extends "f0v6" | "f5v3" | "f3v6" ? number : null;
  readonly extension: Uint8Array;
  readonly value: PhilipsEventValue<P>;
  readonly timing: {
    readonly deltaSeconds: number | null;
    readonly knownDeltaSumSeconds: number;
    readonly reportRelativeSeconds: number | null;
    /** Relative vendor/reference onset;may be negative. No UTC,interpolation,clock repair or clipping. */
    readonly onsetSeconds: number | null;
    /** Point flags and uncertain pulse/variable-breathing bytes have no asserted duration. */
    readonly durationSeconds: number | null;
    readonly onsetBasis:
      | "report-time"
      | "reference-lag"
      | "reference-lag-duration"
      | "reference-end-duration"
      | "unresolved";
  };
}
export interface PhilipsEventBatch<
  P extends PhilipsEventProfile = PhilipsEventProfile,
> {
  readonly kind: "philips-prs1-events";
  readonly profile: P;
  readonly records: readonly PhilipsEventRecord<P>[];
  /** Existing authoritative HealthEvent shape,native numeric code system and chunk-relative device clocks. Details/durations stay in records. */
  readonly events: P extends PhilipsVentilatorIntervalProfile
    ? readonly []
    : readonly HealthEvent[];
  readonly unprojectedRecordIndices: readonly number[];
  readonly timeline: P extends PhilipsVentilatorIntervalProfile
    ? PhilipsVentilatorIntervalTimeline
    : {
        readonly clockId: string;
        readonly originRawSeconds: number;
        readonly knownDeltaSumSeconds: number;
        readonly relativeOffsetsComplete: boolean;
        readonly timingBarrierIndices: readonly number[];
        readonly verifiedSessionDurationSeconds: null;
      };
}
export interface PhilipsEventReading<
  P extends PhilipsEventProfile = PhilipsEventProfile,
  S extends PhilipsPrs1Selector = {},
> extends PhilipsPrs1Reading<PhilipsEventPins<P, S>> {
  readonly eventBatch: PhilipsEventBatch<P> | null;
}
export interface PhilipsEventConnection<
  P extends PhilipsEventProfile = PhilipsEventProfile,
  S extends PhilipsPrs1Selector = {},
> {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  metadata(): PhilipsPrs1Metadata<PhilipsEventPins<P, S>>;
  read(): Promise<PhilipsEventReading<P, S>>;
  close(): Promise<{ readonly forced: boolean }>;
}
