import { DatexError as E, type DatexDecodeOptions } from "./types.js";
export function bounded(value: unknown, min: number, max: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new E("input");
  return value;
}
export function fields(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    Reflect.ownKeys(descriptors).some(
      (k) => typeof k !== "string" || !keys.includes(k),
    ) ||
    Object.values(descriptors).some((d) => !("value" in d))
  )
    throw new E("input");
  return Object.fromEntries(
    Object.entries(descriptors).map(([k, d]) => [k, d.value]),
  );
}
export function options(
  value: DatexDecodeOptions,
  extra: readonly string[] = [],
) {
  const o = fields(value, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    ...extra,
  ]);
  if (o.profile !== "datex-dri-40byte") throw new E("input");
  return {
    o,
    profile: o.profile,
    maxRecordBytes: bounded(o.maxRecordBytes ?? 1490, 40, 1490),
    maxSubrecords: bounded(o.maxSubrecords ?? 8, 0, 8),
  } as const;
}
export function bytes(value: unknown): asserts value is Uint8Array {
  if (
    !(value instanceof Uint8Array) ||
    Object.prototype.toString.call(value) !== "[object Uint8Array]" ||
    (typeof SharedArrayBuffer !== "undefined" &&
      value.buffer instanceof SharedArrayBuffer)
  )
    throw new E("input");
}
/** Copy a bounded inert native-ID list; no accessor/custom iterator is evaluated. */
export function integers(
  value: unknown,
  min: number,
  max: number,
  limit = 256,
): readonly number[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > limit)
    throw new E("input");
  const out: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new E("input");
    out.push(bounded(d.value, min, max));
  }
  if (
    new Set(out).size !== out.length ||
    Reflect.ownKeys(value).some(
      (k) =>
        k !== "length" &&
        (typeof k !== "string" ||
          !/^(0|[1-9][0-9]*)$/.test(k) ||
          Number(k) >= out.length),
    )
  )
    throw new E("input");
  return Object.freeze(out);
}
