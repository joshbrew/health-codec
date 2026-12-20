import { HealthImportError } from "../../files/binary.js";
import type {
  PhilipsTherapyMode,
  PhilipsReportPressure,
} from "./report-types.js";
import type {
  PhilipsFixedReportSettings,
  PhilipsFixedFlex,
  PhilipsFixedPressure,
  PhilipsHumidifier50,
  PhilipsHumidifier60,
} from "./fixed-report-types.js";

const pressure = (digital: number): PhilipsReportPressure =>
  Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });
const modes23 = new Map<number, PhilipsTherapyMode>([
  [0, "cpap"],
  [1, "bilevel"],
  [2, "auto-cpap"],
  [3, "auto-bilevel"],
]);
const modes45 = new Map<number, PhilipsTherapyMode>([
  [0, "cpap"],
  [0x20, "bilevel"],
  [0x40, "auto-cpap"],
  [0x60, "auto-bilevel"],
  [0x80, "auto-trial"],
  [0xa0, "cpap-check"],
]);
export function fixedHumidifier50(raw: Uint8Array): PhilipsHumidifier50 {
  const digital = raw[0],
    present = !!(digital & 0x80),
    humidityLevel = digital & 7;
  return Object.freeze({
    layout: "series50",
    raw,
    present,
    mode: "fixed",
    humidityLevel,
    activeHumidityLevel: present ? humidityLevel : null,
    unknownBits: digital & 0x78,
    outsideExpectedRange: humidityLevel > 5,
  });
}
export function fixedHumidifier60(raw: Uint8Array): PhilipsHumidifier60 {
  const a = raw[0],
    b = raw[1],
    humidityLevel = a & 7,
    tubeHumidityLevelCandidate = (a >>> 4) & 7,
    tubeTemperatureLevel = (a >>> 7) + (b & 3) * 2;
  const classicBit = !!(b & 0x40),
    adaptiveBit = !!(b & 4),
    heatedTubeBit = !!(b & 8),
    noDataBit = !!(b & 0x10);
  const modeConflict =
    (heatedTubeBit && adaptiveBit) || (adaptiveBit && classicBit);
  const mode =
    noDataBit || modeConflict
      ? null
      : heatedTubeBit
        ? "heated-tube"
        : adaptiveBit
          ? "adaptive"
          : classicBit
            ? "fixed"
            : null;
  return Object.freeze({
    layout: "series60",
    raw,
    humidityLevel,
    tubeHumidityLevelCandidate,
    tubeTemperatureLevel,
    classicBit,
    adaptiveBit,
    heatedTubeBit,
    noDataBit,
    unknownBit20: !!(b & 0x20),
    reservedBits: Object.freeze([a & 8, b & 0x80]) as readonly [number, number],
    mode,
    present: noDataBit ? null : true,
    activeHumidityLevel:
      mode === "heated-tube"
        ? tubeHumidityLevelCandidate
        : mode
          ? humidityLevel
          : null,
    modeConflict,
    outsideExpectedRange:
      humidityLevel > 5 ||
      tubeHumidityLevelCandidate > 5 ||
      tubeTemperatureLevel > 5,
  });
}
function flex(
  digital: number,
  therapy: PhilipsTherapyMode | null,
  fv: number,
): PhilipsFixedFlex {
  const enabled = !!(digital & 0x80),
    locked = !!(digital & 0x40),
    plainFlexBit = !!(digital & 0x20),
    riseTimeBit = !!(digital & 0x10),
    plusBit = !!(digital & 8);
  let mode: PhilipsFixedFlex["mode"] = enabled ? null : "none";
  if (enabled) {
    if (
      riseTimeBit &&
      !plusBit &&
      !plainFlexBit &&
      (therapy === "bilevel" || therapy === "auto-bilevel")
    )
      mode = "rise-time";
    else if (!riseTimeBit && plusBit && !plainFlexBit) {
      if (therapy === "cpap" || therapy === "cpap-check") mode = "c-flex-plus";
      if (therapy === "auto-cpap" || therapy === "auto-trial") mode = "a-flex";
    } else if (
      !riseTimeBit &&
      !plusBit &&
      plainFlexBit &&
      fv === 5 &&
      therapy === "auto-cpap"
    )
      mode = "flex";
    else if (!riseTimeBit && !plusBit && !plainFlexBit) {
      if (therapy === "bilevel" || therapy === "auto-bilevel") mode = "bi-flex";
      if (
        therapy === "cpap" ||
        therapy === "cpap-check" ||
        therapy === "auto-cpap" ||
        therapy === "auto-trial"
      )
        mode = "c-flex";
    }
  }
  return Object.freeze({
    digital,
    enabled,
    locked,
    plainFlexBit,
    riseTimeBit,
    plusBit,
    level: digital & 3,
    reservedBits: digital & 4,
    mode,
  });
}
const fields23 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 11]);
const fields4 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16]);
const fields5 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
const unknown23Short = Object.freeze([0, 10, 12]),
  unknown23Long = Object.freeze([0, 10, 12, 13, 14]);
