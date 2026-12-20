import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomPoctorFrame,
  ViatomPoctorData,
  ViatomPoctorSdkView,
  ViatomPoctorField,
} from "./types.js";
/** Strict CRLF record boundary. Fixes SDK whole-buffer/coalesced handling without inventing header/checksum/record counters. */
export function createViatomPoctorDecoder(maxRecordBytes = 2048) {
  const max = viatomBound(maxRecordBytes, 2, 65536),
    buffer = new Uint8Array(max);
  let used = 0,
    failed = false,
    ended = false,
    frames = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      buffer.fill(0);
      used = 0;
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
    push(input: Uint8Array): readonly ViatomPoctorFrame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 65536),
          out: ViatomPoctorFrame[] = [];
        for (const byte of bytes) {
          if (used === max) throw new ViatomError("capacity");
          if (
            (byte === 10 && (!used || buffer[used - 1] !== 13)) ||
            (used && buffer[used - 1] === 13 && byte !== 10)
          )
            throw new ViatomError("format");
          buffer[used++] = byte;
          if (byte === 10) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = buffer.slice(0, used);
            out.push({
              family: "poctor-m3102",
              raw,
              payload: raw.slice(0, -2),
              integrity: "crlf-only-no-checksum",
            });
            used = 0;
            frames++;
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
const nonDigit = /[^0-9]/;
function integer(token: string) {
  if (!token.length || nonDigit.test(token))
    return { value: null, overflow: false };
  const n = Number(token);
  return n <= 2147483647
    ? { value: n, overflow: false }
    : { value: null, overflow: true };
}
const names = [
  "type",
  "year",
  "month",
  "day",
  "hour",
  "minute",
  "result",
] as const;
/** Full strict UTF8 CSV/source semantics with raw bytes,nullable canonical values and separately labeled SDK defaults/overflow. */
export function decodeViatomPoctorData(
  frame: ViatomPoctorFrame,
): ViatomPoctorData {
  if (
    !frame ||
    frame.family !== "poctor-m3102" ||
    frame.integrity !== "crlf-only-no-checksum"
  )
    throw new ViatomError("input");
  const raw = viatomBytes(frame.raw, 2, 65536);
  if (raw[raw.length - 2] !== 13 || raw[raw.length - 1] !== 10)
    throw new ViatomError("format");
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw,
    );
  } catch {
    return { kind: "opaque-record", raw, text: null, reason: "invalid-utf8" };
  }
  let fieldsCount = 1;
  for (const b of raw) if (b === 44) fieldsCount++;
  if (fieldsCount > 64)
    return { kind: "opaque-record", raw, text, reason: "too-many-fields" };
  if (fieldsCount < 2)
    return { kind: "opaque-record", raw, text, reason: "too-few-fields" };
  const fields = text.slice(0, -2).split(","),
    nativeFields = text.split(","),
    normal = fields.length === 9,
    active: readonly ViatomPoctorField[] = normal ? names : ["type", "result"],
    index = (name: ViatomPoctorField) =>
      name === "type"
        ? 0
        : name === "result"
          ? normal
            ? 6
            : 1
          : names.indexOf(name);
  const canonical = Object.fromEntries(
      active.map((name) => [name, integer(fields[index(name)])]),
    ),
    native = Object.fromEntries(
      active.map((name) => [name, integer(nativeFields[index(name)])]),
    ),
    invalidFields = active.filter((name) => canonical[name].value === null),
    overflow = active.filter((name) => native[name].overflow),
    fallbackFields = active.filter(
      (name) => native[name].value === null && !native[name].overflow,
    );
  const sdkValue = (name: ViatomPoctorField, fallback: number) =>
    native[name]?.value ?? fallback;
  const sdk: ViatomPoctorSdkView = overflow.length
    ? { state: "would-throw", reason: "int32-overflow", fields: overflow }
    : {
        state: "produced",
        type: sdkValue("type", 1),
        normal,
        year: normal ? sdkValue("year", 0) : 0,
        month: normal ? sdkValue("month", 0) : 0,
        day: normal ? sdkValue("day", 0) : 0,
        hour: normal ? sdkValue("hour", 0) : 0,
        minute: normal ? sdkValue("minute", 0) : 0,
        result: sdkValue("result", 1),
        fallbackFields,
      };
  const type = canonical.type.value,
    result = canonical.result.value,
    analyte =
      type === 0
        ? "glucose"
        : type === 1
          ? "uric-acid"
          : type === 3
            ? "ketone"
            : null,
    divisor = analyte === null ? null : analyte === "uric-acid" ? 1 : 10;
  const civil = normal
    ? {
        year: canonical.year.value,
        month: canonical.month.value,
        day: canonical.day.value,
        hour: canonical.hour.value,
        minute: canonical.minute.value,
      }
    : null;
  const clock = civil
    ? {
        ...civil,
        valid:
          Object.values(civil).every((n) => n !== null) &&
          validCheckmeCalendar({ ...civil, second: 0 } as {
            year: number;
            month: number;
            day: number;
            hour: number;
            minute: number;
            second: number;
          }),
        basis: "device-civil-minute" as const,
      }
    : null;
  const base = {
    kind: "measurement" as const,
    raw,
    text,
    fields,
    layout: normal ? ("nine-field" as const) : ("limit-record" as const),
    typeRaw: type,
    resultRaw: result,
    value:
      normal && divisor !== null && result !== null ? result / divisor : null,
    limit:
      !normal && result === 0
        ? ("low" as const)
        : !normal && result === 1
          ? ("high" as const)
          : null,
    clock,
    invalidFields,
    sdk,
  };
  return analyte === "glucose"
    ? { ...base, analyte, unit: "mmol/L", divisor: 10 }
    : analyte === "ketone"
      ? { ...base, analyte, unit: "mmol/L", divisor: 10 }
      : analyte === "uric-acid"
        ? { ...base, analyte, unit: "µmol/L", divisor: 1 }
        : { ...base, analyte: null, unit: null, divisor: null };
}
