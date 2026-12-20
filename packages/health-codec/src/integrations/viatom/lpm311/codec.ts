import { ViatomError } from "../types.js";
import { viatomBytes } from "../codec.js";
import { createViatomFixedFrameDecoder } from "../fixed-frame.js";
import { validCheckmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomLpm311Frame,
  ViatomLpm311Data,
  ViatomLpm311Date,
  ViatomLpm311Display,
  ViatomLpm311Analyte,
} from "./types.js";
const text = (b: Uint8Array) => String.fromCharCode(...b),
  trim = (s: string) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }),
  sdkUtf8 = new TextDecoder("utf-8", { ignoreBOM: true });
const decimal = (s: string) => (/^[0-9]+$/.test(s) ? Number(s) : null);
const digit = (c: string) => (/^[0-9a-f]$/i.test(c) ? parseInt(c, 16) : -1);
/** Exact finite source getData write;no fake protocol command,CRC,ACK or transaction ID. */
export const encodeViatomLpm311DataRequest = () =>
  Uint8Array.of(99, 111, 110, 110, 101, 99, 116);
/** Explicit aligned44-byte size-only policy on the canonical fixed framer. */
export function createViatomLpm311Decoder() {
  return createViatomFixedFrameDecoder<ViatomLpm311Frame>(44, [], (raw) => ({
    family: "lpm311",
    raw,
    payload: raw.slice(),
    integrity: "size-only-no-header-or-checksum",
  }));
}
const bounds = {
  "mg/dL": {
    cholesterol: [100, 500],
    hdl: [15, 100],
    triglycerides: [45, 650],
    calculatedLdl: [50, 190],
  },
  "mmol/L": {
    cholesterol: [2.59, 12.93],
    hdl: [0.39, 2.59],
    triglycerides: [0.51, 7.34],
    calculatedLdl: [1.29, 4.91],
  },
} as const;
function display(
  unit: number,
  key: keyof (typeof bounds)["mg/dL"] | "calculatedCholesterolHdlRatio",
  value: number | null,
): ViatomLpm311Display {
  if ((unit !== 0 && unit !== 1) || value === null)
    return { kind: "unavailable" };
  if (key === "calculatedCholesterolHdlRatio")
    return value === 0 ? { kind: "missing" } : { kind: "value", value };
  const [min, max] = bounds[unit === 0 ? "mmol/L" : "mg/dL"][key];
  if (key === "calculatedLdl" && value <= 0) return { kind: "missing" };
  return value < min
    ? { kind: "below", threshold: min }
    : value > max
      ? { kind: "above", threshold: max }
      : { kind: "value", value };
}
/** Complete fields + explicit SDK-derived/fallback view. Invalid fields stay nullable in reported data. */
export function decodeViatomLpm311Data(
  frame: ViatomLpm311Frame,
): ViatomLpm311Data {
  if (
    !frame ||
    frame.family !== "lpm311" ||
    frame.integrity !== "size-only-no-header-or-checksum"
  )
    throw new ViatomError("input");
  const raw = viatomBytes(frame.raw, 44, 44),
    dateText: ViatomLpm311Date<string> = {
      year: text(raw.slice(0, 4)),
      month: text(raw.slice(4, 6)),
      day: text(raw.slice(6, 8)),
      hour: text(raw.slice(8, 10)),
      minute: text(raw.slice(10, 12)),
      second: text(raw.slice(12, 14)),
    },
    fields = Object.fromEntries(
      Object.entries(dateText).map(([k, v]) => [k, decimal(v)]),
    ) as unknown as ViatomLpm311Date<number | null>,
    sdkDate = Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [k, v ?? 0]),
    ) as unknown as ViatomLpm311Date<number>,
    unitText = text(raw.slice(40, 41)),
    unitCode = decimal(unitText),
    sdkUnit = unitCode ?? 0,
    unit = unitCode === 0 ? "mmol/L" : unitCode === 1 ? "mg/dL" : null;
  function analyte(start: number): {
    reported: ViatomLpm311Analyte;
    sdk: number | null;
  } {
    const hex = text(raw.slice(start, start + 8)),
      valid = /^[0-9a-f]{8}$/i.test(hex),
      word = valid ? parseInt(hex, 16) : null,
      signedWord = word === null ? null : word | 0,
      sourceMissing = hex[0] === "f";
    let sdkWord: number | null = 0;
    if (!sourceMissing) {
      if ([...hex].some((c) => c.charCodeAt(0) > 127)) sdkWord = null;
      else
        for (let i = 0; i < 8; i += 2)
          sdkWord =
            (sdkWord! << 8) |
            (((digit(hex[i]) << 4) + digit(hex[i + 1])) & 255);
    }
    return {
      reported: {
        hex,
        word,
        signedWord,
        sourceMissing,
        value:
          sourceMissing || signedWord === null || unit === null
            ? null
            : signedWord / (unitCode === 0 ? 100 : 1),
      },
      sdk: sdkWord === null ? null : sdkWord / (sdkUnit === 0 ? 100 : 1),
    };
  }
  const c = analyte(15),
    h = analyte(23),
    t = analyte(31),
    cv = c.sdk,
    hv = h.sdk,
    tv = t.sdk,
    known = sdkUnit === 0 || sdkUnit === 1,
    ldl = !known
      ? 0
      : cv === null || hv === null || tv === null
        ? null
        : cv === 0 || hv === 0 || tv === 0
          ? 0
          : cv - hv - tv / (sdkUnit === 0 ? 2.2 : 5),
    ranges = bounds[sdkUnit === 0 ? "mmol/L" : "mg/dL"],
    ratio = !known
      ? 0
      : cv === null || hv === null
        ? null
        : cv === 0 ||
            hv === 0 ||
            cv < ranges.cholesterol[0] ||
            cv > ranges.cholesterol[1] ||
            hv < ranges.hdl[0] ||
            hv > ranges.hdl[1]
          ? 0
          : cv / hv,
    userRaw = raw.slice(41);
  let user: string | null = null;
  try {
    user = trim(utf8.decode(userRaw));
  } catch {}
  return {
    kind: "lipids",
    raw,
    dateText,
    calendar: {
      ...fields,
      valid:
        Object.values(fields).every((v) => v !== null) &&
        validCheckmeCalendar(fields as ViatomLpm311Date<number>),
      clockBasis: "device-local-civil-unspecified-zone",
    },
    reservedRaw: { byte14: raw[14], byte39: raw[39] },
    unitText,
    unitCode,
    unit,
    reported: {
      cholesterol: c.reported,
      hdl: h.reported,
      triglycerides: t.reported,
    },
    userRaw,
    user,
    sdk: {
      calendar: sdkDate,
      unitCode: sdkUnit,
      cholesterol: cv,
      hdl: hv,
      triglycerides: tv,
      calculatedLdl: ldl,
      calculatedCholesterolHdlRatio: ratio,
      display: {
        cholesterol: display(sdkUnit, "cholesterol", cv),
        hdl: display(sdkUnit, "hdl", hv),
        triglycerides: display(sdkUnit, "triglycerides", tv),
        calculatedLdl: display(sdkUnit, "calculatedLdl", ldl),
        calculatedCholesterolHdlRatio: display(
          sdkUnit,
          "calculatedCholesterolHdlRatio",
          ratio,
        ),
      },
      user: trim(sdkUtf8.decode(userRaw)),
    },
  };
}
