import type { GamepadPlayRequest } from "../integrations/gamepad/types.js";
/** Structural AbortSignal support works with browser,Node and injected hosts without a global lookup. */
export function assertHapticsSignal(value: unknown, error: () => Error): void {
  if (value === undefined) return;
  const s = value as AbortSignal | null;
  if (
    !s ||
    typeof s.aborted !== "boolean" ||
    typeof s.addEventListener !== "function" ||
    typeof s.removeEventListener !== "function"
  )
    throw error();
}
/** Canonical own-data request validation shared by native Gamepad effects and XR effect drivers. */
export function hapticsFields(
  input: unknown,
  keys: readonly string[],
  error: () => Error,
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw error();
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw error();
    out[key] = d.value;
  }
  return out;
}
export function hapticsEffectRequest(
  input: unknown,
  maxMs: number,
  error: () => Error,
): GamepadPlayRequest {
  const r = hapticsFields(input, ["effect", "parameters"], error);
  if (r.effect !== "dual-rumble" && r.effect !== "trigger-rumble")
    throw error();
  const p =
    r.parameters === undefined
      ? undefined
      : hapticsFields(
          r.parameters,
          [
            "duration",
            "startDelay",
            "strongMagnitude",
            "weakMagnitude",
            ...(r.effect === "trigger-rumble"
              ? ["leftTrigger", "rightTrigger"]
              : []),
          ],
          error,
        );
  if (p) {
    for (const k of ["duration", "startDelay"])
      if (
        p[k] !== undefined &&
        (typeof p[k] !== "number" ||
          !Number.isSafeInteger(p[k]) ||
          (p[k] as number) < 0 ||
          (p[k] as number) > maxMs)
      )
        throw error();
    for (const k of [
      "strongMagnitude",
      "weakMagnitude",
      "leftTrigger",
      "rightTrigger",
    ])
      if (
        p[k] !== undefined &&
        (typeof p[k] !== "number" ||
          !Number.isFinite(p[k]) ||
          (p[k] as number) < 0 ||
          (p[k] as number) > 1)
      )
        throw error();
  }
  if (
    ((p?.duration as number | undefined) ?? 0) +
      ((p?.startDelay as number | undefined) ?? 0) >
    maxMs
  )
    throw error();
  return Object.freeze({
    effect: r.effect,
    ...(p === undefined ? {} : { parameters: Object.freeze({ ...p }) }),
  }) as GamepadPlayRequest;
}
