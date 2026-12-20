import type { NativePrs1Record } from "./records.js";
import type {
  PhilipsReportPressure,
  PhilipsHumidifierV3,
} from "./report-types.js";
import type { PhilipsHumidifier50 } from "./fixed-report-types.js";

export type PhilipsVentilatorReportProfile = "f3v0" | "f3v3" | "f3v6";
export type PhilipsVentilatorPressure<
  P extends PhilipsVentilatorReportProfile = PhilipsVentilatorReportProfile,
> = PhilipsReportPressure<P extends "f3v6" ? 0.125 : 0.1>;
export type PhilipsVentilatorBaseMode =
  "cpap" | "spontaneous" | "spontaneous-timed" | "pressure-control";
export interface PhilipsVentilatorModeEvidence {
  readonly baseDigital: number | null;
  readonly modifierDigital: number | null;
  readonly baseMode: PhilipsVentilatorBaseMode | null;
  /** Only source-confirmed base/modifier pairs resolve;no implicit CPAP or AVAPS when declarations are absent/contradictory. */
  readonly mode:
    | PhilipsVentilatorBaseMode
    | "spontaneous-timed-avaps"
    | "pressure-control-avaps"
    | null;
  readonly flexMode: "none" | "bi-flex" | "rise-time" | null;
}
/** Different arrangement from Series60 and V3. Candidate tube-humidity bits and all conflicting/no-data bits are retained. */
export interface PhilipsVentilatorHumidifier3 {
  readonly layout: "f3v3";
  readonly raw: Uint8Array;
  readonly humidityLevel: number;
  readonly tubeHumidityLevelCandidate: number;
  readonly tubeTemperatureLevel: number;
  readonly expectedBit40: boolean;
  readonly unexpectedBits: number;
  readonly classicBit: boolean;
  readonly adaptiveBit: boolean;
  readonly tubePresentBit: boolean;
  readonly noDataBits: number;
  readonly modeConflict: boolean;
  readonly mode: "fixed" | "adaptive" | "heated-tube" | null;
  readonly present: true | null;
  readonly activeHumidityLevel: number | null;
  readonly outsideExpectedRange: boolean;
}
export interface PhilipsVentilatorFixedAlarms<
  P extends "f3v0" | "f3v3" = "f3v0" | "f3v3",
> {
  readonly raw: Uint8Array;
  /** Only F3V0 has confirmed alarm meanings here. F3V3 three bytes are source-checked zero,not assigned the older alarm contract. */
  readonly interpretation: P extends "f3v0" ? "f3v0-alarms" : "unresolved";
  readonly firstDigital: number;
  readonly secondDigital: number;
  readonly thirdDigital: number;
  readonly apneaSeconds: P extends "f3v0" ? number | null : null;
  readonly disconnectSeconds: P extends "f3v0" ? number | null : null;
  readonly lowMinuteVentilationUnit: null;
}
export interface PhilipsVentilatorFixedSettings<
  P extends "f3v0" | "f3v3" = "f3v0" | "f3v3",
