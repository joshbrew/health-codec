import { isAbsolute, normalize } from "node:path";
/** Copy approved data properties without invoking accessors. Optional host
 * configurations may explicitly treat known undefined fields as omitted. */
export function nativeObject(value, keys, Error, omitUndefined = false) {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new Error("input");
  const out = Object.create(null);
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k);
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d) ||
      (d.value === undefined && !omitUndefined)
    )
      throw new Error("input");
    if (d.value !== undefined || !omitUndefined) out[k] = d.value;
  }
  return out;
}
export function nativeInteger(value, min, max, Error) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new Error("input");
  return value;
}
/** Copy dense ordinary arrays without evaluating element accessors/overrides. */
export function nativeList(value, min, max, Error) {
  if (
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype ||
    value.length < min ||
    value.length > max ||
    Reflect.ownKeys(value).length !== value.length + 1
  )
    throw new Error("input");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new Error("input");
    out.push(d.value);
  }
  return out;
}
export function nativePath(value, Error) {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > 4096 ||
    /[\x00-\x1f\x7f]/.test(value) ||
    !isAbsolute(value)
  )
    throw new Error("input");
  return normalize(value);
}
