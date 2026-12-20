import { HealthImportError } from "../../files/binary.js";
import { nativePrs1Settings, prs1SettingsIndex } from "./tagged-settings.js";
import { fixedHumidifier50 } from "./fixed-settings.js";
import { reportHumidifier } from "./report-settings.js";
import type {
  PhilipsVentilatorReportProfile,
  PhilipsVentilatorPressure,
  PhilipsVentilatorModeEvidence,
  PhilipsVentilatorHumidifier3,
  PhilipsVentilatorFixedSettings,
  PhilipsVentilatorSettingValue,
  PhilipsVentilatorSettingEntry,
  PhilipsVentilatorTaggedSettings,
  PhilipsVentilatorTaggedAlarms,
} from "./ventilator-report-types.js";

const baseModes = new Map([
  [0, "cpap"],
  [1, "spontaneous"],
  [2, "spontaneous-timed"],
  [4, "pressure-control"],
] as const);
function mode(
  baseDigital: number | null,
  modifierDigital: number | null,
): PhilipsVentilatorModeEvidence {
  const baseMode =
    baseDigital === null
      ? null
      : (baseModes.get(baseDigital as 0 | 1 | 2 | 4) ?? null);
  let resolved: PhilipsVentilatorModeEvidence["mode"] = null,
    flexMode: PhilipsVentilatorModeEvidence["flexMode"] = null;
  if (
    modifierDigital === 0 &&
    (baseMode === "cpap" ||
      baseMode === "spontaneous" ||
      baseMode === "spontaneous-timed")
  ) {
    resolved = baseMode;
    flexMode = baseMode === "cpap" ? "none" : "rise-time";
  }
  if (modifierDigital === 1 && baseMode === "spontaneous") {
    resolved = baseMode;
    flexMode = "bi-flex";
  }
  if (
    modifierDigital === 2 &&
    (baseMode === "spontaneous-timed" || baseMode === "pressure-control")
  ) {
    resolved =
      baseMode === "spontaneous-timed"
        ? "spontaneous-timed-avaps"
        : "pressure-control-avaps";
    flexMode = "rise-time";
  }
  return Object.freeze({
    baseDigital,
    modifierDigital,
    baseMode,
    mode: resolved,
    flexMode,
  });
}
function pressure<P extends PhilipsVentilatorReportProfile>(
  profile: P,
  digital: number,
): PhilipsVentilatorPressure<P> {
  const gain = profile === "f3v6" ? 0.125 : 0.1;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O",
  }) as PhilipsVentilatorPressure<P>;
}
const u16 = (data: Uint8Array, at: number) => data[at] + 256 * data[at + 1];
export function ventilatorHumidifier3(
  raw: Uint8Array,
): PhilipsVentilatorHumidifier3 {
  const a = raw[0],
    b = raw[1],
    humidityLevel = a & 7,
    tubeHumidityLevelCandidate = (a >>> 5) & 7,
    tubeTemperatureLevel = b & 7;
  const classicBit = !!(b & 128),
    adaptiveBit = !!(b & 8),
    tubePresentBit = !!(b & 16),
    noDataBits = b & 0x60;
  const modeConflict = adaptiveBit && (tubePresentBit || classicBit);
  const selected =
    noDataBits || modeConflict
      ? null
      : tubePresentBit
        ? "heated-tube"
        : adaptiveBit
          ? "adaptive"
          : classicBit
            ? "fixed"
            : null;
  return Object.freeze({
    layout: "f3v3",
    raw,
    humidityLevel,
    tubeHumidityLevelCandidate,
    tubeTemperatureLevel,
    expectedBit40: !!(a & 64),
    unexpectedBits: a & 0x98,
    classicBit,
    adaptiveBit,
    tubePresentBit,
    noDataBits,
    modeConflict,
    mode: selected,
    present: noDataBits ? null : true,
    activeHumidityLevel:
      selected === null
        ? null
        : selected === "heated-tube"
          ? tubeHumidityLevelCandidate
          : humidityLevel,
    outsideExpectedRange:
      humidityLevel > 5 ||
      tubeHumidityLevelCandidate > 5 ||
      tubeTemperatureLevel > 5,
  });
}
// Relative to the actual BODY. F3V0 inserts one byte before the source's code-relative settings prefix.
const fields3 = Object.freeze([
  ...Array.from({ length: 15 }, (_, i) => i + 1),
  ...Array.from({ length: 10 }, (_, i) => i + 17),
]);
const fields0 = Object.freeze([
  0,
  ...Array.from({ length: 15 }, (_, i) => i + 2),
  ...Array.from({ length: 7 }, (_, i) => i + 18),
]);
const unknown3 = Object.freeze([0, 16]),
  unknown0 = Object.freeze([1, 17]);
