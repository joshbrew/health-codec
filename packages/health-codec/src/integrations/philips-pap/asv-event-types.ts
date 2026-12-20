import type { PhilipsAsvEventProfile } from "./event-types.js";
import type { PhilipsAsvPressure } from "./asv-report-types.js";
import type { PhilipsHumidifier50 } from "./fixed-report-types.js";

/** Native statistical bytes plus the source-declared gain/unit. These are reported interval aggregates,not acquired waveforms. */
export interface PhilipsAsvStatistic<U extends string, G extends number = 1> {
  readonly digital: number;
  readonly value: number;
  readonly gain: G;
  readonly unit: U;
}
export interface PhilipsAsvStatistics<
  P extends PhilipsAsvEventProfile = PhilipsAsvEventProfile,
> {
  readonly kind: "asv-statistics";
  readonly ipapAverage: PhilipsAsvPressure<P>;
  readonly ipapLow: PhilipsAsvPressure<P>;
  readonly ipapHigh: PhilipsAsvPressure<P>;
  readonly epapAverage: PhilipsAsvPressure<P>;
  readonly totalLeak: PhilipsAsvStatistic<"L/min">;
  readonly respiratoryRate: PhilipsAsvStatistic<"breaths/min">;
  readonly patientTriggeredBreaths: PhilipsAsvStatistic<"%">;
  readonly patientTriggeredBreathsOutsideExpectedRange: boolean;
  readonly minuteVentilation: PhilipsAsvStatistic<"L/min">;
  readonly tidalVolume: PhilipsAsvStatistic<"mL", 10>;
  readonly snoreCount: number;
  /** F5V0 lacks this byte. Do not fabricate zero leak or subtract a guessed intentional-leak curve. */
  readonly unintentionalLeak: P extends "f5v0"
    ? null
    : PhilipsAsvStatistic<"L/min">;
  readonly interval: {
    readonly basis: "reference-nominal";
    readonly nominalSeconds: 120;
    readonly verifiedStartSeconds: null;
    readonly verifiedDurationSeconds: null;
  };
}
export type PhilipsAsvEventValue<
  P extends PhilipsAsvEventProfile = PhilipsAsvEventProfile,
> =
  | {
      readonly kind: "epap-adjustment";
      readonly pressure: PhilipsAsvPressure<P>;
    }
  | {
      readonly kind: "timed-breath";
      readonly durationDigital: number;
      readonly durationGain: 0.1;
      readonly durationSeconds: number;
      readonly durationMilliseconds: number;
    }
  | (P extends "f5v0"
      ? never
      : {
          readonly kind: "pressure-pulse";
          readonly digital: number;
          readonly durationSeconds: null;
        })
  | {
      readonly kind: "flag";
      readonly name:
        | "obstructive-apnea"
        | "clear-airway-apnea"
        | "hypopnea"
        | "flow-limitation"
        | "vibratory-snore";
      readonly lagSeconds: number;
      readonly uninterpretedByte: number | null;
    }
  | {
      readonly kind: "periodic-breathing";
      readonly durationWord: number;
      readonly durationMultiplier: 2;
      readonly durationSeconds: number;
      readonly lagSeconds: number;
    }
  | (P extends "f5v2"
      ? never
      : {
          readonly kind: "large-leak";
          readonly durationWord: number;
          readonly durationMultiplier: 2;
          readonly durationSeconds: number;
          readonly lagSeconds: number;
        })
  | PhilipsAsvStatistics<P>
  | (P extends "f5v0"
      ? {
          readonly kind: "legacy-humidifier";
          readonly digital: number;
          readonly humidifier: PhilipsHumidifier50;
        }
      : never)
  | (P extends "f5v3"
      ? {
          readonly kind: "pressure-adjustment-candidate";
          readonly digital: number;
          readonly interpretation: "unresolved";
        }
      : never)
  | { readonly kind: "opaque"; readonly rawDeltaCandidate: number | null };
