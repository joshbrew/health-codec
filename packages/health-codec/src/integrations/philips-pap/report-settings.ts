import { nativePrs1Settings, prs1SettingsIndex } from "./tagged-settings.js";
import type {
  PhilipsHumidifierV3,
  PhilipsReportPressure,
  PhilipsTherapyMode,
  PhilipsSettingValue,
  PhilipsSettingEntry,
  PhilipsTaggedReportSettings,
} from "./report-types.js";

/** F0V6 native tag facts. Read-only decoding;these are reported configuration,never setters or measured therapy. */
export const philipsReportSettingCodes = Object.freeze({
  mode: 0x00,
  opaqueOptions: 0x01,
  cpapPressure: 0x0a,
  cpapCheckPressure: 0x0c,
  autoCpapPressure: 0x0d,
  bilevelPressure: 0x0e,
  autoBilevelPressure: 0x0f,
  autoTrial: 0x10,
  ezStart: 0x2a,
  rampType: 0x2b,
  rampTime: 0x2c,
  rampPressure: 0x2d,
  flexMode: 0x2e,
  flexLock: 0x2f,
  flexLevel: 0x30,
  humidifier: 0x35,
  maskResistanceLock: 0x36,
  maskResistance: 0x38,
  tubingLock: 0x39,
  tubing: 0x3b,
  optionalScreens: 0x3c,
  autoOn: 0x3e,
  autoOff: 0x3f,
  alternateTubing: 0x40,
  autoCpapEzStart: 0x42,
  opaque43: 0x43,
  opaque44: 0x44,
  humidifierTargetTime: 0x45,
  newerTubing: 0x46,
  opaque48: 0x48,
  patientControlsAccess: 0x4a,
  patientDataAccess: 0x4b,
} as const);
const known = new Set<number>(Object.values(philipsReportSettingCodes));
const flags = Object.freeze({
  0x2f: "flexLock",
  0x36: "maskResistanceLock",
  0x39: "tubingLock",
  0x3c: "optionalScreens",
  0x3e: "autoOn",
  0x3f: "autoOff",
  0x4a: "patientControlsAccess",
  0x4b: "patientDataAccess",
} as const);
const modes = [
  "cpap",
  "bilevel",
  "auto-cpap",
  "auto-bilevel",
  "cpap-check",
] as const;
const humidifierModes = [
  "fixed",
  "adaptive",
  "heated-tube",
  "passover",
  "absent",
  "error",
] as const;
const mode = (value: number | null): PhilipsTherapyMode | null =>
  value !== null && value < modes.length ? modes[value] : null;
const pressure = (digital: number): PhilipsReportPressure =>
  Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });

