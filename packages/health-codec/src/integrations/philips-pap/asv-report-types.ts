import type { NativePrs1Record } from "./records.js";
import type {
  PhilipsReportPressure,
  PhilipsHumidifierV3,
} from "./report-types.js";
import type {
  PhilipsHumidifier50,
  PhilipsHumidifier60,
} from "./fixed-report-types.js";

export type PhilipsAsvReportProfile = "f5v0" | "f5v1" | "f5v2" | "f5v3";
/** Exact settings gain selected from the actual native header,not a model-name guess. */
export type PhilipsAsvPressure<
  P extends PhilipsAsvReportProfile = PhilipsAsvReportProfile,
> = PhilipsReportPressure<P extends "f5v0" | "f5v1" ? 0.1 : 0.125>;
export interface PhilipsAsvBackup {
  readonly digital: number;
  readonly mode: "off" | "auto" | "fixed" | null;
  readonly rateDigital: number;
  readonly inspirationDigital: number;
  /** Only fixed backup declares a rate/duration. Native bytes remain available in every mode. */
  readonly rateBpm: number | null;
  readonly timedInspirationSeconds: number | null;
  readonly fixedValuesOutsideExpectedRange: boolean;
  readonly autoHasNonzeroParameters: boolean;
}
export interface PhilipsAsvPressureSettings<
  P extends PhilipsAsvReportProfile = PhilipsAsvReportProfile,
> {
  readonly maximumPressure: PhilipsAsvPressure<P>;
  readonly epapMinimum: PhilipsAsvPressure<P>;
  readonly epapMaximum: PhilipsAsvPressure<P>;
  readonly supportMinimum: PhilipsAsvPressure<P>;
  readonly supportMaximum: PhilipsAsvPressure<P>;
  /** No reference-derived sum,clamp or minimum/maximum repair is represented as an encoded setting. */
  readonly inferredIpapMinimum: null;
  readonly inferredIpapMaximum: null;
}
export interface PhilipsAsvAlarmValue {
  readonly kind:
    "apnea-alarm" | "low-minute-ventilation-alarm" | "disconnect-alarm";
  readonly digital: number;
  readonly enabled: boolean;
  /** Null for unknown codes and low-minute-ventilation values whose unit is not established by this source. Zero is explicitly off. */
  readonly seconds: number | null;
  readonly outsideExpectedRange: boolean;
}
/** Fixed F5V0/V1/V2 equipment-on body. Offsets are relative to data AFTER the record-code byte. */
export interface PhilipsAsvFixedSettings<
  P extends Exclude<PhilipsAsvReportProfile, "f5v3"> = Exclude<
    PhilipsAsvReportProfile,
    "f5v3"
  >,
> {
  readonly layout: "fixed";
  readonly encoding: "f5v012";
  readonly raw: Uint8Array;
  readonly fieldOffsets: readonly number[];
  readonly uninterpretedOffsets: readonly number[];
  /** The format is ASV;the fixed bytes contain no encoded therapy-mode setting. */
  readonly mode: {
    readonly digital: null;
    readonly mode: null;
    readonly format: "asv";
  };
  readonly pressure: PhilipsAsvPressureSettings<P>;
  readonly backup: PhilipsAsvBackup;
  readonly ramp: {
    readonly minutes: number;
    readonly enabled: boolean;
    readonly pressure: PhilipsAsvPressure<P>;
  };
  readonly flex: {
    readonly digital: number;
    readonly validBit: boolean;
    readonly lockBit: boolean;
    readonly riseTimeBit: boolean;
    readonly level: number;
    readonly reservedBits: number;
    /** No synthesized level2 for F5V1 0x08 or forced-valid F5V2 interpretation. */
    readonly mode: "bi-flex" | "rise-time" | null;
    readonly referenceAmbiguous: boolean;
  };
  readonly humidifier: P extends "f5v0"
    ? PhilipsHumidifier50
    : PhilipsHumidifier60;
  readonly menu: {
    readonly resistanceByte: number;
    readonly resistanceLevel: number;
    readonly resistanceLocked: boolean;
    readonly hoseDiameterMillimeters: 15 | 22;
    readonly tubingLocked: boolean;
    readonly unknownResistanceBits: number;
    readonly controlByte: number;
    readonly autoOn: boolean;
    readonly optionalScreens: boolean;
    readonly unknownControlBits: number;
  };
  readonly alarms: readonly PhilipsAsvAlarmValue[];
}
export type PhilipsAsvSettingValue =
  | {
      readonly kind: "mode";
      readonly digital: number;
      readonly mode: "asv" | null;
    }
  | ({ readonly kind: "asv-pressure" } & PhilipsAsvPressureSettings<"f5v3">)
  | ({ readonly kind: "backup" } & PhilipsAsvBackup)
  | {
      readonly kind: "ramp-type";
      readonly digital: number;
      readonly mode: "linear" | "smart-ramp" | null;
    }
  | { readonly kind: "ramp-time"; readonly minutes: number }
  | {
      readonly kind: "ramp-pressure";
      readonly pressure: PhilipsAsvPressure<"f5v3">;
    }
  | {
      readonly kind: "asv-flex";
      readonly digital: number;
      readonly level: number;
      readonly mode: "bi-flex" | "rise-time" | null;
      readonly outsideExpectedRange: boolean;
    }
  | { readonly kind: "humidifier"; readonly humidifier: PhilipsHumidifierV3 }
  | {
      readonly kind: "flag";
      readonly name: "maskResistanceLock" | "optionalScreens" | "autoOn";
      readonly digital: number;
      readonly enabled: boolean | null;
    }
  | { readonly kind: "mask-resistance"; readonly level: number }
  | {
      readonly kind: "tubing";
      readonly digital: number;
      readonly diameterMillimeters: 15 | 22 | null;
      readonly heated: boolean | null;
    }
  | { readonly kind: "opaque"; readonly knownCode: boolean };
