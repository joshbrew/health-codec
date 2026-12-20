import { HealthImportError } from "../../files/binary.js";
import { nativePrs1Settings, prs1SettingsIndex } from "./tagged-settings.js";
import { reportHumidifier } from "./report-settings.js";
import { fixedHumidifier50, fixedHumidifier60 } from "./fixed-settings.js";
import type {
  PhilipsAsvReportProfile,
  PhilipsAsvPressure,
  PhilipsAsvPressureSettings,
  PhilipsAsvBackup,
  PhilipsAsvAlarmValue,
  PhilipsAsvFixedSettings,
  PhilipsAsvSettingValue,
  PhilipsAsvSettingEntry,
  PhilipsAsvTaggedSettings,
  PhilipsAsvTaggedAlarms,
} from "./asv-report-types.js";

function pressure<P extends PhilipsAsvReportProfile>(
  profile: P,
  digital: number,
): PhilipsAsvPressure<P> {
  const gain = profile === "f5v0" || profile === "f5v1" ? 0.1 : 0.125;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O",
  }) as PhilipsAsvPressure<P>;
}
function pressures<P extends PhilipsAsvReportProfile>(
  profile: P,
  data: Uint8Array,
): PhilipsAsvPressureSettings<P> {
  return Object.freeze({
    maximumPressure: pressure(profile, data[0]),
    epapMinimum: pressure(profile, data[1]),
    epapMaximum: pressure(profile, data[2]),
    supportMinimum: pressure(profile, data[3]),
    supportMaximum: pressure(profile, data[4]),
    inferredIpapMinimum: null,
    inferredIpapMaximum: null,
  });
}
function backup(data: Uint8Array, v3: boolean): PhilipsAsvBackup {
  const digital = data[0],
    rateDigital = data[1],
    inspirationDigital = data[2];
  return Object.freeze({
    digital,
    mode:
      digital === 0 && !v3
        ? "off"
        : digital === 1
          ? "auto"
          : digital === 2
            ? "fixed"
            : null,
    rateDigital,
    inspirationDigital,
    rateBpm: digital === 2 ? rateDigital : null,
    timedInspirationSeconds: digital === 2 ? inspirationDigital * 0.1 : null,
    fixedValuesOutsideExpectedRange:
      digital === 2 &&
      (rateDigital < 4 ||
        rateDigital > (v3 ? 16 : 29) ||
        inspirationDigital < (v3 ? 12 : 5) ||
        inspirationDigital > 30),
    autoHasNonzeroParameters:
      digital === 1 && (rateDigital !== 0 || inspirationDigital !== 0),
  });
}
function alarm(
  code: number,
  digital: number,
  v3: boolean,
): PhilipsAsvAlarmValue {
  const seconds =
    code === 0
      ? digital === 0
        ? 0
        : v3
          ? digital === 4
            ? 40
            : null
          : digital === 1
            ? 10
            : digital === 3
              ? 30
              : null
      : code === 2
        ? digital === 0
          ? 0
          : digital === 1
            ? 15
            : digital === 2
              ? 60
              : null
        : null;
  return Object.freeze({
    kind:
      code === 0
        ? "apnea-alarm"
        : code === 1
          ? "low-minute-ventilation-alarm"
          : "disconnect-alarm",
    digital,
    enabled: digital !== 0,
    seconds,
    outsideExpectedRange:
      code === 1
        ? digital !== 0 && (v3 ? digital > 3 : digital < 20 || digital > 99)
        : seconds === null,
  });
}
// These offsets exclude the record-code byte. The primary reference fixed-settings function instead receives the entire payload base.
const fields0 = Object.freeze(Array.from({ length: 17 }, (_, i) => i + 1));
const fields12 = Object.freeze(Array.from({ length: 18 }, (_, i) => i + 1));
const unknown = Object.freeze([0]);
export function asvFixedSettings<
  P extends Exclude<PhilipsAsvReportProfile, "f5v3">,
