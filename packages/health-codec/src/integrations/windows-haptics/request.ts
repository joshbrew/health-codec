import { hapticsFields } from "../../local/haptics-request.js";
import {
  WindowsInputHapticsError as E,
  type WindowsInputHapticsPlay,
} from "./types.js";
export const windowsHapticsFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
export const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
/** Canonical signed64-bit text only when a number cannot retain the exact native ticks. */
export function windowsHapticsTicks(v: unknown, minimum: 0 | 1): boolean {
  if (typeof v === "number")
    return integer(v, minimum, Number.MAX_SAFE_INTEGER);
  return (
    typeof v === "string" &&
    /^[1-9][0-9]{15,18}$/.test(v) &&
    BigInt(v) > BigInt(Number.MAX_SAFE_INTEGER) &&
    BigInt(v) <= 9223372036854775807n
  );
}
export function windowsHapticsReadTicks(v: unknown): boolean {
  if (typeof v === "number")
    return integer(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  if (typeof v !== "string" || !/^-?[1-9][0-9]{15,18}$/.test(v)) return false;
  const n = BigInt(v);
  return (
    (n > BigInt(Number.MAX_SAFE_INTEGER) ||
      n < -BigInt(Number.MAX_SAFE_INTEGER)) &&
    n >= -9223372036854775808n &&
    n <= 9223372036854775807n
  );
}
export function windowsHapticsPlay(input: unknown): WindowsInputHapticsPlay {
  const r = windowsHapticsFields(input, [
    "kind",
    "waveform",
    "waveformFallback",
    "intensity",
    "playDurationTicks",
    "playCount",
    "replayPauseIntervalTicks",
  ]);
  if (
    !integer(r.waveform, 0, 65535) ||
    !integer(r.waveformFallback, 0, 65535) ||
    (r.waveform === 0 && r.waveformFallback !== 0)
  )
    throw new E("input");
  const intensity = () => {
    if (
      typeof r.intensity !== "number" ||
      !Number.isFinite(r.intensity) ||
      r.intensity < 0 ||
      r.intensity > 1
    )
      throw new E("input");
  };
  const keys = ["kind", "waveform", "waveformFallback"];
  if (r.kind === "waveform") {
    if (Object.hasOwn(r, "intensity")) {
      intensity();
      keys.push("intensity");
    }
  } else if (r.kind === "duration") {
    intensity();
    keys.push("intensity", "playDurationTicks");
    if (!windowsHapticsTicks(r.playDurationTicks, 1)) throw new E("input");
  } else if (r.kind === "play-count") {
    intensity();
    keys.push("intensity", "playCount", "replayPauseIntervalTicks");
    if (
      !integer(r.playCount, 1, 2147483647) ||
      !windowsHapticsTicks(r.replayPauseIntervalTicks, 0)
    )
      throw new E("input");
  } else throw new E("input");
  if (Object.keys(r).some((k) => !keys.includes(k))) throw new E("input");
  return Object.freeze({ ...r }) as unknown as WindowsInputHapticsPlay;
}
