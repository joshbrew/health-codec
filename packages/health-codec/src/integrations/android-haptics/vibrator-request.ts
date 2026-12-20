import {
  AndroidVibratorError as E,
  type AndroidVibratorEffect,
  type AndroidVibratorPlay,
} from "./vibrator-types.js";
import { vibratorFields, vibratorArray, integer } from "./vibrator-fields.js";
export {
  vibratorFields,
  vibratorInteger,
  vibratorArray,
  vibratorIds,
} from "./vibrator-fields.js";
import { captureAdvancedEffect } from "./envelope-request.js";
const has = (r: object, key: string) => Object.hasOwn(r, key);
export function vibratorPlay(
  input: unknown,
  sdk: number,
  sdkFull?: number,
): AndroidVibratorPlay {
  let remaining = 8192;
  const spend = (n: number) => {
    remaining -= n;
    if (remaining < 0) throw new E("input");
  };
  const gate = (min: number) => {
    if (sdk < min) throw new E("unsupported");
  };
  function effect(
    v: unknown,
    finite = false,
    depth = 0,
  ): AndroidVibratorEffect {
    if (depth > 8) throw new E("input");
    const head = vibratorFields(v, [
      "kind",
      "durationMs",
      "amplitude",
      "timingsMs",
      "amplitudes",
      "repeat",
      "id",
      "primitives",
      "effect",
      "preamble",
      "initialSharpness",
      "initialFrequencyHz",
      "points",
      "initialEffect",
      "elements",
    ]);
    switch (head.kind) {
      case "one-shot": {
        const r = vibratorFields(v, ["kind", "durationMs", "amplitude"]),
          amplitude = integer(r.amplitude, -1, 255);
        if (amplitude === 0) throw new E("input");
        spend(1);
        return Object.freeze({
          kind: "one-shot",
          durationMs: integer(r.durationMs, 1),
          amplitude,
        });
      }
      case "waveform": {
        const r = vibratorFields(v, [
            "kind",
            "timingsMs",
            "amplitudes",
            "repeat",
          ]),
          timingsMs = vibratorArray(r.timingsMs, 4096, (x) => integer(x));
        spend(timingsMs.length);
        if (
          !timingsMs.length ||
          !timingsMs.some((x) => x > 0) ||
          !Number.isSafeInteger(timingsMs.reduce((a, b) => a + b, 0))
        )
          throw new E("input");
        const repeat = has(r, "repeat")
          ? integer(r.repeat, -1, timingsMs.length - 1)
          : -1;
        if (
          (finite && repeat !== -1) ||
          (repeat >= 0 && !timingsMs.slice(repeat).some((x) => x > 0))
        )
          throw new E("input");
        const amplitudes = has(r, "amplitudes")
          ? vibratorArray(r.amplitudes, 4096, (x) => integer(x, -1, 255))
          : undefined;
        if (amplitudes && amplitudes.length !== timingsMs.length)
          throw new E("input");
        return Object.freeze({
          kind: "waveform",
          timingsMs,
          ...(amplitudes ? { amplitudes } : {}),
          ...(has(r, "repeat") ? { repeat } : {}),
        });
      }
      case "predefined": {
        const r = vibratorFields(v, ["kind", "id"]);
        if (![0, 1, 2, 5].includes(r.id as number)) throw new E("input");
        gate(29);
        spend(1);
        return Object.freeze({ kind: "predefined", id: r.id as 0 | 1 | 2 | 5 });
      }
      case "composition": {
        const r = vibratorFields(v, ["kind", "primitives"]),
          primitives = vibratorArray(r.primitives, 256, (v) => {
            const p = vibratorFields(v, [
                "id",
                "scale",
                "delayMs",
                "delayType",
              ]),
              id = integer(p.id, 1, 8);
            if (
              has(p, "scale") &&
              (typeof p.scale !== "number" ||
                !Number.isFinite(p.scale) ||
                p.scale < 0 ||
                p.scale > 1)
            )
              throw new E("input");
            if (has(p, "delayMs")) integer(p.delayMs, 0, 2147483647);
            if (has(p, "delayType")) {
              integer(p.delayType, 0, 1);
              gate(36);
            }
            gate([2, 3, 8].includes(id) ? 31 : 30);
            return Object.freeze({ ...p }) as never;
          });
        if (!primitives.length) throw new E("input");
        spend(primitives.length);
        gate(30);
        return Object.freeze({ kind: "composition", primitives });
      }
      case "repeating": {
        if (finite) throw new E("input");
        const r = vibratorFields(v, ["kind", "effect", "preamble"]);
        gate(36);
        return Object.freeze({
          kind: "repeating",
          effect: effect(r.effect, true, depth + 1),
          ...(has(r, "preamble")
            ? { preamble: effect(r.preamble, true, depth + 1) }
            : {}),
        }) as AndroidVibratorEffect;
      }
      case "basic-envelope":
      case "waveform-envelope":
      case "timeline":
        spend(1);
        return captureAdvancedEffect(
          v,
          sdk,
          sdkFull,
          finite,
          depth,
          effect,
          spend,
        );
      default:
        throw new E("input");
    }
  }
  const r = vibratorFields(input, ["effect", "attributes"]),
    e = effect(r.effect);
  if (!has(r, "attributes")) return Object.freeze({ effect: e });
  const a = vibratorAttributes(r.attributes, sdk);
  return Object.freeze({
    effect: e,
    attributes: Object.freeze({ ...a }),
  }) as AndroidVibratorPlay;
}

export function vibratorAttributes(
  input: unknown,
  sdk: number,
  minimumSdk = 33,
): import("./vibrator-types.js").AndroidVibratorAttributes {
  const a = vibratorFields(input, ["kind", "usage", "contentType", "flags"]);
  integer(a.usage, 0, 2147483647);
  if (a.kind === "vibration") {
    vibratorFields(input, ["kind", "usage", "flags"]);
    if (has(a, "flags")) integer(a.flags, 0, 1);
    if (sdk < minimumSdk) throw new E("unsupported");
  } else if (a.kind === "audio") {
    if (has(a, "contentType")) integer(a.contentType, 0, 4);
    if (has(a, "flags")) integer(a.flags, 0, 2147483647);
  } else throw new E("input");

  return Object.freeze({
    ...a,
  }) as import("./vibrator-types.js").AndroidVibratorAttributes;
}