export interface PhilipsAsvSettingEntry<V = PhilipsAsvSettingValue> {
  readonly index: number;
  readonly code: number;
  /** Offset of tag byte in this slice,not file/chunk. */
  readonly offset: number;
  readonly length: number;
  readonly raw: Uint8Array;
  readonly data: Uint8Array;
  readonly extension: Uint8Array;
  readonly value: V;
}
export interface PhilipsAsvTaggedSettings {
  readonly layout: "tlv";
  readonly raw: Uint8Array;
  readonly entries: readonly PhilipsAsvSettingEntry[];
  readonly byCode: Readonly<Partial<Record<number, readonly number[]>>>;
  readonly duplicateCodes: readonly number[];
  readonly mode: {
    readonly state: "absent" | "single" | "repeated-identical" | "conflicting";
    readonly digital: number | null;
    readonly mode: "asv" | null;
  };
}
export interface PhilipsAsvTaggedAlarms {
  readonly layout: "tlv";
  readonly raw: Uint8Array;
  readonly entries: readonly PhilipsAsvSettingEntry<
    | PhilipsAsvAlarmValue
    | { readonly kind: "opaque"; readonly knownCode: false }
  >[];
  readonly byCode: Readonly<Partial<Record<number, readonly number[]>>>;
  readonly duplicateCodes: readonly number[];
}
export type PhilipsAsvReportSettings<
  P extends PhilipsAsvReportProfile = PhilipsAsvReportProfile,
> = P extends "f5v3"
  ? PhilipsAsvTaggedSettings
  : PhilipsAsvFixedSettings<Exclude<P, "f5v3">>;
export type PhilipsAsvReportRecord<
  P extends PhilipsAsvReportProfile = PhilipsAsvReportProfile,
> = NativePrs1Record & {
  readonly headerPairIndex: P extends "f5v3" ? number : null;
  readonly extension: Uint8Array;
} & (
    | ({
        readonly kind: "equipment-on";
        readonly digital: number;
      } & (P extends "f5v3"
        ? { readonly settings?: never }
        : { readonly settings: PhilipsAsvFixedSettings<Exclude<P, "f5v3">> }))
    | (P extends "f5v3"
        ? | {
              readonly kind: "settings";
              readonly settings: PhilipsAsvTaggedSettings;
            }
          | { readonly kind: "alarms"; readonly alarms: PhilipsAsvTaggedAlarms }
        : never)
    | {
        readonly kind:
          | "mask-on"
          | "mask-off"
          | "equipment-off"
          | "elapsed"
          | "humidifier-change";
        readonly deltaSeconds: number;
        readonly knownDeltaSumSeconds: number;
        readonly relativeSeconds: number | null;
        readonly humidifier:
          | (P extends "f5v0"
              ? PhilipsHumidifier50
              : P extends "f5v3"
                ? PhilipsHumidifierV3
                : PhilipsHumidifier60)
          | null;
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