> {
  readonly layout: "fixed";
  readonly encoding: "f3v03";
  readonly raw: Uint8Array;
  /** Relative to actual equipment-on BODY,including the F3V0 inserted byte. */
  readonly fieldOffsets: readonly number[];
  readonly uninterpretedOffsets: readonly number[];
  readonly insertedPrefixByte: P extends "f3v0" ? number : null;
  readonly mode: PhilipsVentilatorModeEvidence;
  readonly pressure: {
    readonly epapSlot: PhilipsVentilatorPressure<P>;
    readonly ipapMinimumSlot: PhilipsVentilatorPressure<P>;
    readonly ipapMaximumSlot: PhilipsVentilatorPressure<P>;
    readonly derivedSupport: null;
  };
  readonly flex: {
    readonly riseTimeDigital: number;
    readonly riseLockDigital: number;
    readonly biFlexLevelDigital: number;
    readonly biFlexLockDigital: number;
    readonly mode: PhilipsVentilatorModeEvidence["flexMode"];
    readonly selectedLevel: number | null;
    readonly locked: boolean | null;
    readonly levelsAgree: boolean;
  };
  readonly tidalVolume: {
    readonly digital: number;
    readonly gain: 10;
    readonly unit: "mL";
    readonly value: number | null;
  };
  readonly backup: {
    readonly rateDigital: number;
    readonly inspirationDigital: number;
    /** No encoded off/auto/fixed mode byte;fixed is a source-mode-specific interpretation. */
    readonly mode: "fixed" | null;
    readonly rateBpm: number | null;
    readonly timedInspirationSeconds: number | null;
  };
  readonly ramp: {
    readonly minutes: number;
    readonly pressure: PhilipsVentilatorPressure<P>;
    readonly highByteCandidate: number;
    readonly combinedWordCandidate: number;
  };
  readonly humidifier: P extends "f3v0"
    ? PhilipsHumidifier50
    : PhilipsVentilatorHumidifier3;
  readonly menu: P extends "f3v0"
    ? null
    : {
        readonly resistanceByte: number;
        readonly resistanceLocked: boolean;
        readonly resistanceLevel: 1 | null;
        readonly tubingByte: number;
        readonly tubingLocked: boolean;
        readonly diameterDigital: number;
        readonly diameterMillimeters: 15 | 22 | null;
      };
  readonly alarms: PhilipsVentilatorFixedAlarms<P>;
}
export type PhilipsVentilatorSettingValue =
  | {
      readonly kind: "mode";
      readonly digital: number;
      readonly baseMode: PhilipsVentilatorBaseMode | null;
    }
  | {
      readonly kind: "ventilation-modifier";
      readonly digital: number;
      readonly context: PhilipsVentilatorModeEvidence;
    }
  | {
      readonly kind: "pressure";
      readonly name:
        "cpap" | "epap" | "ipap" | "ipap-minimum" | "ipap-maximum" | "ramp";
      readonly pressure: PhilipsVentilatorPressure<"f3v6">;
    }
  | {
      readonly kind: "tidal-volume";
      readonly digital: number;
      readonly value: number;
      readonly gain: 10;
      readonly unit: "mL";
    }
  | {
      readonly kind: "backup";
      readonly digital: number;
      readonly mode: "off" | "fixed" | null;
      readonly rateDigital: number;
      readonly inspirationDigital: number;
      readonly rateBpm: number | null;
      readonly timedInspirationSeconds: number | null;
      readonly outsideExpectedRange: boolean;
      readonly inactiveHasNonzeroParameters: boolean;
    }
  | { readonly kind: "ramp-time"; readonly minutes: number }
  | {
      readonly kind: "flex-level";
      readonly digital: number;
      readonly contextMode: PhilipsVentilatorModeEvidence["flexMode"];
      readonly outsideExpectedRange: boolean | null;
    }
  | {
      readonly kind: "flag";
      readonly name:
        "flexLock" | "maskResistanceLock" | "tubingLock" | "optionalScreens";
      readonly digital: number;
      readonly enabled: boolean | null;
    }
  | { readonly kind: "humidifier"; readonly humidifier: PhilipsHumidifierV3 }
  | { readonly kind: "mask-resistance"; readonly level: number }
  | {
      readonly kind: "tubing";
      readonly digital: number;
      readonly diameterMillimeters: 15 | 22 | null;
      readonly heated: boolean | null;
    }
  | { readonly kind: "opaque"; readonly knownCode: boolean };
export interface PhilipsVentilatorSettingEntry<
  V = PhilipsVentilatorSettingValue,
