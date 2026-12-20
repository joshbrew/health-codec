import type {
  PhilipsVentilatorReportProfile,
  PhilipsVentilatorReportSettings,
  PhilipsVentilatorReportRecord,
  PhilipsVentilatorReportedTimeline,
  PhilipsVentilatorHumidifier3,
} from "./ventilator-report-types.js";
import type {
  PhilipsAsvReportProfile,
  PhilipsAsvReportSettings,
  PhilipsAsvReportRecord,
} from "./asv-report-types.js";
import type {
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Selector,
  PhilipsPrs1Reading,
  PhilipsPrs1Metadata,
} from "./types.js";
import type { NativePrs1Record } from "./records.js";
import type { philipsReportProfiles } from "./report-profiles.js";
import type {
  PhilipsFixedReportSettings,
  PhilipsHumidifier50,
  PhilipsHumidifier60,
} from "./fixed-report-types.js";

export type PhilipsReportKind = "summary" | "compliance";
/** Selected plaintext native format,not a model/firmware whitelist. Other families remain explicit follow-up work. */
export type PhilipsReportProfile = keyof typeof philipsReportProfiles;
export type PhilipsReportProfileFor<K extends PhilipsReportKind> =
  K extends unknown
    ? {
        [
          P in PhilipsReportProfile
        ]: K extends (typeof philipsReportProfiles)[P]["kinds"][number]
          ? P
          : never;
      }[PhilipsReportProfile]
    : never;
export type PhilipsReportPins<
  K extends PhilipsReportKind,
  P extends PhilipsReportProfile = PhilipsReportProfile,
  S extends PhilipsPrs1Selector = {},
> = S & {
  readonly fileVersion: (typeof philipsReportProfiles)[P]["fileVersion"];
  readonly headerType: 0;
  readonly family: (typeof philipsReportProfiles)[P]["family"];
  readonly familyVersion: (typeof philipsReportProfiles)[P]["familyVersion"];
  readonly extension: K extends "summary" ? 1 : 0;
};
export interface PhilipsReportLimits {
  /** Outer records/chunk,default16384,hard65535. Zero-length opaque records still count. */
  readonly maxRecords?: number;
  /** Total settings/chunk:TLV entries or recognized fixed byte fields,across all slices;default4096,hard32767. */
  readonly maxSettings?: number;
}
export interface PhilipsReportDeviceOptions<
  Input = undefined,
  S extends PhilipsPrs1Selector = {},
>
  extends PhilipsPrs1DeviceOptions<Input, S>, PhilipsReportLimits {}
export type PhilipsTherapyMode =
  | "cpap"
  | "bilevel"
  | "auto-cpap"
  | "auto-bilevel"
  | "cpap-check"
  | "auto-trial";
