import type {
  AndroidVibratorFrequencyRequest,
  AndroidVibratorFrequencyResponse,
  AndroidVibratorPresetResponse,
} from "./envelope-types.js";
import { vibratorInteger as int } from "./vibrator-fields.js";
const list = (
  v: unknown,
  n: number,
  check: (v: unknown, i: number) => boolean,
) =>
  Array.isArray(v) &&
  v.length === n &&
  Array.from({ length: n }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    return !!d && "value" in d && check(d.value, i);
  }).every(Boolean);
export const nativeFloat = (v: unknown) =>
  typeof v === "number"
    ? Number.isFinite(v) && Number.isFinite(Math.fround(v))
    : v === "NaN" || v === "Infinity" || v === "-Infinity";
export function nativeLong(v: unknown): boolean {
  if (typeof v === "number") return Number.isSafeInteger(v);
  if (
    typeof v !== "string" ||
    v.length > 20 ||
    !/^-(?:[1-9]\d*)$|^(?:0|[1-9]\d*)$/.test(v)
  )
    return false;
  const n = BigInt(v);
  return (
    n >= -9223372036854775808n &&
    n <= 9223372036854775807n &&
    (n > 9007199254740991n || n < -9007199254740991n)
  );
}
export const fullSdk = (sdk: number, full: unknown) =>
  sdk < 36 ? full === undefined : int(full, sdk * 100000, sdk * 100000 + 99999);
export function frequencyResponse(
  r: AndroidVibratorFrequencyResponse,
  session: string,
  request: AndroidVibratorFrequencyRequest,
): boolean {
  if (
    !r ||
    r.session !== session ||
    !int(r.nativeTimeMs) ||
    !nativeFloat(r.resonantFrequencyHz) ||
    !nativeFloat(r.qFactor)
  )
    return false;
  const e = r.envelope;
  if (
    !e ||
    typeof e.supported !== "boolean" ||
    !int(e.maxSize, 0, 2147483647) ||
    ![
      e.minControlPointDurationMs,
      e.maxControlPointDurationMs,
      e.maxDurationMs,
    ].every(
      (v) =>
        nativeLong(v) && (typeof v === "number" ? v >= 0 : !v.startsWith("-")),
    )
  )
    return false;
  if (r.profile === null) return true;
  const p = r.profile;
  return (
    !!p &&
    [p.minFrequencyHz, p.maxFrequencyHz, p.maxOutputAccelerationGs].every(
      nativeFloat,
    ) &&
    Array.isArray(p.frequenciesOutputAcceleration) &&
    p.frequenciesOutputAcceleration.length <= 4096 &&
    list(
      p.frequenciesOutputAcceleration,
      p.frequenciesOutputAcceleration.length,
      (v, i) => {
        const n = v as (typeof p.frequenciesOutputAcceleration)[number];
        return (
          !!n &&
          int(n.frequencyHz, -2147483648, 2147483647) &&
          nativeFloat(n.maxOutputAccelerationGs) &&
          (i === 0 ||
            n.frequencyHz > p.frequenciesOutputAcceleration[i - 1]!.frequencyHz)
        );
      },
    ) &&
    list(p.samples, request.frequenciesHz?.length ?? 0, (v, i) => {
      const s = v as (typeof p.samples)[number];
      return (
        !!s &&
        s.frequencyHz === request.frequenciesHz![i] &&
        nativeFloat(s.outputAccelerationGs)
      );
    }) &&
    list(
      p.ranges,
      request.minimumOutputAccelerationsGs?.length ?? 0,
      (v, i) => {
        const t = v as (typeof p.ranges)[number];
        return (
          !!t &&
          t.minimumOutputAccelerationGs ===
            request.minimumOutputAccelerationsGs![i] &&
          (t.frequencyRangeHz === null ||
            (!!t.frequencyRangeHz &&
              nativeFloat(t.frequencyRangeHz.lower) &&
              nativeFloat(t.frequencyRangeHz.upper)))
        );
      },
    )
  );
}
export function presetResponse(
  r: AndroidVibratorPresetResponse,
  session: string,
  ids: readonly number[],
): boolean {
  return (
    !!r &&
    r.session === session &&
    list(r.presets, ids.length, (v, i) => {
      const p = v as AndroidVibratorPresetResponse["presets"][number];
      if (!p || p.id !== ids[i]) return false;
      if (p.supported === false) return !Object.hasOwn(p, "duration");
      return (
        p.supported === true &&
        !!p.duration &&
        nativeLong(p.duration.seconds) &&
        int(p.duration.nano, 0, 999999999)
      );
    })
  );
}