>(
  profile: P,
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsAsvFixedSettings<P> {
  const v0 = profile === "f5v0",
    fields = v0 ? fields0 : fields12,
    menuAt = v0 ? 13 : 14;
  if (raw.length !== (v0 ? 18 : 19)) throw new HealthImportError("format");
  if (budget.remaining < fields.length) throw new HealthImportError("capacity");
  budget.remaining -= fields.length;
  const flex = raw[11],
    validBit = !!(flex & 128),
    lockBit = !!(flex & 64),
    riseTimeBit = !!(flex & 8),
    level = flex & 3;
  const referenceAmbiguous =
    profile === "f5v2" ||
    !validBit ||
    level === 0 ||
    !!(flex & 0x34) ||
    (v0 && (lockBit || riseTimeBit));
  const a = raw[menuAt],
    b = raw[menuAt + 1];
  return Object.freeze({
    layout: "fixed",
    encoding: "f5v012",
    raw,
    fieldOffsets: fields,
    uninterpretedOffsets: unknown,
    mode: Object.freeze({ digital: null, mode: null, format: "asv" }),
    pressure: pressures(profile, raw.subarray(1, 6)),
    backup: backup(raw.subarray(6, 9), false),
    ramp: Object.freeze({
      minutes: raw[9],
      enabled: raw[9] !== 0,
      pressure: pressure(profile, raw[10]),
    }),
    flex: Object.freeze({
      digital: flex,
      validBit,
      lockBit,
      riseTimeBit,
      level,
      reservedBits: flex & 0x34,
      mode: referenceAmbiguous ? null : riseTimeBit ? "rise-time" : "bi-flex",
      referenceAmbiguous,
    }),
    humidifier: v0
      ? fixedHumidifier50(raw.subarray(12, 13))
      : fixedHumidifier60(raw.subarray(12, 14)),
    menu: Object.freeze({
      resistanceByte: a,
      resistanceLevel: (a >>> 3) & 7,
      resistanceLocked: !!(a & 64),
      hoseDiameterMillimeters: a & 1 ? 15 : 22,
      tubingLocked: !!(a & 2),
      unknownResistanceBits: a & 0x84,
      controlByte: b,
      autoOn: !!(b & 64),
      optionalScreens: !!(b & 1),
      unknownControlBits: b & 0xbe,
    }),
    alarms: Object.freeze([
      alarm(0, raw[menuAt + 2], false),
      alarm(1, raw[menuAt + 3], false),
      alarm(2, raw[menuAt + 4], false),
    ]),
  }) as PhilipsAsvFixedSettings<P>;
}
/** Only active F5V3 source tags. F0V6 codes with different semantics never pass through its decoder. */
export const philipsAsvSettingCodes = Object.freeze({
  mode: 0,
  opaqueOptions: 1,
  pressure: 0x0a,
  backup: 0x14,
  rampType: 0x2b,
  rampTime: 0x2c,
  rampPressure: 0x2d,
  flex: 0x2e,
  opaqueFlexLock: 0x2f,
  humidifier: 0x35,
  maskResistanceLock: 0x36,
  maskResistance: 0x38,
  opaque39: 0x39,
  tubing: 0x3b,
  optionalScreens: 0x3c,
  autoOn: 0x3d,
} as const);
const known = new Set<number>(Object.values(philipsAsvSettingCodes));
const minimum = (code: number) =>
  code === 10
    ? 5
    : code === 20
      ? 3
      : code === 0x2e || code === 0x35
        ? 2
        : known.has(code)
          ? 1
          : 0;
function taggedValue(code: number, data: Uint8Array): PhilipsAsvSettingValue {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, mode: d === 0 ? "asv" : null };
    case 10:
      return { kind: "asv-pressure", ...pressures("f5v3", data) };
    case 20:
      return { kind: "backup", ...backup(data, true) };
    case 0x2b:
      return {
        kind: "ramp-type",
        digital: d,
        mode: d === 0 ? "linear" : d === 128 ? "smart-ramp" : null,
      };
    case 0x2c:
      return { kind: "ramp-time", minutes: d };
    case 0x2d:
      return { kind: "ramp-pressure", pressure: pressure("f5v3", d) };
    case 0x2e:
      return {
        kind: "asv-flex",
        digital: d,
        level: data[1],
        mode: d === 0 ? "bi-flex" : d === 32 ? "rise-time" : null,
        outsideExpectedRange:
          d === 0
            ? data[1] < 1 || data[1] > 3
            : d === 32
              ? data[1] < 1 || data[1] > 6
              : true,
      };
    case 0x35:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2)),
      };
    case 0x36:
    case 0x3c:
    case 0x3d:
      return {
        kind: "flag",
        name:
          code === 0x36
            ? "maskResistanceLock"
            : code === 0x3c
              ? "optionalScreens"
              : "autoOn",
        digital: d,
        enabled: d === 0 ? false : d === 128 ? true : null,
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
export function asvTaggedSettings(
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsAsvTaggedSettings {
  const entries: PhilipsAsvSettingEntry[] = [],
    modeValues: number[] = [],
    seen = new Set<number>();
  for (const native of nativePrs1Settings(raw, budget, minimum)) {
    const value = Object.freeze(taggedValue(native.code, native.data));
    if (native.code === 0) {
      modeValues.push(native.data[0]);
      seen.add(native.data[0]);
    }
    const { used, ...entry } = native;
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: native.data.subarray(value.kind === "opaque" ? 0 : used),
        value,
      }),
    );
  }
  const digital = seen.size === 1 ? modeValues[0] : null;
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries),
    mode: Object.freeze({
      state: !modeValues.length
        ? "absent"
        : modeValues.length === 1
          ? "single"
          : seen.size === 1
            ? "repeated-identical"
            : "conflicting",
      digital,
      mode: digital === 0 ? "asv" : null,
    }),
  });
}
export function asvTaggedAlarms(
  raw: Uint8Array,
  budget: { remaining: number },
): PhilipsAsvTaggedAlarms {
  const entries: PhilipsAsvTaggedAlarms["entries"][number][] = [];
  for (const native of nativePrs1Settings(raw, budget, (code) =>
    code <= 2 ? 1 : 0,
  )) {
    const value =
      native.code <= 2
        ? alarm(native.code, native.data[0], true)
        : Object.freeze({ kind: "opaque" as const, knownCode: false as const });
    const { used: _used, ...entry } = native;
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: native.data.subarray(value.kind === "opaque" ? 0 : 1),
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
