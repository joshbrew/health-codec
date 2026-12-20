import { hapticsFields } from "../../local/haptics-request.js";
import { AndroidVibratorError as E } from "./vibrator-types.js";
export const vibratorFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
export const vibratorInteger = (
  v: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
export const integer = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!vibratorInteger(v, min, max)) throw new E("input");
  return v;
};
/** Dense own-data arrays only: no getters, holes, extra properties or caller-owned mutable buffers. */
export function vibratorArray<T>(
  v: unknown,
  max: number,
  item: (v: unknown) => T,
): readonly T[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new E("input");
  return Object.freeze(
    Array.from({ length: v.length }, (_, i) => {
      const d = Object.getOwnPropertyDescriptor(v, String(i));
      if (!d || !("value" in d) || !d.enumerable) throw new E("input");
      return item(d.value);
    }),
  );
}
export function vibratorIds(v: unknown, primitive: boolean) {
  return vibratorArray(v, 64, (x) => {
    const id = integer(x, 0, 8);
    if (!(primitive ? id >= 1 : [0, 1, 2, 5].includes(id)))
      throw new E("input");
    return id;
  });
}
