import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomAoj20aFrame,
  ViatomAoj20aInfo,
  ViatomAoj20aTemperature,
  ViatomAoj20aDeviceError,
  ViatomAoj20aRecord,
  ViatomAoj20aMode,
} from "./types.js";
/** XOR bytes1..penultimate, excluding AA start and checksum. */
export function viatomAoj20aChecksum(bytes: Uint8Array): number {
  let n = 0;
  for (let i = 1; i < bytes.length - 1; i++) n ^= bytes[i];
  return n;
}
/** Only reviewed info/history/temperature requests. D2 clock and D4 deletion are not exposed. */
export function encodeViatomAoj20aRequest(
  command: "info" | "history" | "temperature",
): Uint8Array {
  if (!["info", "history", "temperature"].includes(command))
    throw new ViatomError("input");
  const bytes = new Uint8Array(command === "temperature" ? 8 : 5);
  bytes.set([
    170,
    1,
    command === "info" ? 213 : command === "history" ? 211 : 209,
    command === "temperature" ? 3 : 0,
  ]);
  bytes[bytes.length - 1] = viatomAoj20aChecksum(bytes);
  return bytes;
}
/** Strict bounded byte framer. C1 physical payload3 and CE payload1 preserve the original declared length byte. */
export function createViatomAoj20aDecoder() {
  const buffer = new Uint8Array(260);
  let used = 0,
    expected = 4,
    failed = false;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
      expected = 4;
      failed = false;
    },
    push(input: Uint8Array): readonly ViatomAoj20aFrame[] {
      if (failed) throw new ViatomError("closed");
      const bytes = viatomBytes(input, 1, 65536),
        frames: ViatomAoj20aFrame[] = [];
      let p = 0;
      try {
        while (p < bytes.length) {
          const n = Math.min(expected - used, bytes.length - p);
          buffer.set(bytes.subarray(p, p + n), used);
          used += n;
          p += n;
          if (used < expected) continue;
          if (expected === 4) {
            if (buffer[0] !== 170 || buffer[1] !== 1)
              throw new ViatomError("format");
            expected =
              5 + (buffer[2] === 193 ? 3 : buffer[2] === 206 ? 1 : buffer[3]);
            continue;
          }
          const raw = buffer.slice(0, used);
          if (viatomAoj20aChecksum(raw) !== raw[raw.length - 1])
            throw new ViatomError("format");
          frames.push({
            family: "aoj20a",
            command: raw[2],
            declaredLength: raw[3],
            payload: raw.slice(4, -1),
            raw,
          });
          if (frames.length > 256) throw new ViatomError("capacity");
          used = 0;
          expected = 4;
        }
        return frames;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
const mode = (n: number): ViatomAoj20aMode | null =>
  n === 1
    ? "adult-forehead"
    : n === 2
      ? "child-forehead"
      : n === 3
        ? "ear"
        : n === 4
          ? "object"
          : null;
/** Three documented INFO fields; every additional byte/unknown flag remains raw. */
export function decodeViatomAoj20aInfo(input: Uint8Array): ViatomAoj20aInfo {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length < 3) throw new ViatomError("format");
  const batteryLevelRaw = raw[1] >>> 4;
  return {
    raw,
    modeRaw: raw[0],
    mode: mode(raw[0]),
    batteryByteRaw: raw[1],
    batteryLevelRaw,
    batteryUnknownBits: raw[1] & 15,
    batteryPercent:
      batteryLevelRaw >= 1 && batteryLevelRaw <= 10
        ? batteryLevelRaw * 10
        : null,
    versionRaw: raw[2],
    sdkVersion: String(raw[2]).split("").join("."),
    extension: raw.subarray(3),
  };
}
export function decodeViatomAoj20aTemperature(
  input: Uint8Array,
): ViatomAoj20aTemperature {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length !== 3) throw new ViatomError("format");
  const temperatureRaw = (raw[0] << 8) | raw[1],
    valueCelsius = temperatureRaw / 100;
  return {
    kind: "temperature",
    raw,
    temperatureRaw,
    valueCelsius,
    sdkValueCelsius: Math.fround(valueCelsius),
    unit: "degC",
    modeRaw: raw[2],
    mode: mode(raw[2]),
  };
}
export function decodeViatomAoj20aError(
  input: Uint8Array,
): ViatomAoj20aDeviceError {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length !== 1) throw new ViatomError("format");
  const codeRaw = raw[0];
  return {
    kind: "device-error",
    raw,
    codeRaw,
    reason:
      codeRaw === 225
        ? "ambient-out-of-range"
        : codeRaw === 226
          ? "object-below-range"
          : codeRaw === 227
            ? "object-above-range"
            : codeRaw === 228
              ? "body-below-range"
              : codeRaw === 229
                ? "body-above-range"
                : null,
  };
}
/** Native history prefix8:sequence,year-2000,month,day,hour,minute,big-endian temperature hundredths. No timezone/seconds invented. */
export function decodeViatomAoj20aRecord(
  input: Uint8Array,
): ViatomAoj20aRecord {
  const raw = viatomBytes(input, 0, 255);
  if (raw.length < 8) throw new ViatomError("format");
  const year = 2000 + raw[1],
    month = raw[2],
    day = raw[3],
    hour = raw[4],
    minute = raw[5],
    temperatureRaw = (raw[6] << 8) | raw[7],
    valueCelsius = temperatureRaw / 100;
  return {
    raw,
    extension: raw.subarray(8),
    numberRaw: raw[0],
    year,
    month,
    day,
    hour,
    minute,
    calendarValid: validCheckmeCalendar({
      year,
      month,
      day,
      hour,
      minute,
      second: 0,
    }),
    clockBasis: "device-civil-minute",
    temperatureRaw,
    valueCelsius,
    sdkValueCelsius: Math.fround(valueCelsius),
    unit: "degC",
  };
}