> {
  readonly index: number;
  readonly code: number;
  readonly offset: number;
  readonly length: number;
  readonly raw: Uint8Array;
  readonly data: Uint8Array;
  readonly extension: Uint8Array;
  readonly value: V;
}
interface Declaration {
  readonly state: "absent" | "single" | "repeated-identical" | "conflicting";
  readonly digital: number | null;
}
export interface PhilipsVentilatorTaggedSettings {
  readonly layout: "tlv";
  readonly raw: Uint8Array;
  readonly entries: readonly PhilipsVentilatorSettingEntry[];
  readonly byCode: Readonly<Partial<Record<number, readonly number[]>>>;
  readonly duplicateCodes: readonly number[];
  readonly mode: {
    readonly base: Declaration;
    readonly modifier: Declaration;
    readonly interpretation: PhilipsVentilatorModeEvidence;
  };
}
export interface PhilipsVentilatorTaggedAlarms {
  readonly layout: "tlv";
  readonly raw: Uint8Array;
  readonly entries: readonly PhilipsVentilatorSettingEntry<
    | {
        readonly kind:
          "apnea-alarm" | "low-minute-ventilation-alarm" | "disconnect-alarm";
        readonly digital: number;
        readonly seconds: number | null;
        readonly outsideExpectedRange: boolean;
      }
    | { readonly kind: "opaque"; readonly knownCode: boolean }
  >[];
  readonly byCode: Readonly<Partial<Record<number, readonly number[]>>>;
  readonly duplicateCodes: readonly number[];
}
export type PhilipsVentilatorReportSettings<
  P extends PhilipsVentilatorReportProfile = PhilipsVentilatorReportProfile,
> = P extends "f3v6"
  ? PhilipsVentilatorTaggedSettings
  : PhilipsVentilatorFixedSettings<Exclude<P, "f3v6">>;
export interface PhilipsVentilatorReportedTimeline {
  readonly clock: "native-chunk-reported-relative-seconds";
  readonly originRawSeconds: number;
  /** Fixed F3 records assign reported absolute low16 words;they do not add deltas. */
  readonly knownDeltaSumSeconds: null;
  readonly reportedLastWord16: number | null;
  readonly reportedEndSeconds: number | null;
  readonly relativeOffsetsComplete: boolean;
  readonly unresolvedRecordIndices: readonly number[];
  readonly verifiedSessionDurationSeconds: null;
}
export type PhilipsVentilatorReportRecord<
  P extends PhilipsVentilatorReportProfile = PhilipsVentilatorReportProfile,
> = NativePrs1Record & {
  readonly headerPairIndex: P extends "f3v6" ? number : null;
  readonly extension: Uint8Array;
} & (
    | ({
        readonly kind: "equipment-on";
        readonly digital: number;
      } & (P extends "f3v6"
        ? { readonly settings?: never }
        : {
            readonly settings: PhilipsVentilatorFixedSettings<
              Exclude<P, "f3v6">
            >;
          }))
    | (P extends "f3v6"
        ? | {
              readonly kind: "settings";
              readonly settings: PhilipsVentilatorTaggedSettings;
            }
          | {
              readonly kind: "alarms";
              readonly alarms: PhilipsVentilatorTaggedAlarms;
            }
        : never)
    | (P extends "f3v6"
        ? {
            readonly kind:
              "mask-on" | "mask-off" | "equipment-off" | "humidifier-change";
            readonly deltaSeconds: number;
            readonly knownDeltaSumSeconds: number;
            readonly relativeSeconds: number | null;
            readonly humidifier: PhilipsHumidifierV3 | null;
          }
        : {
            readonly kind: "mask-on" | "mask-off" | "equipment-off";
            readonly reportedWord16: number;
            readonly thirdByte: number;
            readonly word24Candidate: number;
            readonly nonMonotonic: boolean;
            readonly relativeSeconds: number | null;
            readonly humidifier:
              (P extends "f3v3" ? PhilipsVentilatorHumidifier3 : never) | null;
          })
    | {
        readonly kind: "opaque";
        readonly knownCode: boolean;
        readonly timeEffect: "none-in-reference" | "unknown";
      }
  );