/** Shared by settings/mask-on/humidifier-change records. Preserve independent levels,unknown modes and reserved bits. */
export function reportHumidifier(raw: Uint8Array): PhilipsHumidifierV3 {
  const a = raw[0],
    b = raw[1],
    modeCode = a >>> 5;
  const present = modeCode === 4 ? false : modeCode <= 5 ? true : null;
  const humidityLevel = (a >>> 2) & 7,
    tubeHumidityLevel = (b >>> 2) & 7,
    tubeTemperatureLevel = b >>> 5;
  return Object.freeze({
    raw,
    modeCode,
    mode: humidifierModes[modeCode] ?? null,
    present,
    humidityLevel,
    tubeHumidityLevel,
    tubeTemperatureLevel,
    activeHumidityLevel:
      present === true
        ? modeCode === 2
          ? tubeHumidityLevel
          : humidityLevel
        : null,
    reservedLowBits: Object.freeze([a & 3, b & 3]) as readonly [number, number],
    levelsAgree: humidityLevel === tubeHumidityLevel,
    humidityOutsideExpectedRange: humidityLevel > 5 || tubeHumidityLevel > 5,
    heatedTubeTemperatureOutsideExpectedRange:
      modeCode === 2 && tubeTemperatureLevel > 5,
  });
}
function flex(
  digital: number,
  contextMode: PhilipsTherapyMode | null,
): Extract<PhilipsSettingValue, { kind: "flex-mode" }> {
  let result: Extract<PhilipsSettingValue, { kind: "flex-mode" }>["mode"] =
    null;
  if (digital === 0) result = "none";
  if (digital === 0x80) {
    if (
      contextMode === "cpap" ||
      contextMode === "cpap-check" ||
      contextMode === "auto-cpap"
    )
      result = "c-flex";
    if (contextMode === "bilevel" || contextMode === "auto-bilevel")
      result = "bi-flex";
  }
  if (digital === 0x90) {
    if (contextMode === "cpap" || contextMode === "cpap-check")
      result = "c-flex-plus";
    if (contextMode === "auto-cpap") result = "a-flex";
  }
  if (
    digital === 0xa0 &&
    (contextMode === "bilevel" || contextMode === "auto-bilevel")
  )
    result = "rise-time";
  if (digital === 0xb0 && contextMode === "auto-cpap") result = "p-flex";
  return { kind: "flex-mode", digital, contextMode, mode: result };
}
function value(
  code: number,
  data: Uint8Array,
  contextMode: PhilipsTherapyMode | null,
): PhilipsSettingValue {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, mode: mode(d) };
    case 0x0a:
      return { kind: "cpap-pressure", pressure: pressure(d) };
    case 0x0c:
      return {
        kind: "cpap-check-pressure",
        minimum: pressure(d),
        maximum: pressure(data[1]),
        initial: pressure(data[2]),
      };
    case 0x0d:
      return {
        kind: "auto-cpap-pressure",
        minimum: pressure(d),
        maximum: pressure(data[1]),
      };
    case 0x0e:
      return {
        kind: "bilevel-pressure",
        epap: pressure(d),
        ipap: pressure(data[1]),
        pressureSupport: pressure(data[1] - d),
      };
    case 0x0f:
      return {
        kind: "auto-bilevel-pressure",
        epapMinimum: pressure(d),
        ipapMaximum: pressure(data[1]),
        supportMinimum: pressure(data[2]),
        supportMaximum: pressure(data[3]),
      };
    case 0x10:
      return {
        kind: "auto-trial",
        durationDays: d,
        minimum: pressure(data[1]),
        maximum: pressure(data[2]),
      };
    case 0x2a:
    case 0x42:
      return {
        kind: "ez-start",
        digital: d,
        enabled: null,
        interpretation: "ambiguous-in-reference",
      };
    case 0x2b:
      return {
        kind: "ramp-type",
        digital: d,
        mode: d === 0 ? "linear" : d === 0x80 ? "smart-ramp" : null,
      };
    case 0x2c:
      return { kind: "ramp-time", minutes: d };
    case 0x2d:
      return { kind: "ramp-pressure", pressure: pressure(d) };
    case 0x2e:
      return flex(d, contextMode);
    case 0x30:
      return { kind: "flex-level", level: d };
    case 0x35:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2)),
      };
    case 0x38:
      return { kind: "mask-resistance", level: d };
    case 0x3b:
    case 0x40:
    case 0x46:
      return {
        kind: "tubing",
        digital: d,
        diameterMillimeters:
          d === 0
            ? 22
            : d === 1 || d === 2
              ? 15
              : d === 3 || d === 4
                ? 12
                : null,
        heated: d === 2 ? true : d <= 3 ? false : null,
      };
    case 0x45:
      return {
        kind: "humidifier-target-time",
        digital: d,
        mode:
          d === 0
            ? "off"
            : d === 1
              ? "auto"
              : d >= 40 && d <= 100 && d % 5 === 0
                ? "duration"
                : "unknown",
        hours: d >= 40 && d <= 100 && d % 5 === 0 ? d * 0.1 : null,
      };
  }
  const flagName = flags[code as keyof typeof flags];
  if (flagName)
    return {
      kind: "flag",
      name: flagName,
      digital: d,
      enabled: d === 0 ? false : d === 0x80 ? true : null,
    };
  return { kind: "opaque", knownCode: known.has(code) };
}
const minimum = (code: number) =>
  code === 0x0c || code === 0x10
    ? 3
    : code === 0x0d || code === 0x0e || code === 0x35
      ? 2
      : code === 0x0f
        ? 4
        : known.has(code)
          ? 1
          : 0;
/** Internal nested TLV reader. Global per-chunk budget,strict tails,no duplicate collapse or reference heuristics/defaults. */
export function reportSettings(
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsTaggedReportSettings {
  const entries: PhilipsSettingEntry[] = [],
    modeValues: number[] = [];
  const seenModes = new Set<number>();
  for (const native of nativePrs1Settings(raw, budget, minimum)) {
    const { code, data, used } = native;
    if (code === 0) {
      modeValues.push(data[0]);
      seenModes.add(data[0]);
    }
    const contextMode = seenModes.size === 1 ? mode(modeValues[0]) : null;
    const decoded = Object.freeze(value(code, data, contextMode));
    const entry = Object.freeze({
      index: entries.length,
      code,
      offset: native.offset,
      length: native.length,
      raw: native.raw,
      data,
      extension: data.subarray(decoded.kind === "opaque" ? 0 : used),
      value: decoded,
    });
    entries.push(entry);
  }
  const { byCode, duplicateCodes } = prs1SettingsIndex(entries);
  const state = !modeValues.length
    ? "absent"
    : modeValues.length === 1
      ? "single"
      : seenModes.size === 1
        ? "repeated-identical"
        : "conflicting";
  const digital = seenModes.size === 1 ? modeValues[0] : null;
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    byCode: Object.freeze(byCode),
    duplicateCodes,
    mode: Object.freeze({ state, digital, mode: mode(digital) }),
  });
}
