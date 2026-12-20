import type { PhilipsReportPressure, PhilipsTherapyMode } from "./report-types.js";
export interface PhilipsHumidifier50 {
    readonly layout: "series50";
    readonly raw: Uint8Array;
    readonly present: boolean;
    readonly mode: "fixed";
    readonly humidityLevel: number;
    readonly activeHumidityLevel: number | null;
    readonly unknownBits: number;
    readonly outsideExpectedRange: boolean;
}
export interface PhilipsHumidifier60 {
    readonly layout: "series60";
    readonly raw: Uint8Array;
    readonly humidityLevel: number;
    /** Source mask is explicitly tentative;preserved as a candidate,never silently corrected. */
    readonly tubeHumidityLevelCandidate: number;
    readonly tubeTemperatureLevel: number;
    readonly classicBit: boolean;
    readonly adaptiveBit: boolean;
    readonly heatedTubeBit: boolean;
    readonly noDataBit: boolean;
    readonly unknownBit20: boolean;
    readonly reservedBits: readonly [number, number];
    readonly mode: "fixed" | "adaptive" | "heated-tube" | null;
    /** No-data does not authenticate physical disconnection. */
    readonly present: true | null;
    readonly activeHumidityLevel: number | null;
    readonly modeConflict: boolean;
    readonly outsideExpectedRange: boolean;
}
export interface PhilipsFixedFlex {
    readonly digital: number;
    readonly enabled: boolean;
    readonly locked: boolean;
    readonly plainFlexBit: boolean;
    readonly riseTimeBit: boolean;
    readonly plusBit: boolean;
    readonly level: number;
    readonly reservedBits: number;
    readonly mode: "none" | "c-flex" | "c-flex-plus" | "a-flex" | "bi-flex" | "rise-time" | "flex" | null;
}
export type PhilipsFixedPressure = {
    readonly kind: "cpap";
    readonly pressure: PhilipsReportPressure;
} | {
    readonly kind: "auto-cpap" | "auto-trial";
    readonly minimum: PhilipsReportPressure;
    readonly maximum: PhilipsReportPressure;
} | {
    readonly kind: "bilevel";
    readonly epap: PhilipsReportPressure;
    readonly ipap: PhilipsReportPressure;
    readonly support: PhilipsReportPressure;
} | {
    readonly kind: "auto-bilevel";
    readonly epapMinimum: PhilipsReportPressure;
    readonly ipapMaximum: PhilipsReportPressure;
    readonly supportMinimum: PhilipsReportPressure | null;
    readonly supportMaximum: PhilipsReportPressure;
    readonly inferredEpapMaximum: null;
    readonly inferredIpapMinimum: null;
} | {
    readonly kind: "cpap-check";
    readonly minimumSlot: PhilipsReportPressure;
    readonly maximumSlot: PhilipsReportPressure;
    readonly selectedPressure: null;
} | {
    readonly kind: "unresolved";
};
/** Actual fixed equipment-on bytes,not synthetic TLV entries. Absent newer menu/duration fields stay null;unknown bytes remain in raw/offsets. */
export interface PhilipsFixedReportSettings<P extends "f0v2" | "f0v3" | "f0v4" | "f0v5" = "f0v2" | "f0v3" | "f0v4" | "f0v5"> {
    readonly layout: "fixed";
    readonly encoding: P extends "f0v2" | "f0v3" ? "f0v23" : "f0v45";
    readonly raw: Uint8Array;
    /** Offsets relative to equipment-on data. These are byte fields used for the shared maxSettings accounting. */
    readonly fieldOffsets: readonly number[];
    readonly uninterpretedOffsets: readonly number[];
    readonly mode: {
        readonly digital: number;
        readonly mode: PhilipsTherapyMode | null;
    };
    readonly pressureBytes: {
        readonly minimum: number;
        readonly maximum: number;
        readonly supportMinimum: number | null;
        readonly supportMaximum: number;
    };
    readonly pressure: PhilipsFixedPressure;
    readonly ramp: {
        readonly minutes: number;
        readonly pressure: PhilipsReportPressure;
        readonly enabled: boolean;
    };
    readonly flex: PhilipsFixedFlex;
    readonly humidifier: P extends "f0v2" | "f0v3" ? PhilipsHumidifier50 : PhilipsHumidifier60;
    readonly optionsByte: number | null;
    readonly menu: P extends "f0v5" ? null : {
        readonly resistanceByte: number;
        readonly resistanceLevel: number;
        readonly resistanceLocked: boolean;
        readonly resistanceStatusBit: boolean | null;
        readonly hose15Bit: boolean;
        readonly hoseDiameterMillimeters: 15 | 22 | null;
        readonly tubingLocked: boolean | null;
        readonly unknownResistanceBits: number;
        readonly controlByte: number;
        readonly autoOn: boolean;
        readonly autoOff: boolean;
        readonly maskAlert: boolean;
        readonly optionalScreens: boolean;
        readonly unknownControlBits: number;
    };
    readonly autoTrialDurationRaw: P extends "f0v4" ? number : null;
    readonly autoTrialDurationDays: P extends "f0v4" ? number | null : null;
}