export function ventilatorFixedSettings<P extends "f3v0" | "f3v3">(
  profile: P,
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsVentilatorFixedSettings<P> {
  const v0 = profile === "f3v0",
    fields = v0 ? fields0 : fields3;
  if (raw.length !== (v0 ? 25 : 27)) throw new HealthImportError("format");
  if (budget.remaining < fields.length) throw new HealthImportError("capacity");
  budget.remaining -= fields.length;
  const d = v0 ? raw.subarray(1) : raw,
    context = mode(d[1], d[2]),
    flexMode = context.flexMode;
  const backup =
    context.mode === "spontaneous-timed" ||
    context.mode === "spontaneous-timed-avaps" ||
    context.mode === "pressure-control-avaps";
  const isAvaps =
    context.mode === "spontaneous-timed-avaps" ||
    context.mode === "pressure-control-avaps";
  const alarmAt = v0 ? 21 : 24,
    alarmBytes = d.subarray(alarmAt, alarmAt + 3),
    a = alarmBytes[0],
    b = alarmBytes[1];
  const lockDigital =
    flexMode === "bi-flex" ? d[12] : flexMode === "rise-time" ? d[10] : null;
  return Object.freeze({
    layout: "fixed",
    encoding: "f3v03",
    raw,
    fieldOffsets: fields,
    uninterpretedOffsets: v0 ? unknown0 : unknown3,
    insertedPrefixByte: v0 ? raw[0] : null,
    mode: context,
    pressure: Object.freeze({
      epapSlot: pressure(profile, u16(d, 3)),
      ipapMinimumSlot: pressure(profile, u16(d, 5)),
      ipapMaximumSlot: pressure(profile, u16(d, 7)),
      derivedSupport: null,
    }),
    flex: Object.freeze({
      riseTimeDigital: d[9],
      riseLockDigital: d[10],
      biFlexLevelDigital: d[11],
      biFlexLockDigital: d[12],
      mode: flexMode,
      selectedLevel:
        flexMode === "bi-flex" ? d[11] : flexMode === "rise-time" ? d[9] : null,
      locked: lockDigital === 0 ? false : lockDigital === 1 ? true : null,
      levelsAgree: d[9] === d[11],
    }),
    tidalVolume: Object.freeze({
      digital: d[13],
      gain: 10,
      unit: "mL",
      value: isAvaps ? d[13] * 10 : null,
    }),
    backup: Object.freeze({
      rateDigital: d[14],
      inspirationDigital: d[15],
      mode: backup ? "fixed" : null,
      rateBpm: backup ? d[14] : null,
      timedInspirationSeconds: backup ? d[15] / 10 : null,
    }),
    ramp: Object.freeze({
      minutes: d[17],
      pressure: pressure(profile, d[18]),
      highByteCandidate: d[19],
      combinedWordCandidate: u16(d, 18),
    }),
    humidifier: v0
      ? fixedHumidifier50(d.subarray(20, 21))
      : ventilatorHumidifier3(d.subarray(20, 22)),
    menu: v0
      ? null
      : Object.freeze({
          resistanceByte: d[22],
          resistanceLocked: !!(d[22] & 128),
          resistanceLevel: (d[22] & 127) === 16 ? 1 : null,
          tubingByte: d[23],
          tubingLocked: !!(d[23] & 128),
          diameterDigital: d[23] & 127,
          diameterMillimeters:
            (d[23] & 127) === 15 ? 15 : (d[23] & 127) === 22 ? 22 : null,
        }),
    alarms: Object.freeze({
      raw: alarmBytes,
      interpretation: v0 ? "f3v0-alarms" : "unresolved",
      firstDigital: a,
      secondDigital: b,
      thirdDigital: alarmBytes[2],
      apneaSeconds: v0 ? (a === 0 || a === 10 || a === 30 ? a : null) : null,
      disconnectSeconds: v0 ? (b === 0 || b === 15 ? b : null) : null,
      lowMinuteVentilationUnit: null,
    }),
  }) as PhilipsVentilatorFixedSettings<P>;
}
/** Active F3V6 tag facts only;conflicting ASV/F0 tag meanings are not reused. */
export const philipsVentilatorSettingCodes = Object.freeze({
  mode: 0,
  modifier: 1,
  opaqueOptions: 2,
  cpapPressure: 3,
  epapPressure: 4,
  ipapPressure: 7,
  ipapMinimum: 8,
  ipapMaximum: 9,
  tidalVolume: 0x19,
  backup: 0x1e,
  rampTime: 0x2c,
  rampPressure: 0x2d,
  flexLevel: 0x2e,
  flexLock: 0x2f,
  humidifier: 0x35,
  maskResistanceLock: 0x36,
  maskResistance: 0x38,
  tubingLock: 0x39,
  tubing: 0x3b,
  optionalScreens: 0x3c,
} as const);
const known = new Set<number>(Object.values(philipsVentilatorSettingCodes));
const minimum = (code: number) =>
  code === 0x1e ? 3 : code === 0x35 ? 2 : known.has(code) ? 1 : 0;
function taggedValue(
  code: number,
  data: Uint8Array,
  context: PhilipsVentilatorModeEvidence,
): PhilipsVentilatorSettingValue {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, baseMode: mode(d, null).baseMode };
    case 1:
      return { kind: "ventilation-modifier", digital: d, context };
    case 3:
    case 4:
    case 7:
    case 8:
    case 9:
    case 0x2d:
      return {
        kind: "pressure",
        name:
          code === 3
            ? "cpap"
            : code === 4
              ? "epap"
              : code === 7
                ? "ipap"
                : code === 8
                  ? "ipap-minimum"
                  : code === 9
                    ? "ipap-maximum"
                    : "ramp",
        pressure: pressure("f3v6", d),
      };
    case 0x19:
      return {
        kind: "tidal-volume",
        digital: d,
        value: d * 10,
        gain: 10,
        unit: "mL",
      };
    case 0x1e:
      return {
        kind: "backup",
        digital: d,
        mode: d === 0 ? "off" : d === 2 ? "fixed" : null,
        rateDigital: data[1],
        inspirationDigital: data[2],
        rateBpm: d === 2 ? data[1] : null,
        timedInspirationSeconds: d === 2 ? data[2] / 10 : null,
        outsideExpectedRange:
          d === 2 &&
          (data[1] < 9 || data[1] > 15 || data[2] < 8 || data[2] > 20),
        inactiveHasNonzeroParameters:
          d === 0 && (data[1] !== 0 || data[2] !== 0),
      };
    case 0x2c:
      return { kind: "ramp-time", minutes: d };
    case 0x2e:
      return {
        kind: "flex-level",
        digital: d,
        contextMode: context.flexMode,
        outsideExpectedRange:
          context.flexMode === "bi-flex"
            ? d < 1 || d > 3
            : context.flexMode === "rise-time"
              ? d < 1 || d > 6
              : null,
      };
    case 0x2f:
    case 0x36:
    case 0x39:
    case 0x3c:
      return {
        kind: "flag",
        name:
          code === 0x2f
            ? "flexLock"
            : code === 0x36
              ? "maskResistanceLock"
              : code === 0x39
                ? "tubingLock"
                : "optionalScreens",
        digital: d,
        enabled: d === 0 ? false : d === 128 ? true : null,
      };
    case 0x35:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2)),
      };
    case 0x38:
      return { kind: "mask-resistance", level: d };
    case 0x3b:
      return {
        kind: "tubing",
        digital: d,
        diameterMillimeters: d === 0 ? 22 : d === 1 || d === 2 ? 15 : null,
        heated: d <= 2 ? d === 2 : null,
      };
    default:
      return { kind: "opaque", knownCode: known.has(code) };
  }
}
function declaration(set: Set<number>, count: number) {
  return Object.freeze({
    state:
      count === 0
        ? "absent"
        : count === 1
          ? "single"
          : set.size === 1
            ? "repeated-identical"
            : "conflicting",
    digital: set.size === 1 ? set.values().next().value! : null,
  } as const);
}
export function ventilatorTaggedSettings(
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsVentilatorTaggedSettings {
  const entries: PhilipsVentilatorSettingEntry[] = [],
    bases = new Set<number>(),
    modifiers = new Set<number>();
  let baseCount = 0,
    modifierCount = 0,
    context = mode(null, null);
  for (const native of nativePrs1Settings(raw, budget, minimum)) {
    const { used, ...entry } = native;
    if (entry.code === 0) {
      bases.add(entry.data[0]);
      baseCount++;
    }
    if (entry.code === 1) {
      modifiers.add(entry.data[0]);
      modifierCount++;
    }
    if (entry.code === 0 || entry.code === 1)
      context = mode(
        bases.size === 1 ? bases.values().next().value! : null,
        modifiers.size === 1 ? modifiers.values().next().value! : null,
      );
    const value = Object.freeze(taggedValue(entry.code, entry.data, context));
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: entry.data.subarray(value.kind === "opaque" ? 0 : used),
        value,
      }),
    );
  }
  const base = declaration(bases, baseCount),
    modifier = declaration(modifiers, modifierCount);
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries),
    mode: Object.freeze({
      base,
      modifier,
      interpretation: mode(base.digital, modifier.digital),
    }),
  });
}
export function ventilatorTaggedAlarms(
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsVentilatorTaggedAlarms {
  const entries: PhilipsVentilatorTaggedAlarms["entries"][number][] = [];
  for (const native of nativePrs1Settings(raw, budget, (code) =>
    code <= 3 ? 1 : 0,
  )) {
    const { used: _used, ...entry } = native,
      d = entry.data[0];
    const value: PhilipsVentilatorTaggedAlarms["entries"][number]["value"] =
      entry.code <= 2
        ? Object.freeze({
            kind:
              entry.code === 0
                ? "apnea-alarm"
                : entry.code === 1
                  ? "low-minute-ventilation-alarm"
                  : "disconnect-alarm",
            digital: d,
            seconds:
              entry.code === 0
                ? d <= 2
                  ? d * 10
                  : null
                : entry.code === 2 && d === 0
                  ? 0
                  : null,
            outsideExpectedRange:
              entry.code === 0 ? d > 2 : entry.code === 1 ? d > 1 : d !== 0,
          })
        : Object.freeze({ kind: "opaque", knownCode: entry.code === 3 });
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: entry.data.subarray(value.kind === "opaque" ? 0 : 1),
        value,
      }),
    );
  }
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries),
  });
}