export interface PhilipsReportPressure<G extends 0.1 | 0.125 = 0.1> {
  /** Native byte,or the unmodified signed IPAP-minus-EPAP difference for derived pressure support. */
  readonly digital: number;
  readonly value: number;
  readonly gain: G;
  readonly unit: "cmH2O";
}
/** These are encoded levels/flags,not measured humidity or degrees. All bits and conflicting duplicate humidity levels stay explicit. */
export interface PhilipsHumidifierV3 {
  readonly raw: Uint8Array;
  readonly modeCode: number;
  readonly mode:
    | "fixed"
    | "adaptive"
    | "heated-tube"
    | "passover"
    | "absent"
    | "error"
    | null;
  readonly present: boolean | null;
  readonly humidityLevel: number;
  readonly tubeHumidityLevel: number;
  readonly tubeTemperatureLevel: number;
  readonly activeHumidityLevel: number | null;
  readonly reservedLowBits: readonly [number, number];
  readonly levelsAgree: boolean;
  readonly humidityOutsideExpectedRange: boolean;
  readonly heatedTubeTemperatureOutsideExpectedRange: boolean;
}
export type PhilipsSettingValue =
  | {
      readonly kind: "mode";
      readonly digital: number;
      readonly mode: PhilipsTherapyMode | null;
    }
  | { readonly kind: "cpap-pressure"; readonly pressure: PhilipsReportPressure }
  | {
      readonly kind: "cpap-check-pressure";
      readonly minimum: PhilipsReportPressure;
      readonly maximum: PhilipsReportPressure;
      readonly initial: PhilipsReportPressure;
    }
  | {
      readonly kind: "auto-cpap-pressure";
      readonly minimum: PhilipsReportPressure;
      readonly maximum: PhilipsReportPressure;
    }
  | {
      readonly kind: "bilevel-pressure";
      readonly epap: PhilipsReportPressure;
      readonly ipap: PhilipsReportPressure;
      readonly pressureSupport: PhilipsReportPressure;
    }
  | {
      readonly kind: "auto-bilevel-pressure";
      readonly epapMinimum: PhilipsReportPressure;
      readonly ipapMaximum: PhilipsReportPressure;
      readonly supportMinimum: PhilipsReportPressure;
      readonly supportMaximum: PhilipsReportPressure;
    }
  | {
      readonly kind: "auto-trial";
      readonly durationDays: number;
      readonly minimum: PhilipsReportPressure;
      readonly maximum: PhilipsReportPressure;
    }
  | {
      readonly kind: "ez-start";
      readonly digital: number;
      readonly enabled: null;
      readonly interpretation: "ambiguous-in-reference";
    }
  | {
      readonly kind: "ramp-type";
      readonly digital: number;
      readonly mode: "linear" | "smart-ramp" | null;
    }
  | { readonly kind: "ramp-time"; readonly minutes: number }
  | { readonly kind: "ramp-pressure"; readonly pressure: PhilipsReportPressure }
  | {
      readonly kind: "flex-mode";
      readonly digital: number;
      readonly contextMode: PhilipsTherapyMode | null;
      readonly mode:
        | "none"
        | "c-flex"
        | "c-flex-plus"
        | "a-flex"
        | "bi-flex"
        | "rise-time"
        | "p-flex"
        | null;
    }
  | { readonly kind: "flex-level"; readonly level: number }
  | { readonly kind: "humidifier"; readonly humidifier: PhilipsHumidifierV3 }
  | {
      readonly kind: "flag";
      readonly name:
        | "flexLock"
        | "maskResistanceLock"
        | "tubingLock"
        | "optionalScreens"
        | "autoOn"
        | "autoOff"
        | "patientControlsAccess"
        | "patientDataAccess";
      readonly digital: number;
      readonly enabled: boolean | null;
    }
  | { readonly kind: "mask-resistance"; readonly level: number }
  | {
      readonly kind: "tubing";
      readonly digital: number;
      readonly diameterMillimeters: 12 | 15 | 22 | null;
      readonly heated: boolean | null;
    }
  | {
      readonly kind: "humidifier-target-time";
      readonly digital: number;
      readonly mode: "off" | "auto" | "duration" | "unknown";
      readonly hours: number | null;
    }
  | { readonly kind: "opaque"; readonly knownCode: boolean };
export interface PhilipsSettingEntry {
  readonly index: number;
  readonly code: number;
  /** Offset of tag byte relative to this settings slice's data,not the whole file. */
  readonly offset: number;
  readonly length: number;
  readonly raw: Uint8Array;
  readonly data: Uint8Array;
  /** Undecoded trailing bytes after the selected known fields;entire data for opaque tags. */
  readonly extension: Uint8Array;
  readonly value: PhilipsSettingValue;
}
export interface PhilipsTaggedReportSettings {
  readonly layout: "tlv";
  readonly raw: Uint8Array;
  readonly entries: readonly PhilipsSettingEntry[];
  /** Null-prototype code-to-entry-index list,no last-wins scalar dictionary. */
  readonly byCode: Readonly<Partial<Record<number, readonly number[]>>>;
  readonly duplicateCodes: readonly number[];
  /** Original mode declarations only. Missing/contradictory/unknown modes are never guessed. */
  readonly mode: {
    readonly state: "absent" | "single" | "repeated-identical" | "conflicting";
    readonly digital: number | null;
    readonly mode: PhilipsTherapyMode | null;
  };
}
/** One native settings contract,discriminated by its actual encoding. Fixed fields are never assigned fabricated TLV tags. */
export type PhilipsReportSettings<
  P extends PhilipsReportProfile = PhilipsReportProfile,
> = P extends PhilipsVentilatorReportProfile
  ? PhilipsVentilatorReportSettings<P>
  : P extends PhilipsAsvReportProfile
    ? PhilipsAsvReportSettings<P>
    : P extends "f0v6"
      ? PhilipsTaggedReportSettings
      : PhilipsFixedReportSettings<
          Extract<P, "f0v2" | "f0v3" | "f0v4" | "f0v5">
        >;
