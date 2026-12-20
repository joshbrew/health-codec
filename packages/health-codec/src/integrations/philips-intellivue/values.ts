import { integer } from "./binary.js";
import type { IntellivueDecimal } from "./types.js";
/** Interpret the native 8-bit exponent/24-bit mantissa without normalizing away precision or special states. */
export function decodeIntellivueFloat(
  rawWord: number,
): Readonly<IntellivueDecimal> {
  integer(rawWord, 0, 0xffffffff);
  const exp = rawWord >>> 24,
    exponent = exp >= 128 ? exp - 256 : exp,
    m = rawWord & 0xffffff,
    mantissa = m >= 0x800000 ? m - 0x1000000 : m;
  let kind: IntellivueDecimal["kind"] = "finite",
    value: number | null;
  switch (m) {
    case 0x7fffff:
      kind = "nan";
      value = NaN;
      break;
    case 0x800000:
      kind = "nres";
      value = null;
      break;
    case 0x7ffffe:
      kind = "positive-infinity";
      value = Infinity;
      break;
    case 0x800002:
      kind = "negative-infinity";
      value = -Infinity;
      break;
    case 0x800001:
      kind = "reserved";
      value = null;
      break;
    default:
      value = mantissa * 10 ** exponent;
  }
  return Object.freeze({ rawWord, exponent, mantissa, kind, value });
}
/** All native quality bits preserved;protocolValid is not a clinical validity decision. */
export function decodeIntellivueMeasurementState(raw: number) {
  integer(raw, 0, 65535);
  return Object.freeze({
    raw,
    protocolValid: (raw & 0xff00) === 0,
    invalid: !!(raw & 0x8000),
    questionable: !!(raw & 0x4000),
    unavailable: !!(raw & 0x2000),
    calibrationOngoing: !!(raw & 0x1000),
    testData: !!(raw & 0x800),
    demoData: !!(raw & 0x400),
    validatedData: !!(raw & 0x80),
    earlyIndication: !!(raw & 0x40),
    measurementOngoing: !!(raw & 0x20),
    inAlarm: !!(raw & 2),
    alarmInhibited: !!(raw & 1),
    unknownBits: raw & ~0xfce3,
  });
}