const unknown4 = Object.freeze([0, 13, 15, 17, 18, 19, 20, 21, 22, 23]),
  unknown5 = Object.freeze([0, 12, 13, 14]);
/** Source offsets include record code;all offsets here exclude it. Bounded to the actual equipment-on record;no reference reads into the following record or hidden default pressure support. */
export function fixedReportSettings(
  fv: 2 | 3 | 4 | 5,
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsFixedReportSettings {
  if (raw.length < 13) throw new HealthImportError("truncated");
  const older = fv <= 3,
    extended = fv === 4;
  if (extended && raw.length < 18) throw new HealthImportError("truncated");
  const fieldOffsets = older ? fields23 : extended ? fields4 : fields5;
  if (budget.remaining < fieldOffsets.length)
    throw new HealthImportError("capacity");
  budget.remaining -= fieldOffsets.length;
  const mode = (older ? modes23 : modes45).get(raw[1]) ?? null,
    minimum = raw[2],
    maximum = raw[3],
    supportMinimum = older ? null : raw[4],
    supportMaximum = older ? raw[4] : raw[5];
  let value: PhilipsFixedPressure = { kind: "unresolved" };
  if (mode === "cpap") value = { kind: mode, pressure: pressure(minimum) };
  if (mode === "auto-cpap" || mode === "auto-trial")
    value = {
      kind: mode,
      minimum: pressure(minimum),
      maximum: pressure(maximum),
    };
  if (mode === "bilevel")
    value = {
      kind: mode,
      epap: pressure(minimum),
      ipap: pressure(maximum),
      support: pressure(maximum - minimum),
    };
  if (mode === "auto-bilevel")
    value = {
      kind: mode,
      epapMinimum: pressure(minimum),
      ipapMaximum: pressure(maximum),
      supportMinimum: supportMinimum === null ? null : pressure(supportMinimum),
      supportMaximum: pressure(supportMaximum),
      inferredEpapMaximum: null,
      inferredIpapMinimum: null,
    };
  if (mode === "cpap-check")
    value = {
      kind: mode,
      minimumSlot: pressure(raw[4]),
      maximumSlot: pressure(raw[5]),
      selectedPressure: null,
    };
  const menuAvailable = older || extended,
    resist = older ? raw[9] : extended ? raw[12] : null,
    control = older ? raw[11] : extended ? raw[14] : null;
  const menu: PhilipsFixedReportSettings["menu"] = menuAvailable
    ? Object.freeze({
        resistanceByte: resist!,
        resistanceLevel: older ? resist! & 7 : (resist! >>> 3) & 7,
        resistanceLocked: !!(resist! & (older ? 0x80 : 0x40)),
        resistanceStatusBit: older ? !!(resist! & 0x40) : null,
        hose15Bit: !!(resist! & (older ? 8 : 1)),
        hoseDiameterMillimeters: older ? null : resist! & 1 ? 15 : 22,
        tubingLocked: older ? null : !!(resist! & 2),
        unknownResistanceBits: resist! & (older ? 0x30 : 0x84),
        controlByte: control!,
        autoOn: !!(control! & 0x40),
        autoOff: !!(control! & 0x10),
        maskAlert: !!(control! & 4),
        optionalScreens: !!(control! & 2),
        unknownControlBits: control! & 0xa9,
      })
    : null;
  const minutes = raw[older ? 5 : 7],
    autoTrialDurationRaw = extended ? raw[16] : null;
  return Object.freeze({
    layout: "fixed",
    encoding: older ? "f0v23" : "f0v45",
    raw,
    fieldOffsets: Object.freeze(fieldOffsets),
    uninterpretedOffsets: older
      ? raw.length === 13
        ? unknown23Short
        : unknown23Long
      : extended
        ? unknown4
        : unknown5,
    mode: Object.freeze({ digital: raw[1], mode }),
    pressureBytes: Object.freeze({
      minimum,
      maximum,
      supportMinimum,
      supportMaximum,
    }),
    pressure: Object.freeze(value),
    ramp: Object.freeze({
      minutes,
      pressure: pressure(raw[older ? 6 : 8]),
      enabled: minutes > 0,
    }),
    flex: flex(raw[older ? 7 : 9], mode, fv),
    humidifier: older
      ? fixedHumidifier50(raw.subarray(8, 9))
      : fixedHumidifier60(raw.subarray(10, 12)),
    optionsByte: older ? null : raw[6],
    menu,
    autoTrialDurationRaw,
    autoTrialDurationDays: mode === "auto-trial" ? autoTrialDurationRaw : null,
  });
}
