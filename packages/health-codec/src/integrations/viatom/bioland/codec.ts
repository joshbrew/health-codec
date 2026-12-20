import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomBiolandFrame,
  ViatomBiolandClock,
  ViatomBiolandInfo,
  ViatomBiolandData,
} from "./types.js";
/** Source checksum:(2+sum(all bytes except final checksum)) mod256. */
export function viatomBiolandChecksum(input: Uint8Array): number {
  const b = viatomBytes(input, 4, 255);
  let n = 2;
  for (let i = 0; i < b.length - 1; i++) n = (n + b[i]) & 255;
  return n;
}
/** Snapshot/validate six binary request-clock fields;only years2000..2255 fit the SDK wire byte. */
export function snapshotBiolandClock(
  input: ViatomBiolandClock,
): ViatomBiolandClock {
  if (!input || typeof input !== "object") throw new ViatomError("input");
  const c = {
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    second: input.second,
  };
  if (c.year < 2000 || c.year > 2255 || !validCheckmeCalendar(c))
    throw new ViatomError("input");
  return c;
}
/** Finite INFO00/glucose03 requests only. Both require explicit caller clock bytes;no clock-free request is established. */
export function encodeViatomBiolandRequest(
  operation: "info" | "glucose",
  clock: ViatomBiolandClock,
): Uint8Array {
  if (operation !== "info" && operation !== "glucose")
    throw new ViatomError("input");
  const c = snapshotBiolandClock(clock),
    b = Uint8Array.of(
      90,
      10,
      operation === "info" ? 0 : 3,
      c.year - 2000,
      c.month,
      c.day,
      c.hour,
      c.minute,
      c.second,
      0,
    );
  b[9] = viatomBiolandChecksum(b);
  return b;
}
/** Strict55/u8-total-length/command/body/checksum. Fixed255-byte scratch,no scanning,at most256 frames and64KiB input per push. */
export function createViatomBiolandDecoder() {
  const b = new Uint8Array(255);
  let used = 0,
    need = 2,
    failed = false,
    ended = false,
    frames = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      b.fill(0);
      used = 0;
      need = 2;
      failed = false;
      ended = false;
      frames = 0;
    },
    finish() {
      if (failed || ended) throw new ViatomError("closed");
      if (used) {
        failed = true;
        throw new ViatomError("format");
      }
      ended = true;
      return { frames };
    },
    push(input: Uint8Array): readonly ViatomBiolandFrame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const data = viatomBytes(input, 0, 65536),
          out: ViatomBiolandFrame[] = [];
        for (const byte of data) {
          if (used === 0 && byte !== 85) throw new ViatomError("format");
          b[used++] = byte;
          if (used === 2) {
            if (b[1] < 4) throw new ViatomError("format");
            need = b[1];
          }
          if (used === need) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = b.slice(0, used);
            if (viatomBiolandChecksum(raw) !== raw[used - 1])
              throw new ViatomError("format");
            out.push({
              family: "bioland-bgm",
              command: raw[2],
              declaredLength: raw[1],
              checksumRaw: raw[used - 1],
              raw,
              payload: raw.slice(3, -1),
            });
            frames++;
            used = 0;
            need = 2;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
/** Native five-byte INFO prefix plus all serial bytes. Invalid UTF8 remains bytes rather than a fabricated identity. */
export function decodeViatomBiolandInfo(input: Uint8Array): ViatomBiolandInfo {
  const raw = viatomBytes(input, 0, 251),
    serialBytes = raw.slice(5);
  if (raw.length < 5) throw new ViatomError("format");
  let serial: string | null = null;
  try {
    serial = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
      .decode(serialBytes)
      .replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  } catch {}
  return {
    kind: "info",
    raw,
    versionRaw: raw[0],
    sdkVersion: String(raw[0]).split("").join("."),
    customerTypeRaw: raw[1],
    customerType:
      (
        [
          "APPLE",
          "AIAOLE",
          "HAIER",
          "NULL",
          "XIAOMI",
          "CHANNEL",
          "KANWEI",
        ] as const
      )[raw[1]] ?? null,
    batteryRaw: raw[2],
    batteryOutsideDocumentedRange: raw[2] > 100,
    deviceTypeRaw: raw[3],
    deviceType:
      raw[3] === 1 ? "blood-pressure" : raw[3] === 2 ? "blood-glucose" : null,
    deviceCodeRaw: raw[4],
    serialBytes,
    serial,
  };
}
/** Complete glucose/countdown/no-data/handshake/INFO and opaque payloads,without clinical/UTC inference. */
export function decodeViatomBiolandData(
  frame: ViatomBiolandFrame,
): ViatomBiolandData {
  if (
    !frame ||
    frame.family !== "bioland-bgm" ||
    !Number.isInteger(frame.command) ||
    frame.command < 0 ||
    frame.command > 255
  )
    throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 251),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (frame.command === 0) return decodeViatomBiolandInfo(raw);
  if (frame.command === 3) {
    min(8);
    const c = {
        year: 2000 + raw[0],
        month: raw[1],
        day: raw[2],
        hour: raw[3],
        minute: raw[4],
      },
      value = raw[6] | (raw[7] << 8);
    return {
      kind: "glucose",
      raw,
      ...c,
      calendarValid: validCheckmeCalendar({ ...c, second: 0 }),
      clockBasis: "device-civil-minute",
      reservedRaw: raw[5],
      valueMgDl: value,
      unit: "mg/dL",
      documentedBoundary:
        value === 18 ? "lo-marker" : value === 707 ? "hi-marker" : null,
      valueMmolL: value / 18,
      sdkValueMmolL: Math.fround(value / 18),
      extensions: raw.slice(8),
    };
  }
  if (frame.command === 2) {
    min(2);
    return {
      kind: "countdown",
      raw,
      prefixRaw: raw[0],
      valueRaw: raw[1],
      extensions: raw.slice(2),
    };
  }
  if (frame.command === 5) return { kind: "no-data", raw };
  if (frame.command === 9) return { kind: "handshake", raw };
  return { kind: "opaque", command: frame.command, raw };
}
