import {
  AndroidVibratorError as E,
  type AndroidVibratorEffect,
} from "./vibrator-types.js";
import {
  vibratorFields as fields,
  vibratorArray as array,
  integer,
} from "./vibrator-fields.js";
export const nativeFloatInput = (
  v: unknown,
  min = 0,
  max = 3.4028234663852886e38,
): number => {
  if (
    typeof v !== "number" ||
    !Number.isFinite(v) ||
    !Number.isFinite(Math.fround(v)) ||
    v < min ||
    v > max
  )
    throw new E("input");
  return v;
};
const positive = (v: unknown) => {
  const n = nativeFloatInput(v);
  if (Math.fround(n) <= 0) throw new E("input");
  return n;
};
export function captureAdvancedEffect(
  v: unknown,
  sdk: number,
  full: number | undefined,
  finite: boolean,
  depth: number,
  capture: (
    v: unknown,
    finite: boolean,
    depth: number,
  ) => AndroidVibratorEffect,
  spend: (n: number) => void,
): AndroidVibratorEffect {
  const h = fields(v, [
    "kind",
    "initialSharpness",
    "initialFrequencyHz",
    "points",
    "initialEffect",
    "elements",
    "repeat",
  ]);
  if (h.kind === "basic-envelope" || h.kind === "waveform-envelope") {
    if (sdk < 36) throw new E("unsupported");
    const basic = h.kind === "basic-envelope";
    fields(v, [
      "kind",
      basic ? "initialSharpness" : "initialFrequencyHz",
      "points",
    ]);
    let total = 0;
    const points = array(h.points, 256, (v) => {
      const p = fields(
        v,
        basic
          ? ["intensity", "sharpness", "durationMs"]
          : ["amplitude", "frequencyHz", "durationMs"],
      );
      const durationMs = integer(p.durationMs, 1);
      total += durationMs;
      if (!Number.isSafeInteger(total)) throw new E("input");
      return Object.freeze(
        basic
          ? {
              intensity: nativeFloatInput(p.intensity, 0, 1),
              sharpness: nativeFloatInput(p.sharpness, 0, 1),
              durationMs,
            }
          : {
              amplitude: nativeFloatInput(p.amplitude, 0, 1),
              frequencyHz: positive(p.frequencyHz),
              durationMs,
            },
      );
    });
    if (
      !points.length ||
      (basic && (points.at(-1) as { intensity: number }).intensity !== 0)
    )
      throw new E("input");
    spend(points.length);
    const key = basic ? "initialSharpness" : "initialFrequencyHz";
    return Object.freeze({
      kind: h.kind,
      points,
      ...(Object.hasOwn(h, key)
        ? { [key]: basic ? nativeFloatInput(h[key], 0, 1) : positive(h[key]) }
        : {}),
    }) as AndroidVibratorEffect;
  }
  if (h.kind !== "timeline") throw new E("input");
  if ((full ?? 0) < 3700002) throw new E("unsupported");
  fields(v, ["kind", "initialEffect", "elements", "repeat"]);
  const elements = array(h.elements, 256, (v) => {
    const e = fields(v, [
      "kind",
      "startTimeMs",
      "startTimeShiftMs",
      "id",
      "scale",
      "envelope",
      "effect",
    ]);
    if (e.kind === "preset") {
      fields(v, ["kind", "startTimeMs", "id", "scale"]);
      if (![1, 7, 8].includes(e.id as number)) throw new E("input");
      spend(1);
      return Object.freeze({
        kind: "preset",
        startTimeMs: integer(e.startTimeMs),
        id: e.id,
        ...(Object.hasOwn(e, "scale")
          ? { scale: nativeFloatInput(e.scale, 0, 1) }
          : {}),
      });
    }
    if (e.kind === "envelope") {
      fields(v, ["kind", "startTimeMs", "envelope"]);
      const envelope = capture(e.envelope, true, depth + 1);
      if (
        envelope.kind !== "basic-envelope" &&
        envelope.kind !== "waveform-envelope"
      )
        throw new E("input");
      return Object.freeze({
        kind: "envelope",
        startTimeMs: integer(e.startTimeMs),
        envelope,
      });
    }
    if (e.kind === "events") {
      fields(v, ["kind", "startTimeShiftMs", "effect"]);
      return Object.freeze({
        kind: "events",
        startTimeShiftMs: integer(e.startTimeShiftMs),
        effect: capture(e.effect, true, depth + 1),
      });
    }
    throw new E("input");
  });
  const initial = Object.hasOwn(h, "initialEffect")
    ? { initialEffect: capture(h.initialEffect, true, depth + 1) }
    : {};
  let repeat = {};
  if (Object.hasOwn(h, "repeat")) {
    if (finite) throw new E("input");
    const r = fields(h.repeat, ["startTimeMs", "effect", "cycleDurationMs"]);
    repeat = {
      repeat: Object.freeze({
        startTimeMs: integer(r.startTimeMs),
        effect: capture(r.effect, true, depth + 1),
        cycleDurationMs: integer(r.cycleDurationMs, 1),
      }),
    };
  }
  if (
    !elements.length &&
    !Object.hasOwn(h, "initialEffect") &&
    !Object.hasOwn(h, "repeat")
  )
    throw new E("input");
  return Object.freeze({
    kind: "timeline",
    elements,
    ...initial,
    ...repeat,
  }) as AndroidVibratorEffect;
}
export function frequencyRequest(v: unknown) {
  const r = fields(v, ["frequenciesHz", "minimumOutputAccelerationsGs"]);
  return Object.freeze({
    ...(Object.hasOwn(r, "frequenciesHz")
      ? {
          frequenciesHz: array(r.frequenciesHz, 64, (x) => nativeFloatInput(x)),
        }
      : {}),
    ...(Object.hasOwn(r, "minimumOutputAccelerationsGs")
      ? {
          minimumOutputAccelerationsGs: array(
            r.minimumOutputAccelerationsGs,
            64,
            (x) => nativeFloatInput(x),
          ),
        }
      : {}),
  });
}
export function presetIds(v: unknown) {
  return array(v, 64, (x) => {
    if (![1, 7, 8].includes(x as number)) throw new E("input");
    return x as 1 | 7 | 8;
  });
}
export function effectEntries(e: AndroidVibratorEffect): number {
  if (e.kind === "waveform") return e.timingsMs.length;
  if (e.kind === "composition") return e.primitives.length;
  if (e.kind === "basic-envelope" || e.kind === "waveform-envelope")
    return 1 + e.points.length;
  if (e.kind === "repeating")
    return (
      effectEntries(e.effect) + (e.preamble ? effectEntries(e.preamble) : 0)
    );
  if (e.kind === "timeline")
    return (
      1 +
      (e.initialEffect ? effectEntries(e.initialEffect) : 0) +
      (e.repeat ? effectEntries(e.repeat.effect) : 0) +
      e.elements.reduce(
        (sum, v) =>
          sum +
          (v.kind === "preset"
            ? 1
            : effectEntries(v.kind === "envelope" ? v.envelope : v.effect)),
        0,
      )
    );
  return 1;
}