export type PhilipsReportHumidifier<
  P extends PhilipsReportProfile = PhilipsReportProfile,
> = P extends "f3v3"
  ? PhilipsVentilatorHumidifier3
  : P extends "f0v2" | "f0v3" | "f5v0" | "f3v0"
    ? PhilipsHumidifier50
    : P extends "f0v4" | "f0v5" | "f5v1" | "f5v2"
      ? PhilipsHumidifier60
      : PhilipsHumidifierV3;
interface ReportRecordBase<
  P extends PhilipsReportProfile,
> extends NativePrs1Record {
  readonly headerPairIndex: P extends "f0v6" ? number : null;
  readonly extension: Uint8Array;
}
export type PhilipsReportRecord<
  P extends PhilipsReportProfile = PhilipsReportProfile,
> = P extends PhilipsVentilatorReportProfile
  ? PhilipsVentilatorReportRecord<P>
  : P extends PhilipsAsvReportProfile
    ? PhilipsAsvReportRecord<P>
    : PhilipsF0ReportRecord<
        Extract<P, "f0v2" | "f0v3" | "f0v4" | "f0v5" | "f0v6">
      >;
export type PhilipsF0ReportRecord<
  P extends "f0v2" | "f0v3" | "f0v4" | "f0v5" | "f0v6" =
    "f0v2" | "f0v3" | "f0v4" | "f0v5" | "f0v6",
> = ReportRecordBase<P> &
  (
    | (P extends "f0v6"
        ? {
            readonly kind: "settings";
            readonly settings: PhilipsTaggedReportSettings;
          }
        : never)
    | ({
        readonly kind: "equipment-on" | "equipment-on-candidate";
        readonly digital: number;
      } & (P extends "f0v6"
        ? { readonly settings?: never }
        : {
            readonly settings: PhilipsFixedReportSettings<
              Extract<P, "f0v2" | "f0v3" | "f0v4" | "f0v5">
            >;
          }))
    | {
        readonly kind:
          | "mask-on"
          | "mask-off"
          | "equipment-off"
          | "elapsed"
          | "humidifier-change"
          | "cpap-check-interval";
        readonly deltaSeconds: number;
        /** Sum of documented deltas,not a verified session duration. Unknown records make relativeSeconds unresolved from that point. */
        readonly knownDeltaSumSeconds: number;
        readonly relativeSeconds: number | null;
        readonly humidifier: PhilipsReportHumidifier<P> | null;
      }
    | {
        readonly kind: "clock-adjustment-candidate";
        readonly timestampWord: number;
      }
    | { readonly kind: "clear-candidate" }
    | {
        readonly kind: "opaque";
        readonly knownCode: boolean;
        readonly timeEffect: "none-in-reference" | "unknown";
      }
  );
export interface PhilipsReportBatch<
  K extends PhilipsReportKind = PhilipsReportKind,
  P extends PhilipsReportProfile = PhilipsReportProfile,
> {
  readonly kind: "philips-prs1-report";
  readonly format: K;
  readonly profile: P;
  readonly records: readonly PhilipsReportRecord<P>[];
  readonly settingsEntries: number;
  readonly timeline: P extends "f3v0" | "f3v3"
    ? PhilipsVentilatorReportedTimeline
    : {
        readonly clock: "native-chunk-relative-delta-seconds";
        readonly originRawSeconds: number;
        readonly knownDeltaSumSeconds: number;
        readonly relativeOffsetsComplete: boolean;
        readonly unknownRecordIndices: readonly number[];
        readonly verifiedSessionDurationSeconds: null;
      };
}
export interface PhilipsReportReading<
  K extends PhilipsReportKind = PhilipsReportKind,
  P extends PhilipsReportProfile = PhilipsReportProfile,
  S extends PhilipsPrs1Selector = {},
> extends PhilipsPrs1Reading<PhilipsReportPins<K, P, S>> {
  readonly report: PhilipsReportBatch<K, P> | null;
}
export interface PhilipsReportConnection<
  K extends PhilipsReportKind = PhilipsReportKind,
  P extends PhilipsReportProfile = PhilipsReportProfile,
  S extends PhilipsPrs1Selector = {},
> {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  metadata(): PhilipsPrs1Metadata<PhilipsReportPins<K, P, S>>;
  read(): Promise<PhilipsReportReading<K, P, S>>;
  close(): Promise<{ readonly forced: boolean }>;
}
