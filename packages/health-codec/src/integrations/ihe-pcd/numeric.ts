import {
  PcdError,
  type PcdTimestamp,
  type PcdRational,
  type PcdWaveformClock,
  type PcdReport,
  type PcdWaveform,
} from "./types.js";
import { fail, decimal, populated, codeIs, integer } from "./fields.js";
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  while (b) {
    const c = a % b;
    a = b;
    b = c;
  }
  return a;
};
export function pcdRational(numerator: bigint, denominator = 1n): PcdRational {
  if (
    typeof numerator !== "bigint" ||
    typeof denominator !== "bigint" ||
    denominator === 0n
  )
    fail("input");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const g = gcd(numerator, denominator);
  return Object.freeze({
    numerator: numerator / g,
    denominator: denominator / g,
  });
}
export const decimalRational = (s: string) => {
  decimal(s);
  const [head, tail = ""] = s.split("."),
    h = head === "+" ? "+0" : head === "-" ? "-0" : head || "0";
  return pcdRational(BigInt(h + tail), 10n ** BigInt(tail.length));
};
/** HL7 DTM partial precision stays partial. -0000 means UTC known/local offset unknown per DEV TF10 C.4;no JS Date rounding of fractional seconds. Leap-second lexemes are explicitly unsupported. */
export function pcdTimestamp(raw: string): PcdTimestamp {
  if (typeof raw !== "string" || raw.length > 24) fail("input");
  const m = /^(\d{4}(?:\d{2}){0,5})(?:\.(\d{1,4}))?([+-]\d{4})?$/.exec(raw);
  if (!m || (m[2] && m[1].length !== 14)) fail("format");
  const digits = m![1],
    fraction = m![2],
    offset = m![3] ?? null,
    y = Number(digits.slice(0, 4)),
    mo = digits.length >= 6 ? Number(digits.slice(4, 6)) : 1,
    day = digits.length >= 8 ? Number(digits.slice(6, 8)) : 1,
    h = digits.length >= 10 ? Number(digits.slice(8, 10)) : 0,
    minute = digits.length >= 12 ? Number(digits.slice(10, 12)) : 0,
    sec = digits.length >= 14 ? Number(digits.slice(12, 14)) : 0;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  if (
    !y ||
    mo < 1 ||
    mo > 12 ||
    day < 1 ||
    day >
      [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1] ||
    h > 23 ||
    minute > 59 ||
    sec > 60
  )
    fail("format");
  if (sec === 60) fail("unsupported");
  let zoneMinutes = 0;
  if (offset) {
    const zh = Number(offset.slice(1, 3)),
      zm = Number(offset.slice(3));
    if (zh > 23 || zm > 59) fail("format");
    zoneMinutes = (zh * 60 + zm) * (offset[0] === "-" ? -1 : 1);
  }
  const precision: PcdTimestamp["precision"] = fraction
    ? "fraction"
    : (["year", "month", "day", "hour", "minute", "second"] as const)[
        (digits.length - 4) / 2
      ];
  let utcNanoseconds: bigint | null = null;
  if (offset && digits.length === 14) {
    const date = new Date(0);
    date.setUTCFullYear(y, mo - 1, day);
    date.setUTCHours(h, minute, sec, 0);
    utcNanoseconds =
      (BigInt(date.getTime()) - BigInt(zoneMinutes) * 60000n) * 1000000n +
      BigInt((fraction ?? "").padEnd(9, "0") || "0");
  }
  return Object.freeze({
    raw,
    precision,
    offset,
    offsetKind:
      offset === null
        ? "absent"
        : offset === "-0000"
          ? "unknown-local"
          : "known",
    utcNanoseconds,
  });
}
/** Explicit raw count conversion. Safe Float64 rejects rounding;bigint preserves counts wider than64 bits. Technical sentinels stay counts unless maskTechnical is explicitly requested. */
export function pcdWaveformSamples(
  wave: PcdWaveform,
  options?: { readonly format?: "float64"; readonly maskTechnical?: boolean },
): Float64Array;
export function pcdWaveformSamples(
  wave: PcdWaveform,
  options: { readonly format: "bigint"; readonly maskTechnical?: false },
): readonly bigint[];
export function pcdWaveformSamples(
  wave: PcdWaveform,
  options: {
    readonly format?: "float64" | "bigint";
    readonly maskTechnical?: boolean;
  } = {},
): Float64Array | readonly bigint[] {
  if (
    !wave ||
    !Array.isArray(wave.samples) ||
    !options ||
    typeof options !== "object" ||
    (options.format !== undefined &&
      !["float64", "bigint"].includes(options.format)) ||
    (options.maskTechnical !== undefined &&
      typeof options.maskTechnical !== "boolean")
  )
    fail("input");
  if (options.format === "bigint") {
    if (options.maskTechnical) fail("input");
    return Object.freeze(wave.samples.map((s) => BigInt(integer(s))));
  }
  const mask = options.maskTechnical
      ? new Set(
          wave.technicalConditions.map((c) =>
            BigInt(integer(c.sampleValue)).toString(),
          ),
        )
      : null,
    values = new Float64Array(wave.samples.length);
  for (let i = 0; i < values.length; i++) {
    const s = integer(wave.samples[i]),
      value = Number(s);
    if (!Number.isSafeInteger(value)) fail("precision");
    values[i] = mask?.has(BigInt(s).toString()) ? NaN : value;
  }
  return values;
}
/** Resolve only audited UCUM time/rate forms or explicitly known MDC per-second code. Scaled amplitude UCUM and device clock epochs remain native metadata. */
export function pcdWaveformClock(
  report: PcdReport,
  wave: PcdWaveform,
): PcdWaveformClock {
  const t = wave.timing;
  if (t.option === null)
    return Object.freeze({
      status: "unresolved",
      reason: "missing-timing",
      sourceOption: null,
    });
  const startRaw = populated(t.start);
  let start: PcdTimestamp | undefined;
  try {
    if (startRaw) start = pcdTimestamp(startRaw);
  } catch (e) {
    if (!(e instanceof PcdError)) throw e;
  }
  if (start?.utcNanoseconds === null || !start)
    return Object.freeze({
      status: "unresolved",
      reason: "timestamp",
      sourceOption: t.option,
    });
  let period: PcdRational;
  if (t.option === 3) {
    let end: PcdTimestamp | undefined;
    try {
      end = pcdTimestamp(populated(t.end)!);
    } catch (e) {
      if (!(e instanceof PcdError)) throw e;
    }
    if (!end || end.utcNanoseconds === null)
      return Object.freeze({
        status: "unresolved",
        reason: "timestamp",
        sourceOption: 3,
      });
    const span = end.utcNanoseconds - start.utcNanoseconds!;
    if (span <= 0n || !wave.samples.length) fail("format");
    period = pcdRational(span, BigInt(wave.samples.length) * 1000000000n);
  } else {
    const periods: PcdRational[] = [];
    for (const i of t.samplingAttributeIndices) {
      const o = report.observations[i],
        v = populated(o.value),
        u = populated(o.units);
      if (v?.kind !== "NM" || !u)
        return Object.freeze({
          status: "unresolved",
          reason: "units",
          sourceOption: t.option,
        });
      const number = decimalRational(v.decimal);
      if (number.numerator <= 0n) fail("format");
      const isPeriod = i === wave.attributes.samplePeriod;
      let factor: PcdRational | undefined;
      for (const [name, n, d] of (isPeriod
        ? [
            ["s", 1n, 1n],
            ["ms", 1n, 1000n],
            ["us", 1n, 1000000n],
            ["ns", 1n, 1000000000n],
          ]
        : [
            ["/s", 1n, 1n],
            ["Hz", 1n, 1n],
            ["/min", 1n, 60n],
          ]) as readonly (readonly [string, bigint, bigint])[])
        if (codeIs(u, name, "UCUM")) factor = pcdRational(n, d);
      if (!isPeriod && codeIs(u, "264608", "MDC")) factor = pcdRational(1n);
      if (!factor)
        return Object.freeze({
          status: "unresolved",
          reason: "units",
          sourceOption: t.option,
        });
      const scaled = pcdRational(
        number.numerator * factor.numerator,
        number.denominator * factor.denominator,
      );
      periods.push(
        isPeriod ? scaled : pcdRational(scaled.denominator, scaled.numerator),
      );
    }
    if (!periods.length) fail("format");
    period = periods[0];
    if (
      periods.some(
        (p) =>
          p.numerator * period.denominator !== period.numerator * p.denominator,
      )
    )
      fail("ambiguous");
  }
  const end = pcdRational(
    start.utcNanoseconds! * period.denominator +
      period.numerator * BigInt(wave.samples.length) * 1000000000n,
    period.denominator,
  );
  return Object.freeze({
    status: "resolved",
    startUtcNanoseconds: start.utcNanoseconds!,
    samplePeriodSeconds: period,
    endUtcNanoseconds: end,
    sourceOption: t.option,
  });
}
